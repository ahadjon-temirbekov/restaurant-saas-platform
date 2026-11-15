from restaurant.models import RecipeItem
from django_filters import rest_framework as django_filters

class RecipeItemFilter(django_filters.FilterSet):
    min_quantity_required = django_filters.NumberFilter(field_name="quantity_required",lookup_expr="gte")
    max_quantity_required = django_filters.NumberFilter(field_name="quantity_required",lookup_expr="lte")
    class Meta:
        model = RecipeItem
        fields = [
            "restaurant",
            "min_quantity_required",
            "max_quantity_required",
        ]