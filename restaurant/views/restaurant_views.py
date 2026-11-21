from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from restaurant.models import Restaurant,Employee
from restaurant.serializers import RestaurantSerializer, CategorySerializer, OrderSerializer, TableSerializer, \
    ProductSerializer, EmployeeSerializer, IngredientSerializer,JobSerializer,MyRestaurantSerializer
from django.db.models import Sum, Q,Prefetch
from rest_framework.permissions import IsAuthenticated
from rest_framework import filters
from restaurant.permissions import IsRestaurantOwnerOrEmployee



class RestaurantViewSet(viewsets.ModelViewSet):
    queryset = Restaurant.objects.all()
    serializer_class = RestaurantSerializer
    permission_classes = [IsAuthenticated,IsRestaurantOwnerOrEmployee]
    filter_backends = (filters.SearchFilter,)
    search_fields = ["name","phone","address"]

    def get_serializer_class(self):
        if self.action == 'my_restaurants':
            return MyRestaurantSerializer

        return RestaurantSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Restaurant.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Restaurant.objects.none()

        return Restaurant.objects.filter(
            Q(user=user) |
            Q(employees__user=user,employees__status=True)
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['get'])
    def table(self, request,pk=None):
        restaurant = self.get_object()
        tables = restaurant.tables.all()
        page = self.paginate_queryset(tables)
        serializer = TableSerializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=['get'])
    def product(self, request,pk=None):
        restaurant = self.get_object()
        products = restaurant.products.all()
        page = self.paginate_queryset(products)
        serializer = ProductSerializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=['get'])
    def category(self, request,pk=None):
        restaurant = self.get_object()
        categories = restaurant.categories.all()
        serializer = CategorySerializer(categories, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def order(self, request,pk=None):
        restaurant = self.get_object()
        orders = restaurant.orders.all()
        total_price_data = restaurant.orders.aggregate(
            total=Sum(
                'total_price'
            )
        )['total'] or 0
        page = self.paginate_queryset(orders)
        if page is not None:
            serializer = OrderSerializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
            response.data['total_price'] = total_price_data
            return response
        serializer = OrderSerializer(orders, many=True)
        return Response({
            'total_price_data': total_price_data,
            'orders': serializer.data
        })

    @action(detail=False,methods=['get'])
    def restaurant_list(self,request):
        user = request.user
        restaurants = Restaurant.objects.filter(
            Q(user=user) |
            Q(employees__user=user,employees__status=True)
        ).distinct()
        serializer = RestaurantSerializer(restaurants, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def employee(self,request,pk=None):
        restaurant = self.get_object()
        employees = restaurant.employees.all()
        page = self.paginate_queryset(employees)
        serializer = EmployeeSerializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=['get'])
    def ingredient(self, request,pk=None):
        restaurant = self.get_object()
        ingredients = restaurant.ingredients.all()
        serializer = IngredientSerializer(ingredients, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def job(self, request,pk=None):
        restaurant = self.get_object()
        jobs = restaurant.jobs.all()
        serializer = JobSerializer(jobs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def my_restaurants(self, request):
        user = request.user

        restaurants = self.get_queryset().prefetch_related(
            Prefetch(
                "employees",
                queryset=Employee.objects.filter(user=user, status=True),
                to_attr="current_user_employees"
            )
        ).order_by('-created_at', '-id')

        page = self.paginate_queryset(restaurants)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(restaurants, many=True)
        return Response(serializer.data)
