
import React, { useEffect, useState } from "react"
import API from "../../api"
import { Link } from "react-router-dom"
import {
    Tags, Store, Search, RefreshCw, Loader2, X, Plus,
    ChevronLeft, ChevronRight, Trash2, Pencil, AlertTriangle,
    Filter, Layers, ArrowUpRight, SlidersHorizontal
} from "lucide-react"

const PAGE_SIZE = 10

const Categories = () => {
    const [categories, setCategories] = useState([])
    const [restaurants, setRestaurants] = useState([])
    const [selectedRestaurant, setSelectedRestaurant] = useState(null)

    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalCount, setTotalCount] = useState(0)

    const [search, setSearch] = useState("")
    const [loading, setLoading] = useState(true)
    const [restaurantLoading, setRestaurantLoading] = useState(true)

    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [categoryToDelete, setCategoryToDelete] = useState(null)
    const [deleting, setDeleting] = useState(false)

    const [error, setError] = useState("")

    // Restaurants
    const fetchRestaurants = async () => {
        try {
            setRestaurantLoading(true)
            const response = await API.get("restaurants/restaurant_list/")
            const data = response.data

            setRestaurants(
                Array.isArray(data) ? data : data.results || []
            )
        } catch (err) {
            console.error("Restaurants error:", err)
            setRestaurants([])
        } finally {
            setRestaurantLoading(false)
        }
    }

    // Categories: Backend filter + search + pagination
    const fetchCategories = async () => {
        try {
            setLoading(true)
            setError("")

            const params = { page }

            if (selectedRestaurant) {
                params.restaurant = selectedRestaurant.id
            }

            if (search.trim()) {
                params.search = search.trim()
            }

            const response = await API.get("categories/", { params })
            const data = response.data

            if (data.results && Array.isArray(data.results)) {
                setCategories(data.results)
                setTotalCount(data.count || 0)
                setTotalPages(
                    Math.max(1, Math.ceil((data.count || 0) / PAGE_SIZE))
                )
            } else if (Array.isArray(data)) {
                setCategories(data)
                setTotalCount(data.length)
                setTotalPages(1)
            } else {
                setCategories([])
                setTotalCount(0)
                setTotalPages(1)
            }
        } catch (err) {
            console.error("Categories error:", err)
            setCategories([])
            setError("Categorylarni yuklashda xatolik yuz berdi.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchRestaurants()
    }, [])

    // Search debounce + filter + pagination
    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchCategories()
        }, 350)

        return () => clearTimeout(timeout)
    }, [page, selectedRestaurant, search])

    // Search
    const handleSearch = (value) => {
        setSearch(value)
        setPage(1)
    }

    // Restaurant filter
    const handleRestaurantChange = (restaurantId) => {
        setPage(1)

        if (restaurantId === null) {
            setSelectedRestaurant(null)
            return
        }

        const restaurant = restaurants.find(
            item => String(item.id) === String(restaurantId)
        )

        setSelectedRestaurant(restaurant || null)
    }

    // Refresh
    const handleRefresh = () => {
        fetchCategories()
    }

    // Delete modal
    const openDeleteModal = (category) => {
        setCategoryToDelete(category)
        setDeleteModalOpen(true)
    }

    const closeDeleteModal = () => {
        setCategoryToDelete(null)
        setDeleteModalOpen(false)
    }

    // Delete category
    const handleDeleteConfirm = async () => {
        if (!categoryToDelete) return

        try {
            setDeleting(true)

            await API.delete(`categories/${categoryToDelete.id}/`)

            closeDeleteModal()

            if (categories.length === 1 && page > 1) {
                setPage(prev => prev - 1)
            } else {
                fetchCategories()
            }
        } catch (err) {
            console.error("Delete error:", err)
            setError("Categoryni o'chirishda xatolik yuz berdi.")
            closeDeleteModal()
        } finally {
            setDeleting(false)
        }
    }

    // Pagination numbers
    const getPageNumbers = () => {
        const pages = []

        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i)
            }
        } else if (page <= 4) {
            pages.push(1, 2, 3, 4, 5, "...", totalPages)
        } else if (page >= totalPages - 3) {
            pages.push(
                1, "...",
                totalPages - 4,
                totalPages - 3,
                totalPages - 2,
                totalPages - 1,
                totalPages
            )
        } else {
            pages.push(
                1, "...",
                page - 1,
                page,
                page + 1,
                "...",
                totalPages
            )
        }

        return pages
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6 lg:p-8">

            {/* Background */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
                <div className="absolute top-1/2 -left-40 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/3 w-80 h-80 bg-indigo-600/5 rounded-full blur-3xl" />
            </div>

            <div className="relative max-w-7xl mx-auto">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-9">

                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                                <Tags className="w-6 h-6 text-purple-400" />
                            </div>

                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                                    Categories
                                </h1>
                                <p className="text-xs text-slate-500 mt-1">
                                    Restaurant management system
                                </p>
                            </div>
                        </div>

                        <p className="text-sm text-slate-400 mt-3">
                            Restaurant kategoriyalarini boshqaring.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {selectedRestaurant && (
                            <Link
                                to={`/restaurant/${selectedRestaurant.id}/category/create`}
                                className="flex items-center gap-2 px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 shadow-lg shadow-purple-600/20 transition-all text-sm font-semibold"
                            >
                                <Plus size={17} />
                                Create Category
                            </Link>
                        )}

                        <button
                            onClick={handleRefresh}
                            disabled={loading}
                            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all text-sm text-slate-300 disabled:opacity-50"
                        >
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-purple-500/30 transition-all">
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">
                                    Total Categories
                                </p>
                                <h2 className="text-3xl font-bold mt-2">
                                    {totalCount}
                                </h2>
                                <p className="text-xs text-purple-400 mt-2">
                                    Barcha kategoriyalar
                                </p>
                            </div>
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center">
                                <Tags className="text-purple-400" size={23} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-blue-500/30 transition-all">
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">
                                    Restaurants
                                </p>
                                <h2 className="text-3xl font-bold mt-2">
                                    {restaurants.length}
                                </h2>
                                <p className="text-xs text-blue-400 mt-2">
                                    Mavjud restaurantlar
                                </p>
                            </div>
                            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                                <Store className="text-blue-400" size={23} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-emerald-500/30 transition-all">
                        <div className="flex justify-between items-center">
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500 uppercase tracking-wider">
                                    Selected Restaurant
                                </p>
                                <h2 className="text-xl font-bold mt-2 text-emerald-400 truncate">
                                    {selectedRestaurant?.name || "All restaurants"}
                                </h2>
                                <p className="text-xs text-slate-500 mt-2">
                                    Current filter
                                </p>
                            </div>
                            <div className="w-12 h-12 shrink-0 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                                <Layers className="text-emerald-400" size={23} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Restaurant Filter */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 mb-6">

                    <div className="flex items-center gap-2 mb-4">
                        <SlidersHorizontal size={17} className="text-purple-400" />
                        <h2 className="font-semibold text-sm">
                            Restaurant Filter
                        </h2>
                        <span className="ml-auto text-xs text-slate-500">
                            {restaurants.length} restaurants
                        </span>
                    </div>

                    <div className="flex gap-2.5 overflow-x-auto pb-2">

                        <button
                            onClick={() => handleRestaurantChange(null)}
                            className={`shrink-0 px-5 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                                selectedRestaurant === null
                                    ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20"
                                    : "bg-slate-950 border-slate-800 text-slate-400 hover:border-purple-500/40 hover:text-white"
                            }`}
                        >
                            All
                        </button>

                        {restaurantLoading ? (
                            <div className="flex items-center gap-2 text-slate-500 text-sm px-3">
                                <Loader2 size={16} className="animate-spin" />
                                Loading...
                            </div>
                        ) : (
                            restaurants.map(restaurant => (
                                <button
                                    key={restaurant.id}
                                    onClick={() => handleRestaurantChange(restaurant.id)}
                                    className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                                        selectedRestaurant?.id === restaurant.id
                                            ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20"
                                            : "bg-slate-950 border-slate-800 text-slate-400 hover:border-purple-500/40 hover:text-white"
                                    }`}
                                >
                                    <Store size={15} />
                                    {restaurant.name}
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Search */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">

                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={19} />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                            placeholder="Category nomi bo'yicha qidirish..."
                            className="w-full pl-12 pr-12 py-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder:text-slate-500 text-sm outline-none focus:border-purple-500/60 focus:ring-2 focus:ring-purple-500/10 transition-all"
                        />

                        {search && (
                            <button
                                onClick={() => handleSearch("")}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-400">
                        <Filter size={16} className="text-purple-400" />
                        {totalCount} results
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-6 flex items-center justify-between p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                        <div className="flex items-center gap-2">
                            <AlertTriangle size={17} />
                            {error}
                        </div>
                        <button onClick={() => setError("")}>
                            <X size={17} />
                        </button>
                    </div>
                )}

                {/* Categories */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-28">
                        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
                        <p className="text-slate-400 text-sm">
                            Categories yuklanmoqda...
                        </p>
                    </div>
                ) : categories.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 bg-slate-900/50 border border-slate-800 rounded-3xl">
                        <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-5">
                            <Tags size={30} className="text-purple-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-200">
                            Category topilmadi
                        </h3>
                        <p className="text-sm text-slate-500 mt-2">
                            Qidiruv yoki filter parametrlarini o'zgartiring.
                        </p>
                        {(search || selectedRestaurant) && (
                            <button
                                onClick={() => {
                                    setSearch("")
                                    setSelectedRestaurant(null)
                                    setPage(1)
                                }}
                                className="mt-5 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-medium transition-all"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-semibold text-slate-200">
                                Category List
                            </h2>
                            <p className="text-xs text-slate-500">
                                Page {page} of {totalPages}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

                            {categories.map(category => (
                                <div
                                    key={category.id}
                                    className="group relative bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-purple-500/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-950/20 transition-all duration-300"
                                >
                                    <div className="flex items-start justify-between">

                                        <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/20 transition-all">
                                            <Tags size={22} className="text-purple-400" />
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <Link
                                                to={`/categories/${category.id}/edit`}
                                                className="p-2 rounded-lg text-slate-500 hover:text-purple-400 hover:bg-purple-500/10 transition-all"
                                                title="Edit category"
                                            >
                                                <Pencil size={17} />
                                            </Link>

                                            <button
                                                onClick={() => openDeleteModal(category)}
                                                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                                title="Delete category"
                                            >
                                                <Trash2 size={17} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-5">
                                        <h3 className="text-lg font-bold text-white truncate group-hover:text-purple-300 transition-colors">
                                            {category.name}
                                        </h3>

                                        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-800">
                                            <span className="text-xs text-slate-500">
                                                Category ID
                                            </span>
                                            <span className="text-xs font-semibold text-purple-400">
                                                #{category.id}
                                            </span>
                                        </div>
                                    </div>

                                    <ArrowUpRight className="absolute bottom-5 right-5 w-4 h-4 text-slate-700 group-hover:text-purple-400 transition-all" />
                                </div>
                            ))}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-9 p-4 bg-slate-900/70 border border-slate-800 rounded-2xl">

                                <p className="text-xs text-slate-500">
                                    Showing page{" "}
                                    <span className="text-white font-semibold">{page}</span>
                                    {" "}of{" "}
                                    <span className="text-white font-semibold">{totalPages}</span>
                                    {" "}· Total {totalCount} categories
                                </p>

                                <div className="flex items-center gap-1.5">

                                    <button
                                        onClick={() => setPage(prev => Math.max(1, prev - 1))}
                                        disabled={page === 1}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:bg-purple-500/10 hover:border-purple-500/40 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                                    >
                                        <ChevronLeft size={18} />
                                    </button>

                                    {getPageNumbers().map((number, index) => (
                                        <button
                                            key={`${number}-${index}`}
                                            disabled={number === "..."}
                                            onClick={() => number !== "..." && setPage(number)}
                                            className={`min-w-9 h-9 px-2 rounded-lg text-sm font-medium transition-all ${
                                                page === number
                                                    ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                                                    : number === "..."
                                                        ? "text-slate-600 cursor-default"
                                                        : "border border-slate-800 text-slate-400 hover:border-purple-500/40 hover:text-white"
                                            }`}
                                        >
                                            {number}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={page === totalPages}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:bg-purple-500/10 hover:border-purple-500/40 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Delete Modal */}
            {deleteModalOpen && categoryToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">

                    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">

                        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-5">
                            <Trash2 size={25} className="text-red-400" />
                        </div>

                        <h3 className="text-xl font-bold text-white">
                            Delete Category?
                        </h3>

                        <p className="text-sm text-slate-400 mt-3 leading-relaxed">
                            <span className="text-white font-semibold">
                                {categoryToDelete.name}
                            </span>
                            {" "}kategoriyasini o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
                        </p>

                        <div className="flex items-center gap-3 mt-7">

                            <button
                                onClick={closeDeleteModal}
                                disabled={deleting}
                                className="flex-1 py-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleDeleteConfirm}
                                disabled={deleting}
                                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-all disabled:opacity-50"
                            >
                                {deleting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 size={16} />
                                        Delete
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Categories
