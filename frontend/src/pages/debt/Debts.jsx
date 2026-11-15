
import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../../api";
import {
    AlertCircle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
    Phone, Search, ShieldAlert, Trash2, UserRound, WalletCards,
    X, CreditCard, RefreshCw, CircleDollarSign, FileText,
    BellRing, ArrowUpRight, Pencil, Plus, Tag, Loader2,
    Clock3, Store, Filter, RotateCcw
} from "lucide-react";

const INITIAL_EDIT = {
    amount: "",
    paid_amount: "",
    due_date: "",
    description: "",
    phone: ""
};

const INITIAL_FILTERS = {
    restaurant: "",
    min_amount: "",
    max_amount: "",
    min_paid_amount: "",
    max_paid_amount: "",
    status: "",
    is_notified: "",
    due_date: ""
};

const normalizeApiUrl = (url) => {
    if (!url) return "debt/";

    try {
        const baseURL = API.defaults.baseURL || window.location.origin;
        const base = new URL(baseURL);
        const parsed = new URL(
            url,
            baseURL.endsWith("/") ? baseURL : `${baseURL}/`
        );

        const basePath = base.pathname.replace(/\/+$/, "");
        let path = parsed.pathname;

        if (basePath && path.startsWith(`${basePath}/`)) {
            path = path.slice(basePath.length + 1);
        } else {
            path = path.replace(/^\/+/, "");
        }

        return `${path}${parsed.search}`;
    } catch {
        return String(url).replace(/^\/+/, "");
    }
};

const formatMoney = (value) =>
    new Intl.NumberFormat("uz-UZ").format(Number(value || 0));

const formatDate = (date) => {
    if (!date) return "-";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "-";

    return parsed.toLocaleString("uz-UZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const toLocalDateTime = (date) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    const local = new Date(
        parsed.getTime() - parsed.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 16);
};

const remaining = (debt) =>
    Math.max(
        Number(debt?.amount || 0) - Number(debt?.paid_amount || 0),
        0
    );

const paidPercent = (debt) => {
    const amount = Number(debt?.amount || 0);
    const paid = Number(debt?.paid_amount || 0);

    return amount > 0
        ? Math.min(100, Math.max(0, Math.round((paid / amount) * 100)))
        : 0;
};

const DebtCountdown = ({ dueDate, status }) => {
    const getTimeLeft = useCallback(() => {
        if (!dueDate || status) return null;

        const diff = new Date(dueDate).getTime() - Date.now();

        if (Number.isNaN(diff) || diff <= 0) return { total: 0 };

        return {
            total: diff,
            days: Math.floor(diff / 86400000),
            hours: Math.floor((diff / 3600000) % 24),
            minutes: Math.floor((diff / 60000) % 60),
            seconds: Math.floor((diff / 1000) % 60)
        };
    }, [dueDate, status]);

    const [left, setLeft] = useState(getTimeLeft);

    useEffect(() => {
        setLeft(getTimeLeft());

        if (!dueDate || status) return;

        const timer = setInterval(() => {
            setLeft(getTimeLeft());
        }, 1000);

        return () => clearInterval(timer);
    }, [dueDate, status, getTimeLeft]);

    if (status) {
        return (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                <CheckCircle2 size={14} /> To'langan
            </span>
        );
    }

    if (!left || left.total <= 0) {
        return (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                <AlertCircle size={14} /> Muddati o'tgan
            </span>
        );
    }

    return (
        <span className="font-mono text-xs font-bold text-purple-300">
            {left.days > 0 && `${left.days}k `}
            {String(left.hours).padStart(2, "0")}:
            {String(left.minutes).padStart(2, "0")}:
            {String(left.seconds).padStart(2, "0")}
        </span>
    );
};

const StatCard = ({ label, value, icon: Icon, color }) => {
    const styles = {
        purple: "text-purple-400 bg-purple-500/10",
        emerald: "text-emerald-400 bg-emerald-500/10",
        rose: "text-rose-400 bg-rose-500/10"
    };

    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-sm text-slate-400">
                <span>{label}</span>
                <span className={`rounded-lg p-2 ${styles[color]}`}>
                    <Icon size={18} />
                </span>
            </div>

            <p className="mt-2 text-xl font-black text-white">
                {formatMoney(value)}
                <span className="ml-1 text-xs font-medium text-slate-500">
                    so'm
                </span>
            </p>
        </div>
    );
};

const FilterInput = ({ label, ...props }) => (
    <label className="block min-w-0 text-xs font-medium text-slate-400">
        {label}
        <input
            {...props}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-500"
        />
    </label>
);

