from django.db import transaction
from rest_framework import serializers
from restaurant.models import ProductionBatch,RecipeItem,Ingredient
from decimal import Decimal, ROUND_UP

class ProductionBatchSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(
        source='restaurant.name',
        read_only=True
    )
    product_name = serializers.CharField(
        source='product.name',
        read_only=True
    )

    class Meta:
        model = ProductionBatch
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'product',
            'product_name',
            'quantity_produced',
            'notes',
            'created_by',
            'created_at',
            'updated_at'
        ]
        read_only_fields = [
            'created_by',
            'created_at',
            'updated_at'
        ]

    def validate(self, attrs):
        restaurant = attrs.get(
            'restaurant',
            self.instance.restaurant if self.instance else None
        )
        product = attrs.get(
            'product',
            self.instance.product if self.instance else None
        )

        if product and restaurant and product.restaurant != restaurant:
            raise serializers.ValidationError({
                "product": "Tanlangan mahsulot ushbu restoranga tegishli emas."
            })

        return attrs

    def create(self, validated_data):
        with transaction.atomic():

            restaurant = validated_data['restaurant']
            product = validated_data['product']
            quantity = validated_data['quantity_produced']

            # 1. Retseptni tekshirish
            recipe_items = list(
                RecipeItem.objects
                .filter(
                    restaurant=restaurant,
                    product=product
                )
                .select_related('ingredient')
                .order_by('ingredient_id')
            )

            if not recipe_items:
                raise serializers.ValidationError({
                    "product": (
                        f"'{product.name}' uchun texnologik karta "
                        "kiritilmagan! Ishlab chiqarish amalga oshirilmadi."
                    )
                })

            # 2. Ingredientlarni lock qilish
            ingredient_ids = [
                item.ingredient_id for item in recipe_items
            ]

            locked_ingredients = {
                ingredient.id: ingredient
                for ingredient in Ingredient.objects
                .select_for_update()
                .filter(id__in=ingredient_ids)
                .order_by('id')
            }

            # 3. Barcha ingredientlar yetarliligini tekshirish
            deductions = []

            for recipe in recipe_items:
                ingredient = locked_ingredients.get(
                    recipe.ingredient_id
                )

                if not ingredient:
                    raise serializers.ValidationError({
                        "ingredient": "Ingredient omborda topilmadi."
                    })

                if ingredient.restaurant_id != restaurant.id:
                    raise serializers.ValidationError({
                        "ingredient": (
                            f"'{ingredient.name}' ushbu restoranga tegishli emas!"
                        )
                    })

                total_required = (
                        recipe.quantity_required * quantity
                ).quantize(Decimal("0.001"), rounding=ROUND_UP)

                if ingredient.stock_quantity < total_required:
                    raise serializers.ValidationError({
                        "stock": (
                            f"Omborda '{ingredient.name}' yetarli emas! "
                            f"Kerak: {total_required} "
                            f"{ingredient.get_unit_display()}, "
                            f"Mavjud: {ingredient.stock_quantity} "
                            f"{ingredient.get_unit_display()}."
                        )
                    })

                deductions.append((ingredient, total_required))

            for ingredient, amount in deductions:
                ingredient.stock_quantity -= amount
                ingredient.save()

            production_batch = ProductionBatch.objects.create(
                **validated_data
            )

            return production_batch
