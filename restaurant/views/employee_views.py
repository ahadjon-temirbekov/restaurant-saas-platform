from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from restaurant.models import Employee
from restaurant.serializers import EmployeeSerializer
from rest_framework.parsers import JSONParser,MultiPartParser,FormParser
from restaurant.filters import EmployeeFilter
from django_filters import rest_framework as django_filters
from rest_framework import filters

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser,FormParser,JSONParser]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = EmployeeFilter
    search_fields = [
        "restaurant__name",
        "job__title",
        "first_name",
        "last_name",
        "year_of_birth",
        "phone",
        "email",
        "card_number",
        "description",
        "hire_date"
    ]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Employee.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Employee.objects.none()

        return Employee.objects.filter(restaurant__user=user)



