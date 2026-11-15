"""
Restaurant SaaS — Django Admin
================================

A secure, practical admin configuration for the restaurant application.

Important:
- This file follows the model names/relations visible in the two supplied admin.py files.
- It assumes restaurant-owned models expose `restaurant` directly, except OrderItem
  (through `order__restaurant`).
- Run `python manage.py check` after placing this file in the app.
"""
import csv
from datetime import timedelta
from decimal import Decimal

from django import forms
from django.contrib import admin, messages
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from django.utils.html import format_html

from restaurant.models import (
    Restaurant,
    Table,
    Category,
    Product,
    Order,
    OrderItem,
    Debt,
    FlashSale,
    Ingredient,
    RecipeItem,
    KitchenTicket,
    KitchenTicketItem,
    Job,
    Employee,
    JobOffer,
    WorkSchedule,
    ProductionBatch,
    Profile,
)
from restaurant.models.kitchen import KitchenStatus


# ---------------------------------------------------------------------------
# Admin site
# ---------------------------------------------------------------------------

admin.site.site_header = "Restaurant Management"
admin.site.site_title = "Restaurant Admin"
admin.site.index_title = "Management dashboard"


# ---------------------------------------------------------------------------
# Display helpers
# ---------------------------------------------------------------------------

COLORS = {
    "green": "#15803d",
    "red": "#b91c1c",
    "orange": "#c2410c",
    "blue": "#1d4ed8",
    "purple": "#7e22ce",
    "gray": "#475569",
}


def money(value):
    if value is None:
        return "—"
    value = Decimal(str(value))
    return f"{value:,.0f}".replace(",", " ") + " so'm"


def quantity(value):
    if value is None:
        return "—"
    return format(Decimal(str(value)).normalize(), "f")


def badge(label, color="gray"):
    return format_html(
        '<span style="display:inline-block;padding:3px 9px;border-radius:999px;'
        'color:#fff;background:{};font-size:11px;font-weight:600;">{}</span>',
        COLORS.get(color, COLORS["gray"]),
        label,
    )


def image_preview(image, width=90):
    if not image:
        return "—"
    try:
        url = image.url
    except (ValueError, AttributeError):
        return "—"
    return format_html(
        '<img src="{}" style="width:{}px;height:{}px;object-fit:cover;'
        'border-radius:8px;" />',
        url,
        width,
    )


# ---------------------------------------------------------------------------
# Tenant access
# ---------------------------------------------------------------------------

def allowed_restaurant_ids(request):
    """
    Restaurants the current user may manage:
    - restaurants they own;
    - restaurants where they are an active employee.
    Superusers are unrestricted.
    """
    cached = getattr(request, "_allowed_restaurant_ids", None)
    if cached is not None:
        return cached

    if request.user.is_superuser:
        ids = list(Restaurant.objects.values_list("pk", flat=True))
    else:
        ids = list(
            Restaurant.objects.filter(
                Q(user=request.user)
                | Q(employees__user=request.user, employees__status=True)
            )
            .values_list("pk", flat=True)
            .distinct()
        )

    request._allowed_restaurant_ids = ids
    return ids


