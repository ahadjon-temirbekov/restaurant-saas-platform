
import React, { useMemo, useState } from "react"
import {
    useQuery,
    useMutation,
    useQueryClient,
    keepPreviousData,
} from "@tanstack/react-query"
import API from "../../api"
import { Link } from "react-router-dom"
import {
    Search,
    Plus,
    Utensils,
    MapPin,
    Phone,
    Trash2,
    Pencil,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Store,
    Crown,
    Users,
    Loader2,
    AlertCircle,
    RefreshCw,
    X,
    CalendarDays,
} from "lucide-react"

const RestaurantList = () => {
    const queryClient = useQueryClient()
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState("")
    const [deletingId, setDeletingId] = useState(null)

    // Fetch restaurants belonging to current user
    const {
        data,
        isLoading,
        isError,
        error,
        isFetching,
        refetch,
    } = useQuery({
        queryKey: ["my-restaurants", page],
        queryFn: async () => {
            const res = await API.get("restaurants/my_restaurants/", {
                params: { page },
            })
            return res.data
        },
        placeholderData: keepPreviousData,
    })

    // Delete restaurant
    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            await API.delete(`restaurants/${id}/`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["my-restaurants"],
            })
            setDeletingId(null)
        },
        onError: (err) => {
            console.error("Delete error:", err)
            alert(
                err.response?.data?.detail ||
                "Restoranni o'chirishda xatolik yuz berdi."
            )
            setDeletingId(null)
        },
    })

    const handleDelete = (restaurant) => {
        const confirmed = window.confirm(
            `"${restaurant.name}" restoranini o'chirishni tasdiqlaysizmi?`
        )

        if (confirmed) {
            setDeletingId(restaurant.id)
            deleteMutation.mutate(restaurant.id)
        }
    }

    const restaurants = data?.results || []
    const totalCount = data?.count || 0

    // Search on current page
    const filteredRestaurants = useMemo(() => {
        const query = search.trim().toLowerCase()

        if (!query) return restaurants

        return restaurants.filter((restaurant) =>
            [
                restaurant.name,
                restaurant.address,
                restaurant.phone,
                restaurant.role,
            ]
                .filter(Boolean)
                .some((value) => value.toLowerCase().includes(query))
        )
    }, [restaurants, search])

    const ownerCount = restaurants.filter(
        (item) => item.role === "OWNER"
    ).length

    const employeeCount = restaurants.filter(
        (item) => item.role === "EMPLOYEE"
    ).length

    const formatDate = (date) => {
        if (!date) return "Sana mavjud emas"

        return new Intl.DateTimeFormat("uz-UZ", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }).format(new Date(date))
    }

    // Loading
    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 p-6">
                <div className="max-w-7xl mx-auto animate-pulse">
                    <div className="h-10 w-64 bg-slate-800 rounded-xl mb-4" />
                    <div className="h-5 w-96 max-w-full bg-slate-800 rounded-lg mb-10" />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="h-28 rounded-2xl bg-slate-900 border border-slate-800"
                            />
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((item) => (
                            <div
                                key={item}
                                className="h-64 rounded-3xl bg-slate-900 border border-slate-800"
                            />
                        ))}
                    </div>
                </div>
            </div>
        )
    }

    // Error
    if (isError) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5">
                <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-5">
                        <AlertCircle size={32} className="text-red-400" />
                    </div>

                    <h2 className="text-xl font-bold text-white mb-2">
                        Ma'lumotlarni yuklashda xatolik
                    </h2>

                    <p className="text-slate-400 text-sm mb-6">
                        {error?.response?.data?.detail ||
                            error?.message ||
                            "Server bilan aloqa o'rnatilmadi."}
                    </p>

                    <button
                        onClick={() => refetch()}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition"
                    >
                        <RefreshCw size={17} />
                        Qayta urinish
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-8 md:px-8 md:py-10">
            <div className="max-w-7xl mx-auto">

                {/* HEADER */}
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">

                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold tracking-wide mb-4">
                            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                            RESTAURANT MANAGEMENT
                        </div>

                        <h1 className="text-3xl md:text-5xl font-black tracking-tight">
                            Mening{" "}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">
                                restoranlarim
                            </span>
                        </h1>

                        <p className="text-slate-400 mt-3 text-sm md:text-base">
                            Restoranlaringizni bir joydan boshqaring va nazorat qiling.
                        </p>
                    </div>

                    <Link
                        to="/restaurant/create"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-lg shadow-purple-600/20 hover:shadow-purple-500/30 hover:-translate-y-0.5 transition-all"
                    >
                        <Plus size={20} />
                        Yangi restoran
                    </Link>
                </div>

                {/* STATISTICS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-9">

                    <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <div className="absolute -right-8 -top-8 w-28 h-28 bg-purple-500/10 rounded-full blur-2xl" />

                        <div className="relative flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-400">
                                    Jami restoranlar
                                </p>
                                <h3 className="text-3xl font-black mt-2">
                                    {totalCount}
                                </h3>
                            </div>

                            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                                <Store size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-400">
                                    Owner bo'lganlar
                                </p>
                                <h3 className="text-3xl font-black mt-2">
                                    {ownerCount}
                                </h3>
                            </div>

                            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                                <Crown size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-400">
                                    Xodim sifatida
                                </p>
                                <h3 className="text-3xl font-black mt-2">
                                    {employeeCount}
                                </h3>
                            </div>

                            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                                <Users size={24} />
                            </div>
                        </div>
                    </div>

                </div>

                {/* SEARCH AND FILTER */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">

                    <div>
                        <h2 className="text-xl font-bold">
                            Barcha restoranlar
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">
                            {totalCount} ta restoran ro'yxatda
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-sm">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Restoran qidirish..."
                            className="w-full pl-11 pr-11 py-3.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder:text-slate-500 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition"
                        />

                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>
                </div>

                {/* RESTAURANT GRID */}
                <div className={`relative ${isFetching ? "opacity-60" : ""} transition-opacity`}>
                    {filteredRestaurants.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

                            {filteredRestaurants.map((restaurant) => {
                                const isOwner = restaurant.role === "OWNER"
                                const isDeleting = deletingId === restaurant.id

                                return (
                                    <div
                                        key={restaurant.id}
                                        className="group relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 hover:border-purple-500/40 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-500/5 transition-all duration-300"
                                    >
                                        {/* Glow */}
                                        <div className="absolute -top-20 -right-20 w-44 h-44 bg-purple-600/10 rounded-full blur-3xl group-hover:bg-purple-600/20 transition" />

                                        <div className="relative">

                                            {/* CARD TOP */}
                                            <div className="flex items-start justify-between mb-6">

                                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform">
                                                    <Utensils size={27} className="text-white" />
                                                </div>

                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                                                    isOwner
                                                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                                        : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                                                }`}>
                                                    {isOwner ? <Crown size={13} /> : <Users size={13} />}
                                                    {restaurant.role || "MEMBER"}
                                                </span>
                                            </div>

                                            {/* NAME */}
                                            <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-400 transition-colors line-clamp-1">
                                                {restaurant.name}
                                            </h3>

                                            <p className="text-xs text-slate-500 mb-6">
                                                Restaurant ID: #{restaurant.id}
                                            </p>

                                            {/* DETAILS */}
                                            <div className="space-y-4">

                                                <div className="flex items-start gap-3">
                                                    <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-purple-400">
                                                        <Phone size={16} />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p className="text-xs text-slate-500 mb-1">
                                                            Telefon
                                                        </p>
                                                        <p className="text-sm text-slate-300 break-all">
                                                            {restaurant.phone || "Kiritilmagan"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-purple-400">
                                                        <MapPin size={16} />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p className="text-xs text-slate-500 mb-1">
                                                            Manzil
                                                        </p>
                                                        <p className="text-sm text-slate-300 line-clamp-2">
                                                            {restaurant.address || "Manzil kiritilmagan"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-purple-400">
                                                        <CalendarDays size={16} />
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500 mb-1">
                                                            Yaratilgan sana
                                                        </p>
                                                        <p className="text-sm text-slate-300">
                                                            {formatDate(restaurant.created_at)}
                                                        </p>
                                                    </div>
                                                </div>

                                            </div>

                                            {/* ACTIONS */}
                                            <div className="flex items-center gap-2 mt-7 pt-5 border-t border-slate-800">

                                                {isOwner && (
                                                    <>
                                                        <button
                                                            onClick={() => handleDelete(restaurant)}
                                                            disabled={deleteMutation.isPending}
                                                            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition disabled:opacity-50"
                                                            title="O'chirish"
                                                        >
                                                            {isDeleting ? (
                                                                <Loader2 size={18} className="animate-spin" />
                                                            ) : (
                                                                <Trash2 size={18} />
                                                            )}
                                                        </button>

                                                        <Link
                                                            to={`/restaurant/${restaurant.id}/update`}
                                                            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white transition"
                                                            title="Tahrirlash"
                                                        >
                                                            <Pencil size={18} />
                                                        </Link>
                                                    </>
                                                )}

                                                <Link
                                                    to={`/restaurant/${restaurant.id}/table`}
                                                    className="flex-1 h-11 flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-all shadow-lg shadow-purple-600/10"
                                                >
                                                    Restoranga kirish
                                                    <ArrowUpRight size={17} />
                                                </Link>
                                            </div>

                                        </div>
                                    </div>
                                )
                            })}

                        </div>
                    ) : (
                        <div className="bg-slate-900/60 border border-slate-800 border-dashed rounded-3xl py-20 px-5 text-center">

                            <div className="w-20 h-20 rounded-3xl bg-purple-500/10 flex items-center justify-center mx-auto mb-6">
                                <Utensils size={36} className="text-purple-400" />
                            </div>

                            <h3 className="text-xl font-bold text-white mb-2">
                                {search
                                    ? "Restoran topilmadi"
                                    : "Hozircha restoranlar yo'q"}
                            </h3>

                            <p className="text-slate-400 text-sm max-w-sm mx-auto">
                                {search
                                    ? "Boshqa nom, manzil yoki telefon raqami bilan qidirib ko'ring."
                                    : "Birinchi restoraningizni yarating va boshqarishni boshlang."}
                            </p>

                            {search ? (
                                <button
                                    onClick={() => setSearch("")}
                                    className="mt-6 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
                                >
                                    Qidiruvni tozalash
                                </button>
                            ) : (
                                <Link
                                    to="/restaurant/create"
                                    className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition"
                                >
                                    <Plus size={18} />
                                    Restoran yaratish
                                </Link>
                            )}

                        </div>
                    )}
                </div>

                {/* PAGINATION */}
                {(data?.next || data?.previous) && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-10 pt-7 border-t border-slate-800">

                        <p className="text-sm text-slate-500">
                            Jami{" "}
                            <span className="text-white font-bold">
                                {totalCount}
                            </span>{" "}
                            ta restoran
                        </p>

                        <div className="flex items-center gap-3">

                            <button
                                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                disabled={!data?.previous || isFetching}
                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                                <ChevronLeft size={20} />
                            </button>

                            <span className="px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-bold">
                                {page}
                            </span>

                            <button
                                onClick={() => setPage((prev) => prev + 1)}
                                disabled={!data?.next || isFetching}
                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                                <ChevronRight size={20} />
                            </button>

                        </div>
                    </div>
                )}

                {/* FOOTER */}
                <div className="flex items-center justify-center gap-2 mt-12 text-slate-600 text-xs">
                    <Store size={14} />
                    Restaurant Management Platform
                    <span>•</span>
                    <span>Dashboard</span>
                </div>

            </div>
        </div>
    )
}

export default RestaurantList
