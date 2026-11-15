from rest_framework import serializers
from restaurant.models import Employee,Job,JobOffer,WorkSchedule

class EmployeeSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    class Meta:
        model = Employee
        fields = [
            'id',
            "restaurant",
            "restaurant_name",
            "job",
            "job_title",
            "user",
            "first_name",
            "last_name",
            "year_of_birth",
            "photo",
            "phone",
            "email",
            "card_number",
            "description",
            "status",
            "hire_date",
            "created_at",
            "updated_at",
        ]


class JobSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = Job
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            "title",
            "min_salary",
            "max_salary",
            "created_at",
            "updated_at",
        ]


class JobOfferSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)

    class Meta:
        model = JobOffer
        fields = [
            'id',
            'restaurant',
            "restaurant_name",
            "job",
            "job_title",
            "user",
            "status",
            "created_at",
            "updated_at",
        ]


class AcceptJobOfferSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=200)
    last_name = serializers.CharField(max_length=200)
    year_of_birth = serializers.DateField()
    photo = serializers.ImageField(required=False, allow_null=True)
    phone = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    card_number = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True)


class WorkScheduleSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.first_name', read_only=True)
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = WorkSchedule
        fields = [
            'id',
            "restaurant",
            "restaurant_name",
            "employee",
            "employee_name",
            "date",
            "start_time",
            "end_time",
            "note",
            "created_at",
            "updated_at",
        ]
