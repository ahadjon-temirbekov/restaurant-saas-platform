import { useCallback, useEffect, useState } from "react";
import API from "../../api";
import {
  AlertTriangle, Boxes, Check, ChevronDown, ChevronLeft, ChevronRight,
  CirclePlus, Edit3, Loader2, Package, RefreshCw, Search, Trash2, X,
  Warehouse, TrendingDown, SlidersHorizontal, Filter,
} from "lucide-react";

// API instance (JWT + refresh interceptor) ../../api ichida bo'lishi kerak.
// Agar API baseURL = http://127.0.0.1:8000/api/v1/ bo'lsa, quyidagi yo'llar to'g'ri ishlaydi.
const INGREDIENTS_URL = "ingredients/";
const RESTAURANTS_URL = "restaurants/restaurant_list/";

const emptyForm = {
  restaurant: "",
  name: "",
  unit: "kg",
  stock_quantity: "",
  min_stock_alert: "",
  cost_per_unit: "",
  notes: "",
};

// Backend'dagi unit choices bilan bir xil bo'lishi kerak!
const units = [
  { value: "kg", label: "Kilogramm (kg)" },
  { value: "g", label: "Gramm (g)" },
  { value: "l", label: "Litr (l)" },
  { value: "ml", label: "Millilitr (ml)" },
  { value: "pcs", label: "Dona" },
];

const unitShort = (u) => (u === "pcs" ? "dona" : u);

const money = (v) =>
  `${Number(v || 0).toLocaleString("uz-UZ", { maximumFractionDigits: 2 })} so'm`;
const qty = (v) =>
  Number(v || 0).toLocaleString("uz-UZ", { maximumFractionDigits: 3 });

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (!data) return "Server bilan bog'lanishda xatolik. Internet yoki backendni tekshiring.";
  if (typeof data === "string") return "Server xatosi. Backend loglarini tekshiring.";
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
    .join("\n");
}

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20";

function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`max-h-[92vh] w-full ${wide ? "max-w-2xl" : "max-w-md"} overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/40`}>
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Yopish" className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function ErrorBox({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
      <AlertTriangle size={19} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 whitespace-pre-line">{message}</div>
      {onClose && (
        <button type="button" onClick={onClose} className="text-red-300 hover:text-white"><X size={18} /></button>
      )}
    </div>
  );
}

