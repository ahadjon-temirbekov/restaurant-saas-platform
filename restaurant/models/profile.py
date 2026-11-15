from django.db import models
from django.contrib.auth.models import User

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE,related_name="profile")
    photo = models.ImageField(upload_to="profile_photos/",null=True,blank=True)
    phone = models.CharField(max_length=20,null=True,blank=True,default="")
    birth_date = models.DateField(null=True,blank=True)
    combine_flash_sales = models.BooleanField(default=False)
    telegram_notifications = models.BooleanField(default=False)
    telegram_bot_token = models.CharField(max_length=255, blank=True, default="")
    telegram_chat_id = models.CharField(max_length=100,blank=True, default="")
    telegram_is_connected = models.BooleanField(default=False)
    two_factor_enabled = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.user.first_name or self.user.username

