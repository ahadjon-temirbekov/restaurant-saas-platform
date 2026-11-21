from djoser.serializers import UserSerializer
from rest_framework import serializers

class CustomUserSerializer(UserSerializer):
    first_name = serializers.CharField()
    last_name = serializers.CharField()

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ('first_name', 'last_name')