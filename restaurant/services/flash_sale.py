
from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone
from django.db import transaction

from restaurant.models import Order, FlashSale, Profile


def calculate_flash_sale(order):
    restaurant = order.restaurant
    order_time = order.created or timezone.now()

    sales = FlashSale.objects.filter(
        restaurant=restaurant,
        active=True,
        start_time__lte=order_time,
        end_time__gte=order_time,
    ).order_by("-discount_percent")

    valid_sales = []

    for sale in sales:
        if Decimal(str(order.total_price)) >= sale.min_order_amount:
            valid_sales.append(sale)

    return valid_sales


def flash_sale_title(sales):
    if not sales:
        return ""

    return " + ".join(sale.title for sale in sales)


def order_update(order, discount_amount, final_price, flash_sale_title):
    order.discount_amount = discount_amount
    order.final_price = final_price
    order.flash_sale_title = flash_sale_title

    order.save()

    return order


def discount_calculation(order, total_percent):
    total_percent = min(total_percent, 100)

    discount = order.total_price * total_percent // 100
    final_price = order.total_price - discount

    return {
        "final_price": final_price,
        "discount_amount": discount,
    }


@transaction.atomic
def apply_flash_sale(order):
    sales = calculate_flash_sale(order)

    if not sales:
        return order_update(
            order=order,
            discount_amount=0,
            final_price=order.total_price,
            flash_sale_title=""
        )

    # Profile mavjud bo'lmasa, combine_flash_sales = False
    profile = getattr(order.restaurant.user, "profile", None)

    combine_sales = (
        profile.combine_flash_sales if profile else False
    )

    discount_percents = [sale.discount_percent for sale in sales]

    if combine_sales:
        total_percent = sum(discount_percents)
        selected_sales = sales
    else:
        selected_sales = sales[:1]
        total_percent = selected_sales[0].discount_percent

    ans = discount_calculation(order, total_percent)

    return order_update(
        order=order,
        discount_amount=ans["discount_amount"],
        final_price=ans["final_price"],
        flash_sale_title=flash_sale_title(selected_sales)
    )

def recalculate_order(order):
    order_items_total_price = order.items.aggregate(
        total_price = Sum("total_price"),
    )["total_price"] or 0
    order.total_price = order_items_total_price
    order.save(update_fields=["total_price"])
    return apply_flash_sale(order)

