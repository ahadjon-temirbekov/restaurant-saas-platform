from django_filters import rest_framework as django_filters
from restaurant.models import Category

class CategoryFilter(django_filters.FilterSet):
    class Meta:
        model = Category
        fields = [
            'restaurant',
        ]