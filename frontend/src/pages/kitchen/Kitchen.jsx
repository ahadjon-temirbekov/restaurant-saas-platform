
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ChefHat, RefreshCw, Search, Clock, CheckCircle2,
    Flame, PackageCheck, Ban, Store, Utensils,
    AlertCircle, ChevronDown, Timer, ArrowRight,
    Layers, Sparkles, X, User, Hash, CalendarDays,
    Filter, RotateCcw
} from "lucide-react";
import API from "../../api.js";

const statusConfig = {
    pending: {
        label: "Kutilmoqda",
        badge: "border-amber-500/30 bg-amber-500/10 text-amber-400",
        borderL: "border-l-amber-500",
        dot: "bg-amber-400",
        pulse: true,
        softBg: "hover:bg-amber-500/[0.03]",
        icon: Clock,
        tabActive: "border-amber-500/40 bg-amber-500/15 text-amber-300",
        statIcon: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        statGlow: "hover:border-amber-500/40",
        actionBtn: "bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-slate-950",
    },
    accepted: {
        label: "Qabul qilindi",
        badge: "border-blue-500/30 bg-blue-500/10 text-blue-400",
        borderL: "border-l-blue-500",
        dot: "bg-blue-400",
        pulse: false,
        softBg: "hover:bg-blue-500/[0.03]",
        icon: CheckCircle2,
        tabActive: "border-blue-500/40 bg-blue-500/15 text-blue-300",
        statIcon: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        statGlow: "hover:border-blue-500/40",
        actionBtn: "bg-blue-600/90 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20",
    },
    preparing: {
        label: "Tayyorlanmoqda",
        badge: "border-purple-500/30 bg-purple-500/15 text-purple-300",
        borderL: "border-l-purple-500",
        dot: "bg-purple-400",
        pulse: true,
        softBg: "hover:bg-purple-500/[0.04]",
        icon: Flame,
        tabActive: "border-purple-500/40 bg-purple-500/20 text-purple-200",
        statIcon: "bg-purple-500/10 text-purple-400 border-purple-500/20",
        statGlow: "hover:border-purple-500/40",
        actionBtn: "bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-500/25",
    },
    ready: {
        label: "Tayyor",
        badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
        borderL: "border-l-emerald-500",
        dot: "bg-emerald-400",
        pulse: false,
        softBg: "hover:bg-emerald-500/[0.04]",
        icon: PackageCheck,
        tabActive: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        statIcon: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        statGlow: "hover:border-emerald-500/40",
        actionBtn: "bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-500/20",
    },
    served: {
        label: "Yetkazildi",
        badge: "border-slate-700 bg-slate-800/80 text-slate-400",
        borderL: "border-l-slate-600",
        dot: "bg-slate-400",
        pulse: false,
        softBg: "opacity-75 hover:opacity-100",
        icon: Utensils,
        tabActive: "border-slate-600 bg-slate-800 text-slate-200",
        statIcon: "bg-slate-800 text-slate-400 border-slate-700",
        statGlow: "hover:border-slate-600",
        actionBtn: "bg-slate-700 text-slate-200 hover:bg-slate-600",
    },
    cancelled: {
        label: "Bekor qilindi",
        badge: "border-red-500/30 bg-red-500/10 text-red-400",
        borderL: "border-l-red-500",
        dot: "bg-red-400",
        pulse: false,
        softBg: "opacity-70 hover:opacity-100",
        icon: Ban,
        tabActive: "border-red-500/40 bg-red-500/15 text-red-300",
        statIcon: "bg-red-500/10 text-red-400 border-red-500/20",
        statGlow: "hover:border-red-500/40",
        actionBtn: "border border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20",
    },
};

const nextStatuses = {
    pending: ["accepted", "cancelled"],
    accepted: ["preparing", "cancelled"],
    preparing: ["ready", "cancelled"],
    ready: ["served", "cancelled"],
    served: [],
    cancelled: [],
};

const nextLabels = {
    accepted: "Qabul qilish",
    preparing: "Tayyorlash",
    ready: "Tayyor bo‘ldi",
    served: "Yetkazildi",
    cancelled: "Bekor",
};

