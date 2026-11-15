from django_filters import rest_framework as django_filters
from restaurant.models import Employee

class EmployeeFilter(django_filters.FilterSet):
    class Meta:
        model = Employee
        fields = [
            "restaurant",
            "job",
            "year_of_birth",
            "status",
            "hire_date",
        ]