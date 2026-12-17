from rest_framework import viewsets
from restaurant.models import KitchenTicket,KitchenTicketItem
from restaurant.serializers import KitchenTicketSerializer,KitchenTicketItemSerializer

class KitchenTicketViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicket.objects.all()
    serializer_class = KitchenTicketSerializer


class KitchenTicketItemViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicketItem.objects.all()
    serializer_class = KitchenTicketItemSerializer



