from django.db import transaction
from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from restaurant.models import RecipeItem
from restaurant.serializers import RecipeItemSerializer
from restaurant.filters import RecipeItemFilter
from rest_framework import filters
from django_filters import rest_framework as django_filters

class RecipeItemViewSet(viewsets.ModelViewSet):
    queryset = RecipeItem.objects.all()
    serializer_class = RecipeItemSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = RecipeItemFilter
    search_fields = ["restaurant__name","product__name","ingredient__name","notes"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return RecipeItem.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return RecipeItem.objects.none()

        return RecipeItem.objects.filter(restaurant__user=user)


    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


    @action(detail=False, methods=['post'], url_path='bulk-create')
    def bulk_create(self, request):
        items = request.data.get('items', [])

        if not isinstance(items, list) or not items:
            return Response(
                {"error": "Kamida bitta ingredient yuborilishi kerak."},
                status=status.HTTP_400_BAD_REQUEST
            )

        keys = set()

        # Bitta so'rov ichida takroriy ingredientlarni tekshirish
        for item in items:
            key = (
                item.get('restaurant'),
                item.get('product'),
                item.get('ingredient')
            )

            if key in keys:
                return Response(
                    {"ingredient": "Bir xil ingredient ikki marta tanlangan."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            keys.add(key)

        with transaction.atomic():
            serializer = RecipeItemSerializer(
                data=items,
                many=True,
                context={'request': request}
            )

            serializer.is_valid(raise_exception=True)

            # Avvaldan mavjud ingredientlarni tekshirish
            for data in serializer.validated_data:
                if RecipeItem.objects.filter(
                        restaurant=data['restaurant'],
                        product=data['product'],
                        ingredient=data['ingredient']
                ).exists():
                    return Response(
                        {
                            "ingredient": (
                                f"{data['ingredient'].name} ushbu retseptga "
                                "avval qo'shilgan."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

            instances = [
                RecipeItem(
                    **data,
                    created_by=request.user
                )
                for data in serializer.validated_data
            ]

            RecipeItem.objects.bulk_create(instances)

        return Response(
            {
                "message": "Retsept ingredientlari muvaffaqiyatli saqlandi.",
                "count": len(instances)
            },
            status=status.HTTP_201_CREATED
        )

    @action(detail=False, methods=['get'], url_path='product-ingredients')
    def product_ingredients(self, request):
        restaurant_id = request.query_params.get('restaurant')
        product_id = request.query_params.get('product')

        if not restaurant_id or not product_id:
            return Response(
                {"error": "restaurant va product talab qilinadi."},
                status=status.HTTP_400_BAD_REQUEST
            )

        recipe_items = RecipeItem.objects.filter(
            restaurant_id=restaurant_id,
            product_id=product_id
        ).values_list('ingredient_id', flat=True)

        return Response({
            "ingredient_ids": list(recipe_items)
        })