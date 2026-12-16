from rest_framework import serializers

from restaurant.models import Employee,Job,JobOffer,WorkSchedule

class EmployeeSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    class Meta:
        model = Employee
        fields = [
            'id',
            "restaurant",
            "restaurant_name",
            "job",
            "job_title",
            "user",
            "user_username",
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
            "salary",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        job = attrs.get('job', self.instance.job if self.instance else None)
        salary = attrs.get('salary', self.instance.salary if self.instance else None)
        restaurant = attrs.get('restaurant', self.instance.restaurant if self.instance else None)

        if job is None:
            raise serializers.ValidationError("no job")

        if restaurant is None:
            raise serializers.ValidationError("no restaurant")

        if job and salary is not None:
            if not job.min_salary <= salary <= job.max_salary:
                raise serializers.ValidationError({
                    'salary': f"Oylik {job.min_salary} va {job.max_salary} oralig'ida bo'lishi kerak."
                })

        if restaurant.id != job.restaurant.id:
            raise serializers.ValidationError("restaurant bilan jobni restauranti teng emas ")

        return attrs

    def validate_salary(self,salary):
        if salary < 0:
            raise serializers.ValidationError("narx 0 dan bolishi kerak.")

        return salary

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
            "salary",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            'status',
            'created_at',
            'updated_at',
        ]

    def validate(self, attrs):
        job = attrs.get('job', self.instance.job if self.instance else None)
        salary = attrs.get('salary', self.instance.salary if self.instance else None)

        if job and salary is not None:
            if not job.min_salary <= salary <= job.max_salary:
                raise serializers.ValidationError({
                    'salary': f"Oylik {job.min_salary} va {job.max_salary} oralig'ida bo'lishi kerak."
                })

        return attrs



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
