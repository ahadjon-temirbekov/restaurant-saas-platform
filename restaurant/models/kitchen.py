from restaurant.models import Product, Restaurant, Order, OrderItem
from django.db import models
from django.contrib.auth.models import User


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
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name="created_kitchen_tickets")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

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
