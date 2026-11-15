import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../../api";
import {
  Plus, Search, Pencil, Trash2, X, Loader2, RefreshCw,
  ChefHat, Store, Package, Boxes, ChevronLeft, ChevronRight,
  AlertCircle, CheckCircle2, ClipboardList, Calculator,
  FileText, Utensils, Trash, PlusCircle
} from "lucide-react";

const EMPTY_FORM = {
  restaurant: "",
  product: "",
  notes: "",
};

const newIngredientRow = () => ({
  localId: `${Date.now()}-${Math.random()}`,
  ingredient: "",
  quantity_required: "",
});

const unwrap = (data) => data?.results || data || [];

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("uz-UZ") + " so'm";

export default function RecipeItem() {
  const [items, setItems] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [products, setProducts] = useState([]);
  const [ingredients, setIngredients] = useState([]);

  const [ingredientRows, setIngredientRows] = useState([
    newIngredientRow(),
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dependentLoading, setDependentLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [removedIngredientIds, setRemovedIngredientIds] = useState([]);

  const [form, setForm] = useState(EMPTY_FORM);

  const [next, setNext] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [count, setCount] = useState(0);

  const [search, setSearch] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState("all");
  const [minQuantityRequired, setMinQuantityRequired] = useState("");
  const [maxQuantityRequired, setMaxQuantityRequired] = useState("");

  const [notification, setNotification] = useState({
    type: "",
    message: "",
  });

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification({ type: "", message: "" });
    }, 4000);
  };

  // GET RECIPE ITEMS — server-side search, filters and pagination
  const fetchItems = useCallback(async (url = null) => {
    try {
      setLoading(true);

      const params = {
        search: search.trim() || undefined,
        restaurant: selectedRestaurant !== "all" ? selectedRestaurant : undefined,
        min_quantity_required: minQuantityRequired || undefined,
        max_quantity_required: maxQuantityRequired || undefined,
      };

      // Pagination URLs already contain the active query parameters.
      const response = url
        ? await API.get(url)
        : await API.get("recipe-items/", { params });

      const data = response.data;
      const results = Array.isArray(data) ? data : (data.results || []);

      setItems(results);
      setCount(data.count ?? results.length);
      setNext(data.next || null);
      setPrevious(data.previous || null);
    } catch (error) {
      console.error(error);
      showNotification("error", "Retseptlarni yuklashda xatolik!");
    } finally {
      setLoading(false);
    }
  }, [search, selectedRestaurant, minQuantityRequired, maxQuantityRequired]);

  // GET RESTAURANTS
  const fetchRestaurants = useCallback(async () => {
    try {
      const response = await API.get(
        "restaurants/restaurant_list/"
      );

      setRestaurants(unwrap(response.data));
    } catch (error) {
      console.error(error);
      showNotification("error", "Restoranlarni yuklashda xatolik!");
    }
  }, []);

  // Filter/search o'zgarganda birinchi sahifadan qayta yuklaymiz.
  // Search so'rovlari 350 ms kechiktiriladi.
  useEffect(() => {
    const timer = setTimeout(() => fetchItems(), 350);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  // GET PRODUCTS + INGREDIENTS
  useEffect(() => {
    if (!form.restaurant) {
      setProducts([]);
      setIngredients([]);
      return;
    }

    let active = true;

    const fetchDependentData = async () => {
      try {
        setDependentLoading(true);

        const [productResponse, ingredientResponse] =
          await Promise.all([
            API.get(`restaurants/${form.restaurant}/product/`),
            API.get(`restaurants/${form.restaurant}/ingredient/`),
          ]);

        if (!active) return;

        setProducts(unwrap(productResponse.data));
        setIngredients(unwrap(ingredientResponse.data));
      } catch (error) {
        if (!active) return;

        console.error(error);
        setProducts([]);
        setIngredients([]);

        showNotification(
          "error",
          "Product yoki ingredientlarni yuklashda xatolik!"
        );
      } finally {
        if (active) setDependentLoading(false);
      }
    };

    fetchDependentData();

    return () => {
      active = false;
    };
  }, [form.restaurant]);

  // FORM CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "restaurant") {
      setForm((prev) => ({
        ...prev,
        restaurant: value,
        product: "",
      }));

      setIngredientRows([newIngredientRow()]);
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // INGREDIENT ROW CHANGE
  const updateIngredientRow = (localId, field, value) => {
    setIngredientRows((prev) =>
      prev.map((row) =>
        row.localId === localId
          ? { ...row, [field]: value }
          : row
      )
    );
  };

  // ADD INGREDIENT
  const addIngredientRow = () => {
    setIngredientRows((prev) => [
      ...prev,
      newIngredientRow(),
    ]);
  };

  // REMOVE INGREDIENT
  const removeIngredientRow = (localId) => {
    const target = ingredientRows.find((row) => row.localId === localId);
    if (ingredientRows.length <= 1) return;
    if (target?.id) {
      setRemovedIngredientIds((ids) => [...ids, target.id]);
    }
    setIngredientRows((prev) => prev.filter((row) => row.localId !== localId));
  };

  // GET INGREDIENT DATA FOR ROW
  const getIngredient = (id) =>
    ingredients.find((item) => String(item.id) === String(id));

  // TOTAL RECIPE COST
  const totalRecipeCost = useMemo(() => {
    return ingredientRows.reduce((total, row) => {
      const ingredient = getIngredient(row.ingredient);

      if (!ingredient) return total;

      const quantity = Number(row.quantity_required || 0);
      const cost = Number(ingredient.cost_per_unit || 0);

      return total + quantity * cost;
    }, 0);
  }, [ingredientRows, ingredients]);

  // CREATE MODAL
  const openCreateModal = () => {
    setEditingId(null);
    setRemovedIngredientIds([]);
    setForm(EMPTY_FORM);
    setIngredientRows([newIngredientRow()]);
    setProducts([]);
    setIngredients([]);
    setModalOpen(true);
  };

  // EDIT MODAL: one product's complete ingredient list
  const openEditModal = (recipe) => {
    setEditingId(recipe.items[0]?.id ?? null);
    setRemovedIngredientIds([]);
    setForm({
      restaurant: String(recipe.restaurant),
      product: String(recipe.product),
      notes: recipe.notes || "",
    });
    setIngredientRows(recipe.items.map((item) => ({
      id: item.id,
      localId: `edit-${item.id}`,
      ingredient: String(item.ingredient),
      quantity_required: String(item.quantity_required),
    })));
    setModalOpen(true);
  };

  // CREATE / UPDATE COMPLETE RECIPE
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.restaurant || !form.product) {
      showNotification("error", "Restaurant va taomni tanlang!");
      return;
    }
    if (!ingredientRows.length) {
      showNotification("error", "Kamida bitta ingredient qoldiring!");
      return;
    }
    const invalidRow = ingredientRows.find((row) =>
      !row.ingredient || !row.quantity_required || Number(row.quantity_required) <= 0
    );
    if (invalidRow) {
      showNotification("error", "Barcha ingredientlar uchun musbat miqdor kiriting!");
      return;
    }
    const ingredientIds = ingredientRows.map((row) => String(row.ingredient));
    if (new Set(ingredientIds).size !== ingredientIds.length) {
      showNotification("error", "Bir xil ingredientni ikki marta qo'shib bo'lmaydi!");
      return;
    }

    const payload = (row) => ({
      restaurant: Number(form.restaurant),
      product: Number(form.product),
      ingredient: Number(row.ingredient),
      quantity_required: row.quantity_required,
      notes: form.notes,
    });

    try {
      setSaving(true);
      if (editingId !== null) {
        // Existing ingredient rows are updated, new rows are bulk-created,
        // and rows removed from the form are deleted only after validation.
        const existingRows = ingredientRows.filter((row) => row.id);
        const newRows = ingredientRows.filter((row) => !row.id);
        await Promise.all(existingRows.map((row) =>
          API.patch(`recipe-items/${row.id}/`, payload(row))
        ));
        if (newRows.length) {
          await API.post("recipe-items/bulk-create/", {
            items: newRows.map(payload),
          });
        }
        if (removedIngredientIds.length) {
          await Promise.all(removedIngredientIds.map((id) =>
            API.delete(`recipe-items/${id}/`)
          ));
        }
        showNotification("success", "Retsept muvaffaqiyatli yangilandi!");
      } else {
        await API.post("recipe-items/bulk-create/", {
          items: ingredientRows.map(payload),
        });
        showNotification("success", "Yangi retsept muvaffaqiyatli yaratildi!");
      }

      setModalOpen(false);
      setEditingId(null);
      setRemovedIngredientIds([]);
      setForm(EMPTY_FORM);
      setIngredientRows([newIngredientRow()]);
      await fetchItems();
    } catch (error) {
      console.error("Recipe save error:", error);
      console.error("Backend response:", error.response?.data);
      const errorData = error.response?.data;
      const message = errorData
        ? (typeof errorData === "string" ? errorData : JSON.stringify(errorData))
        : "Saqlashda xatolik yuz berdi!";
      showNotification("error", message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE
  const handleDelete = async (id) => {
    if (!window.confirm("Ushbu ingredientni o'chirmoqchimisiz?")) {
      return;
    }

    try {
      await API.delete(`recipe-items/${id}/`);

      showNotification(
        "success",
        "Ingredient retseptdan o'chirildi!"
      );

      if (items.length === 1 && previous) {
        await fetchItems(previous);
      } else {
        await fetchItems();
      }
    } catch (error) {
      console.error(error);
      showNotification("error", "O'chirishda xatolik!");
    }
  };

  // API dan kelgan joriy sahifadagi RecipeItem yozuvlarini taom bo'yicha guruhlaymiz.
  // Search va filter backendda bajariladi — bu yerda qayta filter qilinmaydi.
  const groupedRecipes = useMemo(() => {
    const groups = new Map();

    items.forEach((item) => {
      const key = `${item.restaurant}-${item.product}`;

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          restaurant: item.restaurant,
          product: item.product,
          restaurant_name: item.restaurant_name,
          product_name: item.product_name,
          notes: item.notes || "",
          items: [],
        });
      }

      groups.get(key).items.push(item);
    });

    return [...groups.values()];
  }, [items]);

  const selectedProduct = products.find(
    (p) => String(p.id) === String(form.product)
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-7">

      {/* NOTIFICATION */}
      {notification.message && (
        <div className="fixed top-5 right-5 z-[100] max-w-md w-[calc(100%-40px)]">
          <div className={`flex items-start gap-3 rounded-2xl border p-4 shadow-2xl ${
            notification.type === "success"
              ? "bg-emerald-950 border-emerald-500/30"
              : "bg-red-950 border-red-500/30"
          }`}>
            {notification.type === "success" ? (
              <CheckCircle2 className="text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="text-red-400 shrink-0" />
            )}

            <p className="text-sm text-slate-200 break-words">
              {notification.message}
            </p>

            <button
              onClick={() => setNotification({ type: "", message: "" })}
              className="ml-auto text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20">
            <ChefHat size={27} className="text-purple-400" />
          </div>

          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              Recipe Management
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Taomlarning texnologik kartalari va ingredientlari
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => fetchItems()}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/50 transition"
          >
            <RefreshCw size={17} />
            <span>Yangilash</span>
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 transition font-semibold shadow-lg shadow-purple-900/30"
          >
            <Plus size={19} />
            Yangi retsept
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
        {[
          {
            title: "Jami retseptlar",
            value: groupedRecipes.length,
            icon: ClipboardList,
            color: "purple",
          },
          {
            title: "Jami ingredientlar",
            value: items.length,
            icon: Boxes,
            color: "blue",
          },
          {
            title: "Restoranlar",
            value: restaurants.length,
            icon: Store,
            color: "emerald",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-slate-400">
                    {stat.title}
                  </p>
                  <h2 className="text-3xl font-bold mt-2">
                    {stat.value}
                  </h2>
                </div>

                <div className={`p-3 rounded-xl bg-${stat.color}-500/10 text-${stat.color}-400`}>
                  <Icon size={25} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FILTERS */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Taom, ingredient yoki ID..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-11 pr-4 outline-none focus:border-purple-500 text-sm"
            />
          </div>

          <select
            value={selectedRestaurant}
            onChange={(e) => setSelectedRestaurant(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 outline-none focus:border-purple-500 text-sm"
          >
            <option value="all">Barcha restoranlar</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            step="any"
            value={minQuantityRequired}
            onChange={(e) => setMinQuantityRequired(e.target.value)}
            placeholder="Minimal miqdor"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 outline-none focus:border-purple-500 text-sm"
          />

          <input
            type="number"
            min="0"
            step="any"
            value={maxQuantityRequired}
            onChange={(e) => setMaxQuantityRequired(e.target.value)}
            placeholder="Maksimal miqdor"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 outline-none focus:border-purple-500 text-sm"
          />
        </div>
        <div className="flex justify-end mt-3">
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedRestaurant("all");
              setMinQuantityRequired("");
              setMaxQuantityRequired("");
            }}
            className="text-xs text-slate-400 hover:text-purple-400 transition"
          >
            Filtrlarni tozalash
          </button>
        </div>
      </div>

      {/* GROUPED RECIPE TABLE */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h2 className="font-bold text-lg">Texnologik kartalar</h2>
            <p className="text-xs text-slate-500 mt-1">Har bir taom bitta qatorda, barcha masalliqlari ichida</p>
          </div>
          <span className="text-xs bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-lg px-3 py-2">
            {groupedRecipes.length} ta retsept
          </span>
        </div>
        {loading ? (
          <div className="flex flex-col items-center py-24"><Loader2 className="animate-spin text-purple-400 mb-3" size={35} /><p className="text-slate-400 text-sm">Yuklanmoqda...</p></div>
        ) : groupedRecipes.length === 0 ? (
          <div className="flex flex-col items-center py-20"><ChefHat size={40} className="text-slate-600 mb-4" /><h3 className="font-semibold text-lg">Retsept topilmadi</h3><p className="text-sm text-slate-500 mt-2">Hozircha ma'lumot mavjud emas.</p><button onClick={openCreateModal} className="mt-5 text-purple-400 font-semibold">+ Retsept qo'shish</button></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-950/70 text-slate-400 text-xs uppercase"><tr>
                <th className="px-5 py-4">Restaurant</th><th className="px-5 py-4">Taom / retsept</th><th className="px-5 py-4">Ingredientlar</th><th className="px-5 py-4">Jami tannarx</th><th className="px-5 py-4">Izoh</th><th className="px-5 py-4 text-right">Amallar</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-800/80">
                {groupedRecipes.map((recipe) => {
                  const totalCost = recipe.items.reduce((sum, item) => sum + Number(item.calculated_cost || 0), 0);
                  return <tr key={recipe.key} className="hover:bg-slate-800/40 transition align-top">
                    <td className="px-5 py-4"><div className="flex items-center gap-2"><Store size={17} className="text-purple-400" /><span className="text-sm font-medium">{recipe.restaurant_name}</span></div></td>
                    <td className="px-5 py-4"><div className="flex items-center gap-2"><Utensils size={17} className="text-blue-400" /><div><p className="text-sm font-semibold">{recipe.product_name}</p><p className="text-xs text-slate-500">{recipe.items.length} ta masalliq</p></div></div></td>
                    <td className="px-5 py-4"><div className="space-y-2 min-w-[250px]">{recipe.items.map((item, index) => <div key={item.id} className="flex items-center justify-between gap-4 text-sm"><span className="text-slate-300"><span className="text-slate-600 mr-2">{index + 1}.</span>{item.ingredient_name}</span><span className="text-purple-300 font-semibold whitespace-nowrap">{item.quantity_required} {item.ingredient_unit}</span></div>)}</div></td>
                    <td className="px-5 py-4"><span className="text-sm font-bold text-emerald-400 whitespace-nowrap">{formatMoney(totalCost)}</span></td>
                    <td className="px-5 py-4"><p className="text-sm text-slate-400 max-w-[150px] truncate">{recipe.notes || "—"}</p></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={() => openEditModal(recipe)} className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 hover:bg-blue-500/20" title="Retseptni tahrirlash"><Pencil size={16} /></button><button onClick={() => { if (window.confirm(`${recipe.product_name} retseptidagi barcha ingredientlarni o'chirmoqchimisiz?`)) Promise.all(recipe.items.map((item) => API.delete(`recipe-items/${item.id}/`))).then(() => { showNotification("success", "Retsept o'chirildi!"); fetchItems(); }).catch((error) => { console.error(error); showNotification("error", "Retseptni o'chirishda xatolik!"); }); }} className="p-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20" title="Retseptni o'chirish"><Trash2 size={16} /></button></div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
            {/* PAGINATION */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 border-t border-slate-800">
              <p className="text-sm text-slate-500">
                Jami <span className="text-white font-semibold">{count}</span> ta yozuv
              </p>

              <div className="flex gap-3">
                <button
                  disabled={!previous || loading}
                  onClick={() => fetchItems(previous)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 disabled:opacity-30 text-sm"
                >
                  <ChevronLeft size={17} />
                  Oldingi
                </button>

                <button
                  disabled={!next || loading}
                  onClick={() => fetchItems(next)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 disabled:opacity-30 text-sm"
                >
                  Keyingi
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl">

            {/* HEADER */}
            <div className="sticky top-0 z-20 flex items-center justify-between p-5 bg-slate-900 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
                  <ChefHat size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-bold">
                    {editingId !== null ? "Texnologik kartani tahrirlash" : "Yangi texnologik karta"}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Bitta taom uchun barcha masalliqlarni kiriting
                  </p>
                </div>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">

              {/* RESTAURANT */}
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-2">
                  <Store size={16} className="text-purple-400" />
                  Restaurant *
                </label>

                <select
                  name="restaurant"
                  value={form.restaurant}
                  onChange={handleChange}
                  required
                  disabled={editingId !== null}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3.5 outline-none focus:border-purple-500 disabled:opacity-50"
                >
                  <option value="">Restaurant tanlang</option>
                  {restaurants.map((restaurant) => (
                    <option key={restaurant.id} value={restaurant.id}>
                      {restaurant.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* PRODUCT */}
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-2">
                  <Utensils size={16} className="text-blue-400" />
                  Product / Taom *
                </label>

                <select
                  name="product"
                  value={form.product}
                  onChange={handleChange}
                  required
                  disabled={!form.restaurant || dependentLoading || editingId !== null}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3.5 outline-none focus:border-purple-500 disabled:opacity-40"
                >
                  <option value="">
                    {dependentLoading ? "Yuklanmoqda..." : "Taom tanlang"}
                  </option>

                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {formatMoney(product.price)}
                    </option>
                  ))}
                </select>
              </div>

              {/* INGREDIENTS */}
              <div className="rounded-2xl border border-slate-700 bg-slate-950/50 p-4 sm:p-5">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="font-bold flex items-center gap-2">
                      <Boxes size={19} className="text-emerald-400" />
                      Ingredientlar ro'yxati
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Taom tayyorlash uchun kerakli masalliqlar — bitta jadvalda
                    </p>
                  </div>

                  <button
                      type="button"
                      onClick={addIngredientRow}
                      disabled={!form.restaurant || dependentLoading}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/15 border border-purple-500/30 text-purple-400 hover:bg-purple-600/25 disabled:opacity-40 text-sm font-semibold"
                    >
                      <PlusCircle size={17} />
                      Ingredient qo'shish
                  </button>
                </div>

                {!form.restaurant ? (
                  <div className="text-center py-8 text-amber-400 text-sm">
                    Avval restaurant tanlang!
                  </div>
                ) : dependentLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="animate-spin text-purple-400" size={28} />
                  </div>
                ) : ingredients.length === 0 ? (
                  <div className="text-center py-8 text-amber-400 text-sm">
                    Omborda ingredient mavjud emas.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full min-w-[620px] text-sm">
                      <thead className="bg-slate-900 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-3 text-left w-12">№</th>
                          <th className="px-3 py-3 text-left">Ingredient</th>
                          <th className="px-3 py-3 text-left">Miqdor</th>
                          <th className="px-3 py-3 text-left">Omborda</th>
                          <th className="px-3 py-3 text-right">Tannarx</th>
                          <th className="px-3 py-3 w-12"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {ingredientRows.map((row, index) => {
                          const selected = getIngredient(row.ingredient);
                          const usedByOtherRows = (ingredientId) => ingredientRows.some(
                            (other) => other.localId !== row.localId && String(other.ingredient) === String(ingredientId)
                          );
                          return (
                            <tr key={row.localId} className="bg-slate-950/70">
                              <td className="px-3 py-3 text-slate-500">{index + 1}</td>
                              <td className="px-3 py-3">
                                <select
                                  value={row.ingredient}
                                  onChange={(e) => updateIngredientRow(row.localId, "ingredient", e.target.value)}
                                  required
                                  disabled={Boolean(row.id)}
                                  className="w-full min-w-[190px] bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 outline-none focus:border-purple-500 disabled:opacity-60"
                                >
                                  <option value="">Ingredient tanlang</option>
                                  {ingredients.map((ingredient) => (
                                    <option key={ingredient.id} value={ingredient.id}
                                      disabled={usedByOtherRows(ingredient.id)}>
                                      {ingredient.name}{usedByOtherRows(ingredient.id) ? " (Tanlangan)" : ""}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-3">
                                <div className="relative min-w-[130px]">
                                  <input
                                    type="number" min="0.001" step="0.001" required
                                    value={row.quantity_required}
                                    onChange={(e) => updateIngredientRow(row.localId, "quantity_required", e.target.value)}
                                    placeholder="0.500"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 pr-12 outline-none focus:border-purple-500"
                                  />
                                  {selected && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-purple-400">{selected.unit}</span>}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-blue-400 whitespace-nowrap">
                                {selected ? `${selected.stock_quantity ?? 0} ${selected.unit}` : "—"}
                              </td>
                              <td className="px-3 py-3 text-right text-emerald-400 font-semibold whitespace-nowrap">
                                {selected ? formatMoney(Number(row.quantity_required || 0) * Number(selected.cost_per_unit || 0)) : "—"}
                              </td>
                              <td className="px-3 py-3 text-right">
                                <button type="button" onClick={() => removeIngredientRow(row.localId)}
                                  disabled={ingredientRows.length === 1}
                                  className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 disabled:opacity-20 disabled:cursor-not-allowed"
                                  title="Qatorni o'chirish">
                                  <Trash size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <div className="px-3 py-2.5 bg-slate-900/80 text-xs text-slate-500">
                      Mavjud ingredient qatorlari o'zgartirilmaydi; yangi ingredient qo'shish yoki qatorni olib tashlash mumkin.
                    </div>
                  </div>
                )}

                {/* TOTAL COST */}
                <div className="mt-4 rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">
                        Jami ingredientlar tannarxi
                      </p>
                      <p className="text-xl font-bold text-emerald-400 mt-1">
                        {formatMoney(totalRecipeCost)}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
                      <Calculator size={24} />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Hisoblash tanlangan ingredientlar va ularning miqdori asosida amalga oshiriladi.
                  </p>
                </div>
              </div>

              {/* NOTES */}
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-2">
                  <FileText size={16} className="text-blue-400" />
                  Qo'shimcha izoh
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Retsept haqida qo'shimcha ma'lumot..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-purple-500 resize-none text-sm"
                />
              </div>

              {/* PRODUCT PREVIEW */}
              {selectedProduct && (
                <div className="rounded-xl bg-blue-500/5 border border-blue-500/20 p-4">
                  <p className="text-xs text-slate-400">
                    Tanlangan taom
                  </p>
                  <div className="flex justify-between items-center mt-2 gap-3">
                    <p className="font-semibold">
                      {selectedProduct.name}
                    </p>
                    <p className="text-blue-400 font-bold text-sm">
                      {formatMoney(selectedProduct.price)}
                    </p>
                  </div>
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="flex-1 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                >
                  Bekor qilish
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    dependentLoading ||
                    !form.restaurant ||
                    !form.product
                  }
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 font-semibold text-sm shadow-lg shadow-purple-900/20"
                >
                  {saving ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Saqlanmoqda...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      {editingId !== null
                        ? "Retseptni saqlash"
                        : `${ingredientRows.length} ta ingredientni saqlash`}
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

