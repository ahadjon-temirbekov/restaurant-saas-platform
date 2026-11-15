
import { useCallback, useEffect, useState } from "react";
import API from "../../api";
import {
  Factory, Plus, Search, RefreshCw, Edit3, Trash2, X,
  ChevronLeft, ChevronRight, Loader2, Package, Store,
  UtensilsCrossed, CalendarDays, Boxes, AlertCircle,
  CheckCircle2, ClipboardList, Hash, RotateCcw
} from "lucide-react";

const ENDPOINT = "production-batches/";
const RESTAURANTS_ENDPOINT = "restaurants/restaurant_list/";

const emptyForm = {
  restaurant: "",
  product: "",
  quantity_produced: "",
  notes: ""
};

const formatDate = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleString("uz-UZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const getError = (error) => {
  const data = error.response?.data;
  if (!data) return "Server bilan bog'lanishda xatolik yuz berdi.";

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (data.non_field_errors) return data.non_field_errors.join(", ");

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value) ? value.join(", ") : value;
      return `${key}: ${message}`;
    })
    .join(" | ");
};

export default function ProductionBatches() {
  const [batches, setBatches] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [restaurantLoading, setRestaurantLoading] = useState(false);
  const [productLoading, setProductLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    count: 0,
    next: null,
    previous: null
  });

  // FILTERS
  const [search, setSearch] = useState("");
  const [filterRestaurant, setFilterRestaurant] = useState("");
  const [minQuantity, setMinQuantity] = useState("");
  const [maxQuantity, setMaxQuantity] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD PRODUCTION BATCHES
  const loadBatches = useCallback(async (pageNumber = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page: pageNumber
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (filterRestaurant) {
        params.restaurant = filterRestaurant;
      }

      if (minQuantity !== "") {
        params.min_quantity_produced = minQuantity;
      }

      if (maxQuantity !== "") {
        params.max_quantity_produced = maxQuantity;
      }

      const response = await API.get(ENDPOINT, { params });
      const data = response.data;

      setBatches(data.results || []);
      setPagination({
        count: data.count || 0,
        next: data.next,
        previous: data.previous
      });
      setPage(pageNumber);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [
    search,
    filterRestaurant,
    minQuantity,
    maxQuantity
  ]);

  // LOAD RESTAURANTS
  const loadRestaurants = useCallback(async () => {
    setRestaurantLoading(true);

    try {
      const response = await API.get(RESTAURANTS_ENDPOINT);
      const data = response.data;

      setRestaurants(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setRestaurantLoading(false);
    }
  }, []);

  // LOAD PRODUCTS
  const loadProducts = useCallback(async (restaurantId) => {
    if (!restaurantId) {
      setProducts([]);
      return;
    }

    setProductLoading(true);

    try {
      const response = await API.get(
        `restaurants/${restaurantId}/product/`
      );

      const data = response.data;
      setProducts(data.results || (Array.isArray(data) ? data : []));
    } catch (err) {
      setProducts([]);
      setError(getError(err));
    } finally {
      setProductLoading(false);
    }
  }, []);

  // INITIAL LOAD
  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  // FILTER AND SEARCH DEBOUNCE
  useEffect(() => {
    const timer = setTimeout(() => {
      loadBatches(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [loadBatches]);

  // RESET FILTERS
  const resetFilters = () => {
    setSearch("");
    setFilterRestaurant("");
    setMinQuantity("");
    setMaxQuantity("");
    setPage(1);
  };

  // CREATE MODAL
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setProducts([]);
    setError("");
    setModalOpen(true);
  };

  // EDIT MODAL
  const openEdit = async (item) => {
    setEditing(item);
    setForm({
      restaurant: String(item.restaurant),
      product: String(item.product),
      quantity_produced: item.quantity_produced,
      notes: item.notes || ""
    });

    setError("");
    setModalOpen(true);

    await loadProducts(item.restaurant);
  };

  // CLOSE MODAL
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
    setProducts([]);
    setError("");
  };

  // RESTAURANT CHANGE
  const handleRestaurantChange = (e) => {
    const restaurantId = e.target.value;

    setForm((prev) => ({
      ...prev,
      restaurant: restaurantId,
      product: ""
    }));

    setProducts([]);
    setError("");

    if (restaurantId) {
      loadProducts(restaurantId);
    }
  };

  // CREATE / UPDATE
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const quantity = Number(form.quantity_produced);

    if (!form.restaurant || !form.product) {
      setError("Restoran va taomni tanlang.");
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Ishlab chiqarilgan miqdor 0 dan katta bo'lishi kerak.");
      return;
    }

    const payload = {
      restaurant: Number(form.restaurant),
      product: Number(form.product),
      quantity_produced: String(form.quantity_produced),
      notes: form.notes.trim()
    };

    setSaving(true);

    try {
      if (editing) {
        await API.patch(`${ENDPOINT}${editing.id}/`, payload);
      } else {
        await API.post(ENDPOINT, payload);
      }

      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
      setProducts([]);

      await loadBatches(1);

      setSuccess(
        editing
          ? "Ishlab chiqarish muvaffaqiyatli yangilandi!"
          : "Yangi ishlab chiqarish muvaffaqiyatli yaratildi!"
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  // DELETE
  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `"${item.product_name}" ishlab chiqarish yozuvini o'chirmoqchimisiz?`
    );

    if (!confirmed) return;

    setDeleting(item.id);
    setError("");
    setSuccess("");

    try {
      await API.delete(`${ENDPOINT}${item.id}/`);

      const remaining = batches.length - 1;
      const targetPage = remaining === 0 && page > 1
        ? page - 1
        : page;

      await loadBatches(targetPage);

      setSuccess("Ishlab chiqarish yozuvi o'chirildi.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setDeleting(null);
    }
  };

  // STATISTICS
  const stats = {
    total: pagination.count,
    current: batches.length,
    quantity: batches.reduce(
      (sum, item) => sum + Number(item.quantity_produced || 0),
      0
    )
  };

  const hasFilters =
    search.trim() ||
    filterRestaurant ||
    minQuantity !== "" ||
    maxQuantity !== "";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6 lg:p-8">
      <div className="max-w-[1600px] mx-auto space-y-7">

        {/* HEADER */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                <Factory className="w-6 h-6 text-purple-400" />
              </div>

              <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                  Ishlab chiqarish
                </h1>
                <p className="text-slate-500 text-sm mt-1">
                  Production Management / Qozon nazorati
                </p>
              </div>
            </div>

            <p className="text-slate-400 text-sm max-w-xl">
              Restoranlarda tayyorlangan taomlar, ishlab chiqarish hajmi
              va tarixini boshqaring.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => loadBatches(page)}
              disabled={loading}
              className="h-11 px-4 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 flex items-center gap-2 text-sm font-medium transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Yangilash
            </button>

            <button
              onClick={openCreate}
              className="h-11 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 shadow-lg shadow-purple-600/20 flex items-center gap-2 text-sm font-semibold transition"
            >
              <Plus className="w-5 h-5" />
              Ishlab chiqarish
            </button>
          </div>
        </div>

        {/* ALERTS */}
        {error && !modalOpen && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError("")}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span className="flex-1">{success}</span>
            <button onClick={() => setSuccess("")}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <StatCard
            icon={ClipboardList}
            title="Jami ishlab chiqarish"
            value={stats.total}
            subtitle="Filter bo'yicha yozuvlar"
          />

          <StatCard
            icon={Boxes}
            title="Joriy sahifadagi yozuvlar"
            value={stats.current}
            subtitle="Ko'rsatilayotgan yozuvlar"
          />

          <StatCard
            icon={Package}
            title="Jami miqdor"
            value={stats.quantity.toLocaleString("uz-UZ")}
            subtitle="Joriy sahifadagi ishlab chiqarish"
          />
        </div>

        {/* TABLE CONTAINER */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl shadow-black/10">

          {/* TITLE */}
          <div className="p-4 md:p-5 border-b border-slate-800">
            <div className="mb-5">
              <h2 className="font-semibold text-lg">
                Ishlab chiqarish tarixi
              </h2>

              <p className="text-slate-500 text-xs mt-1">
                Barcha ishlab chiqarish operatsiyalari
              </p>
            </div>

            {/* FILTERS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">

              {/* SEARCH */}
              <div className="relative xl:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />

                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Taom, restoran yoki izoh qidirish..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-950 border border-slate-800 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 outline-none text-sm placeholder:text-slate-600 transition"
                />
              </div>

              {/* RESTAURANT FILTER */}
              <div className="relative">
                <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />

                <select
                  value={filterRestaurant}
                  onChange={(e) => {
                    setFilterRestaurant(e.target.value);
                    setPage(1);
                  }}
                  disabled={restaurantLoading}
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300 outline-none focus:border-purple-500 transition disabled:opacity-50"
                >
                  <option value="">Barcha restoranlar</option>

                  {restaurants.map((restaurant) => (
                    <option key={restaurant.id} value={restaurant.id}>
                      {restaurant.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* MIN QUANTITY */}
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />

                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={minQuantity}
                  onChange={(e) => {
                    setMinQuantity(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Min. miqdor"
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-purple-500 transition placeholder:text-slate-600"
                />
              </div>

              {/* MAX QUANTITY */}
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />

                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={maxQuantity}
                  onChange={(e) => {
                    setMaxQuantity(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Max. miqdor"
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-purple-500 transition placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* FILTER ACTIONS */}
            {hasFilters && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-xs text-slate-500">
                  Filterlar faol. Natijalar avtomatik yangilanadi.
                </p>

                <button
                  onClick={resetFilters}
                  className="flex items-center gap-2 text-xs font-medium text-purple-400 hover:text-purple-300 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Filterlarni tozalash
                </button>
              </div>
            )}
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[850px]">
              <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Taom</th>
                  <th className="px-5 py-4 font-semibold">Restoran</th>
                  <th className="px-5 py-4 font-semibold">Miqdor</th>
                  <th className="px-5 py-4 font-semibold">Izoh</th>
                  <th className="px-5 py-4 font-semibold">Sana</th>
                  <th className="px-5 py-4 font-semibold text-right">Amallar</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/80">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-20 text-center">
                      <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />

                      <p className="text-slate-500 text-sm mt-3">
                        Ma'lumotlar yuklanmoqda...
                      </p>
                    </td>
                  </tr>
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-20 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-slate-800/70 flex items-center justify-center mx-auto">
                        <Factory className="w-8 h-8 text-slate-600" />
                      </div>

                      <p className="font-semibold mt-4">
                        Ma'lumot topilmadi
                      </p>

                      <p className="text-slate-500 text-sm mt-1">
                        Filterlarni o'zgartiring yoki yangi ishlab chiqarish yozuvini yarating.
                      </p>
                    </td>
                  </tr>
                ) : (
                  batches.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/10 flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="w-5 h-5 text-purple-400" />
                          </div>

                          <div>
                            <p className="font-semibold text-sm text-white">
                              {item.product_name}
                            </p>

                            <p className="text-xs text-slate-500 mt-1">
                              ID: #{item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                          <Store className="w-4 h-4 text-slate-500" />
                          {item.restaurant_name}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 font-semibold text-sm tabular-nums">
                          <Package className="w-4 h-4" />
                          {Number(item.quantity_produced).toLocaleString("uz-UZ")}
                        </span>
                      </td>

                      <td className="px-5 py-4 max-w-[200px]">
                        <p className="text-sm text-slate-400 truncate">
                          {item.notes || "Izoh mavjud emas"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <CalendarDays className="w-4 h-4 text-slate-500" />
                          {formatDate(item.created_at)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(item)}
                            title="Tahrirlash"
                            className="w-9 h-9 rounded-lg border border-slate-700 text-slate-400 hover:text-purple-300 hover:border-purple-500/40 hover:bg-purple-500/10 flex items-center justify-center transition"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(item)}
                            disabled={deleting === item.id}
                            title="O'chirish"
                            className="w-9 h-9 rounded-lg border border-slate-700 text-slate-400 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 flex items-center justify-center transition disabled:opacity-40"
                          >
                            {deleting === item.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="p-4 md:px-5 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              Jami:{" "}
              <span className="text-white font-semibold">
                {pagination.count}
              </span>{" "}
              ta yozuv
            </p>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">
                Sahifa {page}
              </span>

              <button
                onClick={() => loadBatches(page - 1)}
                disabled={!pagination.previous || loading}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950 flex items-center justify-center text-slate-400 hover:text-white hover:border-purple-500/50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                onClick={() => loadBatches(page + 1)}
                disabled={!pagination.next || loading}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950 flex items-center justify-center text-slate-400 hover:text-white hover:border-purple-500/50 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[95vh] overflow-y-auto">

            {/* MODAL HEADER */}
            <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Factory className="w-5 h-5 text-purple-400" />
                </div>

                <div>
                  <h2 className="text-lg font-bold">
                    {editing
                      ? "Ishlab chiqarishni tahrirlash"
                      : "Yangi ishlab chiqarish"}
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Ishlab chiqarish ma'lumotlarini kiriting
                  </p>
                </div>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-400 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">

              {error && (
                <div className="p-3 rounded-xl border border-red-500/20 bg-red-500/10 text-red-300 text-sm flex gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  {error}
                </div>
              )}

              {/* RESTAURANT */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Restoran <span className="text-red-400">*</span>
                </label>

                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />

                  <select
                    value={form.restaurant}
                    onChange={handleRestaurantChange}
                    disabled={restaurantLoading || saving}
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition disabled:opacity-50"
                  >
                    <option value="">
                      {restaurantLoading
                        ? "Yuklanmoqda..."
                        : "Restoranni tanlang"}
                    </option>

                    {restaurants.map((restaurant) => (
                      <option key={restaurant.id} value={restaurant.id}>
                        {restaurant.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PRODUCT */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Tayyor taom <span className="text-red-400">*</span>
                </label>

                <div className="relative">
                  <UtensilsCrossed className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />

                  <select
                    value={form.product}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        product: e.target.value
                      }))
                    }
                    disabled={!form.restaurant || productLoading || saving}
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition disabled:opacity-50"
                  >
                    <option value="">
                      {!form.restaurant
                        ? "Avval restoran tanlang"
                        : productLoading
                        ? "Taomlar yuklanmoqda..."
                        : products.length === 0
                        ? "Taomlar mavjud emas"
                        : "Taomni tanlang"}
                    </option>

                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>

                {form.restaurant && !productLoading && products.length === 0 && (
                  <p className="text-xs text-amber-400 mt-2">
                    Bu restoranda hali taom mavjud emas.
                  </p>
                )}
              </div>

              {/* QUANTITY */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Ishlab chiqarilgan miqdor{" "}
                  <span className="text-red-400">*</span>
                </label>

                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />

                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    required
                    value={form.quantity_produced}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quantity_produced: e.target.value
                      }))
                    }
                    placeholder="Masalan: 10"
                    disabled={saving}
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition"
                  />
                </div>

                <p className="text-xs text-slate-500 mt-2">
                  Miqdorni mahsulotingizning retsept birligiga mos kiriting.
                </p>
              </div>

              {/* NOTES */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Izoh
                </label>

                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      notes: e.target.value
                    }))
                  }
                  placeholder="Masalan: Kechki qozon, ertalabki tayyorlov..."
                  disabled={saving}
                  className="w-full p-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 transition resize-none placeholder:text-slate-600"
                />
              </div>

              {/* INFO */}
              <div className="flex items-start gap-3 p-4 rounded-xl border border-purple-500/20 bg-purple-500/5">
                <AlertCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />

                <p className="text-xs leading-relaxed text-slate-400">
                  Ishlab chiqarish saqlanganda tanlangan taomning texnologik
                  kartasi asosida ingredientlar ombor qoldig'idan
                  avtomatik ayiriladi.
                </p>
              </div>

              {/* BUTTONS */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 h-12 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition text-sm font-semibold"
                >
                  Bekor qilish
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    productLoading ||
                    !products.some(
                      (p) => String(p.id) === String(form.product)
                    )
                  }
                  className="flex-1 h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 transition text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Saqlanmoqda...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      {editing ? "Saqlash" : "Ishlab chiqarish"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, title, value, subtitle }) {
  return (
    <div className="relative overflow-hidden p-5 rounded-2xl border border-slate-800 bg-slate-900/70 hover:border-purple-500/30 transition group">
      <div className="absolute -right-5 -top-5 w-24 h-24 rounded-full bg-purple-500/5 blur-2xl group-hover:bg-purple-500/10 transition" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>

          <p className="text-2xl font-bold text-white mt-3 tabular-nums">
            {value}
          </p>

          <p className="text-xs text-slate-500 mt-2">
            {subtitle}
          </p>
        </div>

        <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-purple-400" />
        </div>
      </div>
    </div>
  );
}
