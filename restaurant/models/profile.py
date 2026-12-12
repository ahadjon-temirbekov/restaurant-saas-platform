from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.utils import timezone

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

    def clean(self):
        super().clean()
        errors = {}

        if self.user_id is None:
            errors["user"] = "User is required."

        if self.birth_date:
            if self.birth_date > timezone.localdate():
                errors["birth_date"] = "Birth date cannot be in the future."

        if self.phone:
            phone = self.phone.strip()

            if len(phone) > 20:
                errors["phone"] = "Phone number cannot exceed 20 characters."

        if self.telegram_notifications:
            if not self.telegram_is_connected:
                errors["telegram_notifications"] = (
                    "Telegram must be connected to enable notifications."
                )

        if self.telegram_is_connected:
            if not self.telegram_bot_token:
                errors["telegram_bot_token"] = (
                    "Telegram bot token is required when Telegram is connected."
                )

            if not self.telegram_chat_id:
                errors["telegram_chat_id"] = (
                    "Telegram chat ID is required when Telegram is connected."
                )

        if self.telegram_bot_token and len(self.telegram_bot_token) > 255:
            errors["telegram_bot_token"] = "Telegram bot token is too long."

        if self.telegram_chat_id and len(self.telegram_chat_id) > 100:
            errors["telegram_chat_id"] = "Telegram chat ID is too long."

        if errors:
            raise ValidationError(errors)

    def save(self,*args,**kwargs):
        self.full_clean()
        super().save(*args,**kwargs)
