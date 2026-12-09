from django.db import models, transaction
from restaurant.models import Restaurant
from django.contrib.auth.models import User
from django.utils import timezone
from django.core.exceptions import ValidationError


class Job(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='jobs')
    title = models.CharField(max_length=300)
    min_salary = models.IntegerField()
    max_salary = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        errors = {}
        super().clean()
        if self.min_salary <= 0:
            errors["min_salary"] = "min_salary must be greater than 0"

        if self.max_salary <= 0:
            errors["max_salary"] = "max_salary must be greater than 0"

        if not self.min_salary < self.max_salary:
            errors["min_salary_and_max_salary"] = "min_salary and max_salary should be different"

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)


    def __str__(self):
        return self.title

    class Meta:
        ordering = ["-created_at"]


class Employee(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='employees')
    job = models.ForeignKey(Job,on_delete=models.PROTECT,related_name='employees')
    user = models.ForeignKey(User,on_delete=models.PROTECT,related_name='employees')
    first_name = models.CharField(max_length=200)
    last_name = models.CharField(max_length=200,null=True, blank=True)
    year_of_birth = models.DateField(null=True, blank=True)
    photo = models.ImageField(upload_to='employees',null=True, blank=True)
    phone = models.CharField(max_length=200)
    email = models.EmailField()
    card_number = models.CharField(max_length=200)
    description = models.TextField(null=True, blank=True)
    status = models.BooleanField(default=True)
    hire_date = models.DateTimeField()
    salary = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=False,
        blank=False
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.first_name

    def clean(self):
        super().clean()
        if self.restaurant_id is None or self.job_id is None:
            raise ValidationError("restaurant_id and job are required")

        if self.job.restaurant_id != self.restaurant_id:
            raise ValidationError("restaurant_id and job are not belong to same restaurant")

        if not self.salary > 0 :
            raise ValidationError("salary must be greater than 0")

        if not (self.job.min_salary <= self.salary <= self.job.max_salary):
            raise ValidationError("The salary must be within the range of min_salary and max_salary.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["restaurant","user"],
                condition=models.Q(status=True),
                name="unique_restaurant_user"
            )
        ]


class JobOffer(models.Model):
    STATUS_CHOICES = (
        ('PENDING', 'Kutilmoqda'),
        ('ACCEPTED', 'Qabul qilindi'),
        ('REJECTED', 'Rad etildi'),
        ('CANCELLED', 'Bekor qilindi'),
    )

    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='job_offers')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='job_offers')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_offers')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='PENDING')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")
    salary = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        help_text="Xodimga taklif qilingan oylik maosh"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        super().clean()
        if self.job_id is None or self.restaurant_id is None or self.salary is None:
            raise ValidationError("job and restaurant_id and salary are required")

        if self.job.restaurant_id != self.restaurant_id:
            raise ValidationError("restaurant_id and job are not belong to same restaurant")

        if self.salary <= 0:
            raise ValidationError("The salary must be greater than 0.")

        if not (self.job.min_salary <= self.salary <= self.job.max_salary):
            raise ValidationError(
                f"Salary must be between {self.job.min_salary} and {self.job.max_salary}."
            )
    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.restaurant.name} -> {self.user.username}"

    @transaction.atomic()
    def accept(self,employee_data):
        offer = JobOffer.objects.select_for_update().get(pk=self.pk)
        if not offer.job or offer.restaurant_id != offer.job.restaurant_id:
            raise  ValueError("restaurantlar togri kelmadi")
        if offer.status != 'PENDING':
            raise ValueError("Faqat kutilayotgan takliflarni qabul qilish mumkin. ")

        offer.status = 'ACCEPTED'
        offer.save()

        employee = Employee.objects.create(
            restaurant=offer.restaurant,
            job=offer.job,
            user=offer.user,
            first_name=employee_data.get("first_name",offer.user.first_name),
            last_name=employee_data.get("last_name",offer.user.last_name),
            year_of_birth=employee_data['year_of_birth'],
            photo=employee_data.get('photo', None),
            phone=employee_data['phone'],
            email=employee_data.get('email', offer.user.email),
            card_number=employee_data['card_number'],
            description=employee_data.get('description', ''),
            salary=offer.salary,
            hire_date=timezone.now(),
            status=True,
        )
        return employee

    @transaction.atomic()
    def reject(self):
        if self.status != 'PENDING':
            raise ValueError("Faqat kutilayotgan takliflarni rad etish mumkin.")

        self.status = 'REJECTED'
        self.save()

    @transaction.atomic()
    def cancel(self):
        if self.status != 'PENDING':
            raise ValueError("Faqat kutilayotgan takliflarni bekor qilish mumkin.")

        self.status = 'CANCELLED'
        self.save()


class WorkSchedule(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='work_schedules')
    employee = models.ForeignKey(Employee,on_delete=models.CASCADE,related_name='work_schedules')
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    note = models.CharField(max_length=500, blank=True, default="")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,help_text="Kiritgan oshpaz yoki menejer")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        super().clean()
        if self.start_time and self.end_time:
            if self.start_time > self.end_time:
                raise ValidationError({
                    "end_time": "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."
                })

        if self.restaurant_id and self.employee_id:
            if self.employee.restaurant_id != self.restaurant_id:
                raise ValidationError({
                    "employee": "Xodim tanlangan restoranga tegishli emas."
                })

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.employee} - {self.date}"

    class Meta:
        ordering = ["-date", "start_time"]
        indexes = [
            models.Index(fields=["restaurant", "date"]),
            models.Index(fields=["employee", "date"]),
        ]
