import React, { useEffect, useState } from "react"
import API from "../../api"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Save, Loader2, Tags } from "lucide-react"

const CategoryUpdate = () => {
    const { id } = useParams()
    const navigate = useNavigate()

    const [name, setName] = useState("")
    const [restaurantId, setRestaurantId] = useState(null)

    const [pageLoading, setPageLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    useEffect(() => {
        const fetchCategoryDetail = async () => {
            try {
                setPageLoading(true)
                setError("")

                const response = await API.get(`categories/${id}/`)
                const data = response.data

                setName(data.name || "")
                setRestaurantId(data.restaurant || null)
            } catch (err) {
                console.error("Category detail fetch error:", err)
                setError("Category ma'lumotlarini yuklashda xatolik yuz berdi.")
            } finally {
                setPageLoading(false)
            }
        }

        if (id) {
            fetchCategoryDetail()
        }
    }, [id])

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!name.trim()) {
            setError("Category nomini kiriting.")
            return
        }

        try {
            setSaving(true)
            setError("")

            await API.patch(`categories/${id}/`, {
                name: name.trim()
            })

            navigate("/categories")
        } catch (err) {
            console.error("Update error:", err)
            setError("Categoryni yangilashda xatolik yuz berdi.")
        } finally {
            setSaving(false)
        }
    }

    if (pageLoading) {
        return (
            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                    <p className="text-slate-400 text-sm">Category ma'lumotlari yuklanmoqda...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-950 p-4 md:p-6 text-white">
            <div className="mx-auto max-w-2xl">
                <div className="mb-6 flex items-center gap-4">
                    <Link
                        to="/categories"
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-purple-500 hover:text-purple-400"
                    >
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Edit Category</h1>
                        <p className="mt-1 text-sm text-slate-400">Category #{id} ma'lumotlarini tahrirlash</p>
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl md:p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">Category Name</label>
                            <div className="relative">
                                <Tags className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Masalan: Ichimliklar"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-12 pr-4 py-3.5 text-white outline-none transition focus:border-purple-500"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                                {error}
                            </div>
                        )}

                        <div className="flex items-center gap-3">
                            <Link
                                to="/categories"
                                className="flex-1 py-3.5 text-center rounded-xl border border-slate-800 bg-slate-800/50 text-slate-300 font-medium hover:bg-slate-800 transition-colors"
                            >
                                Bekor qilish
                            </Link>

                            <button
                                type="submit"
                                disabled={saving}
                                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3.5 font-semibold text-white transition hover:bg-purple-500 disabled:opacity-60"
                            >
                                {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                                Saqlash
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default CategoryUpdate