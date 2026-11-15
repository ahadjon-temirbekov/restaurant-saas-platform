from rest_framework import viewsets, pagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import action
from restaurant.models import Table
from restaurant.serializers import TableSerializer,OrderSerializer
from django_filters import rest_framework as django_filters # python -m pip install django-filters
from restaurant.filters import TableFilter
from rest_framework import filters

class TableViewSet(viewsets.ModelViewSet):
    queryset = Table.objects.all()
    serializer_class = TableSerializer

    permission_classes = [IsAuthenticated,]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class =TableFilter
    search_fields = ["restaurant__name","name"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Table.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return Table.objects.none()

        return Table.objects.filter(restaurant__user=user)

    @action(detail=True, methods=['get'])
    def order(self, request,pk=None):
        table = self.get_object()
        orders = table.orders.all().order_by('-created')
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def statistics(self,request):
        queryset = self.filter_queryset(self.get_queryset())
        total_tables_count = queryset.count()
        busy_tables_count = queryset.filter(status=True).count()
        empty_tables_count = queryset.filter(status=False).count()
        return Response({
            'total_tables_count':total_tables_count,
            'busy_tables_count':busy_tables_count,
            'empty_tables_count':empty_tables_count
        })


