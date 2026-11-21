import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import API from "../../api"
import {
    Users, Search, Eye, Pencil, Trash2, X, RefreshCw,
    ChevronLeft, ChevronRight, Store, BriefcaseBusiness,
    Mail, Phone, CalendarDays, CreditCard, UserRound,
    Clock, CheckCircle2, XCircle, FileText, Hash,
    Cake, Save, AtSign, Camera, Copy, Check, Banknote
} from "lucide-react"

// ─────────────────────────────────────────────────────────────
// KONSTANTALAR
// ─────────────────────────────────────────────────────────────

// Backend media fayllari (rasm) shu manzildan olinadi.
// Productionda buni .env ga chiqaring: import.meta.env.VITE_MEDIA_URL
const MEDIA_URL = "http://127.0.0.1:8000"

// Backend maydon nomi -> foydalanuvchiga ko'rinadigan label.
const FIELD_LABELS = {
    id: "Employee ID",
    restaurant: "Restoran ID",
    restaurant_name: "Restoran",
    job: "Lavozim ID",
    job_title: "Lavozim",
    user: "User ID",
    user_username: "Login (username)", // yangi: akkauntning login nomi
    first_name: "Ism",
    last_name: "Familiya",
    year_of_birth: "Tug‘ilgan sana",
    photo: "Profil rasmi",
    phone: "Telefon raqami",
    email: "Email manzili",
    card_number: "Karta raqami",
    salary: "Oylik maoshi",
    description: "O‘zi haqida",
    status: "Ish holati",
    hire_date: "Ishga kirgan sana",
    created_at: "Yaratilgan sana",
    updated_at: "Oxirgi yangilanish"
}

const label = (key) => FIELD_LABELS[key] || key.replaceAll("_", " ")

// ─────────────────────────────────────────────────────────────
// YORDAMCHI FUNKSIYALAR (komponentdan tashqarida — har renderda qayta yaratilmaydi)
// ─────────────────────────────────────────────────────────────

/**
 * Sanani o'zbekcha formatlaydi.
 * "YYYY-MM-DD" ko'rinishidagi qiymatni UTC deb parse qilsak, ba'zi timezone'larda
 * kun bir kunga siljib ketadi. Shuning uchun tushlik vaqti (12:00) qo'shib olamiz.
 */
const UZ_MONTHS = [
    "yanvar", "fevral", "mart", "aprel", "may", "iyun",
    "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"
]

const formatDate = (value, withTime = false) => {
    if (!value) return "—"
    const dateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    const date = new Date(dateOnly ? `${value}T12:00:00` : value)
    if (Number.isNaN(date.getTime())) return String(value)

    // Intl.DateTimeFormat("uz-UZ") ba'zi brauzerlarda oy nomini "M10" deb qaytaradi,
    // shuning uchun oy nomlarini o'zimiz beramiz: "10 oktabr 1980".
    const pad = (n) => String(n).padStart(2, "0")
    const base = `${pad(date.getDate())} ${UZ_MONTHS[date.getMonth()]} ${date.getFullYear()}`
    return withTime ? `${base}, ${pad(date.getHours())}:${pad(date.getMinutes())}` : base
}

