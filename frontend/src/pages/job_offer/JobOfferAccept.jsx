import { useState } from "react";
import { useParams } from "react-router-dom";
import API from "../../api.js";

export default function JobOfferAccept() {
  const { id } = useParams();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    year_of_birth: "",
    phone: "",
    email: "",
    card_number: "",
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await API.post(
        `job-offers/${id}/accept/`,
        form
      );

      setMessage(
        response.data.message || "Taklif muvaffaqiyatli qabul qilindi!"
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Xatolik yuz berdi. Qaytadan urinib ko‘ring."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-purple-500";

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-8">
        <h1 className="mb-2 text-2xl font-bold">
          Ish taklifini qabul qilish
        </h1>

        <p className="mb-8 text-sm text-slate-400">
          Quyidagi ma’lumotlarni to‘ldiring.
        </p>

        {message ? (
          <div className="rounded-xl border border-green-700 bg-green-950 p-4 text-green-300">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {[
              ["first_name", "Ism", "text"],
              ["last_name", "Familiya", "text"],
              ["year_of_birth", "Tug‘ilgan sana", "date"],
              ["phone", "Telefon raqam", "tel"],
              ["email", "Email", "email"],
              ["card_number", "Karta raqami", "text"],
            ].map(([name, label, type]) => (
              <div key={name}>
                <label className="mb-2 block text-sm text-slate-300">
                  {label}
                </label>
                <input
                  className={inputClass}
                  type={type}
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  required
                />
              </div>
            ))}

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                O‘zingiz haqingizda
              </label>
              <textarea
                className={inputClass}
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-950 p-3 text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-purple-600 px-5 py-3 font-semibold transition hover:bg-purple-500 disabled:opacity-50"
            >
              {loading ? "Yuborilmoqda..." : "Taklifni qabul qilish"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}