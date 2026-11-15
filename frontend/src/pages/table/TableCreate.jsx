import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../api"; //[cite: 1]

const TableCreate = () => {
    const { id } = useParams(); //[cite: 1]
    const navigate = useNavigate(); //[cite: 1]

    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            await API.post("tables/", {
                name: name.trim(),
                restaurant: Number(id),
            });

            navigate(`/restaurant/${id}/table`);
        } catch (error) {
            console.error(error.response?.data);
            alert("Stol yaratishda xatolik yuz berdi!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10 text-white">
            <div className="w-full max-w-lg">
                <div className="mb-6">
                    <button
                        onClick={() => navigate(`/restaurant/${id}/table`)}
                        className="mb-5 text-sm font-medium text-slate-400 transition hover:text-purple-400"
                    >
                        ← Back to Tables
                    </button>
                    <h1 className="text-3xl font-black tracking-tight">
                        Create <span className="text-purple-500">Table</span>
                    </h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Add a new table to your restaurant 🍽️
                    </p>
                </div>

                <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
                    <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-purple-600/20 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-purple-600/10 blur-3xl" />

                    <form onSubmit={handleSubmit} className="relative space-y-6">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                Table name
                            </label>
                            <input
                                type="text"
                                placeholder="Example: Table 1"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                disabled={loading}
                                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3.5 text-white placeholder-slate-600 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
                            />
                        </div>

                        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => navigate(`/restaurant/${id}/table`)}
                                className="w-full rounded-2xl border border-slate-800 bg-slate-950 px-5 py-3.5 font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-2xl bg-purple-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-500 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {loading ? "Creating..." : "+ Create Table"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default TableCreate;