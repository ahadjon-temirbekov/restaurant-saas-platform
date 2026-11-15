
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  RefreshCw,
  Package,
  Store,
  Tags,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  X,
  SlidersHorizontal,
  AlertCircle,
  ImageOff,
  ShoppingBag,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";
import API from "../../api";

const MEDIA_BASE_URL = "http://127.0.0.1:8000";

const formatPrice = (price) =>
  new Intl.NumberFormat("uz-UZ").format(Number(price) || 0) + " so'm";

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const getImageUrl = (image) => {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  return `${MEDIA_BASE_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getCategoryName = (product) =>
  product.category_name ||
  product.category?.name ||
  product.category ||
  "Kategoriyasiz";

const getCategoryId = (product) =>
  product.category?.id || product.category;

const getRestaurantName = (product) =>
  product.restaurant_name ||
  product.restaurant?.name ||
  product.restaurant ||
  "Noma'lum restoran";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedRestaurant, setSelectedRestaurant] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [brokenImages, setBrokenImages] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [nextPage, setNextPage] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);
  const [totalProducts, setTotalProducts] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [sortBy, setSortBy] = useState("newest");

  const initialFilters = {
    search: "",
    category: "",
    min_price: "",
    max_price: "",
  };

  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  // RESTORANLARNI OLISH
  const fetchRestaurants = useCallback(async () => {
    try {
      const response = await API.get("restaurants/restaurant_list/");
      setRestaurants(getItems(response.data));
    } catch (err) {
      console.error("Restaurant loading error:", err);
    }
  }, []);

  // KATEGORIYALARNI OLISH
  const fetchCategories = useCallback(async () => {
    try {
      const params = {};

      if (selectedRestaurant) {
        params.restaurant = selectedRestaurant;
      }

      const response = await API.get("categories/", { params });
      setCategories(getItems(response.data));
    } catch (err) {
      console.error("Category loading error:", err);
      setCategories([]);
    }
  }, [selectedRestaurant]);

  // MAHSULOTLARNI BACKENDDAN OLISH
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page: currentPage,
      };

      if (selectedRestaurant) {
        params.restaurant = selectedRestaurant;
      }

      if (appliedFilters.category) {
        params.category = appliedFilters.category;
      }

      if (appliedFilters.search.trim()) {
        params.search = appliedFilters.search.trim();
      }

      if (appliedFilters.min_price !== "") {
        params.min_price = appliedFilters.min_price;
      }

      if (appliedFilters.max_price !== "") {
        params.max_price = appliedFilters.max_price;
      }

      const response = await API.get("products/", { params });
      const data = response.data;

      setProducts(getItems(data));
      setTotalProducts(data.count ?? getItems(data).length);
      setNextPage(data.next || null);
      setPreviousPage(data.previous || null);
      setBrokenImages([]);
    } catch (err) {
      console.error("Products loading error:", err);
      setError(
        err.response?.data?.detail ||
          "Mahsulotlarni yuklashda xatolik yuz berdi."
      );
      setProducts([]);
      setTotalProducts(0);
      setNextPage(null);
      setPreviousPage(null);
    } finally {
      setLoading(false);
    }
  }, [currentPage, selectedRestaurant, appliedFilters]);

  // INITIAL LOAD
  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, reloadKey]);

  // FILTERLARNI QO'LLASH
  const handleApplyFilters = (e) => {
    e.preventDefault();

    const min = draftFilters.min_price;
    const max = draftFilters.max_price;

    if (min !== "" && Number(min) < 0) {
      setError("Minimal narx manfiy bo'lishi mumkin emas.");
      return;
    }

    if (max !== "" && Number(max) < 0) {
      setError("Maksimal narx manfiy bo'lishi mumkin emas.");
      return;
    }

    if (min !== "" && max !== "" && Number(min) > Number(max)) {
      setError("Minimal narx maksimal narxdan katta bo'lmasligi kerak.");
      return;
    }

    setError("");
    setCurrentPage(1);
    setAppliedFilters({ ...draftFilters });
  };

  // FILTRLARNI TOZALASH
  const handleResetFilters = () => {
    setDraftFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setSortBy("newest");
    setCurrentPage(1);
    setError("");
  };

  // RESTORAN TANLASH
  const handleRestaurantChange = (restaurantId) => {
    setSelectedRestaurant(restaurantId);
    setDraftFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setCurrentPage(1);
  };

  // PAGINATION
  const handlePreviousPage = () => {
    if (previousPage && currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (nextPage) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  // MAHSULOTNI O'CHIRISH
  const handleDelete = async () => {
    if (!deleteTarget) return;

    const productId = deleteTarget.id;
    setDeletingId(productId);

    try {
      await API.delete(`products/${productId}/`);

      setDeleteTarget(null);

      if (products.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        setReloadKey((prev) => prev + 1);
      }
    } catch (err) {
      console.error("Delete error:", err);
      setError(
        err.response?.data?.detail ||
          "Mahsulotni o'chirishda xatolik yuz berdi."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // SORTING (JORIY SAHIFA ICHIDA)
  const sortedProducts = useMemo(() => {
    const result = [...products];

    switch (sortBy) {
      case "price_low":
        return result.sort(
          (a, b) => Number(a.price) - Number(b.price)
        );

      case "price_high":
        return result.sort(
          (a, b) => Number(b.price) - Number(a.price)
        );

      case "name":
        return result.sort((a, b) =>
          (a.name || "").localeCompare(b.name || "")
        );

      case "newest":
      default:
        return result.sort(
          (a, b) =>
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
        );
    }
  }, [products, sortBy]);

  // STATISTIKA
  const averagePrice = products.length
    ? products.reduce(
        (sum, product) => sum + Number(product.price || 0),
        0
      ) / products.length
    : 0;

  const handleRefresh = () => {
    setReloadKey((prev) => prev + 1);
    fetchCategories();
    fetchRestaurants();
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-purple-400">
              <ShoppingBag size={16} />
              RESTORAN BOSHQARUVI
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Mahsulotlar
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Restoran mahsulotlarini boshqaring va nazorat qiling.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold transition hover:border-purple-500 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
              Yangilash
            </button>

            <Link
              to={
                selectedRestaurant
                  ? `/restaurant/${selectedRestaurant}/product/create`
                  : "#restaurants"
              }
              onClick={(e) => {
                if (!selectedRestaurant) {
                  e.preventDefault();
                  document
                    .getElementById("restaurants")
                    ?.scrollIntoView({ behavior: "smooth" });
                }
              }}
              className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-purple-900/30 transition hover:bg-purple-500"
            >
              <Plus size={18} />
              Mahsulot qo'shish
            </Link>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Jami mahsulotlar</p>
                <h3 className="mt-2 text-2xl font-bold">
                  {totalProducts}
                </h3>
              </div>
              <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
                <Package size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Restoranlar</p>
                <h3 className="mt-2 text-2xl font-bold">
                  {restaurants.length}
                </h3>
              </div>
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <Store size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Kategoriyalar</p>
                <h3 className="mt-2 text-2xl font-bold">
                  {categories.length}
                </h3>
              </div>
              <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                <Tags size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Joriy sahifadagi o'rtacha narx
                </p>
                <h3 className="mt-2 text-xl font-bold">
                  {formatPrice(averagePrice)}
                </h3>
              </div>
              <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
                <DollarSign size={23} />
              </div>
            </div>
          </div>
        </div>

        {/* RESTAURANT FILTER */}
        <section
          id="restaurants"
          className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-5"
        >
          <div className="mb-4 flex items-center gap-2">
            <Store size={19} className="text-purple-400" />
            <h2 className="font-semibold">Restoranni tanlang</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleRestaurantChange("")}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                selectedRestaurant === ""
                  ? "border-purple-500 bg-purple-600 text-white"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-purple-500"
              }`}
            >
              Barcha restoranlar
            </button>

            {restaurants.map((restaurant) => (
              <button
                key={restaurant.id}
                onClick={() =>
                  handleRestaurantChange(String(restaurant.id))
                }
                className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  selectedRestaurant === String(restaurant.id)
                    ? "border-purple-500 bg-purple-600 text-white"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:border-purple-500"
                }`}
              >
                {restaurant.name}
              </button>
            ))}
          </div>
        </section>

        {/* FILTERS */}
        <section className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                size={19}
                className="text-purple-400"
              />
              <h2 className="font-semibold">Qidiruv va filtrlar</h2>
            </div>

            <button
              onClick={handleResetFilters}
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-purple-400"
            >
              <RotateCcw size={15} />
              Tozalash
            </button>
          </div>

          <form onSubmit={handleApplyFilters}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              {/* SEARCH */}
              <div className="xl:col-span-2">
                <label className="mb-2 block text-sm text-slate-400">
                  Mahsulot qidirish
                </label>

                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    value={draftFilters.search}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        search: e.target.value,
                      }))
                    }
                    placeholder="Mahsulot nomini yozing..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
                  />
                </div>
              </div>

              {/* CATEGORY */}
              <div>
                <label className="mb-2 block text-sm text-slate-400">
                  Kategoriya
                </label>

                <select
                  value={draftFilters.category}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-purple-500"
                >
                  <option value="">Barcha kategoriyalar</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* MIN PRICE */}
              <div>
                <label className="mb-2 block text-sm text-slate-400">
                  Minimal narx
                </label>

                <input
                  type="number"
                  min="0"
                  value={draftFilters.min_price}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({
                      ...prev,
                      min_price: e.target.value,
                    }))
                  }
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-purple-500"
                />
              </div>

              {/* MAX PRICE */}
              <div>
                <label className="mb-2 block text-sm text-slate-400">
                  Maksimal narx
                </label>

                <input
                  type="number"
                  min="0"
                  value={draftFilters.max_price}
                  onChange={(e) =>
                    setDraftFilters((prev) => ({
                      ...prev,
                      max_price: e.target.value,
                    }))
                  }
                  placeholder="Cheklov yo'q"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <AlertCircle size={15} />
                Filtrlar backend orqali qo'llaniladi.
              </div>

              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold transition hover:bg-purple-500"
              >
                <Search size={17} />
                Filtrlarni qo'llash
              </button>
            </div>
          </form>
        </section>

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} />
              {error}
            </div>

            <button onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* PRODUCTS HEADER */}
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Mahsulotlar ro'yxati</h2>
            <p className="mt-1 text-sm text-slate-500">
              {totalProducts} ta mahsulot topildi
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown size={17} className="text-slate-500" />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm outline-none focus:border-purple-500"
            >
              <option value="newest">Eng yangilari</option>
              <option value="name">Nom bo'yicha</option>
              <option value="price_low">Arzonidan qimmatiga</option>
              <option value="price_high">Qimmatidan arzoniga</option>
            </select>
          </div>
        </div>

        {/* PRODUCTS GRID */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
              >
                <div className="h-48 bg-slate-800" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 rounded bg-slate-800" />
                  <div className="h-4 w-1/2 rounded bg-slate-800" />
                  <div className="h-8 w-full rounded bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-500">
              <Package size={30} />
            </div>

            <h3 className="text-lg font-semibold">
              Mahsulotlar topilmadi
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Tanlangan filtrlar bo'yicha mahsulot mavjud emas.
              Filtrlarni o'zgartirib qayta urinib ko'ring.
            </p>

            <button
              onClick={handleResetFilters}
              className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-purple-500"
            >
              Filtrlarni tozalash
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sortedProducts.map((product) => {
              const imageUrl = getImageUrl(product.image);
              const hasBrokenImage = brokenImages.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition duration-300 hover:-translate-y-1 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-950/20"
                >
                  {/* IMAGE */}
                  <div className="relative h-48 overflow-hidden bg-slate-800">
                    {imageUrl && !hasBrokenImage ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        onError={() =>
                          setBrokenImages((prev) => [
                            ...prev,
                            product.id,
                          ])
                        }
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-600">
                        <ImageOff size={42} />
                      </div>
                    )}

                    <div className="absolute left-3 top-3 rounded-lg border border-white/10 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-purple-300 backdrop-blur">
                      {getCategoryName(product)}
                    </div>
                  </div>

                  {/* CONTENT */}
                  <div className="p-5">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="line-clamp-1 text-lg font-bold transition group-hover:text-purple-400">
                        {product.name}
                      </h3>
                    </div>

                    <p className="mb-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-400">
                      {product.description || "Mahsulot tavsifi mavjud emas."}
                    </p>

                    <div className="mb-4 flex items-center justify-between border-t border-slate-800 pt-4">
                      <span className="text-xs text-slate-500">
                        Narxi
                      </span>
                      <span className="text-lg font-bold text-purple-400">
                        {formatPrice(product.price)}
                      </span>
                    </div>

                    <div className="mb-4 space-y-2 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <Store size={14} />
                        <span className="truncate">
                          {getRestaurantName(product)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Package size={14} />
                        <span>
                          {formatDate(product.created_at)}
                        </span>
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="flex gap-2 border-t border-slate-800 pt-4">
                      <Link
                        to={`/restaurant/${product.restaurant}/product/${product.id}/update`}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-semibold transition hover:border-purple-500 hover:bg-purple-500/10 hover:text-purple-400"
                      >
                        <Edit size={15} />
                        Tahrirlash
                      </Link>

                      <button
                        onClick={() => setDeleteTarget(product)}
                        className="flex items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 px-3 text-red-400 transition hover:border-red-500 hover:bg-red-500/20"
                        title="O'chirish"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* PAGINATION - FRONTENDDA KO'RINADIGAN QISM */}
        {!loading && totalProducts > 0 && (
          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
              <div className="text-center sm:text-left">
                <p className="text-sm font-medium text-white">
                  Mahsulotlar: {totalProducts} ta
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Joriy sahifa: {currentPage}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handlePreviousPage}
                  disabled={!previousPage || loading}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold transition hover:border-purple-500 hover:bg-purple-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                  Oldingi
                </button>

                <div className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-purple-500/40 bg-purple-500/10 px-3 font-bold text-purple-400">
                  {currentPage}
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={!nextPage || loading}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold transition hover:border-purple-500 hover:bg-purple-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Keyingi
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE MODAL */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!deletingId) setDeleteTarget(null);
            }}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                  <Trash2 size={23} />
                </div>

                <button
                  onClick={() => setDeleteTarget(null)}
                  disabled={!!deletingId}
                  className="text-slate-500 transition hover:text-white disabled:opacity-30"
                >
                  <X size={21} />
                </button>
              </div>

              <h3 className="text-xl font-bold">
                Mahsulotni o'chirish
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                Haqiqatan ham{" "}
                <span className="font-semibold text-white">
                  {deleteTarget.name}
                </span>{" "}
                mahsulotini o'chirmoqchimisiz? Bu amalni ortga qaytarib
                bo'lmaydi.
              </p>

              <div className="mt-7 flex gap-3">
                <button
                  onClick={() => setDeleteTarget(null)}
                  disabled={!!deletingId}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold transition hover:bg-slate-700 disabled:opacity-50"
                >
                  Bekor qilish
                </button>

                <button
                  onClick={handleDelete}
                  disabled={!!deletingId}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500 disabled:opacity-50"
                >
                  {deletingId ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      O'chirilmoqda...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      O'chirish
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
