import React, { useCallback, useEffect, useState } from "react"
import API from "../../api"
import {
    Users, Search, Eye, Pencil, Trash2, X, RefreshCw,
    ChevronLeft, ChevronRight, Store, BriefcaseBusiness,
    Mail, Phone, CalendarDays, CreditCard, UserRound,
    Clock, CheckCircle2, XCircle, FileText, Hash,
    Cake, ShieldCheck, Image as ImageIcon, Save, ArrowUpRight
} from "lucide-react"

const MEDIA_URL = "http://127.0.0.1:8000"

const fieldLabels = {
    id: "Employee ID",
    restaurant: "Restaurant ID",
    restaurant_name: "Restaurant",
    job: "Job ID",
    job_title: "Lavozim",
    user: "User ID",
    first_name: "Ism",
    last_name: "Familiya",
    year_of_birth: "Tug‘ilgan sana",
    photo: "Profil rasmi",
    phone: "Telefon raqami",
    email: "Email manzili",
    card_number: "Karta raqami",
    description: "O‘zi haqida",
    status: "Ish holati",
    hire_date: "Ishga kirgan sana",
    created_at: "Yaratilgan sana",
    updated_at: "Oxirgi yangilanish"
}

const editableFields = [
    "first_name",
    "last_name",
    "year_of_birth",
    "photo",
    "phone",
    "email",
    "card_number",
    "description",
    "status",
    "hire_date"
]

const icons = {
    restaurant_name: Store,
    job_title: BriefcaseBusiness,
    first_name: UserRound,
    last_name: UserRound,
    year_of_birth: Cake,
    phone: Phone,
    email: Mail,
    card_number: CreditCard,
    description: FileText,
    status: ShieldCheck,
    hire_date: CalendarDays,
    created_at: Clock,
    updated_at: RefreshCw,
    restaurant: Store,
    job: BriefcaseBusiness,
    user: UserRound,
    id: Hash
}

const label = (key) => fieldLabels[key] || key.replaceAll("_", " ")

const formatDate = (value, withTime = false) => {
    if (!value) return "—"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value

    return new Intl.DateTimeFormat("uz-UZ", {
        year: "numeric",
        month: "long",
        day: "2-digit",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {})
    }).format(date)
}

const formatValue = (key, value) => {
    if (value === null || value === undefined || value === "") return "—"
    if (key === "status") return value ? "Faol" : "Faol emas"
    if (["hire_date", "created_at", "updated_at"].includes(key)) {
        return formatDate(value, true)
    }
    if (key === "year_of_birth") return formatDate(value)
    if (key === "photo") return typeof value === "string" ? value : "—"
    if (typeof value === "object") return JSON.stringify(value)
    return String(value)
}

