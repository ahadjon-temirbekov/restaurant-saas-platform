import React, { useEffect, useState } from "react"
import API from "../../api"
import { useParams, useNavigate } from "react-router-dom"
import { Percent } from "lucide-react"

const Check = () => {
    const { id } = useParams()
    const navigate = useNavigate()

    const [order, setOrder] = useState(null)
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        const getCheck = async () => {
            try {
                setLoading(true)
                const response = await API.get(`order-check/?order=${id}`)

                setOrder(response.data?.order || null)
                setItems(response.data?.order_items_serializer || response.data?.items || [])
            } catch (err) {
                console.error("Check olishda xatolik:", err)
                setError("Chekni olishda xatolik yuz berdi")
            } finally {
                setLoading(false)
            }
        }

        if (id) {
            getCheck()
        }
    }, [id])

    const handlePrint = () => {
        window.print()
    }

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("uz-UZ")
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-slate-700 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400">Chek yuklanmoqda...</p>
                </div>
            </div>
        )
    }

    if (error || !order) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 text-white">
                <div className="bg-slate-900 border border-red-500/20 rounded-2xl p-8 text-center max-w-md w-full">
                    <div className="text-4xl mb-4">⚠️</div>
                    <h2 className="text-xl font-bold mb-2">Xatolik</h2>
                    <p className="text-red-400 mb-6">{error || "Buyurtma topilmadi"}</p>
                    <button
                        onClick={() => navigate(-1)}
                        className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition w-full font-semibold"
                    >
                        Orqaga
                    </button>
                </div>
            </div>
        )
    }

    const hasDiscount = Number(order.discount_amount || 0) > 0

    return (
        <>
            <div className="min-h-screen bg-slate-950 py-10 px-4 text-white">
                <div className="max-w-md mx-auto">
                    {/* CHECK */}
                    <div
                        id="print-check"
                        className="bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden p-6"
                    >
                        {/* Header */}
                        <div className="text-center pb-6 border-b-2 border-dashed border-slate-300">
                            <div className="text-3xl mb-2">🧾</div>
                            <h1 className="text-2xl font-black tracking-wide">RESTAURANT</h1>
                            <p className="text-sm text-slate-500 mt-1 uppercase tracking-widest">
                                Buyurtma cheki
                            </p>
                            <div className="mt-4 text-sm text-slate-600 space-y-1">
                                <p className="font-semibold">Order № {order.id}</p>
                                <p>Stol № {order.table_name || order.table}</p>
                                <p className="text-xs text-slate-500">
                                    {order.created ? new Date(order.created).toLocaleString("uz-UZ", {
                                        year: "numeric",
                                        month: "2-digit",
                                        day: "2-digit",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    }) : ""}
                                </p>
                            </div>
                        </div>

                        {/* Products */}
                        <div className="py-6">
                            <div className="space-y-4">
                                {items.map((item) => (
                                    <div key={item.id} className="flex justify-between gap-4 text-sm">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-slate-900 truncate">
                                                {item.product_name || `Product #${item.product}`}
                                            </p>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {item.quantity} × {formatPrice(item.price)} so'm
                                            </p>
                                        </div>
                                        <div className="font-bold text-slate-900 whitespace-nowrap">
                                            {formatPrice(item.total_price)} so'm
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Total & Discount Section */}
                        <div className="py-4 border-t-2 border-dashed border-slate-300 space-y-2">
                            <div className="flex justify-between items-center text-sm text-slate-600">
                                <span>Mahsulotlar summasi:</span>
                                <span>{formatPrice(order.total_price)} so'm</span>
                            </div>

                            {hasDiscount && (
                                <div className="flex flex-col text-sm text-emerald-600 font-medium">
                                    <div className="flex justify-between items-center">
                                        <span>Chegirma miqdori:</span>
                                        <span>-{formatPrice(order.discount_amount)} so'm</span>
                                    </div>
                                    <span className="text-[11px] text-amber-600 font-bold mt-0.5">
                                        🎉 {order.flash_sale_title || "Maxsus chegirma"}
                                    </span>
                                </div>
                            )}

                            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                                <span className="text-lg font-black">YAKUNIY SUMMA</span>
                                <span className="text-xl font-black text-purple-600">
                                    {formatPrice(order.final_price ?? order.total_price)} so'm
                                </span>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="pt-4 text-center border-t border-slate-200">
                            <p className="font-bold text-slate-700 text-sm">Xaridingiz uchun rahmat!</p>
                            <p className="text-[11px] text-slate-400 mt-1">Order #{order.id}</p>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="mt-6 flex gap-3 print:hidden">
                        <button
                            onClick={handlePrint}
                            className="flex-1 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-purple-500/20"
                        >
                            🖨️ Print
                        </button>
                        <button
                            onClick={() => navigate(-1)}
                            className="px-6 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 rounded-xl transition"
                        >
                            Orqaga
                        </button>
                    </div>
                </div>
            </div>

            {/* PRINT CSS */}
            <style>
                {`
                    @media print {
                        body {
                            background: white !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }
                        body * {
                            visibility: hidden !important;
                        }
                        #print-check,
                        #print-check * {
                            visibility: visible !important;
                        }
                        #print-check {
                            position: absolute !important;
                            left: 0 !important;
                            top: 0 !important;
                            width: 100% !important;
                            max-width: 100% !important;
                            margin: 0 !important;
                            padding: 20px !important;
                            background: white !important;
                            color: black !important;
                            box-shadow: none !important;
                            border-radius: 0 !important;
                        }
                        @page {
                            margin: 0;
                            size: auto;
                        }
                    }
                `}
            </style>
        </>
    )
}

export default Check