class RestaurantScopedAdminMixin:
    """
    Scope every changelist/detail lookup to the user's restaurants.

    Set `restaurant_path` for models whose restaurant is reached through
    another relation, e.g. OrderItem -> order__restaurant.
    """

    restaurant_path = "restaurant"
    audit_fields = (
        "created_by",
        "created_at",
        "updated_at",
        "created",
        "updated",
    )

    # Related model field -> path from the related object to Restaurant.
    # Override/extend this mapping on an admin class when necessary.
    related_restaurant_paths = {
        "restaurant": "",
        "table": "restaurant",
        "category": "restaurant",
        "product": "restaurant",
        "order": "restaurant",
        "ticket": "restaurant",
        "job": "restaurant",
        "employee": "restaurant",
        "ingredient": "restaurant",
    }

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(
            **{f"{self.restaurant_path}__in": allowed_restaurant_ids(request)}
        )

    def get_readonly_fields(self, request, obj=None):
        fields = list(super().get_readonly_fields(request, obj))
        model_field_names = {field.name for field in self.model._meta.get_fields()}
        for name in self.audit_fields:
            if name in model_field_names and name not in fields:
                fields.append(name)
        return fields

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if not request.user.is_superuser:
            field_name = db_field.name
            relation_path = self.related_restaurant_paths.get(field_name)

            if field_name == "restaurant":
                kwargs["queryset"] = Restaurant.objects.filter(
                    pk__in=allowed_restaurant_ids(request)
                )
            elif relation_path:
                related_model = db_field.remote_field.model
                kwargs["queryset"] = related_model.objects.filter(
                    **{
                        f"{relation_path}__in": allowed_restaurant_ids(request)
                    }
                )

        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def get_changeform_initial_data(self, request):
        initial = super().get_changeform_initial_data(request)
        ids = allowed_restaurant_ids(request)
        if len(ids) == 1 and any(
            field.name == "restaurant" for field in self.model._meta.fields
        ):
            initial.setdefault("restaurant", ids[0])
        return initial

    def save_model(self, request, obj, form, change):
        # Never trust a submitted tenant ID from a non-superuser.
        if not request.user.is_superuser:
            ids = allowed_restaurant_ids(request)
            if hasattr(obj, "restaurant_id"):
                if change and obj.restaurant_id not in ids:
                    raise ValidationError("Siz bu restoranni boshqara olmaysiz.")
                if not change and not obj.restaurant_id:
                    if len(ids) == 1:
                        obj.restaurant_id = ids[0]
                    else:
                        raise ValidationError("Restoranni tanlang.")
                if obj.restaurant_id not in ids:
                    raise ValidationError("Tanlangan restoran sizga tegishli emas.")

        if not change and hasattr(obj, "created_by_id") and not obj.created_by_id:
            obj.created_by = request.user

        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        with transaction.atomic():
            instances = formset.save(commit=False)

            for deleted_obj in formset.deleted_objects:
                deleted_obj.delete()

            parent_restaurant_id = getattr(form.instance, "restaurant_id", None)

            for obj in instances:
                if parent_restaurant_id and hasattr(obj, "restaurant_id"):
                    obj.restaurant_id = parent_restaurant_id

                if (
                    not request.user.is_superuser
                    and hasattr(obj, "restaurant_id")
                    and obj.restaurant_id not in allowed_restaurant_ids(request)
                ):
                    raise ValidationError(
                        "Inline qator boshqa restoranga tegishli bo'lishi mumkin emas."
                    )

                if not change and hasattr(obj, "created_by_id") and not obj.created_by_id:
                    obj.created_by = request.user

                obj.save()

            formset.save_m2m()


class BaseRestaurantAdmin(RestaurantScopedAdminMixin, admin.ModelAdmin):
    list_per_page = 25
    save_on_top = True
    empty_value_display = "—"
    actions = ("export_csv",)

    @admin.action(description="Tanlanganlarni CSV formatida eksport qilish")
    def export_csv(self, request, queryset):
        meta = self.model._meta
        fields = getattr(self, "csv_fields", None)
        if not fields:
            fields = [
                field.name
                for field in meta.concrete_fields
                if not field.many_to_many
            ]

        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = (
            f'attachment; filename="{meta.model_name}_{timezone.now():%Y%m%d_%H%M%S}.csv"'
        )
        response.write("\ufeff")
        writer = csv.writer(response)
        writer.writerow([str(meta.get_field(name).verbose_name) for name in fields])

        for obj in queryset.iterator():
            row = []
            for name in fields:
                value = getattr(obj, name, None)
                if value is None:
                    value = ""
                elif isinstance(value, bool):
                    value = "Ha" if value else "Yo'q"
                elif isinstance(value, (int, float, Decimal)):
                    value = str(value)
                else:
                    value = str(value)

                # Prevent spreadsheet formula injection, including leading spaces.
                if isinstance(value, str) and value.lstrip().startswith(
                    ("=", "+", "-", "@")
                ):
                    value = "'" + value

                row.append(value)
            writer.writerow(row)

        return response


