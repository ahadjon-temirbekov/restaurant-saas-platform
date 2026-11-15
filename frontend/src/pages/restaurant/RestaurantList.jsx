import React, { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import API from "../../api" // Markaziy API import qilindi
import { Link } from "react-router-dom"

const RestaurantList = () => {
    const queryClient = useQueryClient()
    const [page, setPage] = useState(1)

    // 1. Data fetching
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ["restaurants", page],
        queryFn: async () => {
            const res = await API.get(`restaurants/?page=${page}`)
            return res.data // { count, next, previous, results }
        },
        keepPreviousData: true,
    })

    // 2. React Query Mutation (O'chirish)
    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            await API.delete(`restaurants/${id}/`)
        },
        onSuccess: () => {
            console.log("Restaurant o'chirildi!")
            queryClient.invalidateQueries({ queryKey: ["restaurants"] })
        },
        onError: (err) => {
            console.error(err)
            alert("O'chirishda xatolik yuz berdi!")
        },
    })

    const handleDelete = (id) => {
        if (window.confirm("Rostdan ham ushbu restoranni o'chirmoqchimisiz?")) {
            deleteMutation.mutate(id)
        }
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-slate-700 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400">Restoranlar yuklanmoqda...</p>
                </div>
            </div>
        )
    }

    if (isError) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center">
                    <div className="text-5xl mb-4">😕</div>
                    <h2 className="text-xl font-bold text-white mb-2">Xatolik yuz berdi</h2>
                    <p className="text-slate-400">{error?.message || "Server bilan aloqa yo'q"}</p>
                </div>
            </div>
        )
    }

    const restaurants = data?.results || []
    const totalCount = data?.count || 0

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-10 md:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm mb-4">
                            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                            Restaurant Platform
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight">
                            Discover <span className="text-purple-500">Restaurants</span>
                        </h1>
                        <p className="text-slate-400 mt-3 text-lg">
                            O'zingizga yoqqan restoranlarni kashf qiling 🍽️
                        </p>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4 min-w-[220px]">
                        <p className="text-slate-500 text-sm">Available restaurants</p>
                        <p className="text-2xl font-bold text-white">{totalCount}</p>
                        <Link
                            to="/restaurant/create"
                            className="group flex items-center justify-center gap-2 mt-4 w-full px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/30"
                        >
                            <span className="text-xl leading-none transition-transform duration-300 group-hover:rotate-90">+</span>
                            <span>Create Restaurant</span>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {restaurants.map((restaurant) => (
                        <div
                            key={restaurant.id}
                            className="group relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-purple-500/40 hover:shadow-2xl hover:shadow-purple-500/10"
                        >
                            <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-600/10 rounded-full blur-3xl group-hover:bg-purple-600/20 transition-all"></div>
                            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-2xl shadow-lg shadow-purple-500/20 mb-6">
                                🍽️
                            </div>
                            <div className="relative">
                                <div className="flex items-start justify-between gap-3 mb-3">
                                    <h2 className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                                        {restaurant.name}
                                    </h2>
                                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                                        Open
                                    </span>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <p className="text-slate-400">📞 {restaurant.phone}</p>
                                    <p className="text-slate-400">📍 {restaurant.address}</p>
                                </div>
                                <div className="flex items-center justify-between gap-2 mt-7 pt-5 border-t border-slate-800">
                                    <button
                                        onClick={() => handleDelete(restaurant.id)}
                                        disabled={deleteMutation.isPending}
                                        className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 text-sm font-semibold transition-all duration-300 disabled:opacity-50"
                                    >
                                        🗑 Delete
                                    </button>
                                    <Link
                                        to={`/restaurant/${restaurant.id}/update`}
                                        className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white hover:border-amber-500 text-sm font-semibold transition-all duration-300"
                                    >
                                        ✏️ Update
                                    </Link>
                                    <Link
                                        to={`/restaurant/${restaurant.id}/table`}
                                        className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20"
                                    >
                                        View →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {restaurants.length === 0 && (
                    <div className="text-center py-20">
                        <div className="text-6xl mb-5">🍽️</div>
                        <h2 className="text-2xl font-bold">Restaurant topilmadi</h2>
                        <p className="text-slate-400 mt-2">Hozircha restoranlar mavjud emas.</p>
                        <Link
                            to="/restaurant/create"
                            className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/25"
                        >
                            <span className="text-xl">+</span>
                            Create Restaurant
                        </Link>
                    </div>
                )}

                {(data?.next || data?.previous) && (
                    <div className="flex items-center justify-center gap-4 mt-12">
                        <button
                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                            disabled={!data?.previous}
                            className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-40 transition-all font-semibold text-sm"
                        >
                            ← Oldingi
                        </button>
                        <span className="text-slate-400 text-sm font-medium">
                            Sahifa: <span className="text-white font-bold">{page}</span>
                        </span>
                        <button
                            onClick={() => setPage((prev) => prev + 1)}
                            disabled={!data?.next}
                            className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-40 transition-all font-semibold text-sm"
                        >
                            Keyingi →
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default RestaurantList