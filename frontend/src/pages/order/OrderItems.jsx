import React, { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import API from "../../api"
import { Percent } from "lucide-react"

const OrderItems = () => {
    const { orderId } = useParams()
    const [orderData, setOrderData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const fetchOrderCheck = async () => {
        try {
            setLoading(true)
            setError("")
            setOrderData(null)

            const response = await API.get(
                `order-check/?order=${orderId}`
            )

            setOrderData(response.data)
        } catch (err) {
            console.error("Order check error:", err)

            const statusCode = err.response?.status
            const message = err.response?.data?.message

            if (message === "Permission Denied") {
                setError("Sizda bu buyurtmani ko'rish uchun ruxsat yo'q!")
            } else if (statusCode === 401) {
                setError("Tizimga kirishingiz kerak. Iltimos, login qiling.")
            } else if (statusCode === 403) {
                setError("Sizda bu buyurtmani ko'rish uchun ruxsat yo'q!")
            } else if (statusCode === 404) {
                setError("Buyurtma topilmadi.")
            } else if (!err.response) {
                setError("Server bilan aloqa yo'q. Internetni yoki serverni tekshiring.")
            } else {
                setError("Buyurtma tafsilotlarini yuklashda xatolik yuz berdi.")
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (orderId) {
            fetchOrderCheck()
        } else {
            setError("Buyurtma ID raqami topilmadi.")
            setLoading(false)
        }
    }, [orderId])

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString("uz-UZ") + " so'm"
    }

    const formatDate = (isoString) => {
        if (!isoString) return "-"
        const date = new Date(isoString)
        if (Number.isNaN(date.getTime())) return "-"
        return date.toLocaleString("uz-UZ", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 font-sans text-white">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-purple-500" />
            </div>
        )
    }

    if (error || !orderData) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 font-sans text-white">
                <div className="mx-auto w-full max-w-lg">
                    <Link
                        to="/orders"
                        className="mb-6 inline-flex items-center text-sm font-medium text-purple-400 transition hover:text-purple-300"
                    >
                        ← Buyurtmalarga qaytish
                    </Link>

                    <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
                        <h2 className="mb-2 text-xl font-bold text-white">Xatolik</h2>
                        <p className="text-sm leading-6 text-red-300">{error || "Buyurtma topilmadi."}</p>
                        <button
                            onClick={fetchOrderCheck}
                            className="mt-6 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-500"
                        >
                            Qayta urinish
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    const order = orderData.order
    const items =
        orderData.order_items_serializer ||
        orderData.order_items ||
        []

    const hasDiscount = Number(order?.discount_amount || 0) > 0

    return (
        <div className="min-h-screen bg-slate-950 p-6 font-sans text-white">
            <div className="mx-auto max-w-5xl">
                <Link
                    to="/orders"
                    className="mb-6 inline-flex items-center text-sm font-medium text-purple-400 transition hover:text-purple-300"
                >
                    ← Buyurtmalarga qaytish
                </Link>

                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="mb-2 text-sm font-medium text-purple-400">
                            Order Check / Chek tafsilotlari
                        </p>
                        <h1 className="text-3xl font-bold tracking-tight">Order #{order?.id}</h1>
                        <p className="mt-2 text-slate-400">Buyurtma qilingan taomlar va umumiy hisob</p>
                    </div>

                    <span
                        className={`self-start rounded-xl border px-4 py-2 text-sm font-semibold ${
                            order?.complete
                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                                : "border-amber-500/20 bg-amber-500/10 text-amber-400"
                        }`}
                    >
                        {order?.complete ? "Yakunlangan" : "Jarayonda"}
                    </span>
                </div>

                {/* Restoran va stol info */}
                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl">
                        <p className="text-xs font-medium text-slate-400">Restoran</p>
                        <p className="mt-1 text-lg font-bold text-white">{order?.restaurant_name || `#${order?.restaurant}`}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl">
                        <p className="text-xs font-medium text-slate-400">Stol</p>
                        <p className="mt-1 text-lg font-bold text-white">{order?.table_name || `#${order?.table}`}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl">
                        <p className="text-xs font-medium text-slate-400">Sana</p>
                        <p className="mt-1 text-sm font-semibold text-slate-300">{formatDate(order?.created)}</p>
                    </div>
                </div>

                {/* Products Table */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
                    <h2 className="mb-4 text-xl font-bold text-white">
                        Buyurtma qilingan mahsulotlar ({items.length} ta)
                    </h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-300">
                            <thead className="border-b border-slate-800 text-xs uppercase text-slate-500">
                                <tr>
                                    <th scope="col" className="pb-3 pl-2">Mahsulot</th>
                                    <th scope="col" className="pb-3 text-center">Soni</th>
                                    <th scope="col" className="pb-3 text-right">Narxi</th>
                                    <th scope="col" className="pb-3 pr-2 text-right">Jami</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {items.map((item) => (
                                    <tr key={item.id} className="transition hover:bg-slate-800/40">
                                        <td className="py-4 pl-2 font-semibold text-white">
                                            {item.product_name || `Mahsulot #${item.product}`}
                                        </td>
                                        <td className="py-4 text-center font-medium">
                                            <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold text-purple-400">
                                                x{item.quantity}
                                            </span>
                                        </td>
                                        <td className="py-4 text-right text-slate-400">{formatCurrency(item.price)}</td>
                                        <td className="py-4 pr-2 text-right font-bold text-purple-400">
                                            {formatCurrency(item.total_price ?? Number(item.price) * Number(item.quantity))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals Section */}
                    <div className="mt-6 border-t border-slate-800 pt-5 space-y-3">
                        <div className="flex items-center justify-between text-sm text-slate-400">
                            <span>Mahsulotlar summasi</span>
                            <span>{formatCurrency(order?.total_price)}</span>
                        </div>

                        {hasDiscount && (
                            <div className="flex items-center justify-between text-sm text-emerald-400 font-medium">
                                <span className="flex items-center gap-1">
                                    <Percent size={14} /> Chegirma ({order?.flash_sale_title || "Maxsus chegirma"}):
                                </span>
                                <span>-{formatCurrency(order?.discount_amount)}</span>
                            </div>
                        )}

                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800">
                            <span className="text-base font-bold text-white">Yakuniy summa</span>
                            <span className="text-right text-2xl font-black text-emerald-400">
                                {formatCurrency(order?.final_price ?? order?.total_price)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default OrderItems