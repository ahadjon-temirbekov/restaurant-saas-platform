import React, { useState, useEffect } from "react"
import API from "../../api"
import { useNavigate, useParams } from "react-router-dom"

const ProductCreate = () => {
    const { id: restaurantId } = useParams()
    const navigate = useNavigate()

    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(false)
    const [fetchingCategories, setFetchingCategories] = useState(true)

    const [formData, setFormData] = useState({
        restaurant: restaurantId ? Number(restaurantId) : 0,
        category: 0,
        name: "",
        image: null,
        description: "",
        price: ""
    })

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await API.get(`restaurants/${restaurantId}/category/`)
                setCategories(res.data)
                if (res.data.length > 0) {
                    setFormData((prev) => ({ ...prev, category: res.data[0].id }))
                }
            } catch (error) {
                console.error("Kategoriyalarni olishda xatolik:", error)
            } finally {
                setFetchingCategories(false)
            }
        }

        if (restaurantId) {
            fetchCategories()
        }
    }, [restaurantId])

    const handleChange = (e) => {
        const { name, value } = e.target
        setFormData({
            ...formData,
            [name]: name === "category" || name === "restaurant" ? Number(value) : value
        })
    }

    const handleImageChange = (e) => {
        setFormData({
            ...formData,
            image: e.target.files[0]
        })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)

        try {
            const data = new FormData()
            data.append("restaurant", Number(formData.restaurant))
            data.append("category", Number(formData.category))
            data.append("name", formData.name)
            data.append("description", formData.description)
            data.append("price", Number(formData.price))

            if (formData.image) {
                data.append("image", formData.image)
            }

            await API.post(`products/`, data, {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            })

            alert("Mahsulot muvaffaqiyatli yaratildi!")
            navigate(-1)
        } catch (error) {
            console.error("Mahsulot yaratishda xatolik:", error.response?.data || error.message)
            alert("Xatolik yuz berdi. Ma'lumotlarni tekshirib qaytadan urinib ko'ring.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-8 md:px-8">
            <div className="max-w-2xl mx-auto">
                <div className="mb-6">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                        <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
                            Admin Panel
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Yangi Mahsulot <span className="text-purple-500">Qo'shish</span>
                    </h1>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl relative overflow-hidden">
                    <div className="absolute -right-12 -top-12 h-24 w-24 rounded-full bg-purple-600/10 blur-2xl"></div>

                    <form onSubmit={handleSubmit} className="space-y-5 relative">
                        <div>
                            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                                Mahsulot nomi *
                            </label>
                            <input
                                type="text"
                                name="name"
                                required
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Masalan: Lavash"
                                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition-all"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                                Kategoriya *
                            </label>
                            {fetchingCategories ? (
                                <p className="text-xs text-slate-500">Kategoriyalar yuklanmoqda...</p>
                            ) : (
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-sm text-white focus:border-purple-500 focus:outline-none transition-all"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                                Narxi (so'mda) *
                            </label>
                            <input
                                type="number"
                                name="price"
                                required
                                value={formData.price}
                                onChange={handleChange}
                                placeholder="25000"
                                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition-all"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                                Tavsif (Description)
                            </label>
                            <textarea
                                name="description"
                                rows="3"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Tovuq go'shti, sabzavotlar va maxsus sous..."
                                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-sm text-white placeholder-slate-600 focus:border-purple-500 focus:outline-none transition-all resize-none"
                            ></textarea>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                                Mahsulot Rasmi
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="w-full text-sm text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20 cursor-pointer"
                            />
                        </div>

                        <div className="flex gap-3 pt-4 border-t border-slate-800">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="w-1/2 rounded-xl border border-slate-800 bg-slate-950 py-3 text-sm font-semibold text-slate-400 hover:bg-slate-800 hover:text-white transition-all"
                            >
                                Bekor qilish
                            </button>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-1/2 rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/10 hover:bg-purple-500 transition-all disabled:opacity-50"
                            >
                                {loading ? "Saqlanmoqda..." : "Saqlash"}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    )
}

export default ProductCreate