# ---------------------------------------------------------------------------
# Cross-restaurant validation
# ---------------------------------------------------------------------------

class RestaurantConsistencyForm(forms.ModelForm):
    """
    Base form for models with a `restaurant` FK.
    Child admin forms may define `restaurant_related_fields`.
    """

    restaurant_related_fields = ()

    def clean(self):
        cleaned = super().clean()
        restaurant = cleaned.get("restaurant")
        if not restaurant:
            return cleaned

        for field_name in self.restaurant_related_fields:
            related = cleaned.get(field_name)
            if related is None:
                continue
            related_restaurant_id = getattr(related, "restaurant_id", None)
            if related_restaurant_id != restaurant.pk:
                self.add_error(
                    field_name,
                    "Tanlangan obyekt boshqa restoranga tegishli.",
                )
        return cleaned


# ---------------------------------------------------------------------------
# Restaurant and tables
# ---------------------------------------------------------------------------

class TableInline(admin.TabularInline):
    model = Table
    extra = 0
    fields = ("name", "status")
    show_change_link = True


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "phone", "address", "table_count", "created_at")
    search_fields = ("name", "phone", "address", "user__username")
    list_filter = ("created_at",)
    readonly_fields = ("created_at", "updated_at")
    inlines = (TableInline,)
    date_hierarchy = "created_at"

    def get_queryset(self, request):
        qs = super().get_queryset(request).annotate(_table_count=Count("tables"))
        if request.user.is_superuser:
            return qs
        return qs.filter(
            Q(user=request.user)
            | Q(employees__user=request.user, employees__status=True)
        ).distinct()

    def save_model(self, request, obj, form, change):
        if not request.user.is_superuser:
            if change and obj.user_id != request.user.pk:
                raise ValidationError("Faqat o'zingizga tegishli restoranni tahrirlashingiz mumkin.")
            if not change:
                obj.user = request.user
        super().save_model(request, obj, form, change)

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for deleted in formset.deleted_objects:
            deleted.delete()
        for obj in instances:
            obj.restaurant = form.instance
            obj.save()
        formset.save_m2m()

    @admin.display(description="Stollar", ordering="_table_count")
    def table_count(self, obj):
        return obj._table_count


