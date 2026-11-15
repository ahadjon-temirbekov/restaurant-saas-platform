import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../api"; //[cite: 5]

const TableUpdate = () => {
    const { id } = useParams(); //[cite: 5]
    const navigate = useNavigate(); //[cite: 5]

    const [name, setName] = useState("");
    const [restaurant, setRestaurant] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const getTable = async () => {
            try {
                const res = await API.get(`tables/${id}/`); //[cite: 5]
                setName(res.data.name);
                setRestaurant(res.data.restaurant);
            } catch (error) {
                console.error(error.response?.data);
            } finally {
                setLoading(false);
            }
        };

        getTable();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            await API.put(`tables/${id}/`, { //[cite: 5]
                name: name.trim(),
                restaurant: restaurant,
            });

            navigate(-1);
        } catch (error) {
            console.error(error.response?.data);
            alert("Yangilashda xatolik yuz berdi!");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-purple-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10 text-white">
            <div className="w-full max-w-lg">
                <div className="mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-purple-400"
                    >
                        <span>←</span> Back to Tables
                    </button>
                    <h1 className="text-3xl font-black tracking-tight">
                        Update <span className="text-purple-500">Table</span>
                    </h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Update table information and status 🪑
                    </p>
                </div>

                <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
                    <div className="absolute -right-20 -top-20 h-44 w-44 rounded-full bg-purple-600/20 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 h-44 w-44 rounded-full bg-purple-600/10 blur-3xl" />

                    <form onSubmit={handleSubmit} className="relative space-y-6">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                Table name
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Example: Table 1"
                                required
                                disabled={submitting}
                                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-white placeholder-slate-600 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
                            />
                        </div>

                        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => navigate(-1)}
                                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-5 py-3.5 font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-2xl bg-purple-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-500 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {submitting ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default TableUpdate;