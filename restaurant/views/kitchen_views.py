from django.db.models import Q
from rest_framework import viewsets
from restaurant.models import KitchenTicket,KitchenTicketItem
from restaurant.serializers import KitchenTicketSerializer,KitchenTicketItemSerializer
from rest_framework.permissions import IsAuthenticated
from restaurant.permissions import IsKitchenOwner


class KitchenTicketViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicket.objects.none()
    serializer_class = KitchenTicketSerializer

    permission_classes = [IsAuthenticated, IsKitchenOwner]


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
        serializer.save(created_by=self.request.user)


class KitchenTicketItemViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicketItem.objects.none()
    serializer_class = KitchenTicketItemSerializer

    permission_classes = [IsAuthenticated, IsKitchenOwner]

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





