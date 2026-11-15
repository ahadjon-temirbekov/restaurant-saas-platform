
import React, { useEffect, useState } from "react"
import API from "../../api"
import { Link } from "react-router-dom"
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronRight,
  ChevronLeft,
  ClipboardList,
  CheckCircle2,
  Clock3,
  Store,
  Table2,
  CalendarDays,
  RefreshCw,
  Filter,
  RotateCcw
} from "lucide-react"

const getTodayDate = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const Orders = () => {
  const [orders, setOrders] = useState([])
  const [restaurants, setRestaurants] = useState([])

  const [statistics, setStatistics] = useState({
    total_orders_count: 0,
    active_orders_count: 0,
    completed_orders_count: 0
  })

  const [selectedRestaurant, setSelectedRestaurant] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [created, setCreated] = useState(getTodayDate())
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [search, setSearch] = useState("")

  const [nextUrl, setNextUrl] = useState(null)
  const [previousUrl, setPreviousUrl] = useState(null)
  const [totalCount, setTotalCount] = useState(0)

  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState("")

  const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString("uz-UZ") + " so'm"

  const formatDate = (isoString) => {
    if (!isoString) return "-"
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return "-"

    return date.toLocaleString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  // Filterlarni URL parametrlariga aylantirish
  const getFilterParams = (includeStatus = true) => {
    const params = new URLSearchParams()

    if (selectedRestaurant) params.append("restaurant", selectedRestaurant)
    if (includeStatus && statusFilter) params.append("complete", statusFilter)
    if (created) params.append("created", created)
    if (minPrice) params.append("min_price", minPrice)
    if (maxPrice) params.append("max_price", maxPrice)
    if (search.trim()) params.append("search", search.trim())

    return params
  }

  // Restoranlarni olish
  const fetchRestaurants = async () => {
    try {
      const response = await API.get("restaurants/restaurant_list/")
      setRestaurants(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      console.error("Restaurant error:", err)
    }
  }

  // Orderlarni olish
  const fetchOrders = async (url = null) => {
    setLoading(true)
    setError("")

    try {
      let endpoint = "order/"

      if (url) {
        const urlObj = new URL(url, window.location.origin)
        endpoint = urlObj.pathname + urlObj.search

        if (endpoint.startsWith("/api/v1/")) {
          endpoint = endpoint.replace("/api/v1/", "")
        }
      } else {
        const params = getFilterParams(true)
        endpoint += `?${params.toString()}`
      }

      const response = await API.get(endpoint)
      const data = response.data

      if (Array.isArray(data.results)) {
        setOrders(data.results)
        setTotalCount(Number(data.count || 0))
        setNextUrl(data.next || null)
        setPreviousUrl(data.previous || null)
      } else if (Array.isArray(data)) {
        setOrders(data)
        setTotalCount(data.length)
        setNextUrl(null)
        setPreviousUrl(null)
      } else {
        setOrders([])
        setTotalCount(0)
        setNextUrl(null)
        setPreviousUrl(null)
      }
    } catch (err) {
      console.error("Orders error:", err)
      setOrders([])
      setTotalCount(0)
      setNextUrl(null)
      setPreviousUrl(null)
      setError("Buyurtmalarni yuklashda xatolik yuz berdi.")
    } finally {
      setLoading(false)
    }
  }

  // Statistikani olish
  const fetchStatistics = async () => {
    setStatsLoading(true)

    try {
      const params = getFilterParams(false)

      const response = await API.get(
        `order/statistics/?${params.toString()}`
      )

      setStatistics({
        total_orders_count: Number(response.data.total_orders_count || 0),
        active_orders_count: Number(response.data.active_orders_count || 0),
        completed_orders_count: Number(response.data.completed_orders_count || 0)
      })
    } catch (err) {
      console.error("Statistics error:", err)
    } finally {
      setStatsLoading(false)
    }
  }

  // Restoranlarni bir marta yuklash
  useEffect(() => {
    fetchRestaurants()
  }, [])

  // Filter o'zgarganda order va statistikani yangilash
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchOrders()
      fetchStatistics()
    }, 400)

    return () => clearTimeout(timeout)
  }, [
    selectedRestaurant,
    statusFilter,
    created,
    minPrice,
    maxPrice,
    search
  ])

  // Filterlarni tozalash, bugungi sanani saqlash
  const clearFilters = () => {
    setSelectedRestaurant("")
    setStatusFilter("")
    setCreated(getTodayDate())
    setMinPrice("")
    setMaxPrice("")
    setSearch("")
  }

  // Bugungi sanaga qaytish
  const handleToday = () => {
    setCreated(getTodayDate())
  }

  const handleRefresh = () => {
    fetchOrders()
    fetchStatistics()
  }

  const handleNextPage = () => {
    if (nextUrl) {
      fetchOrders(nextUrl)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  const handlePreviousPage = () => {
    if (previousUrl) {
      fetchOrders(previousUrl)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  const hasFilters =
    selectedRestaurant ||
    statusFilter ||
    created !== getTodayDate() ||
    minPrice ||
    maxPrice ||
    search

  const statsCards = [
    {
      title: "Jami buyurtmalar",
      value: statistics.total_orders_count,
      description: "Barcha buyurtmalar",
      icon: ClipboardList,
      color: "purple"
    },
    {
      title: "Faol buyurtmalar",
      value: statistics.active_orders_count,
      description: "Jarayonda",
      icon: Clock3,
      color: "amber"
    },
    {
      title: "Yakunlangan",
      value: statistics.completed_orders_count,
      description: "Muvaffaqiyatli yakunlangan",
      icon: CheckCircle2,
      color: "emerald"
    }
  ]

  const colorStyles = {
    purple: {
      icon: "bg-purple-500/10 text-purple-400",
      number: "text-purple-400",
      glow: "group-hover:border-purple-500/30"
    },
    amber: {
      icon: "bg-amber-500/10 text-amber-400",
      number: "text-amber-400",
      glow: "group-hover:border-amber-500/30"
    },
    emerald: {
      icon: "bg-emerald-500/10 text-emerald-400",
      number: "text-emerald-400",
      glow: "group-hover:border-emerald-500/30"
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-purple-600/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1800px]">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1.5">
              <ClipboardList className="h-3.5 w-3.5 text-purple-400" />
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-purple-400">
                Restaurant Platform
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Orders Management
            </h1>

            <p className="mt-2 text-sm text-slate-400 sm:text-[15px]">
              Buyurtmalarni kuzating, filterlang va boshqaring.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-purple-500/30 hover:bg-purple-500/10 hover:text-purple-400 lg:self-auto"
          >
            <RefreshCw className="h-4 w-4" />
            Yangilash
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statsCards.map((card) => {
            const Icon = card.icon
            const style = colorStyles[card.color]

            return (
              <div
                key={card.title}
                className={`group rounded-2xl border border-slate-800/80 bg-slate-900/80 p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:-translate-y-1 ${style.glow}`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-400">
                    {card.title}
                  </p>

                  <div className={`rounded-xl p-3 ${style.icon}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                {statsLoading ? (
                  <div className="mt-5 h-9 w-24 animate-pulse rounded-lg bg-slate-800" />
                ) : (
                  <p className={`mt-4 text-3xl font-black ${style.number}`}>
                    {card.value.toLocaleString("uz-UZ")}
                  </p>
                )}

                <p className="mt-2 text-xs text-slate-500">
                  {card.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* Filters */}
        <div className="mb-8 overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/10">
          <div className="border-b border-slate-800/80 p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
                <SlidersHorizontal className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold text-white">Filter va qidiruv</h2>
                <p className="text-xs text-slate-500">
                  Kerakli buyurtmalarni aniq toping
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Restoran, stol yoki narx bo'yicha qidiring..."
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950/70 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/10"
              />

              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 xl:grid-cols-3">

            {/* Restaurant */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Restaurant
              </label>

              <select
                value={selectedRestaurant}
                onChange={(e) => setSelectedRestaurant(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-slate-200 outline-none transition focus:border-purple-500/50"
              >
                <option value="">Barcha restoranlar</option>
                {restaurants.map((restaurant) => (
                  <option key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Buyurtma holati
              </label>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-slate-200 outline-none transition focus:border-purple-500/50"
              >
                <option value="">Barcha holatlar</option>
                <option value="false">Faol</option>
                <option value="true">Yakunlangan</option>
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Buyurtma sanasi
              </label>

              <input
                type="date"
                value={created}
                onChange={(e) => setCreated(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-slate-300 outline-none transition focus:border-purple-500/50"
              />
            </div>

            {/* Min price */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Minimal narx
              </label>

              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Masalan: 50000"
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-purple-500/50"
              />
            </div>

            {/* Max price */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Maksimal narx
              </label>

              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Masalan: 500000"
                className="h-12 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-purple-500/50"
              />
            </div>

            {/* Today button */}
            <div className="flex items-end">
              <button
                onClick={handleToday}
                disabled={created === getTodayDate()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-purple-500/20 bg-purple-500/10 px-4 text-sm font-semibold text-purple-400 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CalendarDays className="h-4 w-4" />
                Bugunga qaytish
              </button>
            </div>

            {/* Clear filters */}
            <div className="flex items-end">
              <button
                onClick={clearFilters}
                disabled={!hasFilters}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm font-semibold text-slate-400 transition hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                Filterlarni tozalash
              </button>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
            {error}
            <button onClick={handleRefresh} className="rounded-lg p-2 hover:bg-red-500/10">
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Orders header */}
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Buyurtmalar</h2>
            <p className="mt-1 text-xs text-slate-500">
              {totalCount.toLocaleString("uz-UZ")} ta natija
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-400">
            <Filter className="h-4 w-4 text-purple-400" />
            Server orqali filterlanmoqda
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-[350px] items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/50">
            <div className="text-center">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500" />
              <p className="text-sm text-slate-400">
                Buyurtmalar yuklanmoqda...
              </p>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 px-6 py-20 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950">
              <ClipboardList className="h-7 w-7 text-slate-600" />
            </div>

            <h2 className="text-lg font-bold text-slate-200">
              Buyurtma topilmadi
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Tanlangan filterlar bo'yicha buyurtmalar mavjud emas.
            </p>

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500"
              >
                Filterlarni tozalash
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Orders Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {orders.map((order) => {
                const hasDiscount = Number(order.discount_amount || 0) > 0

                return (
                  <Link
                    key={order.id}
                    to={`/order/${order.id}`}
                    className="group relative flex min-h-[335px] flex-col overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/80 p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/30 hover:shadow-purple-500/5"
                  >
                    <div className="pointer-events-none absolute -right-16 -top-16 h-32 w-32 rounded-full bg-purple-500/5 blur-3xl transition-all group-hover:bg-purple-500/15" />

                    <div className="relative z-[1] flex flex-1 flex-col">

                      {/* Card header */}
                      <div className="mb-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-purple-400">
                            <ClipboardList className="h-4 w-4" />
                          </div>

                          <div>
                            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-600">
                              Order
                            </p>
                            <p className="text-base font-bold text-white group-hover:text-purple-400">
                              #{order.id}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${
                            order.complete
                              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                              : "border-amber-500/20 bg-amber-500/10 text-amber-400"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${order.complete ? "bg-emerald-400" : "bg-amber-400"}`} />
                          {order.complete ? "Yakunlangan" : "Jarayonda"}
                        </span>
                      </div>

                      <div className="mb-5 h-px bg-slate-800/80" />

                      {/* Card details */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-slate-500">
                            <Store className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-wider text-slate-600">
                              Restaurant
                            </p>
                            <p className="truncate text-sm font-semibold text-slate-200">
                              {order.restaurant_name || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-slate-500">
                            <Table2 className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-slate-600">
                              Stol
                            </p>
                            <p className="text-sm font-semibold text-slate-200">
                              {order.table_name || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-slate-500">
                            <CalendarDays className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-slate-600">
                              Sana
                            </p>
                            <p className="text-xs font-medium text-slate-400">
                              {formatDate(order.created)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="mt-auto pt-5">
                        <div className="mb-4 h-px bg-slate-800/80" />

                        <div className="mb-4 flex items-end justify-between">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-slate-600">
                              Total Price
                            </p>

                            {hasDiscount ? (
                              <div className="mt-1">
                                <p className="text-xs text-slate-500 line-through">
                                  {formatCurrency(order.total_price)}
                                </p>
                                <p className="text-lg font-black text-emerald-400">
                                  {formatCurrency(order.final_price)}
                                </p>
                                <p className="mt-1 text-[10px] font-bold text-amber-400">
                                  {order.flash_sale_title || "Chegirma"}:
                                  {" "}- {formatCurrency(order.discount_amount)}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-1 text-lg font-bold text-purple-400">
                                {formatCurrency(order.total_price)}
                              </p>
                            )}
                          </div>

                          <ChevronRight className="h-5 w-5 text-slate-600 transition group-hover:translate-x-1 group-hover:text-purple-400" />
                        </div>

                        <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-purple-500/20 bg-purple-500/10 py-3 text-sm font-semibold text-purple-400 transition group-hover:bg-purple-600 group-hover:text-white">
                          View Check
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Pagination */}
            {(nextUrl || previousUrl) && (
              <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row">
                <button
                  onClick={handlePreviousPage}
                  disabled={!previousUrl || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-purple-500/30 hover:text-purple-400 disabled:cursor-not-allowed disabled:opacity-30 sm:w-auto"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Oldingi
                </button>

                <div className="text-center">
                  <p className="text-sm font-semibold text-slate-300">
                    Pagination
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {totalCount} ta jami buyurtma
                  </p>
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={!nextUrl || loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-30 sm:w-auto"
                >
                  Keyingi
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Orders