function FieldCard({ field, value }) {
    const Icon = icons[field] || FileText

    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition hover:border-purple-500/40">
            <div className="mb-3 flex items-center gap-2 text-slate-500">
                <Icon size={16} />
                <span className="text-xs font-medium">{label(field)}</span>
            </div>
            {field === "status" ? (
                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    value
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-red-500/10 text-red-400"
                }`}>
                    {value ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {formatValue(field, value)}
                </span>
            ) : (
                <p className="break-words text-sm font-medium text-slate-200">
                    {formatValue(field, value)}
                </p>
            )}
        </div>
    )
}

export default function Employee() {
    const [employees, setEmployees] = useState([])
    const [restaurants, setRestaurants] = useState([])
    const [jobs, setJobs] = useState([])
    const [restaurantsLoading, setRestaurantsLoading] = useState(false)
    const [jobsLoading, setJobsLoading] = useState(false)
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [restaurantFilter, setRestaurantFilter] = useState("")
    const [jobFilter, setJobFilter] = useState("")
    const [yearOfBirthFilter, setYearOfBirthFilter] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [hireDateFilter, setHireDateFilter] = useState("")
    const [selected, setSelected] = useState(null)
    const [form, setForm] = useState({})
    const [modal, setModal] = useState("")
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")
    const [page, setPage] = useState(1)
    const [count, setCount] = useState(0)
    const [next, setNext] = useState(false)
    const [previous, setPrevious] = useState(false)

    // Restoranlar ro‘yxatini API’dan yuklash.
    useEffect(() => {
        let mounted = true
        const fetchRestaurants = async () => {
            setRestaurantsLoading(true)
            try {
                const response = await API.get("restaurants/restaurant_list/")
                const data = response.data
                const list = Array.isArray(data) ? data : data.results || data.data || []
                if (mounted) setRestaurants(list)
            } catch (err) {
                if (mounted) setError(
                    err.response?.data?.detail ||
                    "Restoranlar ro‘yxatini yuklab bo‘lmadi."
                )
            } finally {
                if (mounted) setRestaurantsLoading(false)
            }
        }
        fetchRestaurants()
        return () => { mounted = false }
    }, [])

    // Joblar faqat restoran tanlangandan keyin shu restoranning API endpointidan olinadi.
    useEffect(() => {
        let mounted = true
        if (!restaurantFilter) {
            setJobs([])
            setJobFilter("")
            return () => { mounted = false }
        }

        const fetchJobs = async () => {
            setJobsLoading(true)
            setJobs([])
            setJobFilter("")
            try {
                const response = await API.get(`restaurants/${restaurantFilter}/job/`)
                const data = response.data
                const list = Array.isArray(data) ? data : data.results || data.data || []
                if (mounted) setJobs(list)
            } catch (err) {
                if (mounted) {
                    setJobs([])
                    setError(
                        err.response?.data?.detail ||
                        "Tanlangan restoran uchun lavozimlarni yuklab bo‘lmadi."
                    )
                }
            } finally {
                if (mounted) setJobsLoading(false)
            }
        }
        fetchJobs()
        return () => { mounted = false }
    }, [restaurantFilter])

    // Barcha filter va search qiymatlari backend'ga query parameter sifatida yuboriladi.
    const fetchEmployees = useCallback(async (params = {}) => {
        setLoading(true)
        setError("")

        try {
            const queryParams = Object.fromEntries(
                Object.entries(params).filter(([, value]) => value !== "" && value !== null && value !== undefined)
            )
            const response = await API.get("employee/", { params: queryParams })
            const data = response.data
            const list = Array.isArray(data) ? data : data.results || []

            setEmployees(list)
            setCount(Array.isArray(data) ? list.length : data.count ?? list.length)
            setNext(Boolean(data.next))
            setPrevious(Boolean(data.previous))
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Xodimlarni yuklab bo‘lmadi. API manzili va ruxsatlarni tekshiring."
            )
        } finally {
            setLoading(false)
        }
    }, [])

    // Search yozish vaqtida har bir harf uchun so‘rov yubormaslik uchun debounce.
    useEffect(() => {
        const timer = setTimeout(() => {
            const params = {
                page,
                search: search.trim(),
                restaurant: restaurantFilter.trim(),
                job: jobFilter.trim(),
                year_of_birth: yearOfBirthFilter,
                status: statusFilter === "all" ? "" : statusFilter,
                hire_date: hireDateFilter
            }
            fetchEmployees(params)
        }, 400)

        return () => clearTimeout(timer)
    }, [
        page, search, restaurantFilter, jobFilter,
        yearOfBirthFilter, statusFilter, hireDateFilter, fetchEmployees
    ])

    const resetFilters = () => {
        setSearch("")
        setRestaurantFilter("")
        setJobFilter("")
        setYearOfBirthFilter("")
        setStatusFilter("all")
        setHireDateFilter("")
        setPage(1)
    }

    const refreshEmployees = () => {
        fetchEmployees({
            page,
            search: search.trim(),
            restaurant: restaurantFilter.trim(),
            job: jobFilter.trim(),
            year_of_birth: yearOfBirthFilter,
            status: statusFilter === "all" ? "" : statusFilter,
            hire_date: hireDateFilter
        })
    }

    const openDetail = async (employee) => {
        setError("")

        try {
            const response = await API.get(`employee/${employee.id}/`)
            setSelected(response.data)
            setForm({ ...response.data })
        } catch {
            setSelected(employee)
            setForm({ ...employee })
        }

        setEditing(false)
        setModal("detail")
    }

    const openEdit = async (employee) => {
        setError("")

        try {
            const response = await API.get(`employee/${employee.id}/`)
            setSelected(response.data)
            setForm({ ...response.data })
        } catch {
            setSelected(employee)
            setForm({ ...employee })
        }

        setEditing(true)
        setModal("detail")
    }

    const handleChange = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }))
    }

    const handleUpdate = async (e) => {
        e.preventDefault()
        setSaving(true)
        setError("")
        setSuccess("")

        const payload = {}
        editableFields.forEach((key) => {
            if (Object.prototype.hasOwnProperty.call(form, key)) {
                payload[key] = form[key]
            }
        })

        try {
            let response

            try {
                response = await API.patch(
                    `employee/${selected.id}/`,
                    payload
                )
            } catch (err) {
                if (err.response?.status !== 405) throw err
                response = await API.put(
                    `employee/${selected.id}/`,
                    { ...selected, ...payload }
                )
            }

            setSelected(response.data)
            setForm({ ...response.data })
            setEditing(false)
            setSuccess("Xodim ma’lumotlari yangilandi.")
            refreshEmployees()
        } catch (err) {
            const data = err.response?.data
            setError(
                typeof data === "object"
                    ? Object.entries(data).map(([k, v]) =>
                        `${label(k)}: ${Array.isArray(v) ? v.join(", ") : JSON.stringify(v)}`
                    ).join(" | ")
                    : data || "Yangilashda xatolik yuz berdi."
            )
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async () => {
        if (!selected?.id) return

        setSaving(true)
        setError("")

        try {
            await API.delete(`employee/${selected.id}/`)
            setModal("")
            setSelected(null)
            setSuccess("Xodim o‘chirildi.")
            refreshEmployees()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Xodimni o‘chirib bo‘lmadi. Backend ruxsatlarini tekshiring."
            )
            setModal("")
        } finally {
            setSaving(false)
        }
    }

    const photoUrl = (photo) => {
        if (!photo || typeof photo !== "string") return null
        if (photo.startsWith("http://") || photo.startsWith("https://")) return photo
        return `${MEDIA_URL}${photo.startsWith("/") ? "" : "/"}${photo}`
    }

    const closeModal = () => {
        setModal("")
        setEditing(false)
        setError("")
    }

    return (
        <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1600px]">
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <div className="rounded-2xl border border-purple-500/20 bg-purple-500/10 p-4 text-purple-400 shadow-lg shadow-purple-950/20">
                            <Users size={30} />
                        </div>
                        <div>
                            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-purple-400">
                                Management
                            </p>
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                Employees
                            </h1>
                            <p className="mt-2 text-sm text-slate-400">
                                Xodimlar va ularning ish ma’lumotlari
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={refreshEmployees}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold transition hover:border-purple-500/60 hover:bg-slate-800 disabled:opacity-50"
                    >
                        <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                        Yangilash
                    </button>
                </div>

                {error && (
                    <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                        <span>{error}</span>
                        <button onClick={() => setError("")}>
                            <X size={18} />
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                        <span>{success}</span>
                        <button onClick={() => setSuccess("")}>
                            <X size={18} />
                        </button>
                    </div>
                )}

                <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/60 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Jami xodimlar</span>
                            <Users className="text-purple-400" size={20} />
                        </div>
                        <p className="mt-4 text-3xl font-bold">{employees.length}</p>
                        <p className="mt-2 text-xs text-slate-500">Joriy sahifadagi xodimlar</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/60 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Faol xodimlar</span>
                            <CheckCircle2 className="text-emerald-400" size={20} />
                        </div>
                        <p className="mt-4 text-3xl font-bold">
                            {employees.filter((e) => e.status).length}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">Joriy sahifadagi faol xodimlar</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/60 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Restoranlar</span>
                            <Store className="text-blue-400" size={20} />
                        </div>
                        <p className="mt-4 text-3xl font-bold">
                            {new Set(employees.map((e) => e.restaurant)).size}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">Xodimlari mavjud restoranlar</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/60 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Lavozimlar</span>
                            <BriefcaseBusiness className="text-amber-400" size={20} />
                        </div>
                        <p className="mt-4 text-3xl font-bold">
                            {new Set(employees.map((e) => e.job).filter(Boolean)).size}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">Turli ish takliflari</p>
                    </div>
                </div>

                <div className="mb-5 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-semibold">Qidiruv va filterlar</h2>
                            <p className="mt-1 text-xs text-slate-500">Natijalar server orqali filterlanadi</p>
                        </div>
                        <button
                            onClick={resetFilters}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-300 transition hover:border-purple-500/50 hover:text-white"
                        >
                            <RefreshCw size={15} /> Tozalash
                        </button>
                    </div>

                    <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4">
                        <Search size={19} className="shrink-0 text-slate-500" />
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value)
                                setPage(1)
                            }}
                            placeholder="Ism, familiya, email, telefon, karta, restoran yoki lavozim..."
                            className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-slate-600"
                        />
                        {search && (
                            <button onClick={() => { setSearch(""); setPage(1) }}>
                                <X size={16} className="text-slate-500" />
                            </button>
                        )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Restoran</span>
                            <select
                                value={restaurantFilter}
                                onChange={(e) => {
                                    setRestaurantFilter(e.target.value)
                                    setJobFilter("")
                                    setPage(1)
                                }}
                                disabled={restaurantsLoading}
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500 disabled:opacity-50"
                            >
                                <option value="">Barcha restoranlar</option>
                                {restaurants.map((restaurant) => (
                                    <option key={restaurant.id} value={restaurant.id}>
                                        {restaurant.name || restaurant.restaurant_name || restaurant.title || `Restoran #${restaurant.id}`}
                                    </option>
                                ))}
                            </select>
                            {restaurantsLoading && <span className="mt-1 block text-xs text-slate-500">Restoranlar yuklanmoqda...</span>}
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Lavozim</span>
                            <select
                                value={jobFilter}
                                onChange={(e) => { setJobFilter(e.target.value); setPage(1) }}
                                disabled={!restaurantFilter || jobsLoading}
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500 disabled:opacity-50"
                            >
                                <option value="">Barcha lavozimlar</option>
                                {jobs.map((job) => (
                                    <option key={job.id} value={job.id}>
                                        {job.title || job.name || job.job_title || `Lavozim #${job.id}`}
                                    </option>
                                ))}
                            </select>
                            <span className="mt-1 block text-xs text-slate-500">
                                {!restaurantFilter ? "Avval restoran tanlang" : jobsLoading ? "Lavozimlar yuklanmoqda..." : "Tanlangan restoran lavozimlari"}
                            </span>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Tug‘ilgan sana</span>
                            <input
                                type="date"
                                value={yearOfBirthFilter}
                                onChange={(e) => { setYearOfBirthFilter(e.target.value); setPage(1) }}
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500"
                            />
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Ish holati</span>
                            <select
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500"
                            >
                                <option value="all">Barchasi</option>
                                <option value="true">Faol</option>
                                <option value="false">Faol emas</option>
                            </select>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Ishga kirgan sana</span>
                            <input
                                type="date"
                                value={hireDateFilter}
                                onChange={(e) => { setHireDateFilter(e.target.value); setPage(1) }}
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500"
                            />
                        </label>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl shadow-black/10">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                        <div>
                            <h2 className="font-semibold">Xodimlar ro‘yxati</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                {count} ta natija
                            </p>
                        </div>
                        <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-400">
                            Employee API
                        </span>
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                            <RefreshCw size={30} className="animate-spin text-purple-400" />
                            <p className="text-sm text-slate-400">Ma’lumotlar yuklanmoqda...</p>
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
                            <div className="mb-4 rounded-2xl bg-slate-800 p-4 text-slate-500">
                                <Users size={30} />
                            </div>
                            <h3 className="font-semibold">Xodim topilmadi</h3>
                            <p className="mt-2 text-sm text-slate-500">
                                Qidiruv so‘zini yoki filtrni o‘zgartirib ko‘ring.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1000px] text-left">
                                <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4">Xodim</th>
                                        <th className="px-5 py-4">Restoran / Lavozim</th>
                                        <th className="px-5 py-4">Aloqa</th>
                                        <th className="px-5 py-4">Ishga kirgan</th>
                                        <th className="px-5 py-4">Holati</th>
                                        <th className="px-5 py-4 text-right">Amallar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                    {employees.map((employee) => (
                                        <tr key={employee.id} className="transition hover:bg-slate-800/30">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-purple-500/10 text-purple-300">
                                                        {photoUrl(employee.photo) ? (
                                                            <img
                                                                src={photoUrl(employee.photo)}
                                                                alt=""
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="text-sm font-bold">
                                                                {(employee.first_name?.[0] || "E").toUpperCase()}
                                                                {(employee.last_name?.[0] || "").toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">
                                                            {employee.first_name} {employee.last_name}
                                                        </p>
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            ID: {employee.id} · User: {employee.user ?? "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="flex items-center gap-2 text-sm font-medium">
                                                    <Store size={15} className="text-slate-500" />
                                                    {employee.restaurant_name || "—"}
                                                </p>
                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                    <BriefcaseBusiness size={14} className="text-purple-400" />
                                                    {employee.job_title || "—"}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="flex items-center gap-2 text-sm text-slate-300">
                                                    <Mail size={14} className="shrink-0 text-slate-500" />
                                                    {employee.email || "—"}
                                                </p>
                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                    <Phone size={14} className="shrink-0 text-slate-500" />
                                                    {employee.phone || "—"}
                                                </p>
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-300">
                                                {formatDate(employee.hire_date)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                                    employee.status
                                                        ? "bg-emerald-500/10 text-emerald-400"
                                                        : "bg-red-500/10 text-red-400"
                                                }`}>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${
                                                        employee.status ? "bg-emerald-400" : "bg-red-400"
                                                    }`} />
                                                    {employee.status ? "Faol" : "Faol emas"}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => openDetail(employee)}
                                                        title="Ko‘rish"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-blue-500/40 hover:text-blue-400"
                                                    >
                                                        <Eye size={17} />
                                                    </button>
                                                    <button
                                                        onClick={() => openEdit(employee)}
                                                        title="Tahrirlash"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-purple-500/40 hover:text-purple-400"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelected(employee)
                                                            setModal("delete")
                                                        }}
                                                        title="O‘chirish"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-red-500/40 hover:text-red-400"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {(next || previous) && (
                    <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">
                        <button
                            disabled={!previous || loading}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm disabled:opacity-30"
                        >
                            <ChevronLeft size={17} /> Oldingi
                        </button>
                        <span className="text-sm text-slate-400">Sahifa {page} · Jami {count} ta</span>
                        <button
                            disabled={!next || loading}
                            onClick={() => setPage((p) => p + 1)}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm disabled:opacity-30"
                        >
                            Keyingi <ChevronRight size={17} />
                        </button>
                    </div>
                )}
            </div>

            {modal === "detail" && selected && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6">
                    <div className="my-auto max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/50">
                        <div className="relative overflow-hidden border-b border-slate-800 bg-gradient-to-br from-purple-950/70 via-slate-900 to-slate-900 p-6 sm:p-8">
                            <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-purple-500/10 blur-3xl" />
                            <div className="relative flex items-start justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-purple-400/30 bg-purple-500/10 text-2xl font-bold text-purple-300">
                                        {photoUrl(selected.photo) ? (
                                            <img
                                                src={photoUrl(selected.photo)}
                                                alt=""
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            `${selected.first_name?.[0] || "E"}${selected.last_name?.[0] || ""}`
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-widest text-purple-300">
                                            Employee profile
                                        </p>
                                        <h2 className="mt-2 text-2xl font-bold">
                                            {selected.first_name} {selected.last_name}
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-400">
                                            {selected.job_title || "Lavozim ko‘rsatilmagan"}
                                        </p>
                                        <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                            selected.status
                                                ? "bg-emerald-500/10 text-emerald-400"
                                                : "bg-red-500/10 text-red-400"
                                        }`}>
                                            {selected.status ? "Faol xodim" : "Faol emas"}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={closeModal}
                                    className="relative rounded-xl border border-slate-700 bg-slate-950/70 p-2.5 text-slate-400 hover:text-white"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 sm:p-8">
                            {editing ? (
                                <form onSubmit={handleUpdate}>
                                    <h3 className="mb-5 text-lg font-semibold">
                                        Xodim ma’lumotlarini tahrirlash
                                    </h3>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {editableFields.map((key) => {
                                            if (!(key in form)) return null

                                            if (key === "status") {
                                                return (
                                                    <label key={key} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">
                                                        <span className="text-sm">{label(key)}</span>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(form.status)}
                                                            onChange={(e) => handleChange(key, e.target.checked)}
                                                            className="h-5 w-5 accent-purple-600"
                                                        />
                                                    </label>
                                                )
                                            }

                                            if (key === "description") {
                                                return (
                                                    <label key={key} className="sm:col-span-2">
                                                        <span className="mb-2 block text-sm text-slate-400">{label(key)}</span>
                                                        <textarea
                                                            value={form[key] ?? ""}
                                                            onChange={(e) => handleChange(key, e.target.value)}
                                                            rows={4}
                                                            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-purple-500"
                                                        />
                                                    </label>
                                                )
                                            }

                                            if (key === "photo") {
                                                return (
                                                    <label key={key}>
                                                        <span className="mb-2 block text-sm text-slate-400">Photo (URL yoki fayl yo‘li)</span>
                                                        <input
                                                            value={typeof form.photo === "string" ? form.photo : ""}
                                                            onChange={(e) => handleChange(key, e.target.value)}
                                                            placeholder="/media/employees/photo.jpg"
                                                            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-purple-500"
                                                        />
                                                    </label>
                                                )
                                            }

                                            const isDate = ["year_of_birth", "hire_date"].includes(key)
                                            const inputType = key === "email"
                                                ? "email"
                                                : key === "phone"
                                                    ? "tel"
                                                    : isDate
                                                        ? "date"
                                                        : "text"

                                            return (
                                                <label key={key}>
                                                    <span className="mb-2 block text-sm text-slate-400">{label(key)}</span>
                                                    <input
                                                        type={inputType}
                                                        value={form[key] ? String(form[key]).slice(0, 10) : ""}
                                                        onChange={(e) => handleChange(key, e.target.value)}
                                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-purple-500"
                                                    />
                                                </label>
                                            )
                                        })}
                                    </div>

                                    <p className="mt-4 text-xs leading-5 text-slate-500">
                                        ID, restoran, lavozim, user va created_at kabi tizim maydonlari bu formadan o‘zgartirilmaydi.
                                    </p>

                                    <div className="mt-6 flex flex-wrap justify-end gap-3">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditing(false)
                                                setForm({ ...selected })
                                            }}
                                            className="rounded-xl border border-slate-700 px-5 py-3 text-sm hover:bg-slate-800"
                                        >
                                            Bekor qilish
                                        </button>
                                        <button
                                            disabled={saving}
                                            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold hover:bg-purple-500 disabled:opacity-50"
                                        >
                                            <Save size={17} />
                                            {saving ? "Saqlanmoqda..." : "Saqlash"}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className="mb-7 flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-semibold">Barcha ma’lumotlar</h3>
                                            <p className="mt-1 text-sm text-slate-500">
                                                API’dan olingan Employee maydonlari
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => setEditing(true)}
                                            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold transition hover:bg-purple-500"
                                        >
                                            <Pencil size={16} /> Tahrirlash
                                        </button>
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {Object.entries(selected).map(([key, value]) => (
                                            <FieldCard key={key} field={key} value={value} />
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {modal === "delete" && selected && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
                            <Trash2 size={27} />
                        </div>
                        <h2 className="text-xl font-bold">Xodimni o‘chirish</h2>
                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            <span className="font-semibold text-white">
                                {selected.first_name} {selected.last_name}
                            </span>{" "}
                            xodimini o‘chirishni tasdiqlaysizmi? Bu amalni qaytarib bo‘lmasligi mumkin.
                        </p>
                        <div className="mt-7 flex justify-end gap-3">
                            <button
                                onClick={() => setModal("")}
                                className="rounded-xl border border-slate-700 px-4 py-3 text-sm hover:bg-slate-800"
                            >
                                Bekor qilish
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={saving}
                                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50"
                            >
                                {saving ? "O‘chirilmoqda..." : "Ha, o‘chirish"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