/** ISO datetime -> <input type="datetime-local"> qiymati (lokal vaqt, "YYYY-MM-DDTHH:mm"). */
const toDatetimeLocal = (value) => {
    if (!value) return ""
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return ""
    const pad = (n) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Karta raqamini 4 tadan guruhlab ko'rsatadi: 7894 5612 3258 4159 6 */
const formatCard = (value) =>
    value ? String(value).replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ") : "—"

/** Rasm yo'lini to'liq URL ga aylantiradi. */
const photoUrl = (photo) => {
    if (!photo || typeof photo !== "string") return null
    if (/^(https?:|blob:|data:)/.test(photo)) return photo
    return `${MEDIA_URL}${photo.startsWith("/") ? "" : "/"}${photo}`
}

const initials = (e) =>
    `${(e?.first_name?.[0] || "E").toUpperCase()}${(e?.last_name?.[0] || "").toUpperCase()}`

/** Detail javobidan tahrirlash formasi uchun "tekis" obyekt yasaydi. */
const buildForm = (detail) => ({
    first_name: detail.first_name ?? "",
    last_name: detail.last_name ?? "",
    year_of_birth: detail.year_of_birth ? String(detail.year_of_birth).slice(0, 10) : "",
    phone: detail.phone ?? "",
    email: detail.email ?? "",
    card_number: detail.card_number ?? "",
    salary: detail.salary ?? "",
    description: detail.description ?? "",
    status: Boolean(detail.status),
    hire_date: toDatetimeLocal(detail.hire_date)
})

/** DRF xatolik javobini { maydon: "xabar" } ko'rinishiga keltiradi. */
const parseApiErrors = (err) => {
    const data = err.response?.data
    if (!data || typeof data !== "object") {
        return { general: typeof data === "string" ? data : "Serverdan tushunarli xatolik javobi kelmadi." }
    }

    const result = {}
    Object.entries(data).forEach(([key, value]) => {
        const message = Array.isArray(value)
            ? value.map((item) => typeof item === "string" ? item : JSON.stringify(item)).join(", ")
            : value && typeof value === "object"
                ? JSON.stringify(value)
                : String(value)

        result[key === "detail" || key === "non_field_errors" ? "general" : key] = message
    })

    if (!Object.keys(result).length) {
        result.general = "Ma’lumotlarni saqlab bo‘lmadi."
    }
    return result
}

// ─────────────────────────────────────────────────────────────
// KICHIK UI KOMPONENTLAR
// ─────────────────────────────────────────────────────────────

/** Faol / Faol emas belgisi. */
function StatusBadge({ active, size = "md" }) {
    const pad = size === "sm" ? "px-2.5 py-1" : "px-3 py-1.5"
    return (
        <span className={`inline-flex items-center gap-2 rounded-full ${pad} text-xs font-semibold ${
            active ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
        }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-400" : "bg-red-400"}`} />
            {active ? "Faol" : "Faol emas"}
        </span>
    )
}

/** Foydalanuvchi avatari: rasm bo'lsa rasm, bo'lmasa bosh harflar. */
function Avatar({ src, text, className = "" }) {
    return (
        <div className={`flex shrink-0 items-center justify-center overflow-hidden border border-slate-700 bg-purple-500/10 font-bold text-purple-300 ${className}`}>
            {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : text}
        </div>
    )
}

/** Ko'rish rejimidagi bitta qator: chapda label, o'ngda qiymat. */
function InfoRow({ icon: Icon, name, children }) {
    return (
        <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
            <span className="flex shrink-0 items-center gap-2.5 text-sm text-slate-400">
                <Icon size={16} className="text-slate-500" />
                {label(name)}
            </span>
            <span className="min-w-0 break-words text-right text-sm font-medium text-slate-100">
                {children}
            </span>
        </div>
    )
}

/** Bo'lim (Shaxsiy, Aloqa, Ish ma'lumotlari...) — sarlavha + qatorlar. */
function Section({ title, hint, children }) {
    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-950/50">
            <header className="border-b border-slate-800 px-5 py-3.5">
                <h4 className="text-sm font-semibold text-slate-200">{title}</h4>
                {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
            </header>
            <div className="divide-y divide-slate-800/70 p-5">{children}</div>
        </section>
    )
}

/** Forma maydoni: label + input + xatolik matni. */
function Field({ name, error, className = "", children }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-1.5 block text-xs font-medium text-slate-400">{label(name)}</span>
            {children}
            {error && <span className="mt-1.5 block text-xs text-red-400">{error}</span>}
        </label>
    )
}

const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"

/**
 * Modal qatlami. Portal <body> ga chiqqani uchun sahifa ildizidagi `text-white` meros bo'lmaydi,
 * shuning uchun matn rangini (text-white) shu yerda qayta beramiz.
 * createPortal orqali <body> ga chiqariladi, shuning uchun
 * layout'dagi topbar/sidebar (z-index, overflow, transform) uni kesib yoki yopib qo'ymaydi.
 */
function Overlay({ onClose, children }) {
    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black/70 p-0 text-white backdrop-blur-sm sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            {children}
        </div>,
        document.body
    )
}

/** Nusxa olish tugmasi (ID, username, email uchun qulay). */
function CopyButton({ value }) {
    const [done, setDone] = useState(false)
    if (!value) return null
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(String(value))
            setDone(true)
            setTimeout(() => setDone(false), 1500)
        } catch { /* clipboard ruxsati yo'q bo'lsa — jim o'tamiz */ }
    }
    return (
        <button type="button" onClick={copy} title="Nusxa olish" className="ml-2 text-slate-500 transition hover:text-purple-400">
            {done ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
        </button>
    )
}

// ─────────────────────────────────────────────────────────────
// ASOSIY KOMPONENT
// ─────────────────────────────────────────────────────────────

