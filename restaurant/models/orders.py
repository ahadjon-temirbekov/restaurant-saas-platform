from django.db import models
from .core import Restaurant, Table
from .catalog import Product
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError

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

    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None:
            errors["restaurant"] = "Restaurant is required."

        if self.table_id is None:
            errors["table"] = "Table is required."

        if self.table_id and self.restaurant_id:
            if self.table.restaurant_id != self.restaurant_id:
                errors["restaurant"] = "The restaurant does not match."

        if self.created_by_id is None:
            errors["created_by_id"] = "Created by is required."

        if self.created_by_id and self.restaurant_id:
            if not (self.created_by_id == self.restaurant.user_id) and not self.restaurant.employees.filter(
                    user=self.created_by, status=True).exists():
                errors["created_by"] = "You do not have permission to perform this action."

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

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

    def clean(self):
        super().clean()
        errors = {}

        if self.order_id is None:
            errors["order"] = "Order is required."

        if self.product_id is None:
            errors["product"] = "Product is required."

        if self.order_id and self.product_id:
            if self.order.restaurant_id != self.product.restaurant_id:
                errors["product"] = "The product must belong to the same restaurant as the order."

        if self.quantity is None:
            errors["quantity"] = "Quantity is required."

        if self.quantity is not None and self.quantity <= 0:
            errors["quantity"] = "The quantity must be greater than 0."

        if self.price is None:
            errors["price"] = "Price is required."

        if self.price is not None and self.price < 0:
            errors["price"] = "The price cannot be negative."

        if self.created_by_id is None:
            errors["created_by"] = "Created by is required."

        if self.created_by_id and self.order_id and self.product_id:
            if self.order.restaurant_id == self.product.restaurant_id:
                if not (self.created_by_id == self.order.restaurant.user_id) and not self.order.restaurant.employees.filter(
                        user=self.created_by, status=True).exists():
                    errors["created_by"] = "You do not have permission to perform this action."

        if errors:
            raise ValidationError(errors)



    def save(self, *args, **kwargs):
        self.full_clean()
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
