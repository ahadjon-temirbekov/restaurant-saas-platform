from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models
from restaurant.models import Restaurant

class Category(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='categories')
    name = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Product(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='products')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL,null=True, related_name='products')
    image = models.ImageField(upload_to='products',null=True, blank=True)
    name = models.CharField(max_length=200)
    description = models.TextField()
    price = models.IntegerField()
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        super().clean()
        errors = {}

        if self.restaurant_id is None :
            errors["restaurant"] = "Restaurant is required."

        if self.price is not None and self.price <= 0:
            errors["price"]  = "Price must be greater than 0."

        if (
            self.category_id is not None
            and self.restaurant_id is not None
            and self.category.restaurant_id != self.restaurant_id
        ):
            errors["category"] = "Category must belong to the selected restaurant."

        if errors:
            raise ValidationError(errors)



    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["-created_at"]
