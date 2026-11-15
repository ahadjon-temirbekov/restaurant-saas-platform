
import os
import sys
import asyncio
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq
from telegram import Update
from telegram.ext import (
    Application,
    CommandHandler,
    MessageHandler,
    ContextTypes,
    filters,
)

# Django setup
BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

load_dotenv(BASE_DIR / ".env")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

from restaurant.models import Restaurant, Order, Product


TOKEN = os.getenv("BOT_TOKEN")
client = Groq(api_key=os.getenv("AI_API"))


def get_restaurant_data():
    """Django bazasidan restoran ma'lumotlarini olish."""

    restaurants = Restaurant.objects.all()

    data = []

    for restaurant in restaurants:
        orders_count = Order.objects.filter(
            restaurant=restaurant
        ).count()

        data.append({
            "name": str(restaurant),
            "orders_count": orders_count,
        })

    return data


def get_order_statistics():
    """Buyurtmalar statistikasini olish."""

    orders = Order.objects.all()

    return {
        "total_orders": orders.count(),
        "completed_orders": orders.filter(complete=True).count(),
        "pending_orders": orders.filter(complete=False).count(),
    }


def get_product_statistics():
    """Mahsulotlar sonini olish."""

    return Product.objects.count()


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Salom! Men Restaurant AI yordamchisiman 🤖\n"
        "Restoran, buyurtma va mahsulotlar haqida savol bering."
    )


async def chat(update: Update, context: ContextTypes.DEFAULT_TYPE):
    question = update.message.text

    try:
        # Django database ma'lumotlari
        restaurants = await asyncio.to_thread(get_restaurant_data)
        orders = await asyncio.to_thread(get_order_statistics)
        products = await asyncio.to_thread(get_product_statistics)

        database_info = f"""
        RESTAURANT DATABASE MA'LUMOTLARI:

        Restoranlar: {restaurants}

        Buyurtmalar statistikasi: {orders}

        Mahsulotlar soni: {products}
        """

        response = await asyncio.to_thread(
            client.chat.completions.create,
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Sen professional Restaurant AI yordamchisisan. "
                        "O'zbek tilida javob ber. "
                        "Faqat berilgan database ma'lumotlariga asoslanib "
                        "statistika haqida gapir. "
                        "Ma'lumot mavjud bo'lmasa, buni ochiq ayt. "
                        "Hech qachon raqamlarni o'zingdan to'qima.\n\n"
                        + database_info
                    ),
                },
                {
                    "role": "user",
                    "content": question,
                },
            ],
            temperature=0.3,
        )

        answer = response.choices[0].message.content

        await update.message.reply_text(answer)

    except Exception as e:
        print("Telegram AI error:", e)
        await update.message.reply_text(
            "Xatolik yuz berdi. Iltimos, qayta urinib ko'ring."
        )


async def main():
    if not TOKEN:
        raise ValueError("BOT_TOKEN .env faylida topilmadi!")

    app = Application.builder().token(TOKEN).build()

    app.add_handler(CommandHandler("start", start))
    app.add_handler(
        MessageHandler(filters.TEXT & ~filters.COMMAND, chat)
    )

    print("Telegram AI Agent + Django Database ishga tushdi!")

    await app.initialize()
    await app.start()
    await app.updater.start_polling()

    await asyncio.Event().wait()


if __name__ == "__main__":
    asyncio.run(main())