const Kitchen = () => {
    const [items, setItems] = useState([]);
    const [ticketMetaMap, setTicketMetaMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updating, setUpdating] = useState([]);

    // Search va filter state
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [restaurantFilter, setRestaurantFilter] = useState("all");
    const [createdAt, setCreatedAt] = useState("");
    const [readyAt, setReadyAt] = useState("");
    const [minQuantity, setMinQuantity] = useState("");
    const [maxQuantity, setMaxQuantity] = useState("");

    // Pagination
    const [nextUrl, setNextUrl] = useState(null);
    const [previousUrl, setPreviousUrl] = useState(null);
    const [pageCount, setPageCount] = useState(0);

    const [now, setNow] = useState(Date.now());

    // Search debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 450);

        return () => clearTimeout(timer);
    }, [search]);

    // Vaqtni yangilash
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    // Ticket ma'lumotlari
    const fetchTicketsMeta = useCallback(async () => {
        try {
            const res = await API.get("kitchen-tickets/");
            const list = res.data?.results || res.data || [];

            const map = {};

            list.forEach(ticket => {
                map[ticket.id] = ticket;
            });

            setTicketMetaMap(map);
        } catch (err) {
            console.error("Kitchen tickets meta olishda xato:", err);
        }
    }, []);

    // Backend filter parametrlarini tayyorlash
    const getFilterParams = useCallback(() => {
        const params = {};

        if (debouncedSearch) {
            params.search = debouncedSearch;
        }

        if (statusFilter !== "all") {
            params.status = statusFilter;
        }

        if (restaurantFilter !== "all") {
            params.restaurant = restaurantFilter;
        }

        if (createdAt) {
            params.created_at = createdAt;
        }

        if (readyAt) {
            params.ready_at = readyAt;
        }

        if (minQuantity !== "") {
            params.min_quantity = minQuantity;
        }

        if (maxQuantity !== "") {
            params.max_quantity = maxQuantity;
        }

        return params;
    }, [
        debouncedSearch,
        statusFilter,
        restaurantFilter,
        createdAt,
        readyAt,
        minQuantity,
        maxQuantity,
    ]);

    // Kitchen itemlarni olish
    const fetchItems = useCallback(async (
        url = "kitchen-ticket-items/",
        useFilters = true
    ) => {
        setLoading(true);
        setError("");

        try {
            const params = useFilters ? getFilterParams() : {};

            const [itemsRes] = await Promise.all([
                API.get(url, { params }),
                fetchTicketsMeta(),
            ]);

            const data = itemsRes.data;

            setItems(data.results || data || []);
            setNextUrl(data.next || null);
            setPreviousUrl(data.previous || null);
            setPageCount(data.count ?? (data.results || data || []).length);
        } catch (err) {
            console.error("Kitchen ma'lumotlarini olishda xato:", err);

            setError(
                err.response?.data?.detail ||
                "Oshxona ma'lumotlarini yuklashda xatolik yuz berdi."
            );
        } finally {
            setLoading(false);
        }
    }, [fetchTicketsMeta, getFilterParams]);

    // Filter o'zgarganda birinchi sahifadan qayta yuklash
    useEffect(() => {
        fetchItems("kitchen-ticket-items/");
    }, [fetchItems]);

    // Statusni o'zgartirish
    const updateStatus = async (item, newStatus) => {
        if (updating.includes(item.id)) return;

        setUpdating(prev => [...prev, item.id]);
        setError("");

        try {
            const response = await API.patch(
                `kitchen-ticket-items/${item.id}/`,
                { status: newStatus }
            );

            setItems(prev =>
                prev.map(current =>
                    current.id === item.id
                        ? {
                            ...current,
                            ...response.data,
                            ticket: response.data.ticket ?? current.ticket,
                        }
                        : current
                )
            );
        } catch (err) {
            console.error("Statusni o'zgartirishda xato:", err);

            const message = err.response?.data?.detail;

            setError(
                typeof message === "string"
                    ? message
                    : "Statusni o'zgartirib bo'lmadi."
            );
        } finally {
            setUpdating(prev => prev.filter(id => id !== item.id));
        }
    };

    // Restoranlar
    const restaurants = useMemo(() => {
        const unique = new Map();

        items.forEach(item => {
            unique.set(item.restaurant, item.restaurant_name);
        });

        return [...unique.entries()];
    }, [items]);

    // Status hisoblari
    const counts = useMemo(() => {
        const c = { all: items.length };

        Object.keys(statusConfig).forEach(key => {
            c[key] = items.filter(item => item.status === key).length;
        });

        return c;
    }, [items]);

    // Frontenddagi qo'shimcha qidiruv
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const meta = ticketMetaMap[item.ticket] || {};
            const q = search.trim().toLowerCase();

            const matchesSearch =
                !q ||
                item.product_name?.toLowerCase().includes(q) ||
                String(item.ticket).includes(q) ||
                String(item.order_item).includes(q) ||
                String(meta.order || "").includes(q) ||
                meta.order_table?.toLowerCase().includes(q) ||
                meta.created_by_name?.toLowerCase().includes(q);

            return matchesSearch;
        });
    }, [items, ticketMetaMap, search]);

    // Ticketlarni guruhlash
    const tickets = useMemo(() => {
        const grouped = new Map();

        filteredItems.forEach(item => {
            const meta = ticketMetaMap[item.ticket] || {};

            if (!grouped.has(item.ticket)) {
                grouped.set(item.ticket, {
                    id: item.ticket,
                    restaurant: meta.restaurant_name || item.restaurant_name,
                    restaurantId: item.restaurant,
                    order: meta.order ?? null,
                    tableName: meta.order_table || null,
                    createdByName: meta.created_by_name || null,
                    createdAt: meta.created_at || item.created_at,
                    items: [],
                });
            }

            grouped.get(item.ticket).items.push(item);
        });

        return [...grouped.values()];
    }, [filteredItems, ticketMetaMap]);

    // Filterlarni tozalash
    const clearFilters = () => {
        setSearch("");
        setDebouncedSearch("");
        setStatusFilter("all");
        setRestaurantFilter("all");
        setCreatedAt("");
        setReadyAt("");
        setMinQuantity("");
        setMaxQuantity("");
    };

    const hasActiveFilters =
        search ||
        statusFilter !== "all" ||
        restaurantFilter !== "all" ||
        createdAt ||
        readyAt ||
        minQuantity !== "" ||
        maxQuantity !== "";

    const formatTime = value => {
        if (!value) return "-";

        return new Date(value).toLocaleTimeString("uz-UZ", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatQuantity = qty => {
        const num = Number(qty);

        if (Number.isNaN(num)) return qty;

        return String(num);
    };

    const getElapsedMinutes = value => {
        if (!value) return null;

        return Math.max(
            0,
            Math.floor((now - new Date(value).getTime()) / 60000)
        );
    };

    const getTicketAccent = ticketItems => {
        if (ticketItems.some(i => i.status === "pending")) {
            return statusConfig.pending;
        }

        if (ticketItems.some(i => i.status === "preparing")) {
            return statusConfig.preparing;
        }

        if (ticketItems.some(i => i.status === "accepted")) {
            return statusConfig.accepted;
        }

        if (ticketItems.some(i => i.status === "ready")) {
            return statusConfig.ready;
        }

        if (ticketItems.every(i => i.status === "cancelled")) {
            return statusConfig.cancelled;
        }

        return statusConfig.served;
    };

    return (
        <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1440px]">

                {/* Header */}
                <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1 text-purple-400">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
                            </span>

                            <span className="text-[11px] font-bold uppercase tracking-[0.18em]">
                                Kitchen Display System
                            </span>
                        </div>

                        <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight sm:text-4xl">
                            <span>Oshxona</span>

                            <span className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-base font-bold text-slate-400">
                                {tickets.length} ticket
                            </span>
                        </h1>

                        <p className="mt-1.5 text-sm text-slate-400">
                            Buyurtmalar oqimi, stollar va taomlar tayyorlanish holatini boshqarish
                        </p>
                    </div>

                    <button
                        onClick={() => fetchItems("kitchen-ticket-items/")}
                        disabled={loading}
                        className="group flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5 text-sm font-semibold text-slate-200 shadow-lg shadow-black/20 transition-all hover:border-purple-500/40 hover:bg-slate-800 hover:text-purple-300 disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-purple-400" : ""}`} />
                        <span>Yangilash</span>
                    </button>
                </header>

                {/* KPI Cards */}
                <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                        {
                            key: "all",
                            label: "Jami",
                            icon: Layers,
                            statIcon: "bg-slate-800 text-slate-300 border-slate-700",
                            statGlow: "hover:border-slate-600",
                        },
                        { key: "pending", label: "Kutilmoqda", ...statusConfig.pending },
                        { key: "accepted", label: "Qabul qilindi", ...statusConfig.accepted },
                        { key: "preparing", label: "Tayyorlanmoqda", ...statusConfig.preparing },
                        { key: "ready", label: "Tayyor", ...statusConfig.ready },
                        { key: "cancelled", label: "Bekor qilindi", ...statusConfig.cancelled },
                    ].map(card => {
                        const Icon = card.icon;
                        const active = statusFilter === card.key;

                        return (
                            <button
                                key={card.key}
                                onClick={() => setStatusFilter(card.key)}
                                className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ${
                                    active
                                        ? "border-purple-500/50 bg-slate-900 ring-1 ring-purple-500/30"
                                        : `border-slate-800/90 bg-slate-900/70 ${card.statGlow}`
                                }`}
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-xs font-medium text-slate-400">
                                        {card.label}
                                    </span>

                                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.statIcon}`}>
                                        <Icon className="h-3.5 w-3.5" />
                                    </div>
                                </div>

                                <div className="flex items-baseline justify-between">
                                    <p className="text-2xl font-black tracking-tight text-white">
                                        {counts[card.key] ?? 0}
                                    </p>

                                    {card.pulse && counts[card.key] > 0 && (
                                        <span className={`h-2 w-2 animate-pulse rounded-full ${card.dot}`} />
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Search and Filters */}
                <div className="mb-6 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur-sm">

                    <div className="mb-4 flex items-center gap-2">
                        <Filter className="h-4 w-4 text-purple-400" />
                        <h2 className="text-sm font-bold text-slate-200">
                            Qidiruv va filtrlar
                        </h2>

                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Tozalash
                            </button>
                        )}
                    </div>

                    {/* Search */}
                    <div className="relative mb-4">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Taom, restoran, ticket #, order #, stol yoki xodim..."
                            className="h-11 w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/15"
                        />

                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Select Filters */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                        <div className="relative">
                            <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                            <select
                                value={restaurantFilter}
                                onChange={e => setRestaurantFilter(e.target.value)}
                                className="h-11 w-full appearance-none rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-10 text-sm text-slate-200 outline-none focus:border-purple-500/50"
                            >
                                <option value="all">Barcha restoranlar</option>

                                {restaurants.map(([id, name]) => (
                                    <option key={id} value={id}>
                                        {name}
                                    </option>
                                ))}
                            </select>

                            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        </div>

                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={e => setStatusFilter(e.target.value)}
                                className="h-11 w-full appearance-none rounded-xl border border-slate-800 bg-slate-950 px-4 pr-10 text-sm text-slate-200 outline-none focus:border-purple-500/50"
                            >
                                <option value="all">Barcha statuslar</option>

                                {Object.entries(statusConfig).map(([value, cfg]) => (
                                    <option key={value} value={value}>
                                        {cfg.label}
                                    </option>
                                ))}
                            </select>

                            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        </div>

                        <div className="relative">
                            <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                            <input
                                type="date"
                                value={createdAt}
                                onChange={e => setCreatedAt(e.target.value)}
                                title="Yaratilgan sana"
                                className="h-11 w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-3 text-sm text-slate-300 outline-none focus:border-purple-500/50"
                            />
                        </div>

                        <div className="relative">
                            <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                            <input
                                type="date"
                                value={readyAt}
                                onChange={e => setReadyAt(e.target.value)}
                                title="Tayyor bo'lgan sana"
                                className="h-11 w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-3 text-sm text-slate-300 outline-none focus:border-purple-500/50"
                            />
                        </div>

                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={minQuantity}
                            onChange={e => setMinQuantity(e.target.value)}
                            placeholder="Minimal miqdor"
                            className="h-11 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-purple-500/50"
                        />

                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={maxQuantity}
                            onChange={e => setMaxQuantity(e.target.value)}
                            placeholder="Maksimal miqdor"
                            className="h-11 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-purple-500/50"
                        />
                    </div>

                    {/* Quick Status Pills */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                        <button
                            onClick={() => setStatusFilter("all")}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                statusFilter === "all"
                                    ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                                    : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                            }`}
                        >
                            Barchasi
                        </button>

                        {Object.entries(statusConfig).map(([key, cfg]) => (
                            <button
                                key={key}
                                onClick={() => setStatusFilter(key)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                    statusFilter === key
                                        ? cfg.tabActive
                                        : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                                }`}
                            >
                                <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                                {cfg.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-300">
                        <div className="flex items-center gap-3">
                            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
                            <span>{error}</span>
                        </div>

                        <button
                            onClick={() => setError("")}
                            className="rounded-lg p-1 text-red-400 hover:bg-red-500/20"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* Loading */}
                {loading ? (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
                        {[1, 2, 3].map(n => (
                            <div
                                key={n}
                                className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                            >
                                <div className="mb-5 flex items-center gap-3">
                                    <div className="h-11 w-11 rounded-xl bg-slate-800" />
                                    <div className="space-y-2">
                                        <div className="h-4 w-28 rounded bg-slate-800" />
                                        <div className="h-3 w-20 rounded bg-slate-800/70" />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="h-20 rounded-xl bg-slate-800/50" />
                                    <div className="h-20 rounded-xl bg-slate-800/40" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : tickets.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-24 text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-600">
                            <Sparkles className="h-7 w-7" />
                        </div>

                        <h2 className="text-lg font-bold text-slate-200">
                            Buyurtmalar topilmadi
                        </h2>

                        <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
                            Tanlangan qidiruv yoki filterlar bo‘yicha taom topilmadi.
                        </p>

                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="mt-5 rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-xs font-bold text-purple-300 transition hover:bg-purple-500/20"
                            >
                                Filterlarni tozalash
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
                        {tickets.map(ticket => {
                            const accent = getTicketAccent(ticket.items);

                            const completedCount = ticket.items.filter(
                                i => i.status === "ready" || i.status === "served"
                            ).length;

                            const progressPct = Math.round(
                                (completedCount / ticket.items.length) * 100
                            );

                            return (
                                <section
                                    key={ticket.id}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900 shadow-xl shadow-black/25 transition-all duration-200 hover:border-slate-700"
                                >
                                    {/* Ticket Header */}
                                    <div className="border-b border-slate-800/90 bg-slate-900/95 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${accent.badge}`}>
                                                    <ChefHat className="h-5 w-5" />
                                                </div>

                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h2 className="text-base font-black tracking-tight text-white">
                                                            Ticket #{ticket.id}
                                                        </h2>

                                                        {ticket.tableName && (
                                                            <span className="rounded-md border border-purple-500/30 bg-purple-500/15 px-2 py-0.5 text-[11px] font-extrabold text-purple-200">
                                                                {ticket.tableName}
                                                            </span>
                                                        )}

                                                        <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${accent.badge}`}>
                                                            <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                                                            {accent.label}
                                                        </span>
                                                    </div>

                                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                                                        <span className="inline-flex items-center gap-1">
                                                            <Store className="h-3.5 w-3.5 text-slate-500" />
                                                            {ticket.restaurant}
                                                        </span>

                                                        {ticket.order !== null && (
                                                            <span className="inline-flex items-center gap-1 text-slate-500">
                                                                <Hash className="h-3 w-3" />
                                                                Order #{ticket.order}
                                                            </span>
                                                        )}

                                                        {ticket.createdByName && (
                                                            <span className="inline-flex items-center gap-1 text-slate-500">
                                                                <User className="h-3 w-3" />
                                                                {ticket.createdByName}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <span className="inline-block shrink-0 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-300">
                                                {ticket.items.length} ta
                                            </span>
                                        </div>

                                        {/* Progress */}
                                        <div className="mt-3.5">
                                            <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
                                                <span>Tayyorlik darajasi</span>
                                                <span className="text-slate-300">
                                                    {completedCount}/{ticket.items.length}
                                                </span>
                                            </div>

                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-500 transition-all duration-500"
                                                    style={{ width: `${progressPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ticket Items */}
                                    <div className="divide-y divide-slate-800/70">
                                        {ticket.items.map(item => {
                                            const cfg = statusConfig[item.status] || statusConfig.pending;
                                            const StatusIcon = cfg.icon;
                                            const actions = nextStatuses[item.status] || [];
                                            const busy = updating.includes(item.id);

                                            const elapsed = getElapsedMinutes(item.created_at);

                                            const isLate =
                                                elapsed !== null &&
                                                elapsed >= 15 &&
                                                ["pending", "accepted", "preparing"].includes(item.status);

                                            return (
                                                <div
                                                    key={item.id}
                                                    className={`border-l-4 p-4 transition-all ${cfg.borderL} ${cfg.softBg}`}
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-start gap-2.5">
                                                                <span className="mt-0.5 flex h-6 min-w-[28px] items-center justify-center rounded-md border border-slate-700 bg-slate-950 px-1.5 text-xs font-black text-white">
                                                                    {formatQuantity(item.quantity)}x
                                                                </span>

                                                                <h3 className="text-sm font-bold leading-snug text-white">
                                                                    {item.product_name}
                                                                </h3>
                                                            </div>

                                                            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                                                <span className="rounded bg-slate-950 px-2 py-0.5 font-medium text-slate-500">
                                                                    #{item.order_item}
                                                                </span>

                                                                <span className="inline-flex items-center gap-1">
                                                                    <Clock className="h-3 w-3 text-slate-500" />
                                                                    {formatTime(item.created_at)}
                                                                </span>

                                                                {elapsed !== null && (
                                                                    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold ${
                                                                        isLate
                                                                            ? "bg-red-500/15 text-red-400"
                                                                            : "bg-slate-800/80 text-slate-400"
                                                                    }`}>
                                                                        <Timer className="h-3 w-3" />
                                                                        {elapsed} daq
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Status Badge */}
                                                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${cfg.badge}`}>
                                                            <StatusIcon className="h-3 w-3" />
                                                            {cfg.label}
                                                        </span>
                                                    </div>

                                                    {/* Action Buttons */}
                                                    {actions.length > 0 && (
                                                        <div className="mt-3.5 flex items-center gap-2">
                                                            {actions.map(nextStatus => {
                                                                const nextCfg = statusConfig[nextStatus];
                                                                const NextIcon = nextCfg.icon;
                                                                const isCancel = nextStatus === "cancelled";

                                                                return (
                                                                    <button
                                                                        key={nextStatus}
                                                                        onClick={() => updateStatus(item, nextStatus)}
                                                                        disabled={busy}
                                                                        className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
                                                                            isCancel
                                                                                ? nextCfg.actionBtn
                                                                                : `flex-1 ${nextCfg.actionBtn}`
                                                                        }`}
                                                                    >
                                                                        {busy ? (
                                                                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                                                        ) : (
                                                                            <NextIcon className="h-3.5 w-3.5" />
                                                                        )}

                                                                        <span>{nextLabels[nextStatus]}</span>

                                                                        {!isCancel && !busy && (
                                                                            <ArrowRight className="ml-0.5 h-3.5 w-3.5 opacity-80" />
                                                                        )}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {(nextUrl || previousUrl) && !loading && (
                    <div className="mt-7 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                        <button
                            onClick={() => fetchItems(previousUrl, false)}
                            disabled={!previousUrl}
                            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:border-purple-500/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            ← Oldingi
                        </button>

                        <span className="text-xs font-medium text-slate-400">
                            Jami <strong className="text-white">{pageCount}</strong> ta taom
                        </span>

                        <button
                            onClick={() => fetchItems(nextUrl, false)}
                            disabled={!nextUrl}
                            className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            Keyingi →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Kitchen;
