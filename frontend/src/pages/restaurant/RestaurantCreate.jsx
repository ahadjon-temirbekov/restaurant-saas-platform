import React, { useState } from "react"
import API from "../../api" // Markaziy API import qilindi
import { useNavigate } from "react-router-dom"
import { Loader2 } from "lucide-react"

const RestaurantCreate = () => {
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [address, setAddress] = useState("")
    const [loading, setLoading] = useState(false)

    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!name.trim() || !phone.trim() || !address.trim()) {
            alert("Barcha maydonlarni to'ldiring!")
            return
        }

        // Tizimga kirgan foydalanuvchi ID sini localStorage'dan olish (agar saqlangan bo'lsa),
        // bo'lmasa sukut bo'yicha 1 ni yuborish
        const userId = localStorage.getItem("user_id") ? Number(localStorage.getItem("user_id")) : 1

        try {
            setLoading(true)
            await API.post("restaurants/", {
                name: name.trim(),
                phone: phone.trim(),
                address: address.trim(),
                user: userId, // Backend talab qilgan user maydoni qo'shildi
            })

            console.log("Restaurant yaratildi!")
            navigate("/restaurant/list")
        } catch (error) {
            console.error("To'liq xatolik:", error.response);
            const errorData = error.response?.data;
            if (errorData) {
                alert("Xatolik: " + JSON.stringify(errorData));
            } else {
                alert("Xatolik yuz berdi!");
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-10 md:px-8">
            <div className="max-w-3xl mx-auto">
                <div className="mb-8">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm mb-4">
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                        Restaurant Platform
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight">
                        Create <span className="text-purple-500">Restaurant</span>
                    </h1>
                    <p className="text-slate-400 mt-3 text-lg">
                        Yangi restoran ma'lumotlarini kiriting 🍽️
                    </p>
                </div>

                <div className="group relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 transition-all duration-300 hover:border-purple-500/40 hover:shadow-2xl hover:shadow-purple-500/10">
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-600/10 rounded-full blur-3xl group-hover:bg-purple-600/20 transition-all"></div>
                    <form onSubmit={handleSubmit} className="relative space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-2">
                                Restaurant Name
                            </label>
                            <input
                                type="text"
                                placeholder="Masalan: Evos"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={loading}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3.5 text-white placeholder:text-slate-600 outline-none transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-2">
                                Phone
                            </label>
                            <input
                                type="text"
                                placeholder="+998 90 123 45 67"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                disabled={loading}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3.5 text-white placeholder:text-slate-600 outline-none transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-2">
                                Address
                            </label>
                            <input
                                type="text"
                                placeholder="Toshkent, Chilonzor"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                disabled={loading}
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3.5 text-white placeholder:text-slate-600 outline-none transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/20 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={20} className="animate-spin" />
                                    Yaratilmoqda...
                                </>
                            ) : (
                                "🍽️ Create Restaurant"
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default RestaurantCreate