from django.db import models
from .core import Restaurant
from django.utils import timezone
from django.contrib.auth.models import  User
from django.core.validators import MinValueValidator, MaxValueValidator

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