export default function Employee() {
    // ── Ro'yxat va filter ma'lumotlari
    const [employees, setEmployees] = useState([])
    const [restaurants, setRestaurants] = useState([])
    const [jobs, setJobs] = useState([])
    const [restaurantsLoading, setRestaurantsLoading] = useState(false)
    const [jobsLoading, setJobsLoading] = useState(false)
    const [loading, setLoading] = useState(true)

    // ── Filterlar
    const [search, setSearch] = useState("")
    const [restaurantFilter, setRestaurantFilter] = useState("")
    const [jobFilter, setJobFilter] = useState("")
    const [yearOfBirthFilter, setYearOfBirthFilter] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [hireDateFilter, setHireDateFilter] = useState("")

    // ── Modal holati
    const [selected, setSelected] = useState(null)   // serverdan kelgan to'liq detail
    const [form, setForm] = useState({})             // tahrirlanayotgan qiymatlar
    const [photoFile, setPhotoFile] = useState(null) // yangi tanlangan rasm fayli
    const [photoPreview, setPhotoPreview] = useState(null)
    const [modal, setModal] = useState("")           // "" | "detail" | "delete"
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)
    const [fieldErrors, setFieldErrors] = useState({}) // maydon bo'yicha xatolar (modal ichida)

    // ── Xabarlar va sahifalash
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")
    const [page, setPage] = useState(1)
    const [count, setCount] = useState(0)
    const [next, setNext] = useState(false)
    const [previous, setPrevious] = useState(false)

    const fileInputRef = useRef(null)

    // Backendga yuboriladigan list parametrlari. useMemo — faqat filter o'zgarganda qayta hisoblanadi.
    const listParams = useMemo(() => ({
        page,
        search: search.trim(),
        restaurant: restaurantFilter,
        job: jobFilter,
        year_of_birth: yearOfBirthFilter,
        status: statusFilter === "all" ? "" : statusFilter,
        hire_date: hireDateFilter
    }), [page, search, restaurantFilter, jobFilter, yearOfBirthFilter, statusFilter, hireDateFilter])

    // ── Restoranlar ro'yxati (bir marta)
    useEffect(() => {
        let mounted = true
        ;(async () => {
            setRestaurantsLoading(true)
            try {
                const { data } = await API.get("restaurants/my_restaurants/")
                const list = Array.isArray(data) ? data : data.results || data.data || []
                if (mounted) setRestaurants(list)
            } catch (err) {
                if (mounted) setError(err.response?.data?.detail || "Restoranlar ro‘yxatini yuklab bo‘lmadi.")
            } finally {
                if (mounted) setRestaurantsLoading(false)
            }
        })()
        return () => { mounted = false }
    }, [])

    // ── Lavozimlar: faqat restoran tanlangach, shu restoranniki yuklanadi
    useEffect(() => {
        let mounted = true
        setJobs([])
        setJobFilter("")
        if (!restaurantFilter) return () => { mounted = false }

        ;(async () => {
            setJobsLoading(true)
            try {
                const { data } = await API.get(`restaurants/${restaurantFilter}/job/`)
                const list = Array.isArray(data) ? data : data.results || data.data || []
                if (mounted) setJobs(list)
            } catch (err) {
                if (mounted) setError(err.response?.data?.detail || "Tanlangan restoran uchun lavozimlarni yuklab bo‘lmadi.")
            } finally {
                if (mounted) setJobsLoading(false)
            }
        })()
        return () => { mounted = false }
    }, [restaurantFilter])

    // ── Xodimlar ro'yxatini yuklash
    const fetchEmployees = useCallback(async (params, signal) => {
        setLoading(true)
        setError("")
        try {
            // Bo'sh qiymatlarni so'rovdan olib tashlaymiz
            const query = Object.fromEntries(
                Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
            )
            const { data } = await API.get("employee/", { params: query, ...(signal ? { signal } : {}) })
            const list = Array.isArray(data) ? data : data?.results || []

            setEmployees(list)
            setCount(Array.isArray(data) ? list.length : data?.count ?? list.length)
            setNext(Boolean(data?.next))
            setPrevious(Boolean(data?.previous))
        } catch (err) {
            // Filter o'zgarganda eski so'rov bekor qilinishi — normal holat
            if (err.code === "ERR_CANCELED" || err.name === "CanceledError") return
            setEmployees([])
            setCount(0)
            setNext(false)
            setPrevious(false)
            setError(err.response?.data?.detail || "Xodimlarni yuklab bo‘lmadi. API manzili va ruxsatlarni tekshiring.")
        } finally {
            if (!signal?.aborted) setLoading(false)
        }
    }, [])

    // Debounce (400ms) + AbortController: eski so'rov yangi natijani bosib ketmaydi
    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(() => fetchEmployees(listParams, controller.signal), 400)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [listParams, fetchEmployees])

    const refreshEmployees = () => fetchEmployees(listParams)

    const resetFilters = () => {
        setSearch("")
        setRestaurantFilter("")
        setJobFilter("")
        setYearOfBirthFilter("")
        setStatusFilter("all")
        setHireDateFilter("")
        setPage(1)
    }

    // ── Modalni boshqarish

    // Rasm preview uchun yaratilgan blob URL xotirada qolib ketmasligi uchun tozalaymiz
    useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }, [photoPreview])

    const resetEditState = (detail) => {
        setForm(buildForm(detail))
        setPhotoFile(null)
        setPhotoPreview(null)
        setFieldErrors({})
    }

    const closeModal = useCallback(() => {
        if (saving) return
        setModal("")
        setEditing(false)
        setSelected(null)
        setForm({})
        setPhotoFile(null)
        setPhotoPreview(null)
        setFieldErrors({})
    }, [saving])

    // Escape bosilganda yopish + modal ochiq paytda orqa sahifa scroll bo'lmasligi
    useEffect(() => {
        if (!modal) return
        const onKey = (e) => e.key === "Escape" && closeModal()
        document.addEventListener("keydown", onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = "hidden"
        return () => {
            document.removeEventListener("keydown", onKey)
            document.body.style.overflow = prev
        }
    }, [modal, closeModal])

    // To'liq detail serverdan olinadi (ro'yxatda hamma maydon bo'lmasligi mumkin)
    const loadEmployee = async (employee, shouldEdit = false) => {
        setError("")
        setSuccess("")
        try {
            const { data } = await API.get(`employee/${employee.id}/`)
            setSelected(data)
            resetEditState(data)
            setEditing(shouldEdit)
            setModal("detail")
        } catch (err) {
            setError(err.response?.data?.detail || "Xodim ma’lumotlarini yuklab bo‘lmadi. Detail API va ruxsatlarni tekshiring.")
        }
    }

    const handleChange = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        // Foydalanuvchi maydonni tuzatsa, shu maydonning xatosini yo'qotamiz
        setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
    }

    const handlePhotoPick = (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith("image/")) {
            setFieldErrors((p) => ({ ...p, photo: "Faqat rasm fayli tanlang." }))
            return
        }
        if (file.size > 5 * 1024 * 1024) {
            setFieldErrors((p) => ({ ...p, photo: "Rasm hajmi 5 MB dan oshmasligi kerak." }))
            return
        }
        setFieldErrors((p) => ({ ...p, photo: undefined }))
        setPhotoFile(file)
        setPhotoPreview(URL.createObjectURL(file))
    }

    // Faqat o'zgargan maydonlar yuboriladi (PATCH uchun to'g'ri yondashuv)
    const initialForm = useMemo(() => (selected ? buildForm(selected) : {}), [selected])
    const changedKeys = useMemo(
        () => Object.keys(form).filter((k) => form[k] !== initialForm[k]),
        [form, initialForm]
    )
    const isDirty = changedKeys.length > 0 || Boolean(photoFile)

    const validate = () => {
        const errs = {}
        if (!form.first_name?.trim()) errs.first_name = "Ism majburiy."
        if (!form.last_name?.trim()) errs.last_name = "Familiya majburiy."
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Email noto‘g‘ri formatda."
        if (form.card_number && !/^\d{12,19}$/.test(form.card_number.replace(/\s/g, ""))) {
            errs.card_number = "Karta raqami 12–19 ta raqamdan iborat bo‘lishi kerak."
        }
        if (form.salary !== "" && (!Number.isFinite(Number(form.salary)) || Number(form.salary) < 0)) {
            errs.salary = "Oylik maoshi 0 yoki undan katta son bo‘lishi kerak."
        }
        setFieldErrors(errs)
        return Object.keys(errs).length === 0
    }

    const handleUpdate = async (e) => {
        e.preventDefault()
        if (!selected?.id || saving || !isDirty) return
        if (!validate()) return

        setSaving(true)
        setFieldErrors({})
        setSuccess("")

        // Faqat o'zgargan qiymatlardan payload yig'amiz
        const changes = {}
        changedKeys.forEach((key) => {
            let value = form[key]
            if (typeof value === "string") value = value.trim()
            if (key === "hire_date") value = value ? new Date(value).toISOString() : null
            if (key === "year_of_birth" && !value) value = null
            if (key === "salary") value = value === "" ? null : Number(value)
            if (key === "card_number") value = String(value).replace(/\s/g, "")
            changes[key] = value
        })

        let payload = changes
        if (photoFile) {
            // Fayl yuborilsa JSON emas, FormData kerak (axios Content-Type'ni o'zi qo'yadi)
            payload = new FormData()
            Object.entries(changes).forEach(([k, v]) => payload.append(k, v ?? ""))
            payload.append("photo", photoFile)
        }

        try {
            const { data: updated } = await API.patch(`employee/${selected.id}/`, payload)
            setSelected(updated)
            resetEditState(updated)
            setEditing(false)
            setSuccess("Xodim ma’lumotlari muvaffaqiyatli yangilandi.")
            await refreshEmployees()
        } catch (err) {
            console.group("EMPLOYEE UPDATE ERROR")
            console.log("STATUS:", err.response?.status ?? "Network error")
            console.log("BACKEND ERROR:", err.response?.data ?? err.message)
            console.log("SENT PAYLOAD:", payload instanceof FormData
                ? Object.fromEntries(payload.entries())
                : payload)
            console.groupEnd()
            setFieldErrors(parseApiErrors(err))
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async () => {
        if (!selected?.id || saving) return
        setSaving(true)
        setError("")
        try {
            await API.delete(`employee/${selected.id}/`)
            setModal("")
            setSelected(null)
            setSuccess("Xodim o‘chirildi.")
            // Sahifadagi oxirgi yozuv o'chirilsa — oldingi sahifaga qaytamiz
            if (employees.length === 1 && page > 1) setPage((p) => Math.max(1, p - 1))
            else refreshEmployees()
        } catch (err) {
            setError(err.response?.data?.detail || "Xodimni o‘chirib bo‘lmadi. Backend ruxsatlarini tekshiring.")
            setModal("")
        } finally {
            setSaving(false)
        }
    }

    // ── Statistika (joriy sahifa bo'yicha)
    const activeCount = employees.filter((e) => e.status).length
    const restaurantCount = new Set(employees.map((e) => e.restaurant)).size
    const jobCount = new Set(employees.map((e) => e.job).filter(Boolean)).size

    const stats = [
        { title: "Jami xodimlar", value: count, hint: "Filtrga mos jami xodimlar", Icon: Users, color: "text-purple-400" },
        { title: "Faol xodimlar", value: activeCount, hint: "Joriy sahifadagi faol xodimlar", Icon: CheckCircle2, color: "text-emerald-400" },
        { title: "Restoranlar", value: restaurantCount, hint: "Xodimlari mavjud restoranlar", Icon: Store, color: "text-blue-400" },
        { title: "Lavozimlar", value: jobCount, hint: "Turli lavozimlar soni", Icon: BriefcaseBusiness, color: "text-amber-400" }
    ]

    const selectClass =
        "w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3 text-sm text-slate-300 outline-none transition focus:border-purple-500 disabled:opacity-50"

    // ─────────────────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1600px]">

                {/* Sarlavha */}
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <div className="rounded-2xl border border-purple-500/20 bg-purple-500/10 p-4 text-purple-400">
                            <Users size={30} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Xodimlar</h1>
                            <p className="mt-1.5 text-sm text-slate-400">Xodimlar va ularning ish ma’lumotlari</p>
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

                {/* Sahifa darajasidagi xabarlar */}
                {error && (
                    <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                        <span>{error}</span>
                        <button onClick={() => setError("")} aria-label="Yopish"><X size={18} /></button>
                    </div>
                )}
                {success && (
                    <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                        <span>{success}</span>
                        <button onClick={() => setSuccess("")} aria-label="Yopish"><X size={18} /></button>
                    </div>
                )}

                {/* Statistika kartalari */}
                <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map(({ title, value, hint, Icon, color }) => (
                        <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-400">{title}</span>
                                <Icon className={color} size={20} />
                            </div>
                            <p className="mt-4 text-3xl font-bold">{value}</p>
                            <p className="mt-2 text-xs text-slate-500">{hint}</p>
                        </div>
                    ))}
                </div>

                {/* Qidiruv va filterlar */}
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

                    <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4 focus-within:border-purple-500">
                        <Search size={19} className="shrink-0 text-slate-500" />
                        <input
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                            placeholder="Ism, familiya, username, email, telefon, karta, restoran yoki lavozim..."
                            className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-slate-600"
                        />
                        {search && (
                            <button onClick={() => { setSearch(""); setPage(1) }} aria-label="Qidiruvni tozalash">
                                <X size={16} className="text-slate-500" />
                            </button>
                        )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Restoran</span>
                            <select
                                value={restaurantFilter}
                                onChange={(e) => { setRestaurantFilter(e.target.value); setJobFilter(""); setPage(1) }}
                                disabled={restaurantsLoading}
                                className={selectClass}
                            >
                                <option value="">Barcha restoranlar</option>
                                {restaurants.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name || r.restaurant_name || r.title || `Restoran #${r.id}`}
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
                                className={selectClass}
                            >
                                <option value="">Barcha lavozimlar</option>
                                {jobs.map((j) => (
                                    <option key={j.id} value={j.id}>
                                        {j.title || j.name || j.job_title || `Lavozim #${j.id}`}
                                    </option>
                                ))}
                            </select>
                            <span className="mt-1 block text-xs text-slate-500">
                                {!restaurantFilter ? "Avval restoran tanlang" : jobsLoading ? "Lavozimlar yuklanmoqda..." : "Tanlangan restoran lavozimlari"}
                            </span>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Tug‘ilgan sana</span>
                            <input type="date" value={yearOfBirthFilter}
                                onChange={(e) => { setYearOfBirthFilter(e.target.value); setPage(1) }}
                                className={selectClass} />
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Ish holati</span>
                            <select value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
                                className={selectClass}>
                                <option value="all">Barchasi</option>
                                <option value="true">Faol</option>
                                <option value="false">Faol emas</option>
                            </select>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium text-slate-400">Ishga kirgan sana</span>
                            <input type="date" value={hireDateFilter}
                                onChange={(e) => { setHireDateFilter(e.target.value); setPage(1) }}
                                className={selectClass} />
                        </label>
                    </div>
                </div>

                {/* Xodimlar jadvali */}
                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                        <div>
                            <h2 className="font-semibold">Xodimlar ro‘yxati</h2>
                            <p className="mt-1 text-xs text-slate-500">{count} ta natija</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                            <RefreshCw size={30} className="animate-spin text-purple-400" />
                            <p className="text-sm text-slate-400">Ma’lumotlar yuklanmoqda...</p>
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
                            <div className="mb-4 rounded-2xl bg-slate-800 p-4 text-slate-500"><Users size={30} /></div>
                            <h3 className="font-semibold">Xodim topilmadi</h3>
                            <p className="mt-2 text-sm text-slate-500">Qidiruv so‘zini yoki filtrni o‘zgartirib ko‘ring.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1000px] text-left">
                                <thead className="bg-slate-950/70 text-xs text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4 font-medium">Xodim</th>
                                        <th className="px-5 py-4 font-medium">Restoran / Lavozim</th>
                                        <th className="px-5 py-4 font-medium">Aloqa</th>
                                        <th className="px-5 py-4 font-medium">Ishga kirgan</th>
                                        <th className="px-5 py-4 font-medium">Oylik maoshi</th>
                                        <th className="px-5 py-4 font-medium">Holati</th>
                                        <th className="px-5 py-4 text-right font-medium">Amallar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                    {employees.map((emp) => (
                                        <tr key={emp.id} className="transition hover:bg-slate-800/30">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <Avatar src={photoUrl(emp.photo)} text={initials(emp)} className="h-12 w-12 rounded-xl text-sm" />
                                                    <div>
                                                        <p className="font-semibold">{emp.first_name} {emp.last_name}</p>
                                                        {/* user_username — xodimga bog'langan akkaunt logini */}
                                                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                                            <AtSign size={12} />
                                                            {emp.user_username || "—"}
                                                            <span className="mx-1">•</span>
                                                            ID {emp.id}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="flex items-center gap-2 text-sm font-medium">
                                                    <Store size={15} className="text-slate-500" />
                                                    {emp.restaurant_name || "—"}
                                                </p>
                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                    <BriefcaseBusiness size={14} className="text-purple-400" />
                                                    {emp.job_title || "—"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="flex items-center gap-2 text-sm text-slate-300">
                                                    <Mail size={14} className="shrink-0 text-slate-500" />
                                                    {emp.email || "—"}
                                                </p>
                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                    <Phone size={14} className="shrink-0 text-slate-500" />
                                                    {emp.phone || "—"}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-300">
                                                {formatDate(emp.hire_date)}
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-200">
                                                {emp.salary != null && emp.salary !== ""
                                                    ? `${Number(emp.salary).toLocaleString("uz-UZ")} so‘m`
                                                    : "—"}
                                            </td>
                                            <td className="px-5 py-4"><StatusBadge active={emp.status} /></td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button onClick={() => loadEmployee(emp, false)} title="Ko‘rish"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-blue-500/40 hover:text-blue-400">
                                                        <Eye size={17} />
                                                    </button>
                                                    <button onClick={() => loadEmployee(emp, true)} title="Tahrirlash"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-purple-500/40 hover:text-purple-400">
                                                        <Pencil size={17} />
                                                    </button>
                                                    <button onClick={() => { setSelected(emp); setModal("delete") }} title="O‘chirish"
                                                        className="rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-slate-300 transition hover:border-red-500/40 hover:text-red-400">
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

                {/* Sahifalash */}
                {(next || previous) && (
                    <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">
                        <button disabled={!previous || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm disabled:opacity-30">
                            <ChevronLeft size={17} /> Oldingi
                        </button>
                        <span className="text-sm text-slate-400">Sahifa {page} · Jami {count} ta</span>
                        <button disabled={!next || loading} onClick={() => setPage((p) => p + 1)}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm disabled:opacity-30">
                            Keyingi <ChevronRight size={17} />
                        </button>
                    </div>
                )}
            </div>

            {/* ═════════ DETAIL / EDIT MODAL ═════════ */}
            {modal === "detail" && selected && (
                <Overlay onClose={closeModal}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Xodim ma’lumotlari"
                        className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden border-slate-700 bg-slate-900 shadow-2xl shadow-black/50 sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-3xl sm:border"
                    >
                        {/* Yuqori panel: sarlavha + yopish */}
                        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    {editing ? "Ma’lumotlarni tahrirlash" : "Xodim profili"}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {editing ? "Faqat o‘zgargan maydonlar saqlanadi" : `Employee #${selected.id}`}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {!editing && (
                                    <button onClick={() => setEditing(true)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-purple-500">
                                        <Pencil size={15} /> Tahrirlash
                                    </button>
                                )}
                                <button onClick={closeModal} disabled={saving} aria-label="Yopish"
                                    className="rounded-xl border border-slate-700 p-2.5 text-slate-400 transition hover:text-white">
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleUpdate} className="flex min-h-0 flex-1 flex-col">
                            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[300px_1fr] lg:overflow-hidden">

                                {/* Chap ustun: profil kartasi (doim ko'rinib turadi) */}
                                <aside className="border-b border-slate-800 bg-slate-950/40 p-6 overscroll-contain lg:overflow-y-auto lg:border-b-0 lg:border-r">
                                    <div className="flex flex-col items-center text-center">
                                        <div className="relative">
                                            <Avatar
                                                src={photoPreview || photoUrl(selected.photo)}
                                                text={initials(selected)}
                                                className="h-28 w-28 rounded-3xl text-3xl"
                                            />
                                            {editing && (
                                                <>
                                                    <button type="button" onClick={() => fileInputRef.current?.click()}
                                                        title="Rasmni almashtirish"
                                                        className="absolute -bottom-2 -right-2 rounded-xl bg-purple-600 p-2.5 shadow-lg transition hover:bg-purple-500">
                                                        <Camera size={16} />
                                                    </button>
                                                    <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handlePhotoPick} />
                                                </>
                                            )}
                                        </div>
                                        {fieldErrors.photo && <p className="mt-3 text-xs text-red-400">{fieldErrors.photo}</p>}

                                        <h3 className="mt-5 text-xl font-bold">
                                            {editing ? `${form.first_name} ${form.last_name}`.trim() || "—" : `${selected.first_name} ${selected.last_name}`}
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-400">{selected.job_title || "Lavozim ko‘rsatilmagan"}</p>
                                        <div className="mt-3">
                                            <StatusBadge active={editing ? form.status : selected.status} />
                                        </div>
                                    </div>

                                    <dl className="mt-6 space-y-3 border-t border-slate-800 pt-5 text-sm">
                                        <div className="flex items-center gap-3 text-slate-300">
                                            <Store size={16} className="shrink-0 text-slate-500" />
                                            <dd className="truncate">{selected.restaurant_name || "—"}</dd>
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-300">
                                            <AtSign size={16} className="shrink-0 text-slate-500" />
                                            <dd className="truncate">{selected.user_username || "—"}</dd>
                                            <CopyButton value={selected.user_username} />
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-300">
                                            <Mail size={16} className="shrink-0 text-slate-500" />
                                            <dd className="truncate">{selected.email || "—"}</dd>
                                            <CopyButton value={selected.email} />
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-300">
                                            <Phone size={16} className="shrink-0 text-slate-500" />
                                            <dd>{selected.phone || "—"}</dd>
                                            <CopyButton value={selected.phone} />
                                        </div>
                                    </dl>
                                </aside>

                                {/* O'ng ustun: scroll bo'ladigan kontent */}
                                <div className="space-y-5 p-5 sm:p-6 lg:overflow-y-auto">
                                    {fieldErrors.general && (
                                        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-300">
                                            {fieldErrors.general}
                                        </div>
                                    )}

                                    {editing ? (
                                        <>
                                            <Section title="Shaxsiy ma’lumotlar">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field name="first_name" error={fieldErrors.first_name}>
                                                        <input className={inputClass} value={form.first_name}
                                                            onChange={(e) => handleChange("first_name", e.target.value)} autoComplete="given-name" />
                                                    </Field>
                                                    <Field name="last_name" error={fieldErrors.last_name}>
                                                        <input className={inputClass} value={form.last_name}
                                                            onChange={(e) => handleChange("last_name", e.target.value)} autoComplete="family-name" />
                                                    </Field>
                                                    <Field name="year_of_birth" error={fieldErrors.year_of_birth}>
                                                        <input type="date" className={inputClass} value={form.year_of_birth}
                                                            onChange={(e) => handleChange("year_of_birth", e.target.value)} />
                                                    </Field>
                                                    <Field name="description" error={fieldErrors.description} className="sm:col-span-2">
                                                        <textarea rows={3} className={inputClass} value={form.description}
                                                            onChange={(e) => handleChange("description", e.target.value)} />
                                                    </Field>
                                                </div>
                                            </Section>

                                            <Section title="Aloqa va to‘lov">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field name="phone" error={fieldErrors.phone}>
                                                        <input type="tel" className={inputClass} value={form.phone} placeholder="+998 90 000 00 00"
                                                            onChange={(e) => handleChange("phone", e.target.value)} autoComplete="tel" />
                                                    </Field>
                                                    <Field name="email" error={fieldErrors.email}>
                                                        <input type="email" maxLength={254} className={inputClass} value={form.email}
                                                            onChange={(e) => handleChange("email", e.target.value)} autoComplete="email" />
                                                    </Field>
                                                    <Field name="card_number" error={fieldErrors.card_number} className="sm:col-span-2">
                                                        <input inputMode="numeric" maxLength={23} className={`${inputClass} font-mono tracking-wider`}
                                                            value={form.card_number}
                                                            onChange={(e) => handleChange("card_number", e.target.value.replace(/[^\d\s]/g, ""))} />
                                                    </Field>
                                                </div>
                                            </Section>

                                            <Section title="Ish ma’lumotlari" hint="Restoran va lavozim bu yerdan o‘zgartirilmaydi">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field name="hire_date" error={fieldErrors.hire_date}>
                                                        <input type="datetime-local" className={inputClass} value={form.hire_date}
                                                            onChange={(e) => handleChange("hire_date", e.target.value)} />
                                                    </Field>
                                                    <Field name="salary" error={fieldErrors.salary}>
                                                        <div className="relative">
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                step="any"
                                                                inputMode="decimal"
                                                                className={`${inputClass} pr-14`}
                                                                value={form.salary}
                                                                placeholder="Masalan: 3000000"
                                                                onChange={(e) => handleChange("salary", e.target.value)}
                                                            />
                                                            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">so‘m</span>
                                                        </div>
                                                    </Field>
                                                    {/* Toggle switch: ish holati (status) */}
                                                    <div>
                                                        <span className="mb-1.5 block text-xs font-medium text-slate-400">{label("status")}</span>
                                                        <button type="button" role="switch" aria-checked={form.status}
                                                            onClick={() => handleChange("status", !form.status)}
                                                            className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm transition hover:border-purple-500/50">
                                                            <span className={form.status ? "text-emerald-400" : "text-red-400"}>
                                                                {form.status ? "Faol" : "Faol emas"}
                                                            </span>
                                                            <span className={`relative h-6 w-11 rounded-full transition ${form.status ? "bg-emerald-500" : "bg-slate-700"}`}>
                                                                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${form.status ? "left-[22px]" : "left-0.5"}`} />
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </Section>
                                        </>
                                    ) : (
                                        <>
                                            <Section title="Shaxsiy ma’lumotlar">
                                                <InfoRow icon={UserRound} name="first_name">{selected.first_name || "—"}</InfoRow>
                                                <InfoRow icon={UserRound} name="last_name">{selected.last_name || "—"}</InfoRow>
                                                <InfoRow icon={Cake} name="year_of_birth">{formatDate(selected.year_of_birth)}</InfoRow>
                                                <InfoRow icon={FileText} name="description">
                                                    <span className="block max-w-sm text-left sm:text-right">{selected.description || "—"}</span>
                                                </InfoRow>
                                            </Section>

                                            <Section title="Aloqa va to‘lov">
                                                <InfoRow icon={Phone} name="phone">{selected.phone || "—"}</InfoRow>
                                                <InfoRow icon={Mail} name="email">{selected.email || "—"}</InfoRow>
                                                <InfoRow icon={CreditCard} name="card_number">
                                                    <span className="font-mono tracking-wider">{formatCard(selected.card_number)}</span>
                                                </InfoRow>
                                            </Section>

                                            <Section title="Ish ma’lumotlari">
                                                <InfoRow icon={Store} name="restaurant_name">{selected.restaurant_name || "—"}</InfoRow>
                                                <InfoRow icon={BriefcaseBusiness} name="job_title">{selected.job_title || "—"}</InfoRow>
                                                <InfoRow icon={CalendarDays} name="hire_date">{formatDate(selected.hire_date, true)}</InfoRow>
                                                <InfoRow icon={Banknote} name="salary">
                                                    {selected.salary != null && selected.salary !== ""
                                                        ? `${Number(selected.salary).toLocaleString("uz-UZ")} so‘m`
                                                        : "—"}
                                                </InfoRow>
                                                <InfoRow icon={selected.status ? CheckCircle2 : XCircle} name="status">
                                                    <StatusBadge active={selected.status} size="sm" />
                                                </InfoRow>
                                            </Section>
                                        </>
                                    )}

                                    {/* Tizim maydonlari: faqat o'qish uchun (ikkala rejimda ham ko'rinadi) */}
                                    <Section title="Tizim ma’lumotlari" hint="Bu maydonlar o‘zgartirilmaydi">
                                        <InfoRow icon={Hash} name="id">{selected.id}</InfoRow>
                                        <InfoRow icon={AtSign} name="user_username">
                                            <span className="inline-flex items-center">
                                                {selected.user_username || "—"}
                                                <CopyButton value={selected.user_username} />
                                            </span>
                                        </InfoRow>
                                        <InfoRow icon={UserRound} name="user">{selected.user ?? "—"}</InfoRow>
                                        <InfoRow icon={Store} name="restaurant">{selected.restaurant ?? "—"}</InfoRow>
                                        <InfoRow icon={BriefcaseBusiness} name="job">{selected.job ?? "—"}</InfoRow>
                                        <InfoRow icon={Clock} name="created_at">{formatDate(selected.created_at, true)}</InfoRow>
                                        <InfoRow icon={RefreshCw} name="updated_at">{formatDate(selected.updated_at, true)}</InfoRow>
                                    </Section>
                                </div>
                            </div>

                            {/* Pastki panel: doim ko'rinadi, saqlash tugmasi scroll qilmasdan bosiladi */}
                            {editing && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-5 py-4 sm:px-6">
                                    <p className="text-xs text-slate-500">
                                        {isDirty ? `${changedKeys.length + (photoFile ? 1 : 0)} ta maydon o‘zgargan` : "O‘zgarish yo‘q"}
                                    </p>
                                    <div className="flex gap-3">
                                        <button type="button" disabled={saving}
                                            onClick={() => { setEditing(false); resetEditState(selected) }}
                                            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm transition hover:bg-slate-800">
                                            Bekor qilish
                                        </button>
                                        <button type="submit" disabled={saving || !isDirty}
                                            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40">
                                            <Save size={16} />
                                            {saving ? "Saqlanmoqda..." : "O‘zgarishlarni saqlash"}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </form>
                    </div>
                </Overlay>
            )}

            {/* ═════════ O'CHIRISH TASDIQLASH MODALI ═════════ */}
            {modal === "delete" && selected && (
                <Overlay onClose={() => !saving && setModal("")}>
                    <div role="alertdialog" aria-modal="true" className="mx-4 w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
                            <Trash2 size={27} />
                        </div>
                        <h2 className="text-xl font-bold">Xodimni o‘chirish</h2>
                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            <span className="font-semibold text-white">{selected.first_name} {selected.last_name}</span>{" "}
                            xodimini o‘chirishni tasdiqlaysizmi? Bu amalni qaytarib bo‘lmasligi mumkin.
                        </p>
                        <div className="mt-7 flex justify-end gap-3">
                            <button onClick={() => setModal("")} disabled={saving}
                                className="rounded-xl border border-slate-700 px-4 py-3 text-sm hover:bg-slate-800">
                                Bekor qilish
                            </button>
                            <button onClick={handleDelete} disabled={saving}
                                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50">
                                {saving ? "O‘chirilmoqda..." : "Ha, o‘chirish"}
                            </button>
                        </div>
                    </div>
                </Overlay>
            )}
        </div>
    )
}
