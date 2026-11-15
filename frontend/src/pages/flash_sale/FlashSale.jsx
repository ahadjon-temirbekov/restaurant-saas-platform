
import React, { useEffect, useState } from "react";
import API from "../../api";
import {
  Zap, Plus, Store, Calendar, Percent, DollarSign,
  Edit3, Trash2, X, AlertCircle, Clock, Filter,
  Search, RefreshCw, ChevronLeft, ChevronRight,
  CheckCircle2, SlidersHorizontal, RotateCcw,
  CalendarDays, TrendingUp, Timer, Power,
  SearchX, Loader2
} from "lucide-react";

// ================= COUNTDOWN TIMER =================

const CountdownTimer = ({ startTime, endTime }) => {
  const [timeLeft, setTimeLeft] = useState({
    text: "",
    status: "active"
  });

  useEffect(() => {
    const calculateTime = () => {
      const now = Date.now();
      const start = new Date(startTime).getTime();
      const end = new Date(endTime).getTime();

      if (!Number.isFinite(start) || !Number.isFinite(end)) {
        setTimeLeft({ text: "Sana noto'g'ri", status: "expired" });
        return;
      }

      if (now < start) {
        setTimeLeft({
          text: formatDiff(start - now) + " (boshlanishiga)",
          status: "upcoming"
        });
      } else if (now < end) {
        setTimeLeft({
          text: formatDiff(end - now) + " (tugashiga)",
          status: "active"
        });
      } else {
        setTimeLeft({
          text: "Aksiya tugagan",
          status: "expired"
        });
      }
    };

    const formatDiff = (ms) => {
      const days = Math.floor(ms / 86400000);
      const hours = Math.floor((ms % 86400000) / 3600000);
      const minutes = Math.floor((ms % 3600000) / 60000);
      const seconds = Math.floor((ms % 60000) / 1000);

      if (days > 0) return `${days}k ${hours}s ${minutes}m`;
      return `${hours}s ${minutes}m ${seconds}s`;
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);

    return () => clearInterval(timer);
  }, [startTime, endTime]);

  const colors = {
    upcoming: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    expired: "bg-red-500/10 text-red-400 border-red-500/20"
  };

  return (
    <div className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${colors[timeLeft.status]}`}>
      <Clock size={14} />
      {timeLeft.text}
    </div>
  );
};

// ================= MAIN COMPONENT =================

const FlashSale = () => {
  const [sales, setSales] = useState([]);
  const [restaurants, setRestaurants] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Restaurant filter
  const [selectedRestaurant, setSelectedRestaurant] = useState("all");

  // Filters
  const [filters, setFilters] = useState({
    min_discount_percent: "",
    max_discount_percent: "",
    active: "",
    start_time: "",
    end_time: "",
    search: ""
  });

  // Pagination
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    count: 0,
    next: null,
    previous: null
  });

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState(null);

  const [formData, setFormData] = useState({
    restaurant: "",
    title: "",
    discount_percent: "",
    min_order_amount: "",
    start_time: "",
    end_time: "",
    active: true
  });

  // ================= API =================

  const fetchRestaurants = async () => {
    try {
      const response = await API.get("restaurants/restaurant_list/");
      setRestaurants(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error("Restaurants error:", err);
    }
  };

  const fetchSales = async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page
      };

      if (selectedRestaurant !== "all") {
        params.restaurant = selectedRestaurant;
      }

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== null) {
          params[key] = value;
        }
      });

      const response = await API.get("flash-sale/", { params });

      const data = response.data;

      if (Array.isArray(data)) {
        // Pagination o'chirilgan holat uchun
        setSales(data);
        setPagination({
          count: data.length,
          next: null,
          previous: null
        });
      } else {
        // DRF pagination
        setSales(data.results || []);
        setPagination({
          count: data.count || 0,
          next: data.next || null,
          previous: data.previous || null
        });
      }
    } catch (err) {
      console.error("Flash Sale error:", err);
      setError("Chegirmalarni yuklashda xatolik yuz berdi.");
      setSales([]);
      setPagination({
        count: 0,
        next: null,
        previous: null
      });
    } finally {
      setLoading(false);
    }
  };

  // Restaurants
  useEffect(() => {
    fetchRestaurants();
  }, []);

  // Filters / Search / Pagination
  // 350ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSales();
    }, 350);

    return () => clearTimeout(timer);
  }, [filters, selectedRestaurant, page]);

  // ================= FILTER HANDLERS =================

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value
    }));

    setPage(1);
  };

  const handleRestaurantFilter = (id) => {
    setSelectedRestaurant(id);
    setPage(1);
  };

  const resetFilters = () => {
    setSelectedRestaurant("all");

    setFilters({
      min_discount_percent: "",
      max_discount_percent: "",
      active: "",
      start_time: "",
      end_time: "",
      search: ""
    });

    setPage(1);
  };

  const hasActiveFilters =
    selectedRestaurant !== "all" ||
    Object.values(filters).some((value) => value !== "");

  // ================= CREATE / UPDATE =================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      new Date(formData.end_time) <= new Date(formData.start_time)
    ) {
      alert("Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak.");
      return;
    }

    setSaving(true);

    try {
      if (editingSale) {
        await API.put(
          `flash-sale/${editingSale.id}/`,
          formData
        );
      } else {
        await API.post("flash-sale/", formData);
      }

      closeModal();
      await fetchSales();
    } catch (err) {
      console.error("Save error:", err);

      const errors = err.response?.data;
      alert(
        typeof errors === "object"
          ? JSON.stringify(errors)
          : "Ma'lumotlarni saqlashda xatolik yuz berdi."
      );
    } finally {
      setSaving(false);
    }
  };

  // ================= DELETE =================

  const handleDelete = async (id) => {
    if (!window.confirm("Haqiqatan ham bu chegirmani o'chirmoqchimisiz?")) {
      return;
    }

    try {
      await API.delete(`flash-sale/${id}/`);

      // Oxirgi element o'chirilganda oldingi sahifaga qaytish
      if (sales.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchSales();
      }
    } catch (err) {
      console.error("Delete error:", err);
      alert("O'chirishda xatolik yuz berdi.");
    }
  };

  // ================= MODAL =================

  const openCreateModal = () => {
    setEditingSale(null);

    setFormData({
      restaurant: restaurants[0]?.id || "",
      title: "",
      discount_percent: "",
      min_order_amount: "",
      start_time: "",
      end_time: "",
      active: true
    });

    setIsModalOpen(true);
  };

  const openEditModal = (sale) => {
    setEditingSale(sale);

    setFormData({
      restaurant: sale.restaurant,
      title: sale.title || "",
      discount_percent: sale.discount_percent,
      min_order_amount: sale.min_order_amount,
      start_time: sale.start_time
        ? sale.start_time.slice(0, 16)
        : "",
      end_time: sale.end_time
        ? sale.end_time.slice(0, 16)
        : "",
      active: sale.active
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSale(null);
  };

  // ================= FORMATTERS =================

  const formatMoney = (amount) => {
    return Number(amount || 0).toLocaleString("uz-UZ") + " so'm";
  };

  const formatDate = (isoString) => {
    if (!isoString) return "-";

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const totalPages = pagination.count
    ? Math.ceil(pagination.count / (sales.length || 1))
    : 0;

  // ================= UI =================

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-7 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1.5 text-xs font-bold text-purple-400">
              <Zap size={14} />
              FLASH SALE MANAGEMENT
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Tezkor chegirmalar{" "}
              <span className="text-purple-500">(Aksiyalar)</span>
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Restoranlaringiz uchun maxsus vaqtinchalik aksiyalarni boshqaring.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-purple-600 px-5 py-3.5 text-sm font-bold shadow-lg shadow-purple-600/20 transition hover:bg-purple-500 active:scale-95"
          >
            <Plus size={18} />
            Yangi aksiya qo'shish
          </button>
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  Jami aksiyalar
                </p>
                <h2 className="mt-2 text-3xl font-black">
                  {pagination.count}
                </h2>
              </div>
              <div className="rounded-2xl bg-purple-500/10 p-3 text-purple-400">
                <TrendingUp size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  Joriy sahifa
                </p>
                <h2 className="mt-2 text-3xl font-black">
                  {page}
                </h2>
              </div>
              <div className="rounded-2xl bg-blue-500/10 p-3 text-blue-400">
                <CalendarDays size={25} />
              </div>
            </div>
          </div>
        </div>

        {/* FILTER PANEL */}

        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-xl">

          <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
                <SlidersHorizontal size={20} />
              </div>

              <div>
                <h2 className="font-bold text-white">
                  Filter va qidiruv
                </h2>
                <p className="text-xs text-slate-500">
                  Kerakli aksiyalarni tez toping
                </p>
              </div>
            </div>

            <button
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-400 transition hover:border-purple-500 hover:text-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw size={14} />
              Filterlarni tozalash
            </button>
          </div>

          <div className="space-y-5 p-5">

            {/* RESTAURANT FILTER */}

            <div>
              <label className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Store size={15} className="text-purple-400" />
                Restoran bo'yicha
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleRestaurantFilter("all")}
                  className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    selectedRestaurant === "all"
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                      : "border border-slate-700 bg-slate-950 text-slate-400 hover:border-purple-500/50 hover:text-white"
                  }`}
                >
                  Barcha restoranlar
                </button>

                {restaurants.map((res) => (
                  <button
                    key={res.id}
                    onClick={() => handleRestaurantFilter(String(res.id))}
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      String(selectedRestaurant) === String(res.id)
                        ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                        : "border border-slate-700 bg-slate-950 text-slate-400 hover:border-purple-500/50 hover:text-white"
                    }`}
                  >
                    {res.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-slate-800" />

            {/* SEARCH */}

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
                Qidiruv
              </label>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />

                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) =>
                    handleFilterChange("search", e.target.value)
                  }
                  placeholder="Aksiya nomi, restoran, chegirma foizi..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
                />
              </div>
            </div>

            {/* DISCOUNT AND ACTIVE */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Percent size={14} className="text-purple-400" />
                  Minimal chegirma (%)
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  value={filters.min_discount_percent}
                  onChange={(e) =>
                    handleFilterChange("min_discount_percent", e.target.value)
                  }
                  placeholder="Masalan: 10"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Percent size={14} className="text-purple-400" />
                  Maksimal chegirma (%)
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  value={filters.max_discount_percent}
                  onChange={(e) =>
                    handleFilterChange("max_discount_percent", e.target.value)
                  }
                  placeholder="Masalan: 50"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Power size={14} className="text-purple-400" />
                  Aksiya holati
                </label>

                <select
                  value={filters.active}
                  onChange={(e) =>
                    handleFilterChange("active", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                >
                  <option value="">Barcha holatlar</option>
                  <option value="true">Faol</option>
                  <option value="false">Nofaol</option>
                </select>
              </div>
            </div>

            {/* DATE FILTERS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Calendar size={14} className="text-purple-400" />
                  Boshlanish vaqti
                </label>

                <input
                  type="datetime-local"
                  value={filters.start_time}
                  onChange={(e) =>
                    handleFilterChange("start_time", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white outline-none [color-scheme:dark] focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Calendar size={14} className="text-purple-400" />
                  Tugash vaqti
                </label>

                <input
                  type="datetime-local"
                  value={filters.end_time}
                  onChange={(e) =>
                    handleFilterChange("end_time", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white outline-none [color-scheme:dark] focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Filter size={14} />
              Filterlar backend API orqali ishlaydi.
            </div>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={20} />
            {error}
            <button
              onClick={fetchSales}
              className="ml-auto rounded-lg p-2 hover:bg-red-500/10"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        {/* RESULTS HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Aksiyalar ro'yxati
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Jami {pagination.count} ta natija topildi
            </p>
          </div>

          <button
            onClick={fetchSales}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:border-purple-500/50 hover:text-purple-400 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Yangilash
          </button>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="flex min-h-[350px] flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/50">
            <Loader2 className="mb-4 h-10 w-10 animate-spin text-purple-500" />
            <p className="text-sm font-medium text-slate-400">
              Aksiyalar yuklanmoqda...
            </p>
          </div>
        ) : sales.length === 0 ? (
          <div className="flex min-h-[350px] flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/50 p-8 text-center">
            <div className="mb-4 rounded-2xl bg-slate-800 p-5 text-slate-500">
              <SearchX size={35} />
            </div>

            <h3 className="text-lg font-bold text-slate-200">
              Aksiyalar topilmadi
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-500">
              Tanlangan filterlar bo'yicha natija mavjud emas.
              Filterlarni o'zgartirib qayta urinib ko'ring.
            </p>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-purple-500"
              >
                <RotateCcw size={14} />
                Filterlarni tozalash
              </button>
            )}
          </div>
        ) : (
          <>
            {/* SALES CARDS */}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sales.map((sale) => {
                const restaurantObj = restaurants.find(
                  (r) => String(r.id) === String(sale.restaurant)
                );

                return (
                  <div
                    key={sale.id}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-purple-500/40 hover:shadow-purple-950/20"
                  >
                    <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-500/5 blur-3xl transition group-hover:bg-purple-500/15" />

                    <div className="relative">

                      {/* STATUS */}

                      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 px-3 py-1.5 text-xs font-black text-purple-400">
                          <Percent size={14} />
                          {sale.discount_percent}% CHEGIRMA
                        </span>

                        <span
                          className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                            sale.active
                              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                              : "border-slate-700 bg-slate-800 text-slate-400"
                          }`}
                        >
                          {sale.active ? "FAOL" : "NOFAOL"}
                        </span>
                      </div>

                      {/* TITLE */}

                      <h3 className="text-xl font-black text-white transition group-hover:text-purple-400">
                        {sale.title}
                      </h3>

                      <p className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                        <Store size={14} className="text-purple-400" />
                        {restaurantObj
                          ? restaurantObj.name
                          : `Restoran #${sale.restaurant}`}
                      </p>

                      {/* TIMER */}

                      <div className="mt-5">
                        <CountdownTimer
                          startTime={sale.start_time}
                          endTime={sale.end_time}
                        />
                      </div>

                      {/* DETAILS */}

                      <div className="mt-5 space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">

                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs text-slate-500">
                            <DollarSign size={14} />
                            Minimal buyurtma
                          </span>

                          <span className="text-right text-xs font-bold text-white">
                            {formatMoney(sale.min_order_amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs text-slate-500">
                            <Calendar size={14} />
                            Boshlanishi
                          </span>

                          <span className="text-right text-xs font-semibold text-slate-300">
                            {formatDate(sale.start_time)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs text-slate-500">
                            <Clock size={14} />
                            Tugashi
                          </span>

                          <span className="text-right text-xs font-semibold text-slate-300">
                            {formatDate(sale.end_time)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* ACTIONS */}

                    <div className="relative mt-5 flex gap-2 border-t border-slate-800 pt-4">
                      <button
                        onClick={() => openEditModal(sale)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-3 text-xs font-bold text-slate-300 transition hover:border-purple-500/50 hover:bg-purple-500/10 hover:text-purple-400"
                      >
                        <Edit3 size={15} />
                        Tahrirlash
                      </button>

                      <button
                        onClick={() => handleDelete(sale.id)}
                        className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 text-red-400 transition hover:bg-red-500 hover:text-white"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PAGINATION */}

            {(pagination.next || pagination.previous) && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:flex-row sm:items-center">

                <div>
                  <p className="text-sm font-bold text-white">
                    {pagination.count} ta natija
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Joriy sahifa: {page}
                    {pagination.next ? " · Keyingi sahifa mavjud" : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={!pagination.previous || loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:border-purple-500 hover:text-purple-400 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft size={16} />
                    Oldingi
                  </button>

                  <div className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 px-3 text-sm font-black text-purple-400">
                    {page}
                  </div>

                  <button
                    onClick={() => setPage((prev) => prev + 1)}
                    disabled={!pagination.next || loading}
                    className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Keyingi
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* CREATE / UPDATE MODAL */}

        {isModalOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/85 p-4 backdrop-blur-md"
          >
            <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/50">

              {/* MODAL HEADER */}

              <div className="flex items-center justify-between border-b border-slate-800 p-5">
                <div>
                  <div className="mb-1 flex items-center gap-2 text-xs font-bold text-purple-400">
                    <Zap size={14} />
                    FLASH SALE
                  </div>

                  <h2 className="text-lg font-black text-white">
                    {editingSale
                      ? "Chegirmani tahrirlash"
                      : "Yangi aksiya yaratish"}
                  </h2>
                </div>

                <button
                  onClick={closeModal}
                  className="rounded-xl bg-slate-800 p-2.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                >
                  <X size={19} />
                </button>
              </div>

              {/* FORM */}

              <form
                onSubmit={handleSubmit}
                className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-6"
              >

                {/* RESTAURANT */}

                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-400">
                    RESTORAN
                  </label>

                  <select
                    value={formData.restaurant}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        restaurant: e.target.value
                      })
                    }
                    required
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-sm text-white outline-none focus:border-purple-500"
                  >
                    <option value="" disabled>
                      Restoranni tanlang
                    </option>

                    {restaurants.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* TITLE */}

                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-400">
                    AKSIYA NOMI
                  </label>

                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        title: e.target.value
                      })
                    }
                    placeholder="Masalan: Dam olish kunlari chegirmasi"
                    required
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-sm text-white outline-none focus:border-purple-500"
                  />
                </div>

                {/* PERCENT AND AMOUNT */}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">
                      CHEGIRMA FOIZI (%)
                    </label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={formData.discount_percent}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_percent: e.target.value
                        })
                      }
                      placeholder="20"
                      required
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-sm text-white outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">
                      MIN. BUYURTMA (SO'M)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={formData.min_order_amount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          min_order_amount: e.target.value
                        })
                      }
                      placeholder="50000"
                      required
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-sm text-white outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* DATES */}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">
                      BOSHLANISH VAQTI
                    </label>

                    <input
                      type="datetime-local"
                      value={formData.start_time}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          start_time: e.target.value
                        })
                      }
                      required
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-3.5 text-xs text-white outline-none [color-scheme:dark] focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">
                      TUGASH VAQTI
                    </label>

                    <input
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          end_time: e.target.value
                        })
                      }
                      required
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-3.5 text-xs text-white outline-none [color-scheme:dark] focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* ACTIVE */}

                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        active: e.target.checked
                      })
                    }
                    className="h-4 w-4 accent-purple-500"
                  />

                  <div>
                    <p className="text-sm font-bold text-white">
                      Aksiyani faollashtirish
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ushbu aksiya faol holatda saqlanadi.
                    </p>
                  </div>

                  <CheckCircle2 className="ml-auto text-purple-400" size={20} />
                </label>

                {/* BUTTONS */}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-3.5 text-sm font-bold text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                  >
                    Bekor qilish
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 py-3.5 text-sm font-black text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Saqlanmoqda...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={17} />
                        {editingSale ? "O'zgarishlarni saqlash" : "Aksiyani yaratish"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default FlashSale;
