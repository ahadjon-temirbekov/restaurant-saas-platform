from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from drf_yasg.utils import swagger_auto_schema
from restaurant.models import Restaurant,Order,Table,Product
from restaurant.serializers import OrderCheckSerializer,OrderSerializer
from rest_framework.response import Response

class Statistics(APIView):
    permission_classes = [IsAuthenticated,]
    @swagger_auto_schema(query_serializer=OrderCheckSerializer)
    def get(self,request):
        user = self.request.user
        restaurants_count = Restaurant.objects.filter(user=user).count()
        tables_count = Table.objects.filter(restaurant__user=user).count()
        product_count = Product.objects.filter(restaurant__user=user).count()
        order_count = Order.objects.filter(restaurant__user=user).count()

        last_orders_count = request.query_params.get('last_orders_count',5)
        last_orders = Order.objects.filter(restaurant__user=user).order_by('-created')[:int(last_orders_count)]
        last_order_serializer = OrderSerializer(last_orders, many=True)

        data = {
            'restaurants':restaurants_count,
            'tables':tables_count,
            'products':product_count,
            'orders':order_count,
            'last_order_serializer':last_order_serializer.data,
        }

        return Response(data)
