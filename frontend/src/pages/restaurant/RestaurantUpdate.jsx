import React, { useState, useEffect } from "react"
import API from "../../api" // Markaziy API import qilindi
import { useNavigate, useParams } from "react-router-dom"

const RestaurantUpdate = () => {
    const { id } = useParams()
    const navigate = useNavigate()

    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [address, setAddress] = useState("")

    useEffect(() => {
        const getRestaurant = async () => {
            try {
                const res = await API.get(`restaurants/${id}/`)
                setName(res.data.name)
                setPhone(res.data.phone)
                setAddress(res.data.address)
            } catch (error) {
                console.log(error)
            }
        }

        getRestaurant()
    }, [id])

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            await API.patch(`restaurants/${id}/`, {
                name,
                phone,
                address,
            })

            console.log("Restaurant yangilandi!")
            navigate("/restaurant/list")
        } catch (error) {
            console.log(error)
            console.log("Yangilashda xatolik!")
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white px-4 py-10 md:px-8">
            <div className="max-w-2xl mx-auto">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm mb-4">
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                        Restaurant Platform
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight">
                        Update <span className="text-purple-500">Restaurant</span>
                    </h1>
                    <p className="text-slate-400 mt-3">
                        Restaurant ma'lumotlarini yangilang
                    </p>
                </div>

                <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
                    <div className="absolute -top-24 -right-24 w-56 h-56 bg-purple-600/10 rounded-full blur-3xl"></div>
                    <div className="relative">
                        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-3xl shadow-lg shadow-purple-500/20 mb-7">
                            ✏️
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold text-slate-300 mb-2">
                                    Restaurant name
                                </label>
                                <input
                                    type="text"
                                    placeholder="Restaurant name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-4 py-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 outline-none transition-all duration-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-300 mb-2">
                                    Phone
                                </label>
                                <input
                                    type="text"
                                    placeholder="Restaurant phone"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full px-4 py-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 outline-none transition-all duration-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-300 mb-2">
                                    Address
                                </label>
                                <input
                                    type="text"
                                    placeholder="Restaurant address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="w-full px-4 py-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 outline-none transition-all duration-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                                />
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 pt-3">
                                <button
                                    type="submit"
                                    className="flex-1 px-5 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/25"
                                >
                                    ✏️ Update Restaurant
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate("/restaurant/list")}
                                    className="px-5 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-semibold transition-all duration-300"
                                >
                                    ← Back
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default RestaurantUpdate