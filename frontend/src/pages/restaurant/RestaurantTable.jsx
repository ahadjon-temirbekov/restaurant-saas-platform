import React, { useEffect, useState } from "react"
import API from "../../api" // Markaziy API import qilindi
import { useParams, Link } from "react-router-dom"

const RestaurantTable = () => {
    const { id } = useParams()

    const [restaurant, setRestaurant] = useState(null)
    const [tables, setTables] = useState([])
    const [totalTables, setTotalTables] = useState(0)
    const [nextPage, setNextPage] = useState(null)
    const [previousPage, setPreviousPage] = useState(null)
    const [loading, setLoading] = useState(true)
    const [deletingId, setDeletingId] = useState(null)

    // Restaurant olish
    useEffect(() => {
        const getRestaurant = async () => {
            try {
                const response = await API.get(`restaurants/${id}/`)
                setRestaurant(response.data)
            } catch (error) {
                console.log(error)
            }
        }

        getRestaurant()
    }, [id])

    // Tables olish
    const getTables = async (customUrl = null) => {
        try {
            setLoading(true)
            // Agar sahifalash uchun maxsus URL kelmasa, standart endpoint ishlatiladi
            let endpoint = `restaurants/${id}/table/`
            if (customUrl) {
                // To'liq URL kelsa, oxirgi qismini ajratib olamiz yoki API to'g'ridan-to'g'ri ishlatiladi
                const urlObj = new URL(customUrl)
                endpoint = `restaurants/${id}/table/${urlObj.search}`
            }

            const response = await API.get(endpoint)
            const data = response.data

            setTables(data.results || [])
            setTotalTables(data.count || 0)
            setNextPage(data.next)
            setPreviousPage(data.previous)
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getTables()
    }, [id])

    // Table delete
    const deleteTable = async (tableId) => {
        const confirmDelete = window.confirm("Bu stolni o'chirishni xohlaysizmi?")
        if (!confirmDelete) return

        try {
            setDeletingId(tableId)
            await API.delete(`tables/${tableId}/`)
            getTables()
        } catch (error) {
            console.log(error)
            alert("Stolni o'chirishda xatolik yuz berdi!")
        } finally {
            setDeletingId(null)
        }
    }

    if (loading || !restaurant) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                <div className="text-center">
                    <div className="w-14 h-14 border-4 border-slate-800 border-t-purple-500 rounded-full animate-spin mx-auto mb-5"></div>
                    <p className="text-slate-400 text-lg">
                        Restaurant va tables yuklanmoqda...
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-8 md:px-8 md:py-12">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm mb-4">
                            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                            Restaurant Tables
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight">
                            {restaurant.name}
                            <span className="text-purple-500"> Tables</span>
                        </h1>
                        <p className="text-slate-400 mt-3 text-lg">
                            {restaurant.address} restoranidagi mavjud stollar
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-6 py-4 min-w-[160px]">
                            <p className="text-slate-500 text-sm">Total tables</p>
                            <p className="text-3xl font-black text-white">{totalTables}</p>
                        </div>
                        <Link
                            to={`/restaurant/${id}/table/create`}
                            className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-lg shadow-purple-500/20 transition-all duration-300 hover:-translate-y-1"
                        >
                            <span className="text-xl">+</span>
                            Create Table
                        </Link>
                    </div>
                </div>

                {tables.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {tables.map((table) => (
                                <div
                                    key={table.id}
                                    className="group relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 transition-all duration-300 hover:-translate-y-2 hover:border-purple-500/40 hover:shadow-2xl hover:shadow-purple-500/10"
                                >
                                    <div className="absolute -top-20 -right-20 h-40 w-40 rounded-full bg-purple-600/10 blur-3xl transition-all duration-500 group-hover:bg-purple-600/20"></div>
                                    <div className="relative">
                                        <div className="mb-6 flex items-start justify-between">
                                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-purple-600 to-indigo-600 text-2xl shadow-lg shadow-purple-500/20">
                                                🪑
                                            </div>
                                            <span className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-600">
                                                #{table.id}
                                            </span>
                                        </div>

                                        <h2 className="mb-5 text-2xl font-bold text-white transition-colors duration-300 group-hover:text-purple-400">
                                            {table.name}
                                        </h2>

                                        <div className="mb-5">
                                            <p className="mb-1 text-xs text-slate-500">Restaurant</p>
                                            <p className="text-sm font-semibold text-purple-400">
                                                {table.restaurant_name || restaurant.name}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-slate-500">Status</span>
                                            <span
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                                    table.status
                                                        ? "border-red-500/20 bg-red-500/10 text-red-400"
                                                        : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                                                }`}
                                            >
                                                {table.status ? "Occupied" : "Available"}
                                            </span>
                                        </div>

                                        <div className="mt-6 border-t border-slate-800 pt-5">
                                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                <span className="text-sm text-slate-600">
                                                    Table #{table.id}
                                                </span>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Link
                                                        to={`/restaurant/${table.restaurant}/table/${table.id}/product`}
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-300 transition-all hover:bg-slate-700 hover:text-white"
                                                    >
                                                        View
                                                    </Link>
                                                    <Link
                                                        to={`/table/${table.id}/history`}
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-400 transition-all hover:bg-amber-500/20 hover:text-amber-300"
                                                    >
                                                        History
                                                    </Link>
                                                    <Link
                                                        to={`/restaurant/table/${table.id}/update`}
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 px-3 py-2 text-xs font-medium text-purple-400 transition-all hover:bg-purple-500/20 hover:text-purple-300"
                                                    >
                                                        Update
                                                    </Link>
                                                    <button
                                                        onClick={() => deleteTable(table.id)}
                                                        disabled={deletingId === table.id}
                                                        className="inline-flex items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition-all hover:bg-red-500 hover:text-white disabled:opacity-50"
                                                    >
                                                        {deletingId === table.id ? "Deleting..." : "Delete"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-center gap-4 mt-10">
                            <button
                                onClick={() => getTables(previousPage)}
                                disabled={!previousPage}
                                className="px-5 py-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 font-semibold transition-all hover:bg-slate-800 disabled:opacity-40"
                            >
                                ← Previous
                            </button>
                            <div className="px-5 py-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 font-semibold">
                                {tables.length} / {totalTables}
                            </div>
                            <button
                                onClick={() => getTables(nextPage)}
                                disabled={!nextPage}
                                className="px-5 py-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 font-semibold transition-all hover:bg-slate-800 disabled:opacity-40"
                            >
                                Next →
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl py-20 px-6 text-center">
                        <div className="w-20 h-20 mx-auto rounded-3xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-4xl mb-6">
                            🪑
                        </div>
                        <h2 className="text-2xl font-bold text-white">Stol topilmadi</h2>
                        <p className="text-slate-400 mt-2 mb-7">
                            {restaurant.name} restoranida hozircha stol mavjud emas.
                        </p>
                        <Link
                            to={`/restaurant/${id}/table/create`}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-all duration-300"
                        >
                            + Create First Table
                        </Link>
                    </div>
                )}

                <div className="mt-10">
                    <Link
                        to="/restaurant/list"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white font-semibold transition-all duration-300"
                    >
                        ← Back to Restaurant
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default RestaurantTable