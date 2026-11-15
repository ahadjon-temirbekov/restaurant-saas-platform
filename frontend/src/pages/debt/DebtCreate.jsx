import React, { useEffect, useState } from "react"
import API from "../../api"
import { useNavigate, useParams } from "react-router-dom"
import {
    ArrowLeft,
    CreditCard,
    User,
    Phone,
    Fingerprint,
    CalendarDays,
    FileText,
    Loader2,
    AlertCircle,
    CheckCircle2,
    Store,
    ShoppingBag,
    ImagePlus,
    X,
    Tag,
    Wallet
} from "lucide-react"

const DebtCreate = () => {
    const { restaurantId, orderId } = useParams()
    const navigate = useNavigate()

    const [order, setOrder] = useState(null)
    const [loadingOrder, setLoadingOrder] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")

    const [photo, setPhoto] = useState(null)
    const [photoPreview, setPhotoPreview] = useState("")

    const [formData, setFormData] = useState({
        full_name: "",
        phone: "",
        jshshir: "",
        amount: "",
        paid_amount: 0,
        description: "",
        due_date: "",
        status: false,
        restaurant: restaurantId || "",
        order: orderId || ""
    })

    useEffect(() => {
        if (!orderId) {
            setError("Order ID topilmadi.")
            setLoadingOrder(false)
            return
        }

        const fetchOrder = async () => {
            try {
                setLoadingOrder(true)
                setError("")

                const response = await API.get(`order/${orderId}/`)
                const orderData = response.data

                setOrder(orderData)

                // Flash Sale bo'lsa final_price, bo'lmasa total_price
                const finalAmount = orderData.final_price ?? orderData.total_price ?? 0

                setFormData(prev => ({
                    ...prev,
                    amount: finalAmount,
                    restaurant: restaurantId || orderData.restaurant,
                    order: orderId
                }))
            } catch (err) {
                console.error(err)

                if (err.response?.data?.detail) {
                    setError(err.response.data.detail)
                } else {
                    setError("Order ma'lumotlarini olishda xatolik yuz berdi.")
                }
            } finally {
                setLoadingOrder(false)
            }
        }

        fetchOrder()
    }, [orderId, restaurantId])

    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (!file.type.startsWith("image/")) {
            setError("Faqat rasm faylini tanlang.")
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Rasm hajmi 5 MB dan oshmasligi kerak.")
            return
        }

        setError("")

        if (photoPreview) {
            URL.revokeObjectURL(photoPreview)
        }

        setPhoto(file)
        setPhotoPreview(URL.createObjectURL(file))
    }

    const removePhoto = () => {
        setPhoto(null)

        if (photoPreview) {
            URL.revokeObjectURL(photoPreview)
        }

        setPhotoPreview("")

        const fileInput = document.getElementById("debt-photo")
        if (fileInput) fileInput.value = ""
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        setSuccess("")

        if (!formData.full_name.trim()) {
            setError("F.I.Sh. ni kiriting.")
            return
        }

        if (!formData.phone.trim()) {
            setError("Telefon raqamini kiriting.")
            return
        }

        if (!formData.amount || Number(formData.amount) <= 0) {
            setError("Qarz summasini kiriting.")
            return
        }

        if (Number(formData.paid_amount) < 0) {
            setError("To'langan summa manfiy bo'lishi mumkin emas.")
            return
        }

        if (Number(formData.paid_amount) > Number(formData.amount)) {
            setError("To'langan summa qarz summasidan katta bo'lishi mumkin emas.")
            return
        }

        if (!formData.due_date) {
            setError("Qaytarish vaqtini tanlang.")
            return
        }

        try {
            setSubmitting(true)

            const data = new FormData()

            data.append("full_name", formData.full_name.trim())
            data.append("phone", formData.phone.trim())
            data.append("jshshir", formData.jshshir.trim())
            data.append("amount", Number(formData.amount))
            data.append("paid_amount", Number(formData.paid_amount) || 0)
            data.append("description", formData.description.trim())
            data.append("due_date", formData.due_date)
            data.append("status", false)
            data.append("restaurant", Number(formData.restaurant))
            data.append("order", Number(formData.order))

            if (photo) {
                data.append("photo", photo)
            }

            await API.post("debt/", data)

            setSuccess("Qarz muvaffaqiyatli qo'shildi.")

            setTimeout(() => {
                navigate(`/restaurant/${restaurantId}/table`)
            }, 1000)

        } catch (err) {
            console.error(err)

            if (err.response?.data) {
                const backendError = err.response.data

                setError(
                    typeof backendError === "string"
                        ? backendError
                        : JSON.stringify(backendError)
                )
            } else {
                setError("Server bilan bog'lanishda xatolik yuz berdi.")
            }
        } finally {
            setSubmitting(false)
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat("uz-UZ").format(Number(price || 0))
    }

    if (loadingOrder) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center">
                <div className="flex items-center gap-3 text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                    <span>Order ma'lumotlari yuklanmoqda...</span>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white p-4 md:p-6">
            <div className="max-w-5xl mx-auto">

                {/* HEADER */}
                <div className="flex items-center justify-between gap-4 mb-8">
                    <div>
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-3"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Orqaga
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                                <CreditCard className="w-6 h-6 text-purple-400" />
                            </div>

                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold">
                                    Yangi qarz
                                </h1>
                                <p className="text-slate-400 mt-1">
                                    Order uchun yangi qarz qo'shish
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ERROR */}
                {error && (
                    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-red-300">
                        <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* SUCCESS */}
                {success && (
                    <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-emerald-300">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>{success}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* ORDER INFORMATION */}
                    <div className="lg:col-span-1">
                        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-xl">

                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                    <ShoppingBag className="w-5 h-5 text-purple-400" />
                                </div>

                                <div>
                                    <h2 className="font-semibold">Order ma'lumotlari</h2>
                                    <p className="text-xs text-slate-500">
                                        #{order?.id}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">

                                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                                        <Store className="w-4 h-4" />
                                        Restaurant
                                    </div>
                                    <p className="font-medium">
                                        {order?.restaurant_name || "—"}
                                    </p>
                                </div>

                                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                                    <div className="text-slate-400 text-sm mb-1">
                                        Stol
                                    </div>
                                    <p className="font-medium">
                                        {order?.table_name || "—"}
                                    </p>
                                </div>

                                {/* ORIGINAL PRICE */}
                                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                                    <div className="text-slate-400 text-sm mb-1">
                                        Asl order summasi
                                    </div>

                                    <p className={`text-lg font-semibold ${
                                        order?.discount_amount > 0
                                            ? "text-slate-500 line-through"
                                            : "text-white"
                                    }`}>
                                        {formatPrice(order?.total_price)} so'm
                                    </p>
                                </div>

                                {/* FLASH SALE DISCOUNT */}
                                {Number(order?.discount_amount || 0) > 0 && (
                                    <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4">
                                        <div className="flex items-center gap-2 text-emerald-400 text-sm mb-2">
                                            <Tag className="w-4 h-4" />
                                            {order?.flash_sale_title || "Flash Sale chegirmasi"}
                                        </div>

                                        <p className="text-lg font-bold text-emerald-400">
                                            -{formatPrice(order?.discount_amount)} so'm
                                        </p>
                                    </div>
                                )}

                                {/* FINAL PRICE */}
                                <div className="rounded-2xl bg-purple-500/10 border border-purple-500/20 p-4">
                                    <div className="flex items-center gap-2 text-slate-300 text-sm mb-2">
                                        <Wallet className="w-4 h-4 text-purple-400" />
                                        Yakuniy summa
                                    </div>

                                    <p className="text-2xl font-bold text-purple-400">
                                        {formatPrice(order?.final_price ?? order?.total_price)} so'm
                                    </p>
                                </div>

                            </div>
                        </div>
                    </div>

                    {/* DEBT FORM */}
                    <div className="lg:col-span-2">
                        <form
                            onSubmit={handleSubmit}
                            className="rounded-3xl border border-slate-800 bg-slate-900 p-5 md:p-7 shadow-xl"
                        >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                {/* FULL NAME */}
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <User className="w-4 h-4 text-purple-400" />
                                        F.I.Sh.
                                    </label>

                                    <input
                                        type="text"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleChange}
                                        placeholder="Masalan: Ali Valiyev"
                                        className="w-full rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 text-white outline-none transition focus:border-purple-500"
                                    />
                                </div>

                                {/* PHONE */}
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <Phone className="w-4 h-4 text-purple-400" />
                                        Telefon
                                    </label>

                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="+998 90 123 45 67"
                                        className="w-full rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 text-white outline-none transition focus:border-purple-500"
                                    />
                                </div>

                                {/* JSHSHIR */}
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <Fingerprint className="w-4 h-4 text-purple-400" />
                                        JSHSHIR
                                    </label>

                                    <input
                                        type="text"
                                        name="jshshir"
                                        value={formData.jshshir}
                                        onChange={handleChange}
                                        maxLength={14}
                                        placeholder="14 xonali JSHSHIR"
                                        className="w-full rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 text-white outline-none transition focus:border-purple-500"
                                    />
                                </div>

                                {/* DEBT AMOUNT */}
                                <div>
                                    <label className="flex items-center justify-between text-sm font-medium text-slate-300 mb-2">
                                        <span>Qarz summasi</span>
                                        {Number(order?.discount_amount || 0) > 0 && (
                                            <span className="text-xs text-emerald-400">
                                                Chegirma hisoblangan
                                            </span>
                                        )}
                                    </label>

                                    <div className="relative">
                                        <input
                                            type="number"
                                            name="amount"
                                            value={formData.amount}
                                            onChange={handleChange}
                                            min="0"
                                            className="w-full rounded-2xl bg-slate-950 border border-purple-500/40 px-4 py-3 pr-16 text-white outline-none transition focus:border-purple-500"
                                        />

                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                                            so'm
                                        </span>
                                    </div>
                                </div>

                                {/* PAID AMOUNT */}
                                <div>
                                    <label className="text-sm font-medium text-slate-300 mb-2 block">
                                        To'langan summa
                                    </label>

                                    <div className="relative">
                                        <input
                                            type="number"
                                            name="paid_amount"
                                            value={formData.paid_amount}
                                            onChange={handleChange}
                                            min="0"
                                            className="w-full rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 pr-16 text-white outline-none transition focus:border-purple-500"
                                        />

                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                                            so'm
                                        </span>
                                    </div>
                                </div>

                                {/* DUE DATE */}
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <CalendarDays className="w-4 h-4 text-purple-400" />
                                        Qaytarish vaqti
                                    </label>

                                    <input
                                        type="datetime-local"
                                        name="due_date"
                                        value={formData.due_date}
                                        onChange={handleChange}
                                        className="w-full rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 text-white outline-none transition focus:border-purple-500 [color-scheme:dark]"
                                    />
                                </div>

                                {/* PHOTO */}
                                <div className="md:col-span-2">
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <ImagePlus className="w-4 h-4 text-purple-400" />
                                        Rasm
                                    </label>

                                    {!photoPreview ? (
                                        <label
                                            htmlFor="debt-photo"
                                            className="group flex flex-col items-center justify-center w-full min-h-44 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950 cursor-pointer transition hover:border-purple-500/60"
                                        >
                                            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-3">
                                                <ImagePlus className="w-6 h-6 text-purple-400" />
                                            </div>

                                            <p className="text-sm font-medium text-slate-300">
                                                Rasm tanlang
                                            </p>

                                            <input
                                                id="debt-photo"
                                                type="file"
                                                accept="image/*"
                                                onChange={handlePhotoChange}
                                                className="hidden"
                                            />
                                        </label>
                                    ) : (
                                        <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                                            <img
                                                src={photoPreview}
                                                alt="Qarz rasmi"
                                                className="w-full max-h-72 object-contain"
                                            />

                                            <button
                                                type="button"
                                                onClick={removePhoto}
                                                className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-red-500 text-white flex items-center justify-center"
                                            >
                                                <X className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* DESCRIPTION */}
                                <div className="md:col-span-2">
                                    <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
                                        <FileText className="w-4 h-4 text-purple-400" />
                                        Izoh
                                    </label>

                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows="4"
                                        placeholder="Qarz haqida qo'shimcha ma'lumot..."
                                        className="w-full resize-none rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 text-white outline-none transition focus:border-purple-500"
                                    />
                                </div>

                            </div>

                            {/* BUTTONS */}
                            <div className="flex flex-col sm:flex-row gap-3 mt-7">
                                <button
                                    type="button"
                                    onClick={() => navigate(-1)}
                                    disabled={submitting}
                                    className="flex-1 rounded-2xl border border-slate-700 bg-slate-800 px-5 py-3.5 font-medium text-slate-300 transition hover:bg-slate-700"
                                >
                                    Bekor qilish
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting || loadingOrder}
                                    className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-purple-600 px-5 py-3.5 font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting
                                        ? <Loader2 className="w-5 h-5 animate-spin" />
                                        : <CreditCard className="w-5 h-5" />
                                    }

                                    Qarz qo'shish
                                </button>
                            </div>

                        </form>
                    </div>

                </div>
            </div>
        </div>
    )
}

export default DebtCreate
