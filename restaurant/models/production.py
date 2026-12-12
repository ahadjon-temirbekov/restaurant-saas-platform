from django.contrib.auth.models import User
from django.db import models
from django.core.exceptions import ValidationError
from restaurant.models import Restaurant,Product
from decimal import Decimal

class ProductionBatch(models.Model):
    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.CASCADE,
        related_name='production_batches',
        help_text="Qaysi restoranda tayyorlandi"
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='production_batches',
        help_text="Qaysi taom tayyorlandi"
    )
    quantity_produced = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        help_text="Qancha miqdorda tayyorlandi"
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    notes = models.TextField(blank=True, null=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    updated_at = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        verbose_name = "Ishlab chiqarish (Qozon)"
        verbose_name_plural = "Ishlab chiqarishlar"

    def __str__(self):
        date_str = (
            self.created_at.strftime('%Y-%m-%d %H:%M')
            if self.created_at else "Yangi"
        )
        return f"{self.product.name} - {self.quantity_produced} ta/kg ({date_str})"

    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None:
            errors["restaurant"] = "Restaurant is required."

        if self.product_id is None:
            errors["product"] = "Product is required."

        if self.restaurant_id and self.product_id:
            if self.product.restaurant_id != self.restaurant_id:
                errors["product"] = "The selected product does not belong to this restaurant."

        if self.quantity_produced is None:
            errors["quantity_produced"] = "Quantity produced is required."

        elif self.quantity_produced <= Decimal("0"):
            errors["quantity_produced"] = "Quantity produced must be greater than 0."

        if self.created_by_id is None:
            errors["created_by"] = "Created by is required."

        if self.created_by_id and self.restaurant_id:
            if self.created_by_id != self.restaurant.user_id:
                if not self.restaurant.employees.filter(
                        user_id=self.created_by_id,
                        status=True
                ).exists():
                    errors["created_by"] = (
                        "The selected employee does not belong to this restaurant."
                    )

        if errors:
            raise ValidationError(errors)


    def save(self,*args,**kwargs):
        self.full_clean()
        super().save(*args,**kwargs)
