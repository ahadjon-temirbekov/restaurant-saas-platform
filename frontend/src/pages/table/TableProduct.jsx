
import React, { useEffect, useState, useCallback } from "react"
import API from "../../api"
import { useParams, Link, useNavigate } from "react-router-dom"
import {
    ShoppingCart, Plus, Minus, Trash2, Search, Store,
    UtensilsCrossed, Receipt, CheckCircle2, CreditCard,
    Package, RefreshCw, AlertCircle, ArrowLeft, Zap, Percent
} from "lucide-react"

const MEDIA_BASE_URL = "http://127.0.0.1:8000"

const ProductDeleteModal = ({
    productId, productName, isOpen, onClose, onDeleteSuccess
}) => {
    const [loading, setLoading] = useState(false)

    if (!isOpen) return null

    const handleDelete = async () => {
        try {
            setLoading(true)
            await API.delete(`products/${productId}/`)
            onDeleteSuccess(productId)
            onClose()
        } catch (error) {
            console.error("O'chirish xatosi:", error.response?.data || error.message)
            alert("Mahsulotni o'chirishda xatolik yuz berdi!")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-7 shadow-2xl">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400">
                    <Trash2 size={30} />
                </div>
                <h3 className="text-center text-xl font-bold text-white">
                    Mahsulotni o'chirish
                </h3>
                <p className="mt-3 text-center text-sm leading-6 text-slate-400">
                    <span className="font-semibold text-rose-400">{productName}</span>
                    {" "}mahsulotini o'chirmoqchimisiz?
                </p>
                <div className="mt-7 flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 rounded-xl border border-slate-700 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                    >
                        Bekor qilish
                    </button>
                    <button
                        onClick={handleDelete}
                        disabled={loading}
                        className="flex-1 rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                        {loading ? "O'chirilmoqda..." : "O'chirish"}
                    </button>
                </div>
            </div>
        </div>
    )
}

const TableProduct = () => {
    const { restaurantId, tableId } = useParams()
    const navigate = useNavigate()

    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [search, setSearch] = useState("")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const [restaurant, setRestaurant] = useState(null)
    const [table, setTable] = useState(null)
    const [order, setOrder] = useState(null)
    const [orderItems, setOrderItems] = useState([])
    const [flashSales, setFlashSales] = useState([])

    const [addingProductId, setAddingProductId] = useState(null)
    const [removingProductId, setRemovingProductId] = useState(null)

    const [deleteModalState, setDeleteModalState] = useState({
        isOpen: false,
        productId: null,
        productName: ""
    })

    // Order ID ni olish
    const getOrderId = (items) => {
        if (!items || items.length === 0) return null

        const orderValue = items[0].order
        return orderValue?.id ?? orderValue ?? null
    }

    // 1. Buyurtma mahsulotlarini olish
    // 2. Order ID orqali buyurtmaning chegirma ma'lumotlarini olish
    const fetchOrderItems = useCallback(async () => {
        try {
            const res = await API.get(
                `order-items/?restaurant=${restaurantId}&table=${tableId}`
            )

            let items = []

            if (Array.isArray(res.data)) {
                items = res.data
            } else {
                items = res.data.items || res.data.results || []
            }

            setOrderItems(items)

            const orderId = getOrderId(items)

            if (orderId) {
                const orderRes = await API.get(`order/${orderId}/`)
                setOrder(orderRes.data)
            } else {
                setOrder(null)
            }
        } catch (err) {
            console.error(
                "Buyurtmani yuklash xatosi:",
                err.response?.data || err.message
            )
        }
    }, [restaurantId, tableId])

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true)
            setError("")

            let url = `restaurants/${restaurantId}/product/`
            const allProducts = []

            while (url) {
                const response = await API.get(url)
                const data = response.data

                if (Array.isArray(data)) {
                    allProducts.push(...data)
                    url = null
                } else {
                    allProducts.push(...(data.results || []))
                    url = data.next
                        ? data.next.replace(/^https?:\/\/[^/]+\/api\/v1\//, "")
                        : null
                }
            }

            setProducts(allProducts)
        } catch (err) {
            console.error("Mahsulotlarni yuklash xatosi:", err)
            setError("Mahsulotlarni yuklab bo'lmadi. API manzilini tekshiring.")
        } finally {
            setLoading(false)
        }
    }, [restaurantId])

    const fetchFlashSales = useCallback(async () => {
        try {
            const res = await API.get(`flash-sale/?restaurant=${restaurantId}`)
            const data = res.data
            setFlashSales(Array.isArray(data) ? data : data.results || [])
        } catch (err) {
            console.error("Flash sale yuklash xatosi:", err)
        }
    }, [restaurantId])

    useEffect(() => {
        const loadData = async () => {
            try {
                const [restaurantRes, tableRes, categoriesRes] =
                    await Promise.all([
                        API.get(`restaurants/${restaurantId}/`),
                        API.get(`tables/${tableId}/`),
                        API.get(`restaurants/${restaurantId}/category/`)
                    ])

                setRestaurant(restaurantRes.data)
                setTable(tableRes.data)

                const categoryData = categoriesRes.data
                setCategories(
                    Array.isArray(categoryData)
                        ? categoryData
                        : categoryData.results || []
                )
            } catch (err) {
                console.error("Ma'lumotlarni yuklash xatosi:", err)
            }
        }

        loadData()
        fetchProducts()
        fetchOrderItems()
        fetchFlashSales()
    }, [
        restaurantId,
        tableId,
        fetchProducts,
        fetchOrderItems,
        fetchFlashSales
    ])

    const handleAddToOrder = async (productId) => {
        try {
            setAddingProductId(productId)

            await API.post("add-to-order/", {
                restaurant: Number(restaurantId),
                table: Number(tableId),
                product: productId,
                quantity: 1
            })

            await fetchOrderItems()
        } catch (err) {
            console.error(
                "Buyurtmaga qo'shish xatosi:",
                err.response?.data || err
            )
            alert("Mahsulotni buyurtmaga qo'shib bo'lmadi!")
        } finally {
            setAddingProductId(null)
        }
    }

    const handleRemoveFromOrder = async (productId) => {
        try {
            setRemovingProductId(productId)

            await API.post("remove-to-order/", {
                restaurant: Number(restaurantId),
                table: Number(tableId),
                product: productId,
                quantity: 1
            })

            await fetchOrderItems()
        } catch (err) {
            console.error(
                "Buyurtmani kamaytirish xatosi:",
                err.response?.data || err
            )
            alert("Buyurtmani kamaytirib bo'lmadi!")
        } finally {
            setRemovingProductId(null)
        }
    }

    const handleDeleteSuccess = (deletedId) => {
        setProducts(prev => prev.filter(product => product.id !== deletedId))
    }

    const handleConfirmOrder = async () => {
        if (!orderItems.length) return

        try {
            const response = await API.post(
                `order-confirm/?restaurant=${restaurantId}&table=${tableId}`
            )

            const orderId = response.data?.order?.id

            if (orderId) {
                navigate(`/check/${orderId}`)
            } else {
                alert("Buyurtma yakunlandi, lekin chek ID topilmadi.")
            }
        } catch (err) {
            console.error(
                "Buyurtmani yakunlash xatosi:",
                err.response?.data || err
            )
            alert("Buyurtmani yakunlab bo'lmadi!")
        }
    }

    const handleDebtOrder = () => {
        const orderId = order?.id || getOrderId(orderItems)

        if (!orderId) {
            alert("Faol buyurtma topilmadi!")
            return
        }

        if (window.confirm("Buyurtmani qarzga yozishni tasdiqlaysizmi?")) {
            navigate(`/debt/create/${restaurantId}/${orderId}`)
        }
    }

    const getOrderItem = (productId) =>
        orderItems.find(item =>
            Number(item.product?.id ?? item.product) === Number(productId)
        )

    const getProductName = (item) => {
        if (item.product_name) return item.product_name

        const productId = Number(item.product?.id ?? item.product)
        const product = products.find(p => p.id === productId)

        return product?.name || `Mahsulot #${productId}`
    }

    const filteredProducts = products.filter(product => {
        const matchesCategory =
            selectedCategory === null ||
            Number(product.category?.id ?? product.category) === Number(selectedCategory)

        const query = search.trim().toLowerCase()
        const matchesSearch =
            !query ||
            product.name?.toLowerCase().includes(query) ||
            product.description?.toLowerCase().includes(query) ||
            product.category_name?.toLowerCase().includes(query)

        return matchesCategory && matchesSearch
    })

    // Barcha chegirma summalari backenddan olinadi.
    // Frontend chegirmani qayta hisoblamaydi.
    const totalPrice = Number(
        order?.total_price ??
        orderItems.reduce(
            (sum, item) => sum + Number(
                item.total_price ?? Number(item.price) * Number(item.quantity)
            ),
            0
        )
    )

    const discountAmount = Number(order?.discount_amount || 0)

    const finalPrice = order?.final_price != null
        ? Number(order.final_price)
        : totalPrice

    const flashSaleTitle = order?.flash_sale_title || ""

    const totalQuantity = orderItems.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    )

    const formatPrice = (price) =>
        Number(price || 0).toLocaleString("uz-UZ")

    const getImageUrl = (image) => {
        if (!image) return null
        if (image.startsWith("http://") || image.startsWith("https://")) {
            return image
        }
        return `${MEDIA_BASE_URL}${image.startsWith("/") ? "" : "/"}${image}`
    }

    if (!restaurant || !table) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500" />
                    <p className="text-sm text-slate-400">Ma'lumotlar yuklanmoqda...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-7 lg:px-9">

                {/* Header */}
                <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <Link
                            to={`/restaurant/${restaurantId}/table/`}
                            className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-purple-400"
                        >
                            <ArrowLeft size={16} /> Stollar ro'yxati
                        </Link>

                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                            <span className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-emerald-400">
                                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                                Faol stol
                            </span>
                            <span className="text-slate-600">/</span>
                            <span className="text-purple-400">{restaurant.name}</span>
                        </div>

                        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                            Menyu <span className="text-purple-500">/ {table.name}</span>
                        </h1>

                        <p className="mt-2 text-sm text-slate-400">
                            Kerakli mahsulotni tanlang va buyurtmaga qo'shing.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3">
                            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
                                <Store size={21} />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Restoran</p>
                                <p className="font-bold">{restaurant.name}</p>
                            </div>
                        </div>

                        <Link
                            to={`/restaurant/${restaurantId}/product/create/`}
                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-purple-600 px-5 py-3 font-semibold shadow-lg shadow-purple-900/20 transition hover:bg-purple-500"
                        >
                            <Plus size={19} /> Yangi mahsulot
                        </Link>
                    </div>
                </header>

                {/* Statistics */}
                <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm text-slate-400">Jami mahsulot</span>
                            <Package className="text-purple-400" size={21} />
                        </div>
                        <p className="text-2xl font-black">{products.length}</p>
                        <p className="mt-1 text-xs text-slate-500">Menyudagi mahsulotlar</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm text-slate-400">Kategoriyalar</span>
                            <UtensilsCrossed className="text-blue-400" size={21} />
                        </div>
                        <p className="text-2xl font-black">{categories.length}</p>
                        <p className="mt-1 text-xs text-slate-500">Menyu bo'limlari</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm text-slate-400">Tanlangan soni</span>
                            <ShoppingCart className="text-amber-400" size={21} />
                        </div>
                        <p className="text-2xl font-black">{totalQuantity}</p>
                        <p className="mt-1 text-xs text-slate-500">Buyurtmadagi mahsulotlar</p>
                    </div>

                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm text-slate-400">Yakuniy summa</span>
                            <Receipt className="text-emerald-400" size={21} />
                        </div>
                        <p className="text-xl font-black text-emerald-400">
                            {formatPrice(finalPrice)} <span className="text-xs">so'm</span>
                        </p>
                        <p className="mt-1 text-xs text-slate-500">Chegirma bilan birga</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_390px]">

                    {/* Products */}
                    <section className="min-w-0">
                        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                                <h2 className="text-xl font-bold">Mahsulotlar menyusi</h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {filteredProducts.length} ta mahsulot topildi
                                </p>
                            </div>

                            <div className="relative w-full md:max-w-xs">
                                <Search
                                    size={19}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="Mahsulot qidirish..."
                                    className="w-full rounded-2xl border border-slate-800 bg-slate-900 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-purple-500"
                                />
                            </div>
                        </div>

                        {/* Category filter */}
                        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                                    selectedCategory === null
                                        ? "border-purple-500 bg-purple-600 text-white shadow-lg shadow-purple-900/20"
                                        : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-white"
                                }`}
                            >
                                Barchasi
                            </button>

                            {categories.map(category => (
                                <button
                                    key={category.id}
                                    onClick={() => setSelectedCategory(category.id)}
                                    className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                                        Number(selectedCategory) === Number(category.id)
                                            ? "border-purple-500 bg-purple-600 text-white"
                                            : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-white"
                                    }`}
                                >
                                    {category.name}
                                </button>
                            ))}
                        </div>

                        {loading ? (
                            <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/50">
                                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500" />
                                <p className="text-sm text-slate-400">Mahsulotlar yuklanmoqda...</p>
                            </div>
                        ) : error ? (
                            <div className="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-10 text-center">
                                <AlertCircle className="mx-auto mb-4 text-rose-400" size={36} />
                                <p className="text-slate-300">{error}</p>
                                <button
                                    onClick={fetchProducts}
                                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold hover:bg-purple-500"
                                >
                                    <RefreshCw size={16} /> Qayta yuklash
                                </button>
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="rounded-3xl border border-slate-800 bg-slate-900/50 px-6 py-16 text-center">
                                <Package className="mx-auto mb-4 text-slate-600" size={42} />
                                <h3 className="font-bold text-white">Mahsulot topilmadi</h3>
                                <p className="mt-2 text-sm text-slate-500">
                                    Qidiruvni yoki kategoriyani o'zgartirib ko'ring.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                                {filteredProducts.map(product => {
                                    const item = getOrderItem(product.id)
                                    const imageUrl = getImageUrl(product.image)

                                    return (
                                        <article
                                            key={product.id}
                                            className="group overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 transition duration-300 hover:-translate-y-1 hover:border-purple-500/40 hover:shadow-xl hover:shadow-purple-950/20"
                                        >
                                            <div className="relative h-52 overflow-hidden bg-slate-950">
                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        onError={e => {
                                                            e.currentTarget.style.display = "none"
                                                        }}
                                                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="flex h-full items-center justify-center text-slate-700">
                                                        <UtensilsCrossed size={55} />
                                                    </div>
                                                )}

                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/10" />

                                                <span className="absolute left-4 top-4 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-purple-300 backdrop-blur-md">
                                                    {product.category_name || "Boshqa"}
                                                </span>

                                                <button
                                                    title="Mahsulotni o'chirish"
                                                    onClick={() => setDeleteModalState({
                                                        isOpen: true,
                                                        productId: product.id,
                                                        productName: product.name
                                                    })}
                                                    className="absolute right-4 top-4 rounded-xl border border-white/10 bg-slate-950/80 p-2.5 text-slate-300 backdrop-blur-md transition hover:bg-rose-600 hover:text-white"
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                                <div className="absolute bottom-4 left-4 right-4">
                                                    <p className="text-xs text-slate-300">
                                                        #{product.id} · {product.restaurant_name || restaurant.name}
                                                    </p>
                                                    <h3 className="mt-1 text-xl font-extrabold text-white">
                                                        {product.name}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div className="p-5">
                                                <p className="min-h-[42px] text-sm leading-6 text-slate-400 line-clamp-2">
                                                    {product.description || "Mahsulot tavsifi mavjud emas."}
                                                </p>

                                                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                                                    <div>
                                                        <p className="text-xs text-slate-500">Narxi</p>
                                                        <p className="mt-1 text-lg font-black text-emerald-400">
                                                            {formatPrice(product.price)}
                                                            <span className="ml-1 text-xs font-medium">so'm</span>
                                                        </p>
                                                    </div>

                                                    {item ? (
                                                        <div className="flex items-center gap-3 rounded-xl border border-purple-500/30 bg-slate-950 p-1">
                                                            <button
                                                                disabled={removingProductId === product.id}
                                                                onClick={() => handleRemoveFromOrder(product.id)}
                                                                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-rose-400 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                                                            >
                                                                <Minus size={17} />
                                                            </button>

                                                            <span className="min-w-5 text-center font-bold">
                                                                {item.quantity}
                                                            </span>

                                                            <button
                                                                disabled={addingProductId === product.id}
                                                                onClick={() => handleAddToOrder(product.id)}
                                                                className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white transition hover:bg-purple-500 disabled:opacity-50"
                                                            >
                                                                <Plus size={17} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            disabled={addingProductId === product.id}
                                                            onClick={() => handleAddToOrder(product.id)}
                                                            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:bg-purple-500 disabled:opacity-50"
                                                        >
                                                            <ShoppingCart size={17} />
                                                            {addingProductId === product.id ? "..." : "Qo'shish"}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    )
                                })}
                            </div>
                        )}
                    </section>

                    {/* Order summary & Flash Sales */}
                    <aside className="space-y-6 xl:sticky xl:top-6">

                        {/* Flash Sales */}
                        {flashSales.length > 0 && (
                            <div className="overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-slate-900 to-slate-900 p-5 shadow-xl">
                                <div className="mb-3 flex items-center gap-2.5">
                                    <div className="rounded-xl bg-amber-500/20 p-2 text-amber-400">
                                        <Zap size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-extrabold text-white">Bizning chegirmalar</h3>
                                        <p className="text-xs text-amber-400/80">Tezkor aksiyalar va skidkalar</p>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {flashSales.map(sale => {
                                        const isApplied = flashSaleTitle === sale.title

                                        return (
                                            <div
                                                key={sale.id}
                                                className={`rounded-2xl border p-4 transition ${
                                                    isApplied
                                                        ? "border-emerald-500/40 bg-emerald-500/10"
                                                        : "border-slate-800 bg-slate-950/60"
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="text-sm font-bold text-white">{sale.title}</h4>
                                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-black text-amber-400">
                                                        <Percent size={12} /> {sale.discount_percent}%
                                                    </span>
                                                </div>

                                                <p className="mt-2 text-xs text-slate-400">
                                                    Minimal summa:{" "}
                                                    <span className="font-semibold text-white">
                                                        {formatPrice(sale.min_order_amount)} so'm
                                                    </span>
                                                </p>

                                                {isApplied && (
                                                    <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                                                        <CheckCircle2 size={14} />
                                                        Ushbu chegirma buyurtmaga qo'llandi!
                                                    </p>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Buyurtma savatchasi */}
                        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
                            <div className="border-b border-slate-800 bg-gradient-to-r from-purple-600/15 to-transparent p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-lg font-extrabold">Buyurtma</h2>
                                        <p className="mt-1 text-xs text-slate-400">
                                            {restaurant.name} · {table.name}
                                        </p>
                                    </div>
                                    <div className="relative rounded-2xl bg-purple-500/10 p-3 text-purple-400">
                                        <ShoppingCart size={23} />
                                        {totalQuantity > 0 && (
                                            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-purple-500 px-1 text-[10px] font-black text-white">
                                                {totalQuantity}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="max-h-[350px] min-h-36 space-y-3 overflow-y-auto p-4">
                                {orderItems.length > 0 ? orderItems.map(item => (
                                    <div
                                        key={item.id}
                                        className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h4 className="break-words text-sm font-bold text-white">
                                                    {getProductName(item)}
                                                </h4>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {formatPrice(item.price)} so'm × {item.quantity}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-sm font-bold text-emerald-400">
                                                {formatPrice(
                                                    item.total_price ?? Number(item.price) * Number(item.quantity)
                                                )} so'm
                                            </span>
                                        </div>

                                        <div className="mt-3 flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => handleRemoveFromOrder(
                                                    Number(item.product?.id ?? item.product)
                                                )}
                                                disabled={removingProductId === Number(item.product?.id ?? item.product)}
                                                className="rounded-lg border border-slate-800 p-2 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                                            >
                                                <Minus size={14} />
                                            </button>

                                            <span className="min-w-5 text-center text-sm font-bold">
                                                {item.quantity}
                                            </span>

                                            <button
                                                onClick={() => handleAddToOrder(
                                                    Number(item.product?.id ?? item.product)
                                                )}
                                                disabled={addingProductId === Number(item.product?.id ?? item.product)}
                                                className="rounded-lg border border-slate-800 p-2 text-purple-400 hover:bg-purple-500/10 disabled:opacity-50"
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="flex flex-col items-center justify-center py-10 text-center">
                                        <div className="mb-4 rounded-2xl bg-slate-800/70 p-4 text-slate-500">
                                            <ShoppingCart size={30} />
                                        </div>
                                        <p className="font-semibold text-slate-300">Savat hozircha bo'sh</p>
                                        <p className="mt-2 max-w-52 text-xs leading-5 text-slate-500">
                                            Menyudan mahsulot tanlab, buyurtmaga qo'shing.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2 border-t border-slate-800 bg-slate-950/50 p-5">
                                <div className="flex items-center justify-between text-sm text-slate-400">
                                    <span>Mahsulotlar summasi</span>
                                    <span>{formatPrice(totalPrice)} so'm</span>
                                </div>

                                {discountAmount > 0 && (
                                    <div className="flex flex-col text-sm text-amber-400">
                                        <div className="flex items-center justify-between">
                                            <span>Chegirma:</span>
                                            <span>-{formatPrice(discountAmount)} so'm</span>
                                        </div>
                                        {flashSaleTitle && (
                                            <span className="mt-0.5 text-[11px] font-bold text-amber-400/80">
                                                🎉 {flashSaleTitle}
                                            </span>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-end justify-between gap-2 border-t border-slate-800 pt-2">
                                    <span className="text-sm font-bold text-white">Yakuniy summa</span>
                                    <span className="text-xl font-black text-emerald-400">
                                        {formatPrice(finalPrice)} so'm
                                    </span>
                                </div>

                                <div className="pt-4">
                                    <button
                                        disabled={orderItems.length === 0}
                                        onClick={handleConfirmOrder}
                                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <CheckCircle2 size={18} /> Buyurtmani yakunlash
                                    </button>

                                    <button
                                        disabled={orderItems.length === 0}
                                        onClick={handleDebtOrder}
                                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 py-3.5 text-sm font-bold text-amber-400 transition hover:bg-amber-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <CreditCard size={18} /> Qarzga yozish
                                    </button>
                                </div>

                                <p className="mt-4 text-center text-[11px] leading-5 text-slate-600">
                                    Buyurtmani yakunlashdan oldin mahsulotlar va summani tekshiring.
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>

            <ProductDeleteModal
                isOpen={deleteModalState.isOpen}
                productId={deleteModalState.productId}
                productName={deleteModalState.productName}
                onClose={() => setDeleteModalState({
                    isOpen: false,
                    productId: null,
                    productName: ""
                })}
                onDeleteSuccess={handleDeleteSuccess}
            />
        </div>
    )
}

export default TableProduct
