from django.db import models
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

    def __str__(self):
        return self.title

    class Meta:
        ordering = ["-created_at"]


class Employee(models.Model):
    restaurant = models.ForeignKey(Restaurant,on_delete=models.CASCADE,related_name='employees')
    job = models.ForeignKey(Job,on_delete=models.CASCADE,related_name='employees')
    user = models.ForeignKey(User,on_delete=models.CASCADE,related_name='employees')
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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.first_name

    class Meta:
        ordering = ["-created_at"]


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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.restaurant.name} -> {self.user.username}"

    def accept(self,employee_data):
        if self.status != 'PENDING':
            raise ValueError("Faqat kutilayotgan takliflarni qabul qilish mumkin. ")

        self.status = 'ACCEPTED'
        self.save()

        employee = Employee.objects.create(
            restaurant=self.restaurant,
            job=self.job,
            user=self.user,
            first_name=employee_data.get("first_name",self.user.first_name),
            last_name=employee_data.get("last_name",self.user.last_name),
            year_of_birth=employee_data['year_of_birth'],
            photo=employee_data.get('photo', None),
            phone=employee_data['phone'],
            email=employee_data.get('email', self.user.email),
            card_number=employee_data['card_number'],
            description=employee_data.get('description', ''),
            hire_date=timezone.now(),
            status=True,
        )
        return employee

    def reject(self):
        if self.status != 'PENDING':
            raise ValueError("Faqat kutilayotgan takliflarni rad etish mumkin.")

        self.status = 'REJECTED'
        self.save()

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
        if self.start_time and self.end_time:
            if self.start_time > self.end_time:
                raise ValidationError({
                    "end_time": "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."
                })

        if self.restaurant and self.employee:
            if self.employee.restaurant != self.restaurant:
                raise ValidationError({
                    "employee": "Xodim tanlangan restoranga tegishli emas."
                })

    def __str__(self):
        return f"{self.employee} - {self.date}"

    class Meta:
        ordering = ["-date", "start_time"]
        indexes = [
            models.Index(fields=["restaurant", "date"]),
            models.Index(fields=["employee", "date"]),
        ]
