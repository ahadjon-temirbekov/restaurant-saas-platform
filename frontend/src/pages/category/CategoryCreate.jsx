import React, { useState } from "react"
import API from "../../api"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus, Loader2 } from "lucide-react"

const CategoryCreate = () => {
    const { restaurantId } = useParams()
    const navigate = useNavigate()

    const [name, setName] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!name.trim()) {
            setError("Category nomini kiriting.")
            return
        }

        try {
            setLoading(true)
            setError("")

            await API.post("categories/", {
                name: name.trim(),
                restaurant: Number(restaurantId),
            })

            navigate("/categories")
        } catch (error) {
            console.error(error)
            setError("Category yaratishda xatolik yuz berdi.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 p-4 md:p-6">
            <div className="mx-auto max-w-2xl">
                <div className="mb-6 flex items-center gap-4">
                    <Link
                        to={`/restaurant/${restaurantId}/category`}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-purple-500 hover:text-purple-400"
                    >
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Create Category</h1>
                        <p className="mt-1 text-sm text-slate-400">Restaurant #{restaurantId} uchun yangi category</p>
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl md:p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">Category name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Masalan: Osh"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-purple-500"
                            />
                        </div>

                        {error && (
                            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3.5 font-semibold text-white transition hover:bg-purple-500 disabled:opacity-60"
                        >
                            {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
                            Create Category
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default CategoryCreate