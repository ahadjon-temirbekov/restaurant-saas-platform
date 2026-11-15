import React, { useEffect, useState, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import API from "../../api"
import { Percent } from "lucide-react"

const TableHistory = () => {
    const { tableId } = useParams()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const fetchTableHistory = useCallback(async () => {
        try {
            setLoading(true)
            setError("")

            const response = await API.get(`tables/${tableId}/order/`)
            const data = response.data
            setOrders(Array.isArray(data) ? data : data.results || [])
        } catch (err) {
            console.error(err)
            setError("Stol buyurtmalar tarixini yuklashda xatolik yuz berdi")
        } finally {
            setLoading(false)
        }
    }, [tableId])

    useEffect(() => {
        if (tableId) {
            fetchTableHistory()
        }
    }, [tableId, fetchTableHistory])

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString("uz-UZ") + " so'm"
    }

    const formatDate = (isoString) => {
        if (!isoString) return "-"
        const date = new Date(isoString)
        return date.toLocaleString("uz-UZ", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const totalRevenue = orders.reduce((sum, order) => sum + Number((order.final_price ?? order.total_price) || 0), 0)
    const tableName = orders[0]?.table_name || `${tableId}-stol`
    const restaurantName = orders[0]?.restaurant_name || "Restaurant"

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 p-6 text-white">
            <div className="mx-auto max-w-7xl">
                <Link
                    to="/tables"
                    className="mb-6 inline-flex items-center text-sm font-semibold text-purple-400 transition hover:text-purple-300"
                >
                    ← Stollar ro'yxatiga qaytish
                </Link>

                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="mb-2 text-sm font-bold text-purple-400 uppercase tracking-wider">
                            {restaurantName}
                        </p>
                        <h1 className="text-3xl font-black tracking-tight">
                            {tableName} — Buyurtmalar Tarixi
                        </h1>
                        <p className="mt-2 text-slate-400">
                            Ushbu stolga tegishli barcha arxivlangan va faol buyurtmalar
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3 shadow-xl">
                            <p className="text-xs font-semibold text-slate-500 uppercase">Jami buyurtmalar</p>
                            <p className="text-xl font-bold text-white mt-0.5">{orders.length} ta</p>
                        </div>
                        <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3 shadow-xl">
                            <p className="text-xs font-semibold text-slate-500 uppercase">Stol tushumi</p>
                            <p className="text-xl font-bold text-purple-400 mt-0.5">{formatCurrency(totalRevenue)}</p>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
                        {error}
                    </div>
                )}

                {orders.length === 0 ? (
                    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-12 text-center">
                        <h2 className="text-xl font-bold text-white">
                            Tarix topilmadi
                        </h2>
                        <p className="mt-2 text-slate-400">
                            Ushbu stol bo'yicha hali buyurtmalar mavjud emas.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {orders.map((order) => {
                            const hasDiscount = Number(order.discount_amount || 0) > 0

                            return (
                                <div
                                    key={order.id}
                                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-purple-500/40"
                                >
                                    <div>
                                        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                                            <span className="text-lg font-bold text-white">
                                                Order #{order.id}
                                            </span>
                                            <span
                                                className={`rounded-xl px-3 py-1 text-xs font-bold ${
                                                    order.complete
                                                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                                        : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                                }`}
                                            >
                                                {order.complete ? "Yakunlangan" : "Jarayonda"}
                                            </span>
                                        </div>

                                        <div className="space-y-3 text-sm mb-6">
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500">Restaurant</span>
                                                <span className="font-semibold text-slate-200">
                                                    {order.restaurant_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500">Stol</span>
                                                <span className="rounded-xl bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300">
                                                    {order.table_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500">Sana</span>
                                                <span className="text-xs text-slate-400 font-medium">
                                                    {formatDate(order.created)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between border-t border-slate-800 pt-3 mb-4">
                                            <span className="text-xs text-slate-500 font-semibold">Total Price</span>

                                            {hasDiscount ? (
                                                <div className="flex flex-col text-right">
                                                    <span className="text-xs text-slate-500 line-through">
                                                        {formatCurrency(order.total_price)}
                                                    </span>
                                                    <span className="text-base font-black text-emerald-400">
                                                        {formatCurrency(order.final_price)}
                                                    </span>
                                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-400 justify-end mt-0.5">
                                                        <Percent size={10} /> {order.flash_sale_title || "Chegirma"} (-{formatCurrency(order.discount_amount)})
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-lg font-bold text-purple-400">
                                                    {formatCurrency(order.total_price)}
                                                </span>
                                            )}
                                        </div>

                                        <Link
                                            to={`/order/${order.id}`}
                                            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-purple-500/30 bg-purple-500/10 py-3 text-center text-sm font-bold text-purple-400 transition hover:bg-purple-500 hover:text-white"
                                        >
                                            View Check →
                                        </Link>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}

export default TableHistory