@admin.register(Table)
class TableAdmin(BaseRestaurantAdmin):
    list_display = ("name", "restaurant", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("name", "restaurant__name")
    list_select_related = ("restaurant",)
    csv_fields = ("name", "restaurant", "status", "created_at")


# ---------------------------------------------------------------------------
# Catalog
# ---------------------------------------------------------------------------

class ProductInline(admin.TabularInline):
    model = Product
    extra = 0
    fields = ("name", "category", "price", "created_by")
    readonly_fields = ("created_by",)


@admin.register(Category)
class CategoryAdmin(BaseRestaurantAdmin):
    list_display = ("name", "restaurant", "products_count", "created_at")
    list_filter = ("created_at",)
    search_fields = ("name", "restaurant__name")
    list_select_related = ("restaurant",)
    inlines = (ProductInline,)
    csv_fields = ("name", "restaurant", "created_at")

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(
            _products_count=Count("products", distinct=True)
        )

    @admin.display(description="Taomlar", ordering="_products_count")
    def products_count(self, obj):
        return obj._products_count


@admin.register(Product)
class ProductAdmin(BaseRestaurantAdmin):
    list_display = ("name", "restaurant", "category", "price", "created_by", "created_at")
    list_filter = ("created_at",)
    search_fields = ("name", "description", "restaurant__name")
    list_select_related = ("restaurant", "category", "created_by")
    autocomplete_fields = ("category",)
    csv_fields = ("name", "restaurant", "category", "price", "created_at")


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

class OrderItemInlineForm(forms.ModelForm):
    class Meta:
        model = OrderItem
        fields = "__all__"

    def clean(self):
        cleaned = super().clean()
        product = cleaned.get("product")
        price = cleaned.get("price")
        if product and (price is None or price == 0):
            cleaned["price"] = product.price
        return cleaned


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    form = OrderItemInlineForm
    extra = 0
    fields = ("product", "quantity", "price", "total_price")
    readonly_fields = ("total_price",)
    autocomplete_fields = ("product",)
    show_change_link = True


class OrderForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("table",)


@admin.register(Order)
class OrderAdmin(BaseRestaurantAdmin):
    form = OrderForm
    list_display = (
        "id", "restaurant", "table", "complete", "total_price",
        "discount_amount", "final_price", "created",
    )
    list_filter = ("complete", ("created", admin.DateFieldListFilter))
    search_fields = ("id", "restaurant__name", "table__name", "flash_sale_title")
    list_select_related = ("restaurant", "table", "created_by")
    readonly_fields = ("total_price", "final_price")
    inlines = (OrderItemInline,)
    autocomplete_fields = ("table",)
    date_hierarchy = "created"
    csv_fields = (
        "id", "restaurant", "table", "complete", "total_price",
        "discount_amount", "final_price", "created",
    )

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        order = form.instance
        total = order.items.aggregate(total=Sum("total_price"))["total"] or Decimal("0")
        discount = order.discount_amount or Decimal("0")
        order.total_price = total
        order.final_price = max(total - discount, Decimal("0"))
        order.save(update_fields=("total_price", "final_price", "updated"))

    @admin.action(description="Buyurtmalar summasini qayta hisoblash")
    def recalculate_totals(self, request, queryset):
        count = 0
        with transaction.atomic():
            for order in queryset.select_for_update():
                total = order.items.aggregate(total=Sum("total_price"))["total"] or Decimal("0")
                discount = order.discount_amount or Decimal("0")
                order.total_price = total
                order.final_price = max(total - discount, Decimal("0"))
                order.save(update_fields=("total_price", "final_price", "updated"))
                count += 1
        self.message_user(request, f"{count} ta buyurtma qayta hisoblandi.", messages.SUCCESS)

    actions = ("export_csv", "recalculate_totals")


@admin.register(OrderItem)
class OrderItemAdmin(BaseRestaurantAdmin):
    restaurant_path = "order__restaurant"
    related_restaurant_paths = {
        "order": "restaurant",
        "product": "restaurant",
    }
    list_display = ("order", "product", "quantity", "price", "total_price", "created")
    list_filter = (("created", admin.DateFieldListFilter),)
    search_fields = ("product__name", "order__id")
    list_select_related = ("order", "product", "order__restaurant")
    readonly_fields = ("total_price",)
    autocomplete_fields = ("order", "product")
    csv_fields = ("order", "product", "quantity", "price", "total_price", "created")


# ---------------------------------------------------------------------------
# Finance
# ---------------------------------------------------------------------------

class DebtForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("order",)

    def clean(self):
        cleaned = super().clean()
        amount = cleaned.get("amount")
        paid = cleaned.get("paid_amount")

        if amount is not None and amount <= 0:
            self.add_error("amount", "Qarz summasi noldan katta bo'lishi kerak.")
        if paid is not None and paid < 0:
            self.add_error("paid_amount", "To'langan summa manfiy bo'lishi mumkin emas.")
        if amount is not None and paid is not None and paid > amount:
            self.add_error("paid_amount", "To'lov qarz summasidan oshib ketmasligi kerak.")
        return cleaned


@admin.register(Debt)
class DebtAdmin(BaseRestaurantAdmin):
    form = DebtForm
    list_display = (
        "full_name", "restaurant", "phone", "amount", "paid_amount",
        "remaining_amount", "due_date", "status", "is_notified",
    )
    list_filter = ("status", "is_notified", ("due_date", admin.DateFieldListFilter))
    search_fields = ("full_name", "phone", "jshshir", "restaurant__name")
    list_select_related = ("restaurant", "order")
    autocomplete_fields = ("order",)
    date_hierarchy = "due_date"
    csv_fields = (
        "restaurant", "full_name", "phone", "jshshir", "amount",
        "paid_amount", "due_date", "status", "is_notified",
    )

    @admin.display(description="Qolgan qarz")
    def remaining_amount(self, obj):
        remaining = (obj.amount or 0) - (obj.paid_amount or 0)
        return money(max(remaining, 0))

    def save_model(self, request, obj, form, change):
        obj.status = bool(obj.amount and obj.paid_amount >= obj.amount)
        super().save_model(request, obj, form, change)

    @admin.action(description="Tanlangan qarzlarni to'liq to'langan qilish")
    def mark_paid(self, request, queryset):
        count = 0
        with transaction.atomic():
            for debt in queryset.select_for_update():
                debt.paid_amount = debt.amount
                debt.status = True
                debt.save(update_fields=("paid_amount", "status", "updated_at"))
                count += 1
        self.message_user(request, f"{count} ta qarz to'langan deb belgilandi.", messages.SUCCESS)

    @admin.action(description="Tanlangan qarzlarni to'lanmagan holatiga qaytarish")
    def mark_unpaid(self, request, queryset):
        count = queryset.update(status=False)
        self.message_user(request, f"{count} ta qarz qaytarildi.", messages.SUCCESS)

    actions = ("export_csv", "mark_paid", "mark_unpaid")


class FlashSaleForm(forms.ModelForm):
    class Meta:
        model = FlashSale
        fields = "__all__"

    def clean(self):
        cleaned = super().clean()
        start = cleaned.get("start_time")
        end = cleaned.get("end_time")
        discount = cleaned.get("discount_percent")
        if start and end and end <= start:
            self.add_error("end_time", "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak.")
        if discount is not None and not (0 < discount <= 100):
            self.add_error("discount_percent", "Chegirma 1 dan 100 gacha bo'lishi kerak.")
        return cleaned


@admin.register(FlashSale)
class FlashSaleAdmin(BaseRestaurantAdmin):
    form = FlashSaleForm
    list_display = (
        "title", "restaurant", "discount_percent", "min_order_amount",
        "start_time", "end_time", "active", "created_by",
    )
    list_filter = ("active", ("start_time", admin.DateFieldListFilter))
    search_fields = ("title", "restaurant__name")
    list_select_related = ("restaurant", "created_by")
    date_hierarchy = "start_time"
    csv_fields = (
        "restaurant", "title", "discount_percent", "min_order_amount",
        "start_time", "end_time", "active",
    )


# ---------------------------------------------------------------------------
# Inventory and production
# ---------------------------------------------------------------------------

@admin.register(Ingredient)
class IngredientAdmin(BaseRestaurantAdmin):
    list_display = (
        "name", "restaurant", "stock_quantity", "unit",
        "cost_per_unit", "stock_state", "min_stock_alert",
    )
    list_filter = ("unit",)
    search_fields = ("name", "restaurant__name")
    list_select_related = ("restaurant",)
    csv_fields = (
        "name", "restaurant", "unit", "stock_quantity",
        "cost_per_unit", "min_stock_alert",
    )

    @admin.display(description="Ombor holati")
    def stock_state(self, obj):
        if obj.stock_quantity <= 0:
            return badge("Tugagan", "red")
        if obj.stock_quantity <= obj.min_stock_alert:
            return badge("Kam qoldiq", "orange")
        return badge("Yetarli", "green")


class RecipeItemForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("product", "ingredient")


@admin.register(RecipeItem)
class RecipeItemAdmin(BaseRestaurantAdmin):
    form = RecipeItemForm
    list_display = (
        "product", "ingredient", "restaurant",
        "quantity_required", "calculated_cost",
    )
    search_fields = ("product__name", "ingredient__name")
    list_select_related = ("restaurant", "product", "ingredient")
    autocomplete_fields = ("product", "ingredient")
    csv_fields = ("restaurant", "product", "ingredient", "quantity_required")


class ProductionBatchForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("product",)


@admin.register(ProductionBatch)
class ProductionBatchAdmin(BaseRestaurantAdmin):
    form = ProductionBatchForm
    list_display = (
        "product", "restaurant", "quantity_produced", "created_by", "created_at",
    )
    list_filter = (("created_at", admin.DateFieldListFilter),)
    search_fields = ("product__name", "notes")
    list_select_related = ("restaurant", "product", "created_by")
    autocomplete_fields = ("product",)
    date_hierarchy = "created_at"
    csv_fields = ("restaurant", "product", "quantity_produced", "notes", "created_at")


# ---------------------------------------------------------------------------
# Kitchen display system (KDS)
# ---------------------------------------------------------------------------

KITCHEN_STATUS_COLORS = {
    KitchenStatus.PENDING: "orange",
    KitchenStatus.ACCEPTED: "blue",
    KitchenStatus.PREPARING: "purple",
    KitchenStatus.READY: "green",
    KitchenStatus.SERVED: "gray",
    KitchenStatus.CANCELLED: "red",
}


def kitchen_status_badge(status):
    try:
        status_value = KitchenStatus(status)
        return badge(status_value.label, KITCHEN_STATUS_COLORS.get(status_value, "gray"))
    except (ValueError, TypeError):
        return badge(str(status), "gray")


class KitchenTicketForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("order",)


class KitchenTicketItemInline(admin.TabularInline):
    model = KitchenTicketItem
    extra = 0
    fields = ("order_item", "product", "quantity", "status", "accepted_by", "ready_at")
    readonly_fields = ("product", "ready_at")
    autocomplete_fields = ("order_item", "accepted_by")


@admin.register(KitchenTicket)
class KitchenTicketAdmin(BaseRestaurantAdmin):
    form = KitchenTicketForm
    list_display = ("id", "restaurant", "order", "created_by", "created_at")
    list_filter = (("created_at", admin.DateFieldListFilter),)
    search_fields = ("restaurant__name", "order__id", "order__table__name")
    list_select_related = ("restaurant", "order", "created_by")
    autocomplete_fields = ("order",)
    inlines = (KitchenTicketItemInline,)
    date_hierarchy = "created_at"
    csv_fields = ("restaurant", "order", "created_by", "created_at")


class KitchenTicketItemForm(forms.ModelForm):
    class Meta:
        model = KitchenTicketItem
        fields = "__all__"

    def clean(self):
        cleaned = super().clean()
        order_item = cleaned.get("order_item")
        ticket = cleaned.get("ticket") or getattr(self.instance, "ticket", None)

        if order_item and ticket and order_item.order_id != ticket.order_id:
            self.add_error("order_item", "Order item ushbu ticket buyurtmasiga tegishli emas.")

        if order_item:
            cleaned["product"] = order_item.product
            if not cleaned.get("quantity"):
                cleaned["quantity"] = order_item.quantity
        return cleaned


@admin.register(KitchenTicketItem)
class KitchenTicketItemAdmin(BaseRestaurantAdmin):
    form = KitchenTicketItemForm
    list_display = (
        "ticket", "product", "quantity", "status_badge",
        "accepted_by", "ready_at", "created_at",
    )
    list_filter = ("status", ("created_at", admin.DateFieldListFilter))
    search_fields = ("product__name", "ticket__order__table__name")
    list_select_related = ("restaurant", "ticket", "product", "accepted_by")
    autocomplete_fields = ("ticket", "order_item", "accepted_by")
    readonly_fields = ("ready_at",)
    csv_fields = (
        "restaurant", "ticket", "product", "quantity",
        "status", "accepted_by", "created_at", "ready_at",
    )

    def save_model(self, request, obj, form, change):
        if obj.status in (
            KitchenStatus.ACCEPTED,
            KitchenStatus.PREPARING,
            KitchenStatus.READY,
            KitchenStatus.SERVED,
        ) and not obj.accepted_by_id:
            obj.accepted_by = request.user

        if obj.status == KitchenStatus.READY and not obj.ready_at:
            obj.ready_at = timezone.now()
        elif obj.status != KitchenStatus.READY and not change:
            obj.ready_at = None

        super().save_model(request, obj, form, change)

    @admin.display(description="Holati")
    def status_badge(self, obj):
        return kitchen_status_badge(obj.status)


# ---------------------------------------------------------------------------
# Employees and schedules
# ---------------------------------------------------------------------------

@admin.register(Job)
class JobAdmin(BaseRestaurantAdmin):
    list_display = ("title", "restaurant", "min_salary", "max_salary", "created_at")
    list_filter = (("created_at", admin.DateFieldListFilter),)
    search_fields = ("title", "restaurant__name")
    list_select_related = ("restaurant",)
    csv_fields = ("restaurant", "title", "min_salary", "max_salary", "created_at")


class EmployeeForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("job",)


@admin.register(Employee)
class EmployeeAdmin(BaseRestaurantAdmin):
    form = EmployeeForm
    list_display = (
        "first_name", "last_name", "restaurant", "job",
        "phone", "status", "hire_date",
    )
    list_filter = ("status", ("hire_date", admin.DateFieldListFilter))
    search_fields = ("first_name", "last_name", "phone", "email", "card_number")
    list_select_related = ("restaurant", "job", "user")
    autocomplete_fields = ("job", "user")
    date_hierarchy = "hire_date"
    csv_fields = (
        "first_name", "last_name", "restaurant", "job",
        "phone", "status", "hire_date",
    )


class JobOfferForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("job",)


@admin.register(JobOffer)
class JobOfferAdmin(BaseRestaurantAdmin):
    form = JobOfferForm
    list_display = ("restaurant", "job", "user", "status", "created_by", "created_at")
    list_filter = ("status", ("created_at", admin.DateFieldListFilter))
    search_fields = ("restaurant__name", "job__title", "user__username")
    list_select_related = ("restaurant", "job", "user", "created_by")
    autocomplete_fields = ("job", "user")
    csv_fields = ("restaurant", "job", "user", "status", "created_at")


class WorkScheduleForm(RestaurantConsistencyForm):
    restaurant_related_fields = ("employee",)

    def clean(self):
        cleaned = super().clean()
        start = cleaned.get("start_time")
        end = cleaned.get("end_time")
        if start and end and end <= start:
            self.add_error("end_time", "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak.")
        return cleaned


@admin.register(WorkSchedule)
class WorkScheduleAdmin(BaseRestaurantAdmin):
    form = WorkScheduleForm
    list_display = (
        "employee", "restaurant", "date", "start_time", "end_time", "created_by",
    )
    list_filter = (("date", admin.DateFieldListFilter),)
    search_fields = ("employee__first_name", "employee__last_name", "restaurant__name")
    list_select_related = ("restaurant", "employee", "created_by")
    autocomplete_fields = ("employee",)
    date_hierarchy = "date"
    csv_fields = (
        "restaurant", "employee", "date", "start_time", "end_time", "created_by",
    )

    @admin.action(description="Tanlangan smenalarni 7 kundan keyinga nusxalash")
    def copy_next_week(self, request, queryset):
        created = 0
        with transaction.atomic():
            for schedule in queryset:
                _, was_created = WorkSchedule.objects.get_or_create(
                    restaurant_id=schedule.restaurant_id,
                    employee_id=schedule.employee_id,
                    date=schedule.date + timedelta(days=7),
                    start_time=schedule.start_time,
                    end_time=schedule.end_time,
                    defaults={
                        "note": getattr(schedule, "note", ""),
                        "created_by": request.user,
                    },
                )
                created += int(was_created)
        self.message_user(request, f"{created} ta smena nusxalandi.", messages.SUCCESS)

    actions = ("export_csv", "copy_next_week")


# ---------------------------------------------------------------------------
# User profile
# ---------------------------------------------------------------------------

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "phone", "telegram_is_connected", "telegram_notifications", "created")
    list_filter = ("telegram_is_connected", "telegram_notifications", "two_factor_enabled")
    search_fields = ("user__username", "user__first_name", "phone")
    readonly_fields = ("created", "updated")
    autocomplete_fields = ("user",)
    list_select_related = ("user",)

    # Do not expose bot tokens in list_display or search_fields.
    exclude = ("telegram_bot_token",)
