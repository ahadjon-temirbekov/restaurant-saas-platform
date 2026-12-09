from decimal import Decimal

from restaurant.models import Restaurant,Product
from django.contrib.auth.models import User
from django.db import models
from django.core.exceptions import ValidationError

class Ingredient(models.Model):
    class UnitChoices(models.TextChoices):
        KG = 'kg', 'Kilogramm'
        GRAM = 'g', 'Gramm'
        LITER = 'l', 'Litr'
        ML = 'ml', 'Millilitr'
        PCS = 'pcs', 'Dona'

    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='ingredients',help_text="Qaysi restoranga tegishliligi")
    name = models.CharField(max_length=250,db_index=True,help_text="Masalliq nomi (masalan: Mol go'shti)")
    unit = models.CharField(max_length=10,choices=UnitChoices.choices,help_text="O'lchov birligi")
    stock_quantity = models.DecimalField(max_digits=12,decimal_places=3,default=Decimal("0.000"),help_text="Ombordagi hozirgi real qoldiq")
    min_stock_alert = models.DecimalField(max_digits=12,decimal_places=3,default=Decimal('5.000'),help_text="Qoldiq shundan kamaysa, ogohlantirish berish uchun chegara")
    cost_per_unit = models.DecimalField(max_digits=12,decimal_places=2,help_text="1 birlik (kg/l/dona) uchun xarid narxi (so'mda)")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, help_text="Kiritgan oshpaz yoki menejer")
    notes = models.TextField(blank=True, null=True, help_text="Izoh",default="")
    created_at = models.DateTimeField(auto_now_add=True,null=True)
    updated_at = models.DateTimeField(auto_now=True,null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields= ["restaurant", "name"],
                name="unique_ingredient_per_restaurant",
            )
        ]
        verbose_name = "Ingredient (Ombor)"
        verbose_name_plural = "Ingredient (Ombor)"

    def clean(self):
        super().clean()
        errors = {}

        if not self.name or not self.name.strip():
            errors["name"] = "Ingredient nomi bo'sh bo'lishi mumkin emas."
        else:
            self.name = self.name.strip()

            if self.restaurant_id and (
                    Ingredient.objects.filter(
                        restaurant_id=self.restaurant_id,
                        name__iexact=self.name,
                    )
                            .exclude(pk=self.pk)
                            .exists()
            ):
                errors["name"] = "Bu ingredient ushbu restoranda mavjud."

        if self.stock_quantity is not None and self.stock_quantity < 0:
            errors["stock_quantity"] = "Ombordagi miqdor manfiy bo'lishi mumkin emas."

        if self.min_stock_alert is not None and self.min_stock_alert < 0:
            errors["min_stock_alert"] = "Minimal qoldiq manfiy bo'lishi mumkin emas."

        if self.cost_per_unit is not None and self.cost_per_unit < 0:
            errors["cost_per_unit"] = "Birlik narxi manfiy bo'lishi mumkin emas."

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)


    def __str__(self):
        return f"{self.name} — {self.stock_quantity} {self.get_unit_display()}"


class RecipeItem(models.Model):
    restaurant = models.ForeignKey(
        Restaurant,
        on_delete=models.CASCADE,
        related_name='recipe_items'
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='recipe_items',
        help_text="Qaysi tayyor taomga tegishliligi"
    )
    ingredient = models.ForeignKey(
        Ingredient,
        on_delete=models.PROTECT,
        related_name='recipe_items',
        help_text="Ishlatiladigan masalliq (Ingredient)"
    )
    quantity_required = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        help_text="Taom tayyorlash uchun kerak bo'ladigan masalliq miqdori"
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="Kiritgan oshpaz yoki menejer"
    )
    notes = models.TextField(blank=True, null=True, default="", help_text="Izoh")
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    updated_at = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['restaurant', 'product', 'ingredient'],
                name="unique_recipe_item_per_restaurant"
            ),
            models.CheckConstraint(
                condition=models.Q(quantity_required__gt=0),
                name="recipe_item_quantity_must_be_positive"
            )
        ]
        verbose_name = 'Texnologik karta elementi'
        verbose_name_plural = 'Texnologik kartalar'

    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None:
            errors["restaurant"] = "Restaurant tanlanishi shart."

        if self.product_id is None:
            errors["product"] = "Product tanlanishi shart."

        if self.ingredient_id is None:
            errors["ingredient"] = "Ingredient tanlanishi shart."

        if self.restaurant_id and self.product_id and self.ingredient_id:
            if not (
                self.restaurant_id == self.product.restaurant_id == self.ingredient.restaurant_id
            ):
                errors["non_field_errors"] = (
                    "Product va Ingredient bir xil restoranga tegishli bo'lishi kerak."
                )

        if self.quantity_required is None:
            errors["quantity_required"] = "Kerakli miqdor kiritilishi shart."
        elif self.quantity_required <= 0:
            errors["quantity_required"] = "Kerakli miqdor 0 dan katta bo'lishi kerak."

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return (
            f"{self.product.name} -> {self.ingredient.name}: "
            f"{self.quantity_required} {self.ingredient.unit}"
        )

    @property
    def calculated_cost(self) -> Decimal:
        if not self.ingredient_id or self.quantity_required is None:
            return Decimal("0.00")

        return self.quantity_required * self.ingredient.cost_per_unit

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

