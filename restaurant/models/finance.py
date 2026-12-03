from django.db import models

from .core import Restaurant
from django.utils import timezone
from django.contrib.auth.models import  User
from django.core.validators import MinValueValidator, MaxValueValidator

from django.core.exceptions import ValidationError

class Debt(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='debts')
    order = models.ForeignKey("restaurant.Order",on_delete=models.CASCADE,related_name='debts')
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

        if self.restaurant_id is None or self.order is None or self.amount is None or self.paid_amount is None:
            raise ValidationError("order and restaurant_id are required")

        if self.restaurant_id != self.order.restaurant_id:
            raise ValidationError("restaurant_id and order are not belong to same restaurant")

        if self.amount > 0:
            raise ValidationError("The quantity cannot be zero; it must be greater than zero.")

        if not (self.paid_amount < self.amount):
            raise ValidationError("The amount cannot be less than the amount of the paid order.")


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
    discount_percent = models.PositiveSmallIntegerField(validators=[MinValueValidator(0), MaxValueValidator(100)])
    min_order_amount = models.DecimalField(max_digits=12,decimal_places=2,validators=[MinValueValidator(0)])
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True,null=True)
    active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")

    def is_active(self):
        now = timezone.now()

        if self.start_time and self.end_time and self.active:
            return self.start_time <= now < self.end_time

        return False

    class Meta:
        ordering = ["-created_at"]
        unique_together = ["restaurant", "start_time", "end_time"]

