
import { useCallback, useEffect, useState } from "react";
import API from "../../api";
import {
    BriefcaseBusiness, Plus, Search, Pencil, Trash2, X,
    RefreshCw, Building2, Banknote, CalendarDays, AlertCircle,
    ChevronLeft, ChevronRight, Filter, RotateCcw
} from "lucide-react";

const emptyForm = {
    restaurant: "",
    title: "",
    min_salary: "",
    max_salary: ""
};

const initialFilters = {
    restaurant: "",
    min_salary: "",
    max_salary: "",
    search: ""
};

const formatSalary = (value) =>
    new Intl.NumberFormat("uz-UZ").format(Number(value) || 0) + " so'm";

const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("uz-UZ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });
};

export default function Jobs() {
    const [jobs, setJobs] = useState([]);
    const [restaurants, setRestaurants] = useState([]);

    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);

    // Filters
    const [filters, setFilters] = useState(initialFilters);

    // Pagination
    const [page, setPage] = useState(1);
    const [next, setNext] = useState(null);
    const [previous, setPrevious] = useState(null);
    const [totalCount, setTotalCount] = useState(0);
    const [pageSize, setPageSize] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);

    // States
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [deleteJob, setDeleteJob] = useState(null);

    // ==============================
    // LOAD JOBS (SERVER SIDE)
    // ==============================

    const loadJobs = useCallback(async (pageNumber = 1, filterValues = initialFilters) => {
        setLoading(true);
        setError("");

        try {
            const params = {
                page: pageNumber
            };

            // Empty qiymatlarni API ga yubormaymiz
            Object.entries(filterValues).forEach(([key, value]) => {
                if (value !== "" && value !== null) {
                    params[key] = value;
                }
            });

            const response = await API.get("job/", { params });

            const data = response.data;

            if (Array.isArray(data)) {
                setJobs(data);
                setNext(null);
                setPrevious(null);
                setTotalCount(data.length);
                setPageSize(data.length || 0);
            } else {
                const results = Array.isArray(data.results) ? data.results : [];

                setJobs(results);
                setNext(data.next || null);
                setPrevious(data.previous || null);
                setTotalCount(Number(data.count) || 0);

                // Birinchi sahifadagi natijalar soni page size sifatida olinadi.
                if (pageNumber === 1 && results.length > 0) {
                    setPageSize(results.length);
                }
            }

            setPage(pageNumber);

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Job ma'lumotlarini yuklashda xatolik yuz berdi."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // ==============================
    // LOAD RESTAURANTS
    // ==============================

    const loadRestaurants = useCallback(async () => {
        try {
            const response = await API.get("restaurants/");
            const data = response.data;

            setRestaurants(
                Array.isArray(data) ? data : data.results || []
            );

        } catch (err) {
            console.error("Restoranlarni yuklash xatosi:", err);
        }
    }, []);

    // ==============================
    // SERVER SIDE FILTER + SEARCH
    // ==============================

    useEffect(() => {
        const timer = setTimeout(() => {
            loadJobs(page, filters);
        }, 350);

        return () => clearTimeout(timer);
    }, [page, filters, reloadKey, loadJobs]);

    useEffect(() => {
        loadRestaurants();
    }, [loadRestaurants]);

    // ==============================
    // FILTER HANDLERS
    // ==============================

    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        setFilters((prev) => ({
            ...prev,
            [name]: value
        }));

        setPage(1);
    };

    const clearFilters = () => {
        setFilters(initialFilters);
        setPage(1);
    };

    const hasFilters = Object.values(filters).some(
        (value) => value !== ""
    );

    // ==============================
    // FORM HANDLERS
    // ==============================

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId(null);
        setFormOpen(false);
        setError("");
    };

    const openCreate = () => {
        setForm(emptyForm);
        setEditingId(null);
        setError("");
        setSuccess("");
        setFormOpen(true);
    };

    const openEdit = (job) => {
        setForm({
            restaurant: String(job.restaurant),
            title: job.title || "",
            min_salary: String(job.min_salary ?? ""),
            max_salary: String(job.max_salary ?? "")
        });

        setEditingId(job.id);
        setError("");
        setSuccess("");
        setFormOpen(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // ==============================
    // CREATE / UPDATE JOB
    // ==============================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.restaurant || !form.title.trim()) {
            setError("Restoran va lavozim nomini kiriting.");
            return;
        }

        const minSalary = Number(form.min_salary);
        const maxSalary = Number(form.max_salary);

        if (
            form.min_salary === "" ||
            form.max_salary === "" ||
            !Number.isFinite(minSalary) ||
            !Number.isFinite(maxSalary) ||
            minSalary < 0 ||
            maxSalary < minSalary
        ) {
            setError(
                "Maoshlarni to'g'ri kiriting. Maksimal maosh minimal maoshdan kam bo'lmasin."
            );
            return;
        }

        const payload = {
            restaurant: Number(form.restaurant),
            title: form.title.trim(),
            min_salary: minSalary,
            max_salary: maxSalary
        };

        setSaving(true);

        try {
            if (editingId) {
                await API.patch(`job/${editingId}/`, payload);

                setSuccess("Ish e'loni muvaffaqiyatli yangilandi.");
            } else {
                await API.post("job/", payload);

                setSuccess("Yangi ish e'loni yaratildi.");
            }

            resetForm();

            // Birinchi sahifani joriy filterlar bilan qayta yuklash
            setPage(1);
            setReloadKey((value) => value + 1);

        } catch (err) {
            const data = err.response?.data;

            const message = data
                ? Object.entries(data)
                    .map(([key, value]) =>
                        `${key}: ${
                            Array.isArray(value)
                                ? value.join(", ")
                                : typeof value === "object"
                                    ? JSON.stringify(value)
                                    : value
                        }`
                    )
                    .join(" | ")
                : "Saqlashda xatolik yuz berdi.";

            setError(message);

        } finally {
            setSaving(false);
        }
    };

    // ==============================
    // DELETE JOB
    // ==============================

    const handleDelete = async () => {
        if (!deleteJob) return;

        setError("");
        setSuccess("");

        try {
            await API.delete(`job/${deleteJob.id}/`);

            setDeleteJob(null);
            setSuccess("Ish e'loni o'chirildi.");

            const remaining = jobs.length === 1 && page > 1;
            const targetPage = remaining ? page - 1 : page;

            if (remaining) {
                // Oxirgi element o'chirilgan bo'lsa, oldingi sahifaga o'tamiz.
                setPage(targetPage);
            } else {
                // Shu sahifani qayta yuklaymiz.
                setReloadKey((value) => value + 1);
            }

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "O'chirishda xatolik yuz berdi."
            );

            setDeleteJob(null);
        }
    };

    // ==============================
    // PAGINATION
    // ==============================

    const totalPages = pageSize > 0
        ? Math.max(1, Math.ceil(totalCount / pageSize))
        : (next ? page + 1 : page);

    const visiblePages = Array.from(
        new Set([1, page - 1, page, page + 1, totalPages])
    )
        .filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages)
        .sort((a, b) => a - b);

    const handlePageChange = (newPage) => {
        if (loading || newPage < 1 || newPage > totalPages || newPage === page) return;

        // API next/previous havolalari mavjudligini ham tekshiramiz.
        if (newPage > page && !next) return;
        if (newPage < page && !previous) return;

        setPage(newPage);
    };

    // ==============================
    // UI
    // ==============================

    return (
        <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* HEADER */}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-purple-400">
                            <BriefcaseBusiness size={17} />
                            Boshqaruv / Jobs
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            Ish e'lonlari
                        </h1>

                        <p className="mt-2 text-sm text-slate-400">
                            Restoranlar uchun ish o'rinlarini boshqaring.
                        </p>
                    </div>

                    <button
                        onClick={openCreate}
                        className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold shadow-lg shadow-purple-900/20 transition hover:bg-purple-500"
                    >
                        <Plus size={20} />
                        Yangi ish e'loni
                    </button>
                </div>

                {/* ALERTS */}

                {error && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                        <AlertCircle className="mt-0.5 shrink-0" size={19} />

                        <span className="break-words">{error}</span>

                        <button
                            onClick={() => setError("")}
                            className="ml-auto"
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                {success && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                        <span>{success}</span>

                        <button onClick={() => setSuccess("")}>
                            <X size={18} />
                        </button>
                    </div>
                )}

                {/* STATISTICS */}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">
                                Shu sahifadagi ishlar
                            </span>

                            <BriefcaseBusiness className="text-purple-400" size={22} />
                        </div>

                        <p className="mt-4 text-3xl font-bold">
                            {jobs.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">
                                Restoranlar
                            </span>

                            <Building2 className="text-blue-400" size={22} />
                        </div>

                        <p className="mt-4 text-3xl font-bold">
                            {restaurants.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">
                                Jami natijalar
                            </span>

                            <Search className="text-emerald-400" size={22} />
                        </div>

                        <p className="mt-4 text-3xl font-bold">
                            {totalCount}
                        </p>
                    </div>

                </div>

                {/* FILTER + SEARCH */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-5">

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                            <Filter className="text-purple-400" size={20} />

                            <h2 className="font-semibold">
                                Filter va qidiruv
                            </h2>
                        </div>

                        <button
                            onClick={clearFilters}
                            disabled={!hasFilters}
                            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <RotateCcw size={16} />
                            Filterlarni tozalash
                        </button>
                    </div>

                    {/* SEARCH */}

                    <div className="relative">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="text"
                            name="search"
                            value={filters.search}
                            onChange={handleFilterChange}
                            placeholder="Lavozim, restoran yoki boshqa ma'lumotlarni qidiring..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                        />
                    </div>

                    {/* FILTER FIELDS */}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                        {/* RESTAURANT */}

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Restoran
                            </label>

                            <select
                                name="restaurant"
                                value={filters.restaurant}
                                onChange={handleFilterChange}
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                            >
                                <option value="">Barcha restoranlar</option>

                                {restaurants.map((restaurant) => (
                                    <option
                                        key={restaurant.id}
                                        value={restaurant.id}
                                    >
                                        {restaurant.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* MIN SALARY */}

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Minimal maosh
                            </label>

                            <input
                                type="number"
                                name="min_salary"
                                min="0"
                                value={filters.min_salary}
                                onChange={handleFilterChange}
                                placeholder="Masalan: 3000000"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-purple-500"
                            />
                        </div>

                        {/* MAX SALARY */}

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Maksimal maosh
                            </label>

                            <input
                                type="number"
                                name="max_salary"
                                min="0"
                                value={filters.max_salary}
                                onChange={handleFilterChange}
                                placeholder="Masalan: 15000000"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-purple-500"
                            />
                        </div>

                    </div>

                    <div className="flex flex-col gap-2 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-500">
                            Filterlar avtomatik qo'llaniladi.
                        </p>

                        <button
                            onClick={() => {
                                if (page === 1) {
                                    setReloadKey((value) => value + 1);
                                } else {
                                    setPage(1);
                                }
                            }}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:border-purple-500 hover:text-purple-300 disabled:opacity-50"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? "animate-spin" : ""}
                            />
                            Yangilash
                        </button>
                    </div>

                </div>

                {/* JOB CARDS */}

                {loading ? (

                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center text-slate-400">
                        <RefreshCw className="mx-auto mb-3 animate-spin" size={28} />

                        Ma'lumotlar yuklanmoqda...
                    </div>

                ) : jobs.length === 0 ? (

                    <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-16 text-center">

                        <BriefcaseBusiness className="mx-auto mb-4 text-slate-600" size={42} />

                        <h3 className="text-lg font-semibold">
                            {hasFilters
                                ? "Natija topilmadi"
                                : "Hozircha ish e'lonlari yo'q"}
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            {hasFilters
                                ? "Filterlarni o'zgartirib qayta urinib ko'ring."
                                : "Birinchi ish e'lonini yaratishingiz mumkin."}
                        </p>

                        {hasFilters && (
                            <button
                                onClick={clearFilters}
                                className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-purple-500"
                            >
                                Filterlarni tozalash
                            </button>
                        )}

                    </div>

                ) : (

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">

                        {jobs.map((job) => (

                            <article
                                key={job.id}
                                className="group rounded-2xl border border-slate-800 bg-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-950/20"
                            >

                                <div className="flex items-start justify-between gap-3">

                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                                        <BriefcaseBusiness size={24} />
                                    </div>

                                    <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs text-slate-400">
                                        ID: {job.id}
                                    </span>

                                </div>

                                <h2 className="mt-5 text-xl font-bold transition group-hover:text-purple-300">
                                    {job.title}
                                </h2>

                                <div className="mt-3 flex items-center gap-2 text-sm text-slate-400">
                                    <Building2 size={17} className="shrink-0 text-purple-400" />

                                    <span>
                                        {job.restaurant_name || `Restoran #${job.restaurant}`}
                                    </span>
                                </div>

                                {/* SALARY */}

                                <div className="mt-5 rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4">

                                    <div className="mb-3 flex items-center gap-2 text-sm text-emerald-400">
                                        <Banknote size={19} />
                                        Oylik maosh
                                    </div>

                                    <p className="text-lg font-bold text-white">
                                        {formatSalary(job.min_salary)}
                                    </p>

                                    <div className="my-2 h-px bg-slate-800" />

                                    <p className="text-lg font-bold text-white">
                                        {formatSalary(job.max_salary)}
                                    </p>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Minimal — maksimal
                                    </p>

                                </div>

                                {/* CREATED DATE */}

                                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                                    <CalendarDays size={15} />

                                    <span>
                                        Yaratildi: {formatDate(job.created_at)}
                                    </span>
                                </div>

                                {/* ACTIONS */}

                                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">

                                    <button
                                        onClick={() => openEdit(job)}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-3 py-2.5 text-sm font-medium text-purple-300 transition hover:bg-purple-500/20"
                                    >
                                        <Pencil size={16} />
                                        Tahrirlash
                                    </button>

                                    <button
                                        onClick={() => setDeleteJob(job)}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
                                    >
                                        <Trash2 size={16} />
                                        O'chirish
                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

                {/* PAGINATION */}

                {!loading && totalPages > 1 && (

                    <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">

                        <button
                            disabled={!previous || loading || page <= 1}
                            onClick={() => handlePageChange(page - 1)}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm transition hover:border-purple-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft size={18} />
                            Oldingi
                        </button>

                        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5 px-2">
                            {visiblePages.map((pageNumber, index) => (
                                <div key={pageNumber} className="flex items-center gap-1.5">
                                    {index > 0 && pageNumber - visiblePages[index - 1] > 1 && (
                                        <span className="px-1 text-slate-500">...</span>
                                    )}

                                    <button
                                        onClick={() => handlePageChange(pageNumber)}
                                        disabled={loading || pageNumber === page}
                                        aria-current={pageNumber === page ? "page" : undefined}
                                        className={`h-9 min-w-9 rounded-lg px-3 text-sm font-medium transition disabled:cursor-default ${
                                            pageNumber === page
                                                ? "bg-purple-600 text-white"
                                                : "border border-slate-700 text-slate-300 hover:border-purple-500 hover:bg-slate-800"
                                        }`}
                                    >
                                        {pageNumber}
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button
                            disabled={!next || loading || page >= totalPages}
                            onClick={() => handlePageChange(page + 1)}
                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm transition hover:border-purple-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Keyingi
                            <ChevronRight size={18} />
                        </button>

                    </div>

                )}

            </div>

            {/* CREATE / UPDATE MODAL */}

            {formOpen && (

                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">

                    <div className="my-auto w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl shadow-black/40">

                        <div className="mb-6 flex items-center justify-between">

                            <div>
                                <h2 className="text-xl font-bold">
                                    {editingId
                                        ? "Ish e'lonini tahrirlash"
                                        : "Yangi ish e'loni"}
                                </h2>

                                <p className="mt-1 text-sm text-slate-400">
                                    Barcha maydonlarni to'ldiring.
                                </p>
                            </div>

                            <button
                                onClick={resetForm}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">

                            {/* RESTAURANT */}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-300">
                                    Restoran
                                </label>

                                <select
                                    name="restaurant"
                                    value={form.restaurant}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-purple-500"
                                >
                                    <option value="">Restoranni tanlang</option>

                                    {restaurants.map((restaurant) => (
                                        <option
                                            key={restaurant.id}
                                            value={restaurant.id}
                                        >
                                            {restaurant.name}
                                        </option>
                                    ))}

                                </select>

                                {restaurants.length === 0 && (
                                    <p className="mt-2 text-xs text-amber-400">
                                        Restoranlar yuklanmadi. API manzilini tekshiring.
                                    </p>
                                )}
                            </div>

                            {/* TITLE */}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-300">
                                    Lavozim nomi
                                </label>

                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Masalan: Oshpaz"
                                    required
                                    maxLength={300}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none placeholder:text-slate-600 focus:border-purple-500"
                                />
                            </div>

                            {/* SALARY */}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Minimal maosh (so'm)
                                    </label>

                                    <input
                                        type="number"
                                        name="min_salary"
                                        value={form.min_salary}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        required
                                        placeholder="6000000"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Maksimal maosh (so'm)
                                    </label>

                                    <input
                                        type="number"
                                        name="max_salary"
                                        value={form.max_salary}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        required
                                        placeholder="12000000"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
                                    />
                                </div>

                            </div>

                            {/* BUTTONS */}

                            <div className="flex gap-3 border-t border-slate-800 pt-5">

                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="flex-1 rounded-xl border border-slate-700 px-4 py-3 font-medium text-slate-300 transition hover:bg-slate-800"
                                >
                                    Bekor qilish
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 rounded-xl bg-purple-600 px-4 py-3 font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving
                                        ? "Saqlanmoqda..."
                                        : editingId
                                            ? "Yangilash"
                                            : "Yaratish"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* DELETE CONFIRMATION */}

            {deleteJob && (

                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">

                    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                            <Trash2 size={24} />
                        </div>

                        <h2 className="text-xl font-bold">
                            Ish e'lonini o'chirish?
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            <span className="font-semibold text-white">
                                {deleteJob.title}
                            </span>

                            {" "}e'loni o'chiriladi. Bu amalni qaytarib bo'lmasligi mumkin.
                        </p>

                        <div className="mt-6 flex gap-3">

                            <button
                                onClick={() => setDeleteJob(null)}
                                className="flex-1 rounded-xl border border-slate-700 px-4 py-3 font-medium hover:bg-slate-800"
                            >
                                Bekor qilish
                            </button>

                            <button
                                onClick={handleDelete}
                                className="flex-1 rounded-xl bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-500"
                            >
                                O'chirish
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}
