from django.contrib.auth.models import User
from django.db import models
from django.core.exceptions import ValidationError
from restaurant.models import Restaurant,Product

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

        if self.product and self.product.restaurant != self.restaurant:
            raise ValidationError({
                "product": "Tanlangan taom ushbu restoranga tegishli emas."
            })
