from django_filters import rest_framework as django_filters
from restaurant.models import Ingredient

class IngredientFilter(django_filters.FilterSet):
    min_stock_quantity = django_filters.NumberFilter(field_name='stock_quantity',lookup_expr='gte')
    max_stock_quantity = django_filters.NumberFilter(field_name='stock_quantity',lookup_expr='lte')

    min_cost_per_unit = django_filters.NumberFilter(field_name='cost_per_unit',lookup_expr='gte')
    max_cost_per_unit = django_filters.NumberFilter(field_name='cost_per_unit',lookup_expr='lte')
    class Meta:
        model = Ingredient
        fields = [
            "restaurant",
            "unit",
            "min_stock_quantity",
            "max_stock_quantity",
            "min_cost_per_unit",
            "max_cost_per_unit",
        ]