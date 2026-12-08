from restaurant.models import Product, Restaurant, Order, OrderItem
from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError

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
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_kitchen_tickets"
    )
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

            if not (self.created_by == self.restaurant.user ) and not self.restaurant.employees.filter(user=self.created_by,status=True).exists():
                errors["created_by"] = "sizga mumkin emas"


        if errors:
            raise ValidationError(errors)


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

    class Meta:
        ordering = ["created_at"]
