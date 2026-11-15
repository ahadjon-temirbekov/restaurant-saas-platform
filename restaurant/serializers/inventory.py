from rest_framework import serializers
from restaurant.models import Ingredient,RecipeItem

class IngredientSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    unit_display = serializers.CharField(source='get_unit_display', read_only=True)  # QO'SHILDI
    is_low_stock = serializers.SerializerMethodField(read_only=True)                # QO'SHILDI

    class Meta:
        model = Ingredient
        fields = [
            'id', 'restaurant', 'restaurant_name', 'name', 'unit', 'unit_display',
            'stock_quantity', 'min_stock_alert', 'cost_per_unit',
            'notes', 'is_low_stock', 'created_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_by', 'created_at', 'updated_at']

    def get_is_low_stock(self, obj) -> bool:
        return obj.stock_quantity <= obj.min_stock_alert


class RecipeItemSerializer(serializers.ModelSerializer):
    ingredient_name = serializers.CharField(source='ingredient.name', read_only=True)
    ingredient_unit = serializers.CharField(source='ingredient.unit', read_only=True)
    calculated_cost = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    class Meta:
        model = RecipeItem
        fields = [
            'id', 'restaurant','restaurant_name', 'product','product_name', 'ingredient', 'ingredient_name',
            'ingredient_unit', 'quantity_required', 'calculated_cost',
            'notes', 'created_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_by', 'created_at', 'updated_at', 'calculated_cost']

    def validate(self, attrs):
        restaurant = attrs.get(
            'restaurant',
            self.instance.restaurant if self.instance else None
        )
        product = attrs.get(
            'product',
            self.instance.product if self.instance else None
        )
        ingredient = attrs.get(
            'ingredient',
            self.instance.ingredient if self.instance else None
        )

        if product and product.restaurant != restaurant:
            raise serializers.ValidationError({
                "product": "Tanlangan mahsulot ushbu restoranga tegishli emas."
            })

        if ingredient and ingredient.restaurant != restaurant:
            raise serializers.ValidationError({
                "ingredient": "Tanlangan ingredient ushbu restoranga tegishli emas."
            })

        if restaurant and product and ingredient:
            duplicate = RecipeItem.objects.filter(
                restaurant=restaurant,
                product=product,
                ingredient=ingredient
            )

            if self.instance:
                duplicate = duplicate.exclude(pk=self.instance.pk)

            if duplicate.exists():
                raise serializers.ValidationError({
                    "ingredient": "Bu ingredient ushbu taom retseptiga avval qo'shilgan."
                })

        return attrs