const Debts = () => {
    const [debts, setDebts] = useState([]);
    const [restaurants, setRestaurants] = useState([]);
    const [restaurantLoading, setRestaurantLoading] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [showFilters, setShowFilters] = useState(false);

    const [nextPage, setNextPage] = useState(null);
    const [previousPage, setPreviousPage] = useState(null);
    const [count, setCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);

    const [selectedDebt, setSelectedDebt] = useState(null);

    const [actionError, setActionError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const [orderData, setOrderData] = useState(null);
    const [orderItems, setOrderItems] = useState([]);
    const [orderLoading, setOrderLoading] = useState(false);
    const [orderError, setOrderError] = useState("");

    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState(INITIAL_EDIT);

    const [paymentOpen, setPaymentOpen] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState("");

    // =========================
    // BUILD BACKEND QUERY
    // =========================

    const buildDebtUrl = useCallback((page = 1) => {
        const params = new URLSearchParams();

        if (search.trim()) {
            params.set("search", search.trim());
        }

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== "" && value !== null && value !== undefined) {
                params.set(key, value);
            }
        });

        if (page > 1) {
            params.set("page", page);
        }

        const query = params.toString();

        return query ? `debt/?${query}` : "debt/";
    }, [search, filters]);

    // =========================
    // FETCH RESTAURANTS
    // =========================

    const fetchRestaurants = useCallback(async () => {
        try {
            setRestaurantLoading(true);

            const response = await API.get("restaurants/restaurant_list/");
            const data = response.data;

            const results = Array.isArray(data)
                ? data
                : data.results || data.data || [];

            setRestaurants(results);
        } catch (err) {
            console.error("Fetch restaurants:", err);
            setRestaurants([]);
        } finally {
            setRestaurantLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRestaurants();
    }, [fetchRestaurants]);

    // =========================
    // FETCH DEBTS
    // =========================

    const fetchDebts = useCallback(async (url = "debt/", pageNum = 1) => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(normalizeApiUrl(url));
            const data = response.data;

            const results = Array.isArray(data)
                ? data
                : data.results || [];

            setDebts(results);
            setNextPage(Array.isArray(data) ? null : data.next || null);
            setPreviousPage(Array.isArray(data) ? null : data.previous || null);
            setCount(
                Array.isArray(data)
                    ? results.length
                    : data.count ?? results.length
            );
            setCurrentPage(pageNum);
        } catch (err) {
            console.error("Fetch debts:", err);

            setError(
                err.response?.data?.detail ||
                "Qarzlar ma'lumotlarini olishda xatolik yuz berdi."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Search va filter o'zgarganda backenddan yangi natijalarni olish.
    // Debounce: har bir harf yozilganda API chaqirilmaydi.

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchDebts(buildDebtUrl(currentPage), currentPage);
        }, 400);

        return () => clearTimeout(timer);
    }, [buildDebtUrl, fetchDebts, currentPage]);

    const refreshCurrentPage = useCallback(() => {
        return fetchDebts(buildDebtUrl(currentPage), currentPage);
    }, [fetchDebts, buildDebtUrl, currentPage]);

    // =========================
    // FILTER HELPERS
    // =========================

    const updateFilter = (name, value) => {
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
        setCurrentPage(1);
    };

    const clearFilters = () => {
        setSearch("");
        setFilters(INITIAL_FILTERS);
        setCurrentPage(1);
    };

    const activeFilterCount = useMemo(() => {
        return Object.values(filters).filter(value => value !== "").length;
    }, [filters]);

    // =========================
    // CALCULATIONS
    // =========================

    const stats = useMemo(() => ({
        totalAmount: debts.reduce(
            (sum, item) => sum + Number(item.amount || 0), 0
        ),
        totalPaid: debts.reduce(
            (sum, item) => sum + Number(item.paid_amount || 0), 0
        ),
        totalRemaining: debts.reduce(
            (sum, item) => sum + remaining(item), 0
        )
    }), [debts]);

    // Filterlar backendda ishlaydi. Shu sababli bu yerda
    // joriy sahifadagi natijalarni yana local filter qilmaymiz.
    const filteredDebts = debts;

    // =========================
    // ORDER DETAILS
    // =========================

    const fetchOrderCheck = async (orderId) => {
        if (!orderId) return;

        try {
            setOrderLoading(true);
            setOrderError("");

            const [checkResult, detailResult] = await Promise.allSettled([
                API.get(`order-check/?order=${orderId}`),
                API.get(`order/${orderId}/`)
            ]);

            const checkPayload =
                checkResult.status === "fulfilled"
                    ? checkResult.value.data
                    : {};

            const detailPayload =
                detailResult.status === "fulfilled"
                    ? detailResult.value.data
                    : {};

            if (
                checkResult.status === "rejected" &&
                detailResult.status === "rejected"
            ) {
                throw checkResult.reason;
            }

            setOrderData({
                ...(checkPayload.order || checkPayload),
                ...detailPayload
            });

            setOrderItems(
                checkPayload.order_items_serializer ||
                checkPayload.order_items ||
                []
            );
        } catch (err) {
            console.error("Order details:", err);

            setOrderError(
                err.response?.data?.detail ||
                "Buyurtma ma'lumotlarini olishda xatolik yuz berdi."
            );
        } finally {
            setOrderLoading(false);
        }
    };

    // =========================
    // SELECT DEBT
    // =========================

    const handleSelectDebt = async (debt) => {
        setSelectedDebt(debt);
        setActionError("");
        setOrderData(null);
        setOrderItems([]);
        setOrderError("");
        setEditOpen(false);
        setPaymentOpen(false);

        if (debt.order) {
            await fetchOrderCheck(debt.order);
        }
    };

    // =========================
    // SYNC UPDATED DEBT
    // =========================

    const syncDebt = async (id, fallbackData) => {
        let updated = fallbackData;

        try {
            const response = await API.get(`debt/${id}/`);
            updated = { ...fallbackData, ...response.data };
        } catch (err) {
            console.warn("Debt refresh warning:", err);
        }

        setSelectedDebt(prev =>
            prev?.id === id ? { ...prev, ...updated } : prev
        );

        setDebts(prev =>
            prev.map(item =>
                item.id === id ? { ...item, ...updated } : item
            )
        );

        return updated;
    };

    // =========================
    // DELETE DEBT
    // =========================

    const handleDeleteDebt = async () => {
        if (!selectedDebt || busy) return;

        const confirmed = window.confirm(
            `"${selectedDebt.full_name}" qarzini o'chirmoqchimisiz?`
        );

        if (!confirmed) return;

        try {
            setBusy(true);
            setActionError("");

            await API.delete(`debt/${selectedDebt.id}/`);

            const remainingOnPage = debts.filter(
                item => item.id !== selectedDebt.id
            );

            setSelectedDebt(null);
            setSuccessMessage("Qarz muvaffaqiyatli o'chirildi.");

            if (!remainingOnPage.length && currentPage > 1) {
                const previous = currentPage - 1;
                setCurrentPage(previous);
                await fetchDebts(buildDebtUrl(previous), previous);
            } else {
                await refreshCurrentPage();
            }
        } catch (err) {
            console.error("Delete debt:", err);

            setActionError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                "Qarzni o'chirishda xatolik yuz berdi."
            );
        } finally {
            setBusy(false);
        }
    };

    // =========================
    // OPEN EDIT
    // =========================

    const openEdit = () => {
        if (!selectedDebt) return;

        setEditData({
            amount: selectedDebt.amount ?? "",
            paid_amount: selectedDebt.paid_amount ?? 0,
            due_date: toLocalDateTime(selectedDebt.due_date),
            description: selectedDebt.description || "",
            phone: selectedDebt.phone || ""
        });

        setPaymentOpen(false);
        setEditOpen(true);
        setActionError("");
    };

    // =========================
    // UPDATE DEBT
    // =========================

    const handleUpdateDebt = async (event) => {
        event.preventDefault();

        if (!selectedDebt || busy) return;

        const amount = Number(editData.amount);
        const paid = Number(editData.paid_amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return setActionError(
                "Qarz summasi 0 dan katta bo'lishi kerak."
            );
        }

        if (!Number.isFinite(paid) || paid < 0 || paid > amount) {
            return setActionError("To'langan summa noto'g'ri.");
        }

        if (!editData.due_date) {
            return setActionError("Qaytarish muddatini kiriting.");
        }

        const parsedDate = new Date(editData.due_date);

        if (Number.isNaN(parsedDate.getTime())) {
            return setActionError("Qaytarish muddati noto'g'ri.");
        }

        try {
            setBusy(true);
            setActionError("");

            const payload = {
                amount,
                paid_amount: paid,
                phone: editData.phone.trim(),
                description: editData.description.trim(),
                due_date: parsedDate.toISOString(),
                status: paid >= amount
            };

            const response = await API.patch(
                `debt/${selectedDebt.id}/`,
                payload
            );

            const updated = {
                ...selectedDebt,
                ...response.data,
                ...payload
            };

            await syncDebt(selectedDebt.id, updated);

            setEditOpen(false);
            setSuccessMessage(
                "Qarz ma'lumotlari muvaffaqiyatli yangilandi."
            );

            await refreshCurrentPage();
        } catch (err) {
            console.error("Update debt:", err);

            const data = err.response?.data;

            setActionError(
                data?.detail ||
                data?.message ||
                (data
                    ? JSON.stringify(data)
                    : "Qarzni yangilashda xatolik yuz berdi.")
            );
        } finally {
            setBusy(false);
        }
    };

    // =========================
    // OPEN PARTIAL PAYMENT
    // =========================

    const openPayment = () => {
        setPaymentAmount("");
        setEditOpen(false);
        setPaymentOpen(true);
        setActionError("");
    };

    // =========================
    // PARTIAL PAYMENT
    // =========================

    const handlePartialPayment = async (event) => {
        event.preventDefault();

        if (!selectedDebt || busy) return;

        const value = Number(paymentAmount);
        const currentPaid = Number(selectedDebt.paid_amount || 0);
        const debtAmount = Number(selectedDebt.amount || 0);
        const newPaid = currentPaid + value;

        if (!Number.isFinite(value) || value <= 0) {
            return setActionError(
                "To'lov summasini 0 dan katta kiriting."
            );
        }

        if (newPaid > debtAmount) {
            return setActionError(
                `To'lov qolgan ${formatMoney(remaining(selectedDebt))} so'mdan oshmasligi kerak.`
            );
        }

        try {
            setBusy(true);
            setActionError("");

            const payload = {
                paid_amount: newPaid,
                status: newPaid >= debtAmount
            };

            const response = await API.patch(
                `debt/${selectedDebt.id}/`,
                payload
            );

            await syncDebt(selectedDebt.id, {
                ...selectedDebt,
                ...response.data,
                ...payload
            });

            setPaymentOpen(false);
            setPaymentAmount("");

            setSuccessMessage(
                newPaid >= debtAmount
                    ? "Qarz to'liq yopildi."
                    : `${formatMoney(value)} so'm qisman to'lov muvaffaqiyatli qo'shildi.`
            );

            await refreshCurrentPage();
        } catch (err) {
            console.error("Partial payment:", err);

            const data = err.response?.data;

            setActionError(
                data?.detail ||
                data?.message ||
                (data
                    ? JSON.stringify(data)
                    : "To'lovni saqlashda xatolik yuz berdi.")
            );
        } finally {
            setBusy(false);
        }
    };

    // =========================
    // FULL PAYMENT
    // =========================

    const handleFullPayment = async () => {
        if (!selectedDebt || busy) return;

        const left = remaining(selectedDebt);

        if (left <= 0) return;

        const confirmed = window.confirm(
            `${formatMoney(left)} so'm qolgan qarzni to'liq yopmoqchimisiz?`
        );

        if (!confirmed) return;

        try {
            setBusy(true);
            setActionError("");

            const amount = Number(selectedDebt.amount);

            const payload = {
                paid_amount: amount,
                status: true
            };

            const response = await API.patch(
                `debt/${selectedDebt.id}/`,
                payload
            );

            await syncDebt(selectedDebt.id, {
                ...selectedDebt,
                ...response.data,
                ...payload
            });

            setPaymentOpen(false);
            setEditOpen(false);
            setSuccessMessage("Qarz to'liq yopildi!");

            await refreshCurrentPage();
        } catch (err) {
            console.error("Full payment:", err);

            const data = err.response?.data;

            setActionError(
                data?.detail ||
                data?.message ||
                (data
                    ? JSON.stringify(data)
                    : "Qarzni to'liq yopishda xatolik yuz berdi.")
            );
        } finally {
            setBusy(false);
        }
    };

    // =========================
    // FILTER TABS
    // =========================

    const tabs = [
        { id: "", label: "Barchasi" },
        { id: "false", label: "Ochiq" },
        { id: "true", label: "To'langan" }
    ];

    const order = orderData || {};
    const orderTotal = Number(order.total_price || 0);
    const discount = Number(order.discount_amount || 0);
    const finalPrice = order.final_price ?? Math.max(orderTotal - discount, 0);

    // =========================
    // UI
    // =========================

    return (
        <div className="min-h-screen bg-slate-950 p-3 text-slate-200 sm:p-4 lg:p-6">
            <div className="mx-auto max-w-7xl">

                {/* HEADER */}

                <header className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-purple-400">
                            <WalletCards size={17} />
                            Moliyaviy boshqaruv
                        </div>

                        <h1 className="text-2xl font-black tracking-tight text-white md:text-3xl">
                            Qarz daftari
                        </h1>

                        <p className="mt-1 text-sm text-slate-400">
                            Mijozlar qarzlari, qisman to'lovlar va muddatlar.
                        </p>
                    </div>

                    <button
                        onClick={refreshCurrentPage}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-purple-500/50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "animate-spin" : ""}
                        />
                        Yangilash
                    </button>
                </header>

                {/* SUCCESS */}

                {successMessage && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                        <CheckCircle2 size={17} />
                        <span>{successMessage}</span>

                        <button
                            onClick={() => setSuccessMessage("")}
                            className="ml-auto"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* ERROR */}

                {error && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                        <AlertCircle size={17} />
                        {error}

                        <button
                            onClick={refreshCurrentPage}
                            className="ml-auto underline"
                        >
                            Qayta urinish
                        </button>
                    </div>
                )}

                {/* STATISTICS */}

                <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <StatCard
                        label="Jami qarz"
                        value={stats.totalAmount}
                        icon={CircleDollarSign}
                        color="purple"
                    />

                    <StatCard
                        label="To'langan"
                        value={stats.totalPaid}
                        icon={CheckCircle2}
                        color="emerald"
                    />

                    <StatCard
                        label="Qolgan qarz"
                        value={stats.totalRemaining}
                        icon={CreditCard}
                        color="rose"
                    />
                </section>

                {/* SEARCH AND FILTERS */}

                <section className="mb-5 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="relative w-full lg:max-w-md">
                            <Search
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                            />

                            <input
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Ism, telefon, restoran, JSHSHIR yoki ID..."
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-purple-500"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id || "all"}
                                    onClick={() => updateFilter("status", tab.id)}
                                    className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                                        filters.status === tab.id
                                            ? "bg-purple-600 text-white"
                                            : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}

                            <button
                                onClick={() => setShowFilters(prev => !prev)}
                                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                                    showFilters || activeFilterCount > 0
                                        ? "border-purple-500/40 bg-purple-500/10 text-purple-300"
                                        : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                                }`}
                            >
                                <Filter size={14} />
                                Filterlar
                                {activeFilterCount > 0 && (
                                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-purple-600 px-1 text-[10px] text-white">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* ADVANCED FILTERS */}

                    {showFilters && (
                        <div className="mt-4 border-t border-slate-800 pt-4">
                            <div className="mb-3 flex items-center justify-between">
                                <div>
                                    <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                                        <Filter size={15} className="text-purple-400" />
                                        Batafsil filterlar
                                    </h3>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Natijalar backend orqali filtrlanadi.
                                    </p>
                                </div>

                                <button
                                    onClick={clearFilters}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
                                >
                                    <RotateCcw size={13} />
                                    Tozalash
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {/* RESTAURANT */}

                                <label className="block min-w-0 text-xs font-medium text-slate-400">
                                    <span className="flex items-center gap-1.5">
                                        <Store size={13} />
                                        Restoran
                                    </span>

                                    <select
                                        value={filters.restaurant}
                                        onChange={e => updateFilter("restaurant", e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-purple-500"
                                    >
                                        <option value="">Barcha restoranlar</option>

                                        {restaurants.map(restaurant => (
                                            <option
                                                key={restaurant.id}
                                                value={restaurant.id}
                                            >
                                                {restaurant.name || restaurant.title || `Restoran #${restaurant.id}`}
                                            </option>
                                        ))}
                                    </select>

                                    {restaurantLoading && (
                                        <span className="mt-1 block text-[10px] text-slate-500">
                                            Restoranlar yuklanmoqda...
                                        </span>
                                    )}
                                </label>

                                {/* AMOUNT RANGE */}

                                <FilterInput
                                    label="Minimal qarz summasi"
                                    type="number"
                                    min="0"
                                    placeholder="Masalan: 100000"
                                    value={filters.min_amount}
                                    onChange={e => updateFilter("min_amount", e.target.value)}
                                />

                                <FilterInput
                                    label="Maksimal qarz summasi"
                                    type="number"
                                    min="0"
                                    placeholder="Masalan: 1000000"
                                    value={filters.max_amount}
                                    onChange={e => updateFilter("max_amount", e.target.value)}
                                />

                                {/* PAID RANGE */}

                                <FilterInput
                                    label="Minimal to'langan summa"
                                    type="number"
                                    min="0"
                                    placeholder="Masalan: 50000"
                                    value={filters.min_paid_amount}
                                    onChange={e => updateFilter("min_paid_amount", e.target.value)}
                                />

                                <FilterInput
                                    label="Maksimal to'langan summa"
                                    type="number"
                                    min="0"
                                    placeholder="Masalan: 500000"
                                    value={filters.max_paid_amount}
                                    onChange={e => updateFilter("max_paid_amount", e.target.value)}
                                />

                                {/* NOTIFICATION */}

                                <label className="block min-w-0 text-xs font-medium text-slate-400">
                                    Telegram xabarnomasi
                                    <select
                                        value={filters.is_notified}
                                        onChange={e => updateFilter("is_notified", e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-purple-500"
                                    >
                                        <option value="">Barchasi</option>
                                        <option value="true">Yuborilgan</option>
                                        <option value="false">Yuborilmagan</option>
                                    </select>
                                </label>

                                {/* DUE DATE */}

                                <FilterInput
                                    label="Qaytarish muddati"
                                    type="date"
                                    value={filters.due_date}
                                    onChange={e => updateFilter("due_date", e.target.value)}
                                />
                            </div>
                        </div>
                    )}
                </section>

                {/* DEBT LIST */}

                {loading ? (
                    <div className="flex min-h-52 items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                    </div>
                ) : filteredDebts.length === 0 ? (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-14 text-center">
                        <Search size={27} className="mx-auto mb-3 text-slate-500" />

                        <h3 className="font-bold text-white">
                            Qarz topilmadi
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Qidiruv yoki filtrni o'zgartirib ko'ring.
                        </p>

                        {(search || activeFilterCount > 0) && (
                            <button
                                onClick={clearFilters}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
                            >
                                <RotateCcw size={14} />
                                Filterlarni tozalash
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {filteredDebts.map(debt => (
                            <article
                                key={debt.id}
                                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition hover:border-purple-500/40"
                            >
                                <div className="p-4">
                                    <div className="mb-4 flex items-center gap-3">
                                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-800">
                                            {debt.photo ? (
                                                <img
                                                    src={debt.photo}
                                                    alt={debt.full_name}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-purple-400">
                                                    <UserRound size={23} />
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate font-bold text-white">
                                                {debt.full_name}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                                                <Phone size={12} />
                                                {debt.phone || "Telefon yo'q"}
                                            </p>

                                            <p className="mt-1 truncate text-[11px] text-slate-500">
                                                {debt.restaurant_name || `Restoran #${debt.restaurant}`}
                                                {" · "}#{debt.id}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                                        <p className="text-xs text-slate-500">
                                            Qolgan qarz
                                        </p>

                                        <p className={`mt-0.5 text-xl font-black ${
                                            remaining(debt) > 0
                                                ? "text-purple-400"
                                                : "text-emerald-400"
                                        }`}>
                                            {formatMoney(remaining(debt))}
                                            <span className="text-xs"> so'm</span>
                                        </p>

                                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-400 transition-all"
                                                style={{
                                                    width: `${paidPercent(debt)}%`
                                                }}
                                            />
                                        </div>

                                        <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                                            <span>
                                                To'langan: {formatMoney(debt.paid_amount)}
                                            </span>

                                            <span className="text-purple-300">
                                                {paidPercent(debt)}%
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                                        <span className="flex items-center gap-1.5 text-slate-500">
                                            <CalendarDays size={13} />
                                            {formatDate(debt.due_date)}
                                        </span>

                                        <DebtCountdown
                                            dueDate={debt.due_date}
                                            status={debt.status}
                                        />
                                    </div>

                                    {debt.is_notified && (
                                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-400">
                                            <BellRing size={13} />
                                            Telegram xabarnomasi yuborilgan
                                        </p>
                                    )}

                                    <button
                                        onClick={() => handleSelectDebt(debt)}
                                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-purple-500/20 bg-purple-500/10 py-2.5 text-sm font-bold text-purple-300 transition hover:bg-purple-600 hover:text-white"
                                    >
                                        Batafsil ko'rish
                                        <ArrowUpRight size={15} />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* PAGINATION */}

                {!loading && count > 0 && (
                    <footer className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-400">
                            Jami <b className="text-white">{count}</b> ta yozuv
                            {" · "}Sahifa <b className="text-white">{currentPage}</b>
                        </p>

                        <div className="flex gap-2">
                            <button
                                disabled={!previousPage || loading}
                                onClick={() => fetchDebts(previousPage, currentPage - 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs disabled:opacity-40"
                            >
                                <ChevronLeft size={15} />
                                Oldingi
                            </button>

                            <button
                                disabled={!nextPage || loading}
                                onClick={() => fetchDebts(nextPage, currentPage + 1)}
                                className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                            >
                                Keyingi
                                <ChevronRight size={15} />
                            </button>
                        </div>
                    </footer>
                )}
            </div>

            {/* =========================
                DETAIL MODAL
            ========================= */}

            {selectedDebt && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 backdrop-blur-sm sm:p-4"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget && !busy) {
                            setSelectedDebt(null);
                        }
                    }}
                >
                    <section className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">

                        {/* MODAL HEADER */}

                        <header className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-5">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-purple-500/10 text-purple-400">
                                    {selectedDebt.photo ? (
                                        <img
                                            src={selectedDebt.photo}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <UserRound size={22} />
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                                        Qarz tafsilotlari · #{selectedDebt.id}
                                    </p>

                                    <h2 className="truncate text-base font-bold text-white sm:text-lg">
                                        {selectedDebt.full_name}
                                    </h2>
                                </div>
                            </div>

                            <button
                                disabled={busy}
                                onClick={() => setSelectedDebt(null)}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </header>

                        {/* MODAL BODY */}

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-5">

                            {/* ACTION ERROR */}

                            {actionError && (
                                <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
                                    <ShieldAlert size={16} className="shrink-0" />
                                    <span className="break-words">{actionError}</span>

                                    <button
                                        onClick={() => setActionError("")}
                                        className="ml-auto shrink-0"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            )}

                            {/* BASIC INFORMATION */}

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    ["Restoran", selectedDebt.restaurant_name || "-"],
                                    ["Telefon", selectedDebt.phone || "-"],
                                    ["Buyurtma", selectedDebt.order ? `#${selectedDebt.order}` : "-"],
                                    ["Muddat", formatDate(selectedDebt.due_date)]
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
                                    >
                                        <p className="text-[10px] text-slate-500">
                                            {label}
                                        </p>

                                        <p className="mt-1 break-words text-xs font-semibold text-slate-200">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* FINANCIAL INFORMATION */}

                            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3">
                                <div>
                                    <p className="text-[10px] text-slate-500">
                                        Jami qarz
                                    </p>

                                    <p className="mt-1 text-sm font-black text-white sm:text-base">
                                        {formatMoney(selectedDebt.amount)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-500">
                                        To'langan
                                    </p>

                                    <p className="mt-1 text-sm font-black text-emerald-400 sm:text-base">
                                        {formatMoney(selectedDebt.paid_amount)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-500">
                                        Qoldiq
                                    </p>

                                    <p className="mt-1 text-sm font-black text-purple-400 sm:text-base">
                                        {formatMoney(remaining(selectedDebt))}
                                    </p>
                                </div>
                            </div>

                            {/* DESCRIPTION */}

                            {selectedDebt.description && (
                                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                    <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                                        <FileText size={13} />
                                        Izoh
                                    </p>

                                    <p className="whitespace-pre-wrap text-xs leading-5 text-slate-300">
                                        {selectedDebt.description}
                                    </p>
                                </div>
                            )}

                            {/* ORDER INFORMATION */}

                            {selectedDebt.order && (
                                <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <h3 className="text-sm font-bold text-white">
                                            Buyurtma #{selectedDebt.order}
                                        </h3>

                                        {orderLoading && (
                                            <Loader2 size={15} className="animate-spin text-purple-400" />
                                        )}
                                    </div>

                                    {orderError ? (
                                        <p className="text-xs text-rose-400">
                                            {orderError}
                                        </p>
                                    ) : orderLoading ? (
                                        <p className="text-xs text-slate-500">
                                            Buyurtma yuklanmoqda...
                                        </p>
                                    ) : orderData ? (
                                        <>
                                            <div className="space-y-1.5">
                                                {orderItems.map((item, index) => (
                                                    <div
                                                        key={item.id || index}
                                                        className="flex items-center justify-between gap-3 text-xs"
                                                    >
                                                        <span className="min-w-0 truncate text-slate-300">
                                                            {item.product_name || item.product}
                                                            {" × "}
                                                            {item.quantity}
                                                        </span>

                                                        <span className="shrink-0 font-semibold text-slate-300">
                                                            {formatMoney(
                                                                item.total_price ??
                                                                Number(item.price || 0) * Number(item.quantity || 0)
                                                            )} so'm
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-2 text-xs">
                                                <div className="flex justify-between text-slate-400">
                                                    <span>Asl summa</span>
                                                    <span>{formatMoney(orderTotal)} so'm</span>
                                                </div>

                                                {discount > 0 && (
                                                    <div className="flex justify-between text-emerald-400">
                                                        <span className="flex items-center gap-1">
                                                            <Tag size={12} />
                                                            {order.flash_sale_title || "Flash Sale chegirmasi"}
                                                        </span>

                                                        <span>-{formatMoney(discount)} so'm</span>
                                                    </div>
                                                )}

                                                <div className="flex justify-between font-bold text-white">
                                                    <span>Yakuniy summa</span>

                                                    <span className="text-purple-300">
                                                        {formatMoney(finalPrice)} so'm
                                                    </span>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-xs text-slate-500">
                                            Buyurtma tafsilotlari mavjud emas.
                                        </p>
                                    )}
                                </section>
                            )}

                            {/* EDIT FORM */}

                            {editOpen && (
                                <form
                                    onSubmit={handleUpdateDebt}
                                    className="space-y-3 rounded-xl border border-purple-500/30 bg-purple-500/5 p-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-bold text-white">
                                            Qarzni tahrirlash
                                        </h3>

                                        <button
                                            type="button"
                                            onClick={() => setEditOpen(false)}
                                            className="text-slate-400"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <label className="text-xs text-slate-400">
                                            Jami qarz (so'm)
                                            <input
                                                required
                                                type="number"
                                                min="1"
                                                value={editData.amount}
                                                onChange={e => setEditData(p => ({
                                                    ...p,
                                                    amount: e.target.value
                                                }))}
                                                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                                            />
                                        </label>

                                        <label className="text-xs text-slate-400">
                                            Jami to'langan (so'm)
                                            <input
                                                required
                                                type="number"
                                                min="0"
                                                value={editData.paid_amount}
                                                onChange={e => setEditData(p => ({
                                                    ...p,
                                                    paid_amount: e.target.value
                                                }))}
                                                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                                            />
                                        </label>

                                        <label className="text-xs text-slate-400">
                                            Telefon
                                            <input
                                                value={editData.phone}
                                                onChange={e => setEditData(p => ({
                                                    ...p,
                                                    phone: e.target.value
                                                }))}
                                                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                                            />
                                        </label>

                                        <label className="text-xs text-slate-400">
                                            Qaytarish muddati
                                            <input
                                                required
                                                type="datetime-local"
                                                value={editData.due_date}
                                                onChange={e => setEditData(p => ({
                                                    ...p,
                                                    due_date: e.target.value
                                                }))}
                                                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none [color-scheme:dark] focus:border-purple-500"
                                            />
                                        </label>
                                    </div>

                                    <label className="block text-xs text-slate-400">
                                        Izoh
                                        <textarea
                                            rows="2"
                                            value={editData.description}
                                            onChange={e => setEditData(p => ({
                                                ...p,
                                                description: e.target.value
                                            }))}
                                            className="mt-1 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                                        />
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={busy}
                                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
                                    >
                                        {busy ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                            <CheckCircle2 size={16} />
                                        )}
                                        O'zgarishlarni saqlash
                                    </button>
                                </form>
                            )}

                            {/* PARTIAL PAYMENT FORM */}

                            {paymentOpen && (
                                <form
                                    onSubmit={handlePartialPayment}
                                    className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-bold text-white">
                                            Qisman to'lov qo'shish
                                        </h3>

                                        <button
                                            type="button"
                                            onClick={() => setPaymentOpen(false)}
                                            className="text-slate-400"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>

                                    <p className="text-xs text-slate-400">
                                        Hozirgi to'lov: {formatMoney(selectedDebt.paid_amount)} so'm
                                        {" · "}
                                        Qolgan: {formatMoney(remaining(selectedDebt))} so'm
                                    </p>

                                    <label className="block text-xs text-slate-400">
                                        Hozir to'layotgan summa (so'm)
                                        <input
                                            autoFocus
                                            required
                                            type="number"
                                            min="1"
                                            max={remaining(selectedDebt)}
                                            value={paymentAmount}
                                            onChange={e => setPaymentAmount(e.target.value)}
                                            placeholder="Masalan: 50000"
                                            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                                        />
                                    </label>

                                    <button
                                        type="submit"
                                        disabled={busy || remaining(selectedDebt) <= 0}
                                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                                    >
                                        {busy ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                            <Plus size={16} />
                                        )}
                                        To'lovni saqlash
                                    </button>
                                </form>
                            )}
                        </div>

                        {/* MODAL FOOTER */}

                        <footer className="flex shrink-0 flex-wrap gap-2 border-t border-slate-800 bg-slate-900 px-3 py-3 sm:px-5">
                            {!selectedDebt.status && remaining(selectedDebt) > 0 && (
                                <>
                                    <button
                                        disabled={busy}
                                        onClick={openPayment}
                                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                                    >
                                        <Plus size={15} />
                                        Qisman to'lov
                                    </button>

                                    <button
                                        disabled={busy}
                                        onClick={handleFullPayment}
                                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-purple-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-50"
                                    >
                                        {busy ? (
                                            <Loader2 size={15} className="animate-spin" />
                                        ) : (
                                            <CheckCircle2 size={15} />
                                        )}
                                        To'liq to'lash
                                    </button>
                                </>
                            )}

                            <button
                                disabled={busy}
                                onClick={openEdit}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2.5 text-xs font-bold text-purple-300 hover:bg-purple-600 hover:text-white disabled:opacity-50"
                            >
                                <Pencil size={15} />
                                Tahrirlash
                            </button>

                            <button
                                disabled={busy}
                                onClick={handleDeleteDebt}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-600 hover:text-white disabled:opacity-50"
                            >
                                <Trash2 size={15} />
                                O'chirish
                            </button>
                        </footer>
                    </section>
                </div>
            )}
        </div>
    );
};

export default Debts;
