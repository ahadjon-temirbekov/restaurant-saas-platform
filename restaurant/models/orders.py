from decimal import Decimal
from django.utils import timezone

from django.db import models
from .core import Restaurant, Table
from .catalog import Product
from .finance import FlashSale
from django.contrib.auth.models import User

class Order(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='orders')
    table = models.ForeignKey(Table,on_delete=models.CASCADE,related_name='orders')
    complete = models.BooleanField(default=False)
    total_price = models.IntegerField(default=0)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")
    discount_amount = models.PositiveBigIntegerField(default=0)
    final_price = models.PositiveBigIntegerField(default=0)
    flash_sale_title = models.CharField(max_length=255, blank=True, default="")
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.restaurant.name


    class Meta:
        ordering = ["-created"]
        constraints = [
            models.UniqueConstraint(
                fields=["restaurant", "table"],
                condition=models.Q(complete=False),
                name="unique_open_order_per_table"
            )
        ]


class OrderItem(models.Model):
    order = models.ForeignKey(Order,on_delete=models.CASCADE,related_name='items')
    product = models.ForeignKey(Product,on_delete=models.CASCADE,related_name='items')
    quantity = models.IntegerField()
    price = models.IntegerField()
    total_price = models.IntegerField(default=0)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.total_price = self.quantity * self.price
        super().save(*args, **kwargs)

    def __str__(self):
        return self.product.name

    class Meta:
        ordering = ["-created"]
        constraints = [
            models.UniqueConstraint(
                fields=["order", "product"],
                name="unique_order_product"
            )
        ]
