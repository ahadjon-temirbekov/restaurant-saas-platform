import os
import json
from groq import Groq
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from restaurant.models import Restaurant


client = Groq(api_key=os.getenv("AI_API"))


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        question = request.data.get("message")

        if not question:
            return Response(
                {"error": "Message yuborilmadi"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Faqat login qilgan foydalanuvchining restaurantlari
        restaurants = Restaurant.objects.filter(
            user=request.user
        )

        restaurant_data = []

        for restaurant in restaurants:
            restaurant_data.append({
                "id": restaurant.id,
                "name": restaurant.name,
                "phone": restaurant.phone,
                "address": restaurant.address,
            })

        # AI uchun ma'lumot tayyorlash
        context = json.dumps(
            restaurant_data,
            ensure_ascii=False
        )

        try:
            response = client.chat.completions.create(
                model="openai/gpt-oss-20b",
                messages=[
                    {
                        "role": "system",
                        "content": f"""
                        Sen restaurant boshqaruv tizimining AI yordamchisisan.

                        Faqat quyidagi ma'lumotlardan foydalan:
                        {context}

                        Qoidalar:
                        1. Faqat mavjud ma'lumotlarga asoslan.
                        2. Mavjud bo'lmagan restaurantni o'ylab topma.
                        3. Foydalanuvchiga o'zbek tilida javob ber.
                        4. Agar restaurantlar bo'lmasa, bu haqda ayt.
                        5. Foydalanuvchining savoliga aniq javob ber.
                        """
                    },
                    {
                        "role": "user",
                        "content": question
                    }
                ],
                temperature=0.3
            )

            answer = response.choices[0].message.content

            return Response({
                "question": question,
                "answer": answer,
                "restaurants_count": len(restaurant_data)
            })

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
