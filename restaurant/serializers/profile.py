
from rest_framework import serializers
from restaurant.models import Profile


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            "id",
            "user",
            "photo",
            "phone",
            "birth_date",
            "combine_flash_sales",
            "telegram_notifications",
            "telegram_bot_token",
            "telegram_chat_id",
            "telegram_is_connected",
            "two_factor_enabled",
            "created",
            "updated",
        ]
        read_only_fields = [
            "id",
            "user",
            "telegram_is_connected",
            "two_factor_enabled",
            "created",
            "updated",
        ]
        extra_kwargs = {
            "telegram_bot_token": {
                "write_only": True,
                "required": False,
            },
        }
