from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from restaurant.serializers import DebtSerializer,PayDebtSerializer
from restaurant.models import Debt,Order,Table
from rest_framework import viewsets, status
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework.parsers import MultiPartParser,FormParser,JSONParser
from rest_framework.decorators import action
from drf_yasg.utils import swagger_auto_schema
from rest_framework import filters
from restaurant.filters import DebtFilter
from django_filters import rest_framework as django_filters

class DebtViewSet(viewsets.ModelViewSet):
    queryset = Debt.objects.all()
    serializer_class = DebtSerializer
    parser_classes = [MultiPartParser,FormParser,JSONParser]
    permission_classes = [IsAuthenticated,]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = DebtFilter
    search_fields = ["restaurant__name","full_name","phone","jshshir","amount","paid_amount","description"]


    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Debt.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Debt.objects.none()

        return Debt.objects.filter(restaurant__user=user)

    @transaction.atomic
    def perform_create(self, serializer):
        debt = serializer.save()

        order = get_object_or_404(Order, id=debt.order_id,restaurant_id=debt.restaurant_id,complete=False)
        order.complete = True
        order.save()

        table = get_object_or_404(Table, id=order.table_id, restaurant_id=debt.restaurant_id)
        table.status = False
        table.save()

    @swagger_auto_schema(
        method='post',
        request_body=PayDebtSerializer,
        responses={200: 'Debt Paid'},
        parser_classes=[]
    )
    @action(methods=['post'],detail=True)
    def pay_debt(self,request,pk=None):
        debt = self.get_object()
        debt.status = True
        debt.paid_amount = debt.amount
        debt.save()
        return Response({
            'message': 'Debt Paid',
        },status=status.HTTP_201_CREATED)
