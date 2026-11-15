from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from restaurant.models import Ingredient
from restaurant.serializers import IngredientSerializer
from restaurant.filters import IngredientFilter
from rest_framework import filters
from django_filters import rest_framework as django_filters

class IngredientViewSet(viewsets.ModelViewSet):
    queryset = Ingredient.objects.all()
    serializer_class = IngredientSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = (django_filters.DjangoFilterBackend, filters.SearchFilter)
    search_fields = ["name","notes"]
    filterset_class = IngredientFilter

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Ingredient.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Ingredient.objects.none()

        qs = Ingredient.objects.filter(restaurant__user=user)

        restaurant_id = self.request.query_params.get("restaurant")
        if restaurant_id:
            qs = qs.filter(restaurant_id=restaurant_id)

        return qs.order_by("-id")


    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)