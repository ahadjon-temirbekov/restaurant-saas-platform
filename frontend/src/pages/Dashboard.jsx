import React, { useEffect, useState } from "react"
import api from "../api"
import {
    Store,
    Table2,
    Utensils,
    ShoppingBag,
    TrendingUp,
    Clock3,
    CheckCircle2,
    ArrowRight,
    CalendarDays,
    RefreshCw,
    AlertCircle,
    CircleDollarSign,
    Activity,
    Percent
} from "lucide-react"
import { Link } from "react-router-dom"

const formatMoney = (amount) =>
    `${Number(amount || 0).toLocaleString("uz-UZ")} so'm`

const formatDate = (date) => {
    if (!date) return "Sana mavjud emas"

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
        return "Sana mavjud emas"
    }

    return parsedDate.toLocaleString("uz-UZ", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    })
}

const Dashboard = () => {
    const [statistics, setStatistics] = useState({
        restaurants: 0,
        tables: 0,
        products: 0,
        orders: 0
    })

    const [orders, setOrders] = useState([])
    const [lastOrdersCount, setLastOrdersCount] = useState(5)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const fetchStatistics = async (count) => {
        setLoading(true)
        setError("")

        try {
            const response = await api.get(
                `/statistics/`,
                {
                    params: {
                        last_orders_count: count
                    }
                }
            )

            const data = response.data

            setStatistics({
                restaurants: data.restaurants ?? 0,
                tables: data.tables ?? 0,
                products: data.products ?? 0,
                orders: data.orders ?? 0
            })

            setOrders(
                Array.isArray(data.last_order_serializer)
                    ? data.last_order_serializer
                    : []
            )
        } catch (err) {
            console.error("Statistics API error:", err)

            setError(
                err.response?.data?.detail ||
                "Ma'lumotlarni olishda xatolik yuz berdi."
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStatistics(lastOrdersCount)
    }, [lastOrdersCount])

    const stats = [
        {
            title: "Restoranlar",
            value: statistics.restaurants,
            icon: Store,
            description: "Barcha restoranlar",
            color: "from-purple-600 to-indigo-600",
            glow: "group-hover:shadow-purple-500/10"
        },
        {
            title: "Stollar",
            value: statistics.tables,
            icon: Table2,
            description: "Jami stollar",
            color: "from-blue-600 to-cyan-600",
            glow: "group-hover:shadow-blue-500/10"
        },
        {
            title: "Mahsulotlar",
            value: statistics.products,
            icon: Utensils,
            description: "Menyudagi mahsulotlar",
            color: "from-emerald-600 to-teal-600",
            glow: "group-hover:shadow-emerald-500/10"
        },
        {
            title: "Buyurtmalar",
            value: statistics.orders,
            icon: ShoppingBag,
            description: "Jami buyurtmalar",
            color: "from-orange-500 to-pink-600",
            glow: "group-hover:shadow-orange-500/10"
        }
    ]

    return (
        <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-8">

                {/* Header */}
                <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div>
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1.5 text-sm text-purple-400">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-purple-500" />
                            Restaurant Platform
                        </div>

                        <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                            Dashboard{" "}
                            <span className="text-purple-500">Overview</span>
                        </h1>

                        <p className="mt-3 text-sm text-slate-400 sm:text-base">
                            Restoran tizimingizni bir joydan boshqaring 🍽️
                        </p>
                    </div>

                    <button
                        onClick={() => fetchStatistics(lastOrdersCount)}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold transition hover:border-purple-500/40 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 md:self-auto"
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? "animate-spin" : ""}
                        />
                        Yangilash
                    </button>
                </header>

                {/* Error */}
                {error && (
                    <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
                        <AlertCircle size={20} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="font-semibold">Xatolik yuz berdi</p>
                            <p className="mt-1 text-sm">{error}</p>
                        </div>
                    </div>
                )}

                {/* Statistics */}
                <section>
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold">
                                Umumiy statistika
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                API orqali olingan ma'lumotlar
                            </p>
                        </div>

                        <Activity size={22} className="text-purple-400" />
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        {stats.map((stat) => {
                            const Icon = stat.icon

                            return (
                                <div
                                    key={stat.title}
                                    className={`group relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-purple-500/30 ${stat.glow}`}
                                >
                                    <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-purple-500/5 blur-3xl transition group-hover:bg-purple-500/10" />

                                    <div className="relative">
                                        <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${stat.color} shadow-lg`}>
                                            <Icon size={25} />
                                        </div>

                                        <p className="text-sm font-medium text-slate-400">
                                            {stat.title}
                                        </p>

                                        <div className="mt-2 flex items-end justify-between gap-3">
                                            <h3 className="text-3xl font-black tracking-tight">
                                                {loading ? (
                                                    <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-slate-800" />
                                                ) : (
                                                    stat.value.toLocaleString("uz-UZ")
                                                )}
                                            </h3>

                                            <span className="pb-1 text-xs text-slate-500">
                                                <TrendingUp
                                                    size={15}
                                                    className="inline text-emerald-400"
                                                />{" "}
                                                Jami
                                            </span>
                                        </div>

                                        <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">
                                            {stat.description}
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </section>

                {/* Orders */}
                <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 xl:col-span-2">
                        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                                        <ShoppingBag size={20} />
                                    </div>

                                    <h2 className="text-xl font-bold">
                                        So'nggi buyurtmalar
                                    </h2>
                                </div>

                                <p className="mt-2 text-sm text-slate-500">
                                    Eng oxirgi yaratilgan buyurtmalar tarixi va chegirmalar
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
                                    <span className="text-xs text-slate-400">
                                        Ko'rsatish:
                                    </span>

                                    <select
                                        value={lastOrdersCount}
                                        onChange={(e) =>
                                            setLastOrdersCount(
                                                Number(e.target.value)
                                            )
                                        }
                                        className="cursor-pointer bg-transparent text-sm font-semibold text-purple-400 outline-none"
                                    >
                                        <option value={5} className="bg-slate-900">5 ta</option>
                                        <option value={10} className="bg-slate-900">10 ta</option>
                                        <option value={20} className="bg-slate-900">20 ta</option>
                                    </select>
                                </label>

                                <Link
                                    to="/orders"
                                    className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-purple-500"
                                >
                                    Barchasi
                                    <ArrowRight size={16} />
                                </Link>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex min-h-[280px] items-center justify-center">
                                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-purple-500" />
                            </div>
                        ) : orders.length === 0 ? (
                            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950 px-5 text-center">
                                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-slate-600">
                                    <ShoppingBag size={30} />
                                </div>

                                <h3 className="font-semibold text-slate-300">
                                    Buyurtmalar mavjud emas
                                </h3>

                                <p className="mt-2 text-sm text-slate-500">
                                    Hozircha ko'rsatish uchun buyurtma topilmadi.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {orders.map((order) => {
                                    const hasDiscount = Number(order.discount_amount || 0) > 0

                                    return (
                                        <Link
                                            key={order.id}
                                            to={`/order/${order.id}`}
                                            className="group flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-950 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-purple-500/30 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-400 transition group-hover:bg-purple-600 group-hover:text-white">
                                                    <ShoppingBag size={21} />
                                                </div>

                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="font-bold">
                                                            Buyurtma #{order.id}
                                                        </h3>

                                                        <span className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                                            order.complete
                                                                ? "bg-emerald-500/10 text-emerald-400"
                                                                : "bg-amber-500/10 text-amber-400"
                                                        }`}>
                                                            {order.complete
                                                                ? "Yakunlangan"
                                                                : "Faol"}
                                                        </span>
                                                    </div>

                                                    <p className="mt-1 truncate text-sm text-slate-400">
                                                        {order.restaurant_name || `Restoran #${order.restaurant}`}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {order.table_name || `Stol #${order.table}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                                                <div className="sm:text-right">
                                                    {hasDiscount ? (
                                                        <div className="flex flex-col">
                                                            <span className="text-xs text-slate-500 line-through">
                                                                {formatMoney(order.total_price)}
                                                            </span>
                                                            <span className="font-black text-emerald-400 text-base">
                                                                {formatMoney(order.final_price)}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 mt-0.5">
                                                                <Percent size={10} /> {order.flash_sale_title || "Chegirma"} (-{formatMoney(order.discount_amount)})
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <p className="font-bold text-white">
                                                            {formatMoney(order.total_price)}
                                                        </p>
                                                    )}

                                                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 sm:justify-end">
                                                        <CalendarDays size={13} />
                                                        {formatDate(order.created)}
                                                    </p>
                                                </div>

                                                <ArrowRight
                                                    size={17}
                                                    className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400"
                                                />
                                            </div>
                                        </Link>
                                    )
                                })}
                            </div>
                        )}

                        {!loading && orders.length > 0 && (
                            <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                                <Clock3 size={14} />
                                <span>
                                    Oxirgi {orders.length} ta buyurtma ko'rsatilmoqda
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Quick Actions */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                                <TrendingUp size={20} />
                            </div>

                            <div>
                                <h2 className="text-xl font-bold">
                                    Tezkor amallar
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Kerakli bo'limga o'ting
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-3">
                            <Link
                                to="/restaurant/create"
                                className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 transition hover:border-purple-500/30 hover:bg-purple-500/5"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 transition group-hover:bg-purple-600 group-hover:text-white">
                                    <Store size={20} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                        Restoran qo'shish
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Yangi restoran yarating
                                    </p>
                                </div>

                                <ArrowRight size={16} className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400" />
                            </Link>

                            <Link
                                to="/products"
                                className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 transition hover:border-purple-500/30 hover:bg-purple-500/5"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 transition group-hover:bg-emerald-600 group-hover:text-white">
                                    <Utensils size={20} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                        Mahsulotlar
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Menyuni boshqaring
                                    </p>
                                </div>

                                <ArrowRight size={16} className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400" />
                            </Link>

                            <Link
                                to="/tables"
                                className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 transition hover:border-purple-500/30 hover:bg-purple-500/5"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-600 group-hover:text-white">
                                    <Table2 size={20} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                        Stol va joylar
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Stollarni boshqaring
                                    </p>
                                </div>

                                <ArrowRight size={16} className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400" />
                            </Link>

                            <Link
                                to="/orders"
                                className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 transition hover:border-purple-500/30 hover:bg-purple-500/5"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 transition group-hover:bg-orange-600 group-hover:text-white">
                                    <CircleDollarSign size={20} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                        Buyurtmalar
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Buyurtmalar tarixini ko'ring
                                    </p>
                                </div>

                                <ArrowRight size={16} className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400" />
                            </Link>
                        </div>

                        <div className="mt-6 rounded-2xl border border-emerald-500/10 bg-emerald-500/5 p-4">
                            <div className="flex items-center gap-2 text-emerald-400">
                                <CheckCircle2 size={18} />
                                <span className="text-sm font-semibold">
                                    Dashboard tayyor
                                </span>
                            </div>

                            <p className="mt-2 text-xs leading-5 text-slate-400">
                                Statistikalar backend API orqali olinadi.
                                Ma'lumotlarni yangilash uchun yuqoridagi
                                tugmadan foydalaning.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="flex flex-col gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                    <p>Restaurant Management System</p>
                    <p className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Statistikalar API orqali yangilanadi
                    </p>
                </footer>
            </div>
        </div>
    )
}

export default Dashboard