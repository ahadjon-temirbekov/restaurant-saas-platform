from django.db import models

from .core import Restaurant
from django.utils import timezone
from django.contrib.auth.models import  User
from django.core.validators import MinValueValidator, MaxValueValidator

from django.core.exceptions import ValidationError

class Debt(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='debts')
    order = models.ForeignKey("restaurant.Order",on_delete=models.PROTECT,related_name='debts')
    full_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=200)
    jshshir = models.CharField(max_length=20, null=True, blank=True)
    photo = models.ImageField(upload_to='debts',null=True, blank=True)
    amount = models.IntegerField()
    paid_amount = models.IntegerField()
    description = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    due_date = models.DateTimeField()
    status = models.BooleanField(default=False)
    is_notified = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")

    def clean(self):
        super().clean()
        errors = {}
        if not self.restaurant_id or not self.order_id:
            raise ValidationError("Restoran va buyurtma tanlanishi shart.")

        if self.restaurant_id != self.order.restaurant_id:
            errors["order"] = "Tanlangan buyurtma ushbu restoranga tegishli emas."

        if self.amount is not None and self.amount <= 0:
            errors["amount"] = "Qarz summasi 0 dan katta bo'lishi shart."

        if self.paid_amount is not None:
            if self.paid_amount < 0:
                errors["paid_amount"] = "To'langan summa manfiy bo'lishi mumkin emas."

            elif self.amount is not None and self.paid_amount > self.amount:
                errors["paid_amount"] = "To'langan summa umumiy qarzdan katta bo'lishi mumkin emas."

        if errors:
            raise ValidationError(errors)



    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)




    def __str__(self):
        return self.full_name


    class Meta:
        ordering = ["-created_at"]


class FlashSale(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='flash_sales')
    title = models.CharField(max_length=150)
    discount_percent = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(100)])
    min_order_amount = models.DecimalField(max_digits=12,decimal_places=2,validators=[MinValueValidator(0)])
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True,null=True)
    active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")

    def clean(self):
        super().clean()

        if self.start_time is None:
            raise ValidationError("Start time cannot be null.")

        if self.end_time is None:
            raise ValidationError("End time cannot be null.")

        if self.start_time >= self.end_time:
            raise ValidationError("Start time must be earlier than end time.")

    def save(self,*args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def is_active(self):
        now = timezone.now()

        if self.start_time and self.end_time and self.active:
            return self.start_time <= now < self.end_time

        return False

    class Meta:
        ordering = ["-created_at"]
        unique_together = ["restaurant", "start_time", "end_time"]

