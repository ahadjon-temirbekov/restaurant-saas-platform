from django.db.models import Q
from rest_framework import viewsets
from restaurant.models import KitchenTicket,KitchenTicketItem
from restaurant.serializers import KitchenTicketSerializer,KitchenTicketItemSerializer
from rest_framework.permissions import IsAuthenticated
from restaurant.permissions import IsKitchenTicketOwner,IsKitchenTicketItemOwner
from rest_framework.exceptions import PermissionDenied, ValidationError


class KitchenTicketViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicket.objects.none()
    serializer_class = KitchenTicketSerializer

    permission_classes = [IsAuthenticated, IsKitchenTicketOwner]


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return KitchenTicket.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return KitchenTicket.objects.none()

        return KitchenTicket.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user
        restaurant = serializer.validated_data.get('restaurant')

        if restaurant is None:
            raise ValidationError({"restaurant": "Restoran ko'rsatilishi shart."})

        is_owner = restaurant.user_id == user.id
        is_active_employee = restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_active_employee):
            raise PermissionDenied(
                "Sizda ushbu restoranga ma'lumot qo'shish huquqi yo'q."
            )

        serializer.save(created_by=user)


class KitchenTicketItemViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicketItem.objects.none()
    serializer_class = KitchenTicketItemSerializer

    permission_classes = [IsAuthenticated, IsKitchenTicketItemOwner]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return KitchenTicketItem.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return KitchenTicketItem.objects.none()

        return KitchenTicketItem.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user
        restaurant = serializer.validated_data.get("restaurant")

        if restaurant is None:
            raise ValidationError({"restaurant": "Restoran ko'rsatilishi shart."})

        is_owner = restaurant.user_id == user.id
        is_active_employee = restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_active_employee):
            raise PermissionDenied(
                "Sizda ushbu restoranga ma'lumot qo'shish huquqi yo'q."
            )

        serializer.save()






