
import React, { useCallback, useEffect, useState } from "react"
import API from "../../api"
import { Link } from "react-router-dom"
import {
    Search, X, Plus, Armchair, Pencil, Trash2, History,
    Eye, ChevronLeft, ChevronRight, SlidersHorizontal,
    Store, RefreshCw, CheckCircle2, CircleDot, LayoutGrid,
    TrendingUp, Activity
} from "lucide-react"

const PAGE_SIZE = 6

const Tables = () => {
    const [tables, setTables] = useState([])
    const [restaurants, setRestaurants] = useState([])

    const [selectedRestaurant, setSelectedRestaurant] = useState("")
    const [selectedStatus, setSelectedStatus] = useState("")
    const [searchInput, setSearchInput] = useState("")
    const [search, setSearch] = useState("")

    const [statistics, setStatistics] = useState({
        total_tables_count: 0,
        busy_tables_count: 0,
        empty_tables_count: 0
    })

    const [loading, setLoading] = useState(true)
    const [statsLoading, setStatsLoading] = useState(true)
    const [error, setError] = useState("")
    const [count, setCount] = useState(0)

    const [nextPage, setNextPage] = useState(null)
    const [previousPage, setPreviousPage] = useState(null)
    const [currentPage, setCurrentPage] = useState(1)

    // Search debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim())
        }, 400)

        return () => clearTimeout(timer)
    }, [searchInput])

    // Pagination URL ichidan page olish
    const getPageNumber = (url) => {
        if (!url) return 1

        try {
            return Number(
                new URL(url, window.location.origin).searchParams.get("page")
            ) || 1
        } catch {
            return 1
        }
    }

    // Restaurantlarni olish
    const fetchRestaurants = async () => {
        try {
            const response = await API.get("restaurants/restaurant_list/")
            const data = response.data

            setRestaurants(
                Array.isArray(data) ? data : data.results || []
            )
        } catch (err) {
            console.error("Restaurant error:", err)
        }
    }

    // Umumiy filter parametrlarini yaratish
    const getFilterParams = () => {
        const params = new URLSearchParams()

        if (selectedRestaurant) {
            params.append("restaurant", selectedRestaurant)
        }

        if (selectedStatus !== "") {
            params.append("status", selectedStatus)
        }

        if (search) {
            params.append("search", search)
        }

        return params
    }

    // Tablelarni olish
    const fetchTablesData = useCallback(async (page = 1, url = null) => {
        try {
            setLoading(true)
            setError("")

            let endpoint = url

            if (!endpoint) {
                const params = getFilterParams()
                params.append("page", page)
                endpoint = `tables/?${params.toString()}`
            }

            const response = await API.get(endpoint)
            const data = response.data

            if (Array.isArray(data.results)) {
                setTables(data.results)
                setCount(data.count ?? data.results.length)
                setNextPage(data.next)
                setPreviousPage(data.previous)
            } else {
                const results = Array.isArray(data) ? data : []

                setTables(results)
                setCount(results.length)
                setNextPage(null)
                setPreviousPage(null)
            }

            setCurrentPage(getPageNumber(endpoint))
        } catch (err) {
            console.error("Table error:", err)
            setError("Stollarni yuklashda xatolik yuz berdi.")
        } finally {
            setLoading(false)
        }
    }, [selectedRestaurant, selectedStatus, search])

    // Backenddan statistika olish
    const fetchStatistics = useCallback(async () => {
        try {
            setStatsLoading(true)

            const params = getFilterParams()

            const response = await API.get(
                `tables/statistics/?${params.toString()}`
            )

            setStatistics(response.data)
        } catch (err) {
            console.error("Statistics error:", err)
        } finally {
            setStatsLoading(false)
        }
    }, [selectedRestaurant, selectedStatus, search])

    // Restaurantlarni olish
    useEffect(() => {
        fetchRestaurants()
    }, [])

    // Filter o'zgarganda table va statistics yangilash
    useEffect(() => {
        fetchTablesData(1)
        fetchStatistics()
    }, [fetchTablesData, fetchStatistics])

    // Refresh
    const handleRefresh = () => {
        fetchTablesData(currentPage)
        fetchStatistics()
    }

    // Filterlarni tozalash
    const clearFilters = () => {
        setSelectedRestaurant("")
        setSelectedStatus("")
        setSearchInput("")
        setSearch("")
    }

    // Keyingi sahifa
    const handleNextPage = () => {
        if (!nextPage || loading) return
        fetchTablesData(getPageNumber(nextPage), nextPage)
    }

    // Oldingi sahifa
    const handlePreviousPage = () => {
        if (!previousPage || loading) return
        fetchTablesData(getPageNumber(previousPage), previousPage)
    }

    // Stolni o'chirish
    const handleDelete = async (tableId) => {
        const confirmed = window.confirm(
            "Haqiqatan ham bu stolni o'chirmoqchimisiz?"
        )

        if (!confirmed) return

        try {
            await API.delete(`tables/${tableId}/`)

            fetchStatistics()

            if (tables.length === 1 && currentPage > 1 && previousPage) {
                fetchTablesData(getPageNumber(previousPage), previousPage)
            } else {
                fetchTablesData(currentPage)
            }
        } catch (err) {
            console.error("Delete error:", err)
            window.alert("Stolni o'chirishda xatolik yuz berdi!")
        }
    }

    const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE))

    const hasFilters =
        selectedRestaurant !== "" ||
        selectedStatus !== "" ||
        searchInput !== ""

    const statCards = [
        {
            title: "Jami stollar",
            value: statistics.total_tables_count,
            description: "Barcha mos stollar soni",
            icon: Armchair,
            color: "purple",
            iconBg: "bg-purple-500/10",
            iconColor: "text-purple-400",
            glow: "group-hover:shadow-purple-500/10"
        },
        {
            title: "Band stollar",
            value: statistics.busy_tables_count,
            description: "Hozir foydalanilayotgan stollar",
            icon: CircleDot,
            color: "red",
            iconBg: "bg-red-500/10",
            iconColor: "text-red-400",
            glow: "group-hover:shadow-red-500/10"
        },
        {
            title: "Bo'sh stollar",
            value: statistics.empty_tables_count,
            description: "Foydalanishga tayyor stollar",
            icon: CheckCircle2,
            color: "emerald",
            iconBg: "bg-emerald-500/10",
            iconColor: "text-emerald-400",
            glow: "group-hover:shadow-emerald-500/10"
        }
    ]

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-8">

            {/* HEADER */}
            <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                <div>
                    <div className="mb-3 flex items-center gap-2 text-sm text-purple-400">
                        <LayoutGrid size={17} />
                        <span>Restaurant Management</span>
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Restaurant Tables
                    </h1>

                    <p className="mt-2 text-sm text-slate-400 sm:text-base">
                        Barcha stollarni boshqaring, qidiring va filterlang.
                    </p>
                </div>

                {selectedRestaurant && (
                    <Link
                        to={`/restaurant/${selectedRestaurant}/table/create`}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-purple-600 px-5 py-3 font-semibold shadow-lg shadow-purple-600/20 transition hover:-translate-y-0.5 hover:bg-purple-500"
                    >
                        <Plus size={19} />
                        Add New Table
                    </Link>
                )}
            </div>

            {/* STATISTICS */}
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {statCards.map((stat, index) => {
                    const Icon = stat.icon

                    return (
                        <div
                            key={stat.title}
                            className={`group relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl ${stat.glow}`}
                        >
                            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-purple-500/[0.03] blur-3xl transition group-hover:bg-purple-500/[0.08]" />

                            <div className="relative flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-400">
                                        {stat.title}
                                    </p>

                                    <div className="mt-4 flex items-center gap-3">
                                        {statsLoading ? (
                                            <div className="h-10 w-20 animate-pulse rounded-lg bg-slate-800" />
                                        ) : (
                                            <h2 className={`text-4xl font-bold tracking-tight ${stat.iconColor}`}>
                                                {stat.value}
                                            </h2>
                                        )}

                                        <span className="rounded-lg bg-slate-800/80 p-1.5 text-slate-400">
                                            <TrendingUp size={15} />
                                        </span>
                                    </div>

                                    <p className="mt-3 text-xs text-slate-500">
                                        {stat.description}
                                    </p>
                                </div>

                                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${stat.iconBg} ${stat.iconColor} transition duration-300 group-hover:scale-110`}>
                                    <Icon size={27} strokeWidth={1.8} />
                                </div>
                            </div>

                            <div className="relative mt-6 h-1 overflow-hidden rounded-full bg-slate-800">
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ${
                                        index === 0 ? "bg-purple-500 w-full" :
                                        index === 1 ? "bg-red-500" : "bg-emerald-500"
                                    }`}
                                    style={{
                                        width: statsLoading ? "0%" :
                                            `${statistics.total_tables_count
                                                ? (stat.value / statistics.total_tables_count) * 100
                                                : 0}%`
                                    }}
                                />
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* FILTER SECTION */}
            <div className="mb-8 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl shadow-black/10 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
                            <SlidersHorizontal size={20} />
                        </div>
                        <div>
                            <h2 className="font-semibold">Search & Filters</h2>
                            <p className="text-xs text-slate-500">
                                Kerakli stollarni tezda toping
                            </p>
                        </div>
                    </div>

                    {hasFilters && (
                        <button
                            onClick={clearFilters}
                            className="inline-flex items-center gap-2 self-start text-sm text-purple-400 transition hover:text-purple-300 sm:self-auto"
                        >
                            <X size={16} />
                            Clear filters
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                    {/* SEARCH */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Search
                        </label>
                        <div className="relative">
                            <Search
                                size={19}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                            />
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Stol yoki restaurant nomi..."
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
                            />
                        </div>
                    </div>

                    {/* RESTAURANT FILTER */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Restaurant
                        </label>
                        <div className="relative">
                            <Store
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                            />
                            <select
                                value={selectedRestaurant}
                                onChange={(e) => setSelectedRestaurant(e.target.value)}
                                className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
                            >
                                <option value="">All Restaurants</option>
                                {restaurants.map((restaurant) => (
                                    <option key={restaurant.id} value={restaurant.id}>
                                        {restaurant.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* STATUS FILTER */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Table Status
                        </label>
                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
                        >
                            <option value="">All Statuses</option>
                            <option value="True">Occupied</option>
                            <option value="False">Available</option>
                        </select>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Active filters:</span>

                    {!hasFilters && (
                        <span className="rounded-lg bg-slate-800 px-3 py-1.5">
                            No filters applied
                        </span>
                    )}

                    {searchInput && (
                        <span className="rounded-lg bg-purple-500/10 px-3 py-1.5 text-purple-300">
                            Search: {searchInput}
                        </span>
                    )}

                    {selectedRestaurant && (
                        <span className="rounded-lg bg-purple-500/10 px-3 py-1.5 text-purple-300">
                            Restaurant: {
                                restaurants.find(
                                    (r) => String(r.id) === String(selectedRestaurant)
                                )?.name
                            }
                        </span>
                    )}

                    {selectedStatus !== "" && (
                        <span className="rounded-lg bg-purple-500/10 px-3 py-1.5 text-purple-300">
                            Status: {selectedStatus === "True" ? "Occupied" : "Available"}
                        </span>
                    )}
                </div>
            </div>

            {/* TABLES HEADING */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold">All Tables</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {count} ta stol topildi
                    </p>
                </div>

                <button
                    onClick={handleRefresh}
                    disabled={loading || statsLoading}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-slate-400 transition hover:border-purple-500 hover:text-purple-400 disabled:opacity-50"
                    title="Refresh"
                >
                    <RefreshCw
                        size={18}
                        className={loading || statsLoading ? "animate-spin" : ""}
                    />
                </button>
            </div>

            {/* LOADING / ERROR / EMPTY */}
            {loading ? (
                <div className="flex min-h-[300px] items-center justify-center">
                    <div className="h-11 w-11 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500" />
                </div>
            ) : error ? (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
                    <p className="text-red-400">{error}</p>
                    <button
                        onClick={handleRefresh}
                        className="mt-4 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-700"
                    >
                        Try Again
                    </button>
                </div>
            ) : tables.length === 0 ? (
                <div className="rounded-3xl border border-slate-800 bg-slate-900 px-5 py-16 text-center">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400">
                        <Armchair size={32} />
                    </div>
                    <h3 className="text-xl font-bold">No Tables Found</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                        Siz tanlagan filterlar bo'yicha stol topilmadi.
                        Filterlarni o'zgartirib qayta urinib ko'ring.
                    </p>
                    {hasFilters && (
                        <button
                            onClick={clearFilters}
                            className="mt-6 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold transition hover:bg-purple-500"
                        >
                            Clear All Filters
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* TABLE CARDS */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {tables.map((table) => (
                            <div
                                key={table.id}
                                className="group rounded-3xl border border-slate-800 bg-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-500/5"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400 transition group-hover:bg-purple-500/20">
                                        <Armchair size={27} />
                                    </div>

                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                            table.status
                                                ? "bg-red-500/10 text-red-400"
                                                : "bg-emerald-500/10 text-emerald-400"
                                        }`}
                                    >
                                        <span className={`h-1.5 w-1.5 rounded-full ${
                                            table.status ? "bg-red-400" : "bg-emerald-400"
                                        }`} />
                                        {table.status ? "Occupied" : "Available"}
                                    </span>
                                </div>

                                <div className="mt-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xl font-bold">
                                            {table.name}
                                        </h3>
                                        <span className="text-xs text-slate-600">
                                            #{table.id}
                                        </span>
                                    </div>

                                    <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                                        <p className="mb-1 text-xs text-slate-500">
                                            Restaurant
                                        </p>
                                        <p className="flex items-center gap-2 text-sm font-semibold text-purple-400">
                                            <Store size={15} />
                                            {table.restaurant_name}
                                        </p>
                                    </div>
                                </div>

                                {/* ACTIONS */}
                                <div className="mt-5 grid grid-cols-2 gap-2">
                                    <Link
                                        to={`/restaurant/${table.restaurant}/table/${table.id}/product`}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-xs font-semibold text-slate-300 transition hover:border-purple-500/50 hover:text-purple-400"
                                    >
                                        <Eye size={15} />
                                        View
                                    </Link>

                                    <Link
                                        to={`/table/${table.id}/history`}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-xs font-semibold text-amber-400 transition hover:border-amber-500/50"
                                    >
                                        <History size={15} />
                                        History
                                    </Link>

                                    <Link
                                        to={`/restaurant/table/${table.id}/update`}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-xs font-semibold text-blue-400 transition hover:border-blue-500/50"
                                    >
                                        <Pencil size={15} />
                                        Edit
                                    </Link>

                                    <button
                                        onClick={() => handleDelete(table.id)}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-xs font-semibold text-red-400 transition hover:border-red-500/50 hover:bg-red-500/5"
                                    >
                                        <Trash2 size={15} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* PAGINATION */}
                    <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:flex-row">
                        <p className="text-sm text-slate-400">
                            Jami{" "}
                            <span className="font-bold text-white">{count}</span>
                            {" "}ta stol
                        </p>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={handlePreviousPage}
                                disabled={!previousPage || loading}
                                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm font-semibold transition hover:border-purple-500 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <ChevronLeft size={17} />
                                Previous
                            </button>

                            <span className="min-w-[90px] text-center text-sm font-medium text-slate-400">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                onClick={handleNextPage}
                                disabled={!nextPage || loading}
                                className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                Next
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

export default Tables
