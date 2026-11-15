from rest_framework import serializers
from restaurant.models import Debt

class DebtSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = Debt
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'order',
            'full_name',
            'phone',
            'jshshir',
            'photo',
            'amount',
            'paid_amount',
            'description',
            'created_at',
            'updated_at',
            'due_date',
            'status',
            'is_notified'
        ]


class PayDebtSerializer(serializers.ModelSerializer):
    class Meta:
        model = Debt
        fields = ['id']