export default function Ingredients() {
  const [items, setItems] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantFilter, setRestaurantFilter] = useState("");
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("");
  const [minStock, setMinStock] = useState("");
  const [maxStock, setMaxStock] = useState("");
  const [minCost, setMinCost] = useState("");
  const [maxCost, setMaxCost] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({});

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [count, setCount] = useState(0);
  const [next, setNext] = useState(null);
  const [previous, setPrevious] = useState(null);

  const [loading, setLoading] = useState(true);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [error, setError] = useState("");      // sahifa xatosi
  const [formError, setFormError] = useState(""); // modal ichidagi xato
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null); // { type: "create" | "edit" | "delete", item? }
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchRestaurants = useCallback(async () => {
    setRestaurantsLoading(true);
    try {
      const { data } = await API.get(RESTAURANTS_URL);
      setRestaurants(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRestaurantsLoading(false);
    }
  }, []);

  const fetchIngredients = useCallback(async (targetPage, filters = appliedFilters) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: targetPage };
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) params[key] = value;
      });
      const { data } = await API.get(INGREDIENTS_URL, { params });
      if (Array.isArray(data)) {
        setItems(data); setCount(data.length); setNext(null); setPrevious(null);
      } else {
        setItems(data?.results || []);
        setCount(data?.count || 0);
        setNext(data?.next || null);
        setPrevious(data?.previous || null);
      }
    } catch (err) {
      if (err?.response?.status === 404 && targetPage > 1) { setPage(1); return; }
      setError(getErrorMessage(err));
      setItems([]); setCount(0); setNext(null); setPrevious(null);
    } finally { setLoading(false); }
  }, [appliedFilters]);

  useEffect(() => { fetchRestaurants(); }, [fetchRestaurants]);
  useEffect(() => { fetchIngredients(page, appliedFilters); }, [page, appliedFilters, fetchIngredients]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const visibleItems = items;

  const lowStockCount = items.filter((i) => i.is_low_stock).length;
  const totalPages = Math.max(1, Math.ceil(count / (pageSize || 10)));
  const selectedRestaurantName = restaurantFilter
    ? restaurants.find((r) => String(r.id) === String(restaurantFilter))?.name || "Tanlangan"
    : "Barcha restoranlar";

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const openCreate = () => {
    setFormError("");
    setForm({
      ...emptyForm,
      restaurant: restaurantFilter || (restaurants.length === 1 ? String(restaurants[0].id) : ""),
    });
    setModal({ type: "create" });
  };

  const openEdit = (item) => {
    setFormError("");
    setForm({
      restaurant: String(item.restaurant),
      name: item.name || "",
      unit: item.unit || "kg",
      stock_quantity: item.stock_quantity ?? "",
      min_stock_alert: item.min_stock_alert ?? "",
      cost_per_unit: item.cost_per_unit ?? "",
      notes: item.notes || "",
    });
    setModal({ type: "edit", item });
  };

  const openDelete = (item) => {
    setFormError("");
    setModal({ type: "delete", item });
  };

  const closeModal = () => {
    if (!saving) {
      setModal(null);
      setFormError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.restaurant) return setFormError("Restoranni tanlang.");

    setSaving(true);
    setFormError("");
    const payload = {
      restaurant: Number(form.restaurant),
      name: form.name.trim(),
      unit: form.unit,
      stock_quantity: String(form.stock_quantity),
      min_stock_alert: String(form.min_stock_alert),
      cost_per_unit: String(form.cost_per_unit),
      notes: form.notes.trim(),
    };

    try {
      if (modal.type === "create") {
        await API.post(INGREDIENTS_URL, payload);
        setNotice("Ombor mahsuloti muvaffaqiyatli qo'shildi.");
        setModal(null);
        await fetchIngredients(1, appliedFilters);
      } else {
        await API.patch(`${INGREDIENTS_URL}${modal.item.id}/`, payload);
        setNotice("Ombor mahsuloti yangilandi.");
        setModal(null);
        await fetchIngredients(page, appliedFilters); // joriy sahifada qolamiz
      }
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setFormError("");
    try {
      await API.delete(`${INGREDIENTS_URL}${modal.item.id}/`);
      setModal(null);
      setNotice("Mahsulot ombordan o'chirildi.");
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      await fetchIngredients(nextPage, appliedFilters);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePage = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === page) return;
    setPage(newPage);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-purple-400">
              <Warehouse size={16} /> Restoran boshqaruvi
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Ombor <span className="text-purple-400">mahsulotlari</span>
            </h1>
            <p className="mt-2 text-sm text-slate-400">Ingredientlar qoldig'i, tannarxi va minimal zaxirasini boshqaring.</p>
          </div>
          <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-900/30 transition hover:bg-purple-500">
            <CirclePlus size={18} /> Mahsulot qo'shish
          </button>
        </div>

        <ErrorBox message={error} onClose={() => setError("")} />
        {notice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            <Check size={18} /> {notice}
          </div>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Joriy sahifadagi mahsulotlar</p>
                <p className="mt-2 text-3xl font-bold text-white">{items.length}</p>
              </div>
              <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400"><Boxes size={23} /></div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Barcha sahifalar bo'yicha: {count} ta</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Kam qolgan mahsulotlar</p>
                <p className="mt-2 text-3xl font-bold text-amber-400">{lowStockCount}</p>
              </div>
              <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400"><TrendingDown size={23} /></div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Minimal chegaraga yetgan yoki undan kam (joriy sahifa)</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm text-slate-400">Tanlangan restoran</p>
                <p className="mt-2 truncate text-xl font-bold text-white">{selectedRestaurantName}</p>
              </div>
              <div className="rounded-xl bg-sky-500/10 p-3 text-sky-400"><Warehouse size={23} /></div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Restoran bo'yicha ombor nazorati</p>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-400"><SlidersHorizontal size={18} /></div>
            <div><h2 className="font-semibold text-white">Qidiruv va filterlar</h2><p className="text-xs text-slate-500">Natijalar backend orqali filterlanadi</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Mahsulot nomi, izoh yoki restoran..." className={`${inputClass} pl-10`} />
            </div>
            <div className="relative">
              <Warehouse className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <select value={restaurantFilter} onChange={(e) => setRestaurantFilter(e.target.value)} disabled={restaurantsLoading} className={`${inputClass} appearance-none pl-10`}>
                <option value="">Barcha restoranlar</option>
                {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className={inputClass}>
              <option value="">Barcha birliklar</option>
              {units.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
            <input type="number" min="0" step="0.001" value={minStock} onChange={(e) => setMinStock(e.target.value)} placeholder="Minimal qoldiq" className={inputClass} />
            <input type="number" min="0" step="0.001" value={maxStock} onChange={(e) => setMaxStock(e.target.value)} placeholder="Maksimal qoldiq" className={inputClass} />
            <input type="number" min="0" step="0.01" value={minCost} onChange={(e) => setMinCost(e.target.value)} placeholder="Minimal birlik narxi" className={inputClass} />
            <input type="number" min="0" step="0.01" value={maxCost} onChange={(e) => setMaxCost(e.target.value)} placeholder="Maksimal birlik narxi" className={inputClass} />
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button onClick={() => {
              setSearch(""); setRestaurantFilter(""); setUnitFilter("");
              setMinStock(""); setMaxStock(""); setMinCost(""); setMaxCost("");
              setAppliedFilters({}); setPage(1);
            }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300 transition hover:border-red-500/60 hover:text-white">
              <RefreshCw size={16} /> Tozalash
            </button>
            <button onClick={() => {
              setAppliedFilters({
                restaurant: restaurantFilter, unit: unitFilter,
                min_stock_quantity: minStock, max_stock_quantity: maxStock,
                min_cost_per_unit: minCost, max_cost_per_unit: maxCost,
                search: search.trim(),
              });
              setPage(1);
            }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-900/30 transition hover:bg-purple-500">
              <Filter size={17} /> Filterlash
            </button>
          </div>
        </div>

        {/* List */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-white">Ombor ro'yxati</h2>
              <p className="mt-1 text-xs text-slate-500">Mahsulotlar va ularning joriy qoldig'i</p>
            </div>
            <span className="text-xs text-slate-500">Sahifa {page} / {totalPages}</span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-slate-400">
              <Loader2 className="animate-spin text-purple-400" size={23} /> Ma'lumotlar yuklanmoqda...
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <div className="rounded-2xl bg-slate-800 p-4 text-slate-500"><Package size={30} /></div>
              <h3 className="mt-4 font-semibold text-white">Mahsulot topilmadi</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {search ? "Qidiruv so'zini o'zgartirib ko'ring." : "Bu restoranda hali ombor mahsulotlari mavjud emas."}
              </p>
              {!Object.values(appliedFilters).some(Boolean) && (
                <button onClick={openCreate} className="mt-4 text-sm font-semibold text-purple-400 hover:text-purple-300">
                  + Birinchi mahsulotni qo'shish
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[950px] text-left">
                  <thead className="bg-slate-950/60 text-xs tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Mahsulot</th>
                      <th className="px-5 py-4 font-semibold">Restoran</th>
                      <th className="px-5 py-4 font-semibold">Qoldiq</th>
                      <th className="px-5 py-4 font-semibold">Minimal zaxira</th>
                      <th className="px-5 py-4 font-semibold">Birlik narxi</th>
                      <th className="px-5 py-4 font-semibold">Holat</th>
                      <th className="px-5 py-4 text-right font-semibold">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {visibleItems.map((item) => (
                      <tr key={item.id} className="transition hover:bg-slate-800/40">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400"><Package size={19} /></div>
                            <div>
                              <p className="font-semibold text-white">{item.name}</p>
                              <p className="mt-0.5 text-xs text-slate-500">ID: {item.id} | {item.unit_display || item.unit}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-300">{item.restaurant_name || `Restoran #${item.restaurant}`}</td>
                        <td className="px-5 py-4">
                          <span className={`font-semibold ${item.is_low_stock ? "text-amber-400" : "text-white"}`}>
                            {qty(item.stock_quantity)} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-300">{qty(item.min_stock_alert)} {item.unit}</td>
                        <td className="px-5 py-4 text-sm text-slate-300">{money(item.cost_per_unit)}</td>
                        <td className="px-5 py-4">
                          {item.is_low_stock ? (
                            <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400">Kam qolgan</span>
                          ) : (
                            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">Yetarli</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openEdit(item)} title="Tahrirlash" className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-purple-500 hover:bg-purple-500/10 hover:text-purple-300"><Edit3 size={16} /></button>
                            <button onClick={() => openDelete(item)} title="O'chirish" className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-300"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-3 md:hidden">
                {visibleItems.map((item) => (
                  <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400"><Package size={19} /></div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.restaurant_name} | ID: {item.id}</p>
                        </div>
                      </div>
                      {item.is_low_stock ? (
                        <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-400">Kam</span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-400">Yetarli</span>
                      )}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div><p className="text-xs text-slate-500">Qoldiq</p><p className="mt-1 font-semibold text-white">{qty(item.stock_quantity)} {item.unit}</p></div>
                      <div><p className="text-xs text-slate-500">Minimal zaxira</p><p className="mt-1 text-slate-300">{qty(item.min_stock_alert)} {item.unit}</p></div>
                      <div className="col-span-2"><p className="text-xs text-slate-500">Birlik narxi</p><p className="mt-1 text-slate-300">{money(item.cost_per_unit)}</p></div>
                    </div>
                    {item.notes && <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">{item.notes}</p>}
                    <div className="mt-4 flex gap-2 border-t border-slate-800 pt-3">
                      <button onClick={() => openEdit(item)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 py-2 text-sm text-slate-300 hover:border-purple-500 hover:text-purple-300"><Edit3 size={15} /> Tahrirlash</button>
                      <button onClick={() => openDelete(item)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 py-2 text-sm text-slate-300 hover:border-red-500 hover:text-red-300"><Trash2 size={15} /> O'chirish</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row">
            <p className="text-xs text-slate-500">Jami: <span className="font-semibold text-slate-300">{count}</span> ta mahsulot</p>
            <div className="flex items-center gap-2">
              <button disabled={!previous || loading} onClick={() => changePage(page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-purple-500 disabled:cursor-not-allowed disabled:opacity-30">
                <ChevronLeft size={16} /> Oldingi
              </button>
              <span className="min-w-20 text-center text-sm text-slate-400">{page} / {totalPages}</span>
              <button disabled={!next || loading} onClick={() => changePage(page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-purple-500 disabled:cursor-not-allowed disabled:opacity-30">
                Keyingi <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit modal */}
      {(modal?.type === "create" || modal?.type === "edit") && (
        <Modal
          title={modal.type === "create" ? "Yangi mahsulot" : "Mahsulotni tahrirlash"}
          subtitle="Ombor mahsuloti ma'lumotlarini kiriting."
          onClose={closeModal}
          wide
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <ErrorBox message={formError} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Restoran *">
                <select required value={form.restaurant} onChange={setField("restaurant")} className={inputClass}>
                  <option value="">Restoranni tanlang</option>
                  {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </Field>
              <Field label="Mahsulot nomi *">
                <input required maxLength={150} value={form.name} onChange={setField("name")} placeholder="Masalan: Qo'y go'shti" className={inputClass} />
              </Field>
              <Field label="O'lchov birligi *">
                <select value={form.unit} onChange={setField("unit")} className={inputClass}>
                  {units.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </select>
              </Field>
              <Field label="Ombordagi miqdor *">
                <input required type="number" min="0" step="0.001" value={form.stock_quantity} onChange={setField("stock_quantity")} placeholder="100" className={inputClass} />
              </Field>
              <Field label="Minimal zaxira ogohlantirishi *">
                <input required type="number" min="0" step="0.001" value={form.min_stock_alert} onChange={setField("min_stock_alert")} placeholder="10" className={inputClass} />
              </Field>
              <Field label="Birlik tannarxi (so'm) *">
                <input required type="number" min="0" step="0.01" value={form.cost_per_unit} onChange={setField("cost_per_unit")} placeholder="150000" className={inputClass} />
              </Field>
            </div>
            <Field label="Izoh" hint="Ixtiyoriy: mahsulot haqida qo'shimcha ma'lumot.">
              <textarea rows={3} value={form.notes} onChange={setField("notes")} placeholder="Masalan: yetkazib beruvchi, sifat..." className={`${inputClass} resize-none`} />
            </Field>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeModal} disabled={saving} className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800">
                Bekor qilish
              </button>
              <button type="submit" disabled={saving || restaurantsLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-60">
                {saving ? <Loader2 className="animate-spin" size={17} /> : <Check size={17} />}
                {modal.type === "create" ? "Saqlash" : "O'zgarishlarni saqlash"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete modal */}
      {modal?.type === "delete" && (
        <Modal title="Mahsulotni o'chirish" subtitle="Bu amalni qaytarib bo'lmaydi." onClose={closeModal}>
          <div className="space-y-4">
            <ErrorBox message={formError} />
            <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
              <div className="rounded-xl bg-red-500/10 p-2 text-red-400"><AlertTriangle size={21} /></div>
              <div>
                <p className="font-semibold text-white">Ishonchingiz komilmi?</p>
                <p className="mt-1 text-sm leading-6 text-slate-400">
                  <span className="font-semibold text-red-300">{modal.item.name}</span> mahsulotini ombordan o'chirmoqchimisiz?
                </p>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button onClick={closeModal} disabled={saving} className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800">
              Yo'q, bekor qilish
            </button>
            <button onClick={handleDelete} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60">
              {saving ? <Loader2 className="animate-spin" size={17} /> : <Trash2 size={17} />} Ha, o'chirilsin
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}