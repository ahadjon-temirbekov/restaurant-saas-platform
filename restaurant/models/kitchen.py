from restaurant.models import Product, Restaurant, Order, OrderItem
from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from decimal import Decimal
from django.utils import timezone

class KitchenStatus(models.TextChoices):
    PENDING = "pending", "Kutilmoqda"
    ACCEPTED = "accepted", "Qabul qilindi"
    PREPARING = "preparing", "Tayyorlanmoqda"
    READY = "ready", "Tayyor"
    SERVED = "served", "Yetkazildi"
    CANCELLED = "cancelled", "Bekor qilindi"


class KitchenTicket(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='kitchen_tickets')
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='kitchen_tickets')
    created_by = models.ForeignKey(User,on_delete=models.PROTECT,related_name="created_kitchen_tickets")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None:
            errors["restaurant_id"] = "restaurantni kiritish kere"

        if self.order_id is None:
            errors["order_id"] = "orderni kiritish kere"

        if self.restaurant_id and self.order_id:
            if self.restaurant_id != self.order.restaurant_id:
                errors["restaurant"] = "orderni restauranti bilan tanlangan restaurant bir xil emas"

        if self.created_by is None:
            errors["created_by"] = "created_byni kiritish kere"

        if self.created_by and self.restaurant:

            if not (self.created_by_id == self.restaurant.user_id ) and not self.restaurant.employees.filter(user=self.created_by,status=True).exists():
                errors["created_by"] = "sizga mumkin emas"


        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Kitchen ticket #{self.id}"


class KitchenTicketItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='kitchen_ticket_items')
    ticket = models.ForeignKey(KitchenTicket, on_delete=models.CASCADE, related_name='kitchen_ticket_items')
    order_item = models.ForeignKey(OrderItem, on_delete=models.PROTECT, related_name="kitchen_items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='kitchen_ticket_items')
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=KitchenStatus.choices, default=KitchenStatus.PENDING)
    accepted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name="accepted_kitchen_items")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    ready_at = models.DateTimeField(null=True, blank=True)

    def is_transition_allowed(self,new_status):
        allowed_transitions = {
            KitchenStatus.PENDING: [KitchenStatus.ACCEPTED,KitchenStatus.CANCELLED],
            KitchenStatus.ACCEPTED: [KitchenStatus.PREPARING,KitchenStatus.CANCELLED],
            KitchenStatus.PREPARING: [KitchenStatus.READY,KitchenStatus.CANCELLED],
            KitchenStatus.READY: [KitchenStatus.SERVED,KitchenStatus.CANCELLED],
        }
        return new_status in allowed_transitions.get(self.status,[])

    def set_status(self, new_status, user):
        if new_status not in KitchenStatus.values:
            raise ValidationError("Noto'g'ri status.")

        if not self.is_transition_allowed(new_status):
            raise ValidationError("Bu statusga o'tish mumkin emas.")

        self.status = new_status

        if new_status == KitchenStatus.ACCEPTED:
            self.accepted_by = user

        if new_status == KitchenStatus.READY:
            self.ready_at = timezone.now()

        self.save()


    class Meta:
        ordering = ["-created_at"]


    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None:
            errors["restaurant"] = "Restaurantni kiritish kerak."

        if self.ticket_id is None:
            errors["ticket"] = "Ticketni kiritish kerak."

        if self.order_item_id is None:
            errors["order_item"] = "Order itemni kiritish kerak."

        if self.product_id is None:
            errors["product"] = "Productni kiritish kerak."

        if self.ticket and self.ticket.is_active == False:
            errors["ticket"] = "Order yoqilgan"

        if (
            self.restaurant_id
            and self.ticket_id
            and self.order_item_id
            and self.product_id
        ):
            if not (
                self.restaurant_id
                == self.ticket.restaurant_id
                == self.order_item.order.restaurant_id
                == self.product.restaurant_id
            ):
                errors["restaurant"] = (
                    "Restaurantlar bir-biriga mos emas."
                )

        if self.ticket_id and self.order_item_id:
            if self.ticket.order_id != self.order_item.order_id:
                errors["order_item"] = (
                    "OrderItem ushbu ticketning orderiga tegishli emas."
                )

        if self.order_item_id and self.product_id:
            if self.order_item.product_id != self.product_id:
                errors["product"] = (
                    "Product order itemdagi product bilan mos emas."
                )

        if self.quantity is None:
            errors["quantity"] = "Quantityni kiritish kerak."

        elif self.quantity <= Decimal("0"):
            errors["quantity"] = "Quantity 0 dan katta bo'lishi kerak."

        if self.status not in KitchenStatus.values:
            errors["status"] = "Noto'g'ri status."

        accepted_statuses = [
            KitchenStatus.ACCEPTED,
            KitchenStatus.PREPARING,
            KitchenStatus.READY,
            KitchenStatus.SERVED,
        ]

        if self.status in accepted_statuses and self.accepted_by_id is None:
            errors["accepted_by"] = (
                "Bu status uchun accepted_by kiritilishi kerak."
            )

        if self.accepted_by_id and self.restaurant_id:
            is_owner = self.accepted_by_id == self.restaurant.user_id
            is_active_employee = self.restaurant.employees.filter(
                user_id=self.accepted_by_id,
                status=True
            ).exists()

            if not (is_owner or is_active_employee):
                errors["accepted_by"] = (
                    "Bu foydalanuvchi ushbu restaurantda ishlamaydi."
                )

        # 8. READY status uchun ready_at tekshiruvi
        if self.status == KitchenStatus.READY and self.ready_at is None:
            errors["ready_at"] = (
                "READY statusida ready_at bo'lishi kerak."
            )

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)
