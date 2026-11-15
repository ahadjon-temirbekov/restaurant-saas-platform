import React, { useEffect, useState } from "react"
import API from "../../api"
import { useParams, useNavigate, Link } from "react-router-dom"

const ProductUpdate = () => {
    const { restaurantId, productId } = useParams()
    const navigate = useNavigate()

    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [imagePreview, setImagePreview] = useState(null)

    const [formData, setFormData] = useState({
        name: "",
        price: "",
        description: "",
        category: "",
        image: null
    })

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true)

                const [categoriesRes, productRes] = await Promise.all([
                    API.get(`restaurants/${restaurantId}/category/`),
                    API.get(`products/${productId}/`)
                ])

                setCategories(categoriesRes.data)

                const product = productRes.data
                setFormData({
                    name: product.name || "",
                    price: product.price || "",
                    description: product.description || "",
                    category: product.category || "",
                    image: null
                })

                if (product.image) {
                    setImagePreview(product.image)
                }
            } catch (error) {
                console.error("Ma'lumotlarni yuklashda xatolik:", error)
                alert("Mahsulot ma'lumotlarini yuklashda xatolik yuz berdi!")
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [restaurantId, productId])

    const handleChange = (e) => {
        const { name, value } = e.target
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }))
    }

    const handleImageChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            setFormData((prev) => ({
                ...prev,
                image: file
            }))
            setImagePreview(URL.createObjectURL(file))
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            setSubmitting(true)

            const data = new FormData()
            data.append("name", formData.name)
            data.append("price", formData.price)
            data.append("description", formData.description)
            data.append("category", formData.category)
            data.append("restaurant", restaurantId)

            if (formData.image instanceof File) {
                data.append("image", formData.image)
            }

            await API.patch(`products/${productId}/`, data, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            })

            navigate(`/restaurant/${restaurantId}/table`)
        } catch (error) {
            console.error("Yangilashda xatolik:", error.response?.data || error.message)
            alert("Mahsulotni yangilashda xatolik yuz berdi!")
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-slate-800 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400 text-sm">Mahsulot ma'lumotlari yuklanmoqda...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-8 md:px-8">
            <div className="max-w-2xl mx-auto">
                <div className="mb-6">
                    <Link
                        to={`/restaurant/${restaurantId}/table`}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-400 hover:border-purple-500/30 hover:bg-slate-800 hover:text-white transition"
                    >
                        ← Orqaga qaytish
                    </Link>
                </div>

                <div className="mb-8">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                        <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
                            Product Edit
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">
                        Mahsulotni tahrirlash <span className="text-purple-500">#{productId}</span>
                    </h1>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-slate-800 bg-slate-900 p-6 md:p-8 shadow-xl relative overflow-hidden"
                >
                    <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-purple-600/10 blur-3xl"></div>

                    <div className="space-y-6 relative z-10">
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                Mahsulot nomi *
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                placeholder="Masalan: Lavash Pepperoni"
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                    Narxi (so'm) *
                                </label>
                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleChange}
                                    required
                                    placeholder="35000"
                                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                    Kategoriya *
                                </label>
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white focus:border-purple-500 focus:outline-none transition"
                                >
                                    <option value="" disabled>Kategoriyani tanlang</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id} className="bg-slate-900">
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                Tavsifi
                            </label>
                            <textarea
                                name="description"
                                rows="3"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Mahsulot tarkibi va ma'lumotlari..."
                                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition resize-none"
                            ></textarea>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                Mahsulot rasmi
                            </label>

                            <div className="flex items-center gap-4">
                                {imagePreview && (
                                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                )}

                                <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-slate-800 bg-slate-950 p-4 text-center hover:border-purple-500/50 transition">
                                    <span className="text-xs text-slate-400">
                                        {formData.image ? formData.image.name : "Yangi rasm tanlash uchun bosing"}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-xl bg-purple-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 hover:bg-purple-500 active:scale-[0.99] transition disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {submitting ? (
                                    <>
                                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                        <span>Saqlanmoqda...</span>
                                    </>
                                ) : (
                                    "O'zgarishlarni saqlash"
                                )}
                            </button>
                        </div>

                    </div>
                </form>
            </div>
        </div>
    )
}

export default ProductUpdate