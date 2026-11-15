from django.core.mail import send_mail
from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.conf import settings
from restaurant.models import JobOffer, Restaurant, Job
from restaurant.serializers import JobOfferSerializer, AcceptJobOfferSerializer

class JobOfferViewSet(viewsets.ModelViewSet):
    queryset = JobOffer.objects.all()
    serializer_class = JobOfferSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return JobOffer.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return JobOffer.objects.none()

        return JobOffer.objects.filter(
            Q(restaurant__user=user) | Q(user=user)
        ).distinct()

    def perform_create(self, serializer):
        
        job_offer = serializer.save()
        user_email = job_offer.user.email

        if user_email:
            restaurant_name = job_offer.restaurant.name
            job_title = job_offer.job.title
            job_min_salary = f"{job_offer.job.min_salary:,}"
            job_max_salary = f"{job_offer.job.max_salary:,}"
            user_name = job_offer.user.get_full_name() or job_offer.user.username

            FRONTEND_URL = "http://localhost:5173"

            accept_url = f"{FRONTEND_URL}/job-offers/{job_offer.id}/accept"
            reject_url = f"{FRONTEND_URL}/job-offers/{job_offer.id}/reject"

            subject = f"✨ Ish Taklifi: {restaurant_name} jamoasiga qo'shiling!"

            plain_message = f"Salom {user_name}! Sizga {restaurant_name} tomonidan '{job_title}' lavozimiga ish taklifi keldi."

            html_message = f"""
            <!DOCTYPE html>
            <html lang="uz">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Yangi Ish Taklifi</title>
            </head>
            <body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 10px;">
                    <tr>
                        <td align="center">
                            <!-- Main Container -->
                            <table role="presentation" width="100%" style="max-width: 560px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">

                                <!-- Header Banner -->
                                <tr>
                                    <td style="background: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%); padding: 32px 24px; text-align: center;">
                                        <div style="font-size: 36px; margin-bottom: 8px;">🚀</div>
                                        <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 0; letter-spacing: -0.5px;">Yangi Ish Taklifi!</h1>
                                        <p style="color: #e0e7ff; font-size: 14px; margin-top: 6px; margin-bottom: 0;">{restaurant_name} sizni o'z jamoasiga taklif qilmoqda</p>
                                    </td>
                                </tr>

                                <!-- Body Content -->
                                <tr>
                                    <td style="padding: 32px 28px;">
                                        <p style="color: #f8fafc; font-size: 16px; line-height: 1.6; margin-top: 0;">
                                            Assalomu alaykum, <strong style="color: #38bdf8;">{user_name}</strong>! 👋
                                        </p>
                                        <p style="color: #94a3b8; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
                                            Sizning tajribangiz va ko'nikmalaringiz bizga maqul keldi. Biz sizni loyihamiz va jamoamiz rivojida muhim rol o'ynashingizga ishonamiz!
                                        </p>

                                        <!-- Details Box -->
                                        <div style="background-color: #0f172a; border-left: 4px solid #38bdf8; border-radius: 8px; padding: 20px; margin-bottom: 28px;">
                                            <h3 style="color: #f1f5f9; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; margin-top: 0; margin-bottom: 16px;">Taklif Tafsilotlari</h3>

                                            <table width="100%" cellspacing="0" cellpadding="0">
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-size: 14px;">🏢 Restoran:</td>
                                                    <td style="padding: 6px 0; color: #f8fafc; font-size: 14px; font-weight: 600; text-align: right;">{restaurant_name}</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-size: 14px;">💼 Lavozim:</td>
                                                    <td style="padding: 6px 0; color: #38bdf8; font-size: 14px; font-weight: 700; text-align: right;">{job_title}</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-size: 14px;">💰 Maosh oralig'i:</td>
                                                    <td style="padding: 6px 0; color: #4ade80; font-size: 15px; font-weight: 700; text-align: right;">{job_min_salary} – {job_max_salary} UZS</td>
                                                </tr>
                                            </table>
                                        </div>

                                        <p style="color: #cbd5e1; font-size: 14px; text-align: center; margin-bottom: 20px;">
                                            Qaroringizni quyidagi tugmalar orqali bildiring:
                                        </p>

                                        <!-- Call to Action Buttons -->
                                        <table width="100%" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td align="center" style="padding: 6px;">
                                                    <a href="{accept_url}" target="_blank" style="display: block; background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #ffffff; text-decoration: none; padding: 14px 20px; border-radius: 10px; font-weight: 700; font-size: 14px; text-align: center; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);">
                                                        ✅ Taklifni Qabul Qilish
                                                    </a>
                                                </td>
                                                <td align="center" style="padding: 6px;">
                                                    <a href="{reject_url}" target="_blank" style="display: block; background-color: #334155; color: #f1f5f9; text-decoration: none; padding: 14px 20px; border-radius: 10px; font-weight: 600; font-size: 14px; text-align: center; border: 1px solid #475569;">
                                                        ❌ Rad Etish
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>

                                <!-- Footer -->
                                <tr>
                                    <td style="background-color: #0f172a; padding: 20px; text-align: center; border-top: 1px solid #334155;">
                                        <p style="color: #64748b; font-size: 12px; margin: 0;">
                                            Ushbu xat avtomatik ravishda yuborildi. Savollaringiz bo'lsa, {restaurant_name} ma'muriyati bilan bog'laning.
                                        </p>
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
            """

            try:
                send_mail(
                    subject=subject,
                    message=plain_message,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user_email],
                    html_message=html_message,
                    fail_silently=False,
                )
            except Exception as e:
                print(f"Email yuborishda xatolik: {e}")

    def get_serializer_class(self):
        if self.action == "accept_offer":
            return AcceptJobOfferSerializer
        return JobOfferSerializer


    @action(detail=True, methods=['post'], url_path='accept',serializer_class=AcceptJobOfferSerializer)
    def accept_offer(self, request,pk=None):
        offer = self.get_object()

        if offer.user != request.user:
            return Response({"detail": "Sizda bu taklifni qabul qilish huquqi yo'q. Bu taklif boshqa account egasi yuborilgan osha accountdan kiring."}, status=status.HTTP_403_FORBIDDEN)

        serializer = AcceptJobOfferSerializer(data=request.data)
        if serializer.is_valid():
            try:
                employee = offer.accept(employee_data = serializer.validated_data)
                return Response({
                    "message": "Taklif qabul qilindi va xodim profili yaratildi!",
                    "employee_id": employee.id
                }, status=status.HTTP_201_CREATED)
            except ValueError as e:
                return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='reject')
    def reject_offer(self, request,pk=None):
        offer = self.get_object()

        if offer.user != request.user:
            return Response({"detail": "Sizda bu taklifni rad etish huquqi yo'q."}, status=status.HTTP_403_FORBIDDEN)

        try:
            offer.reject()
            return Response({"message": "Taklif rad etildi."}, status=status.HTTP_200_OK)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='cancel',serializer_class=None)
    def cancel(self,request,pk=None):
        offer = self.get_object()

        if offer.restaurant.user != request.user:
            return Response({"detail": "Sizda bu taklifni bekor qilish huquqi yo'q."}, status=status.HTTP_403_FORBIDDEN)

        try:
            offer.cancel()
            return Response({"message": "Taklif bekor qilindi."}, status=status.HTTP_200_OK)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
