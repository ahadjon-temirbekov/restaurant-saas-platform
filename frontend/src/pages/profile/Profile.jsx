
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  LockKeyhole,
  Save,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
} from "lucide-react";
import API from "../../api";

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
  });
  const [password, setPassword] = useState({
    current_password: "",
    new_password: "",
    re_new_password: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20";

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50";

  const getErrorMessage = (err) => {
    const data = err.response?.data;

    if (!data) {
      return "Server bilan bog‘lanib bo‘lmadi. Internet va backendni tekshiring.";
    }

    if (typeof data.detail === "string") return data.detail;

    if (typeof data === "string") return data;

    return Object.entries(data)
      .map(([key, value]) => {
        const text = Array.isArray(value) ? value.join(", ") : String(value);
        return `${key}: ${text}`;
      })
      .join("\n");
  };

  const loadProfile = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("auth/users/me/");
      const data = response.data;

      setUser(data);
      setForm({
        username: data.username || "",
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        email: data.email || "",
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handlePasswordChange = (e) => {
    setPassword((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await API.patch("auth/users/me/", form);

      setUser((prev) => ({ ...prev, ...response.data }));
      setForm((prev) => ({ ...prev, ...response.data }));
      setMessage("Profil muvaffaqiyatli yangilandi.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (password.new_password !== password.re_new_password) {
      setError("Yangi parollar bir-biriga mos kelmayapti.");
      return;
    }

    if (password.new_password.length < 8) {
      setError("Yangi parol kamida 8 ta belgidan iborat bo‘lsin.");
      return;
    }

    setChangingPassword(true);

    try {
      await API.post("auth/users/set_password/", password);

      setPassword({
        current_password: "",
        new_password: "",
        re_new_password: "",
      });

      setMessage(
        "Parol muvaffaqiyatli almashtirildi. Agar tizim qayta kirishni talab qilsa, qayta login qiling."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  };

  const deleteAccount = async () => {
    const confirmed = window.confirm(
      "Akkauntingizni butunlay o‘chirishni xohlaysizmi? Bu amalni ortga qaytarib bo‘lmasligi mumkin."
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("");
    setError("");

    try {
      await API.delete("auth/users/me/");

      // Loyihangdagi token nomlari boshqacha bo‘lsa,
      // shu joyni api.js konfiguratsiyangga moslashtir.
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");

      sessionStorage.clear();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center bg-slate-950 text-slate-300">
        <RefreshCw className="mr-3 animate-spin" />
        Profil yuklanmoqda...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 text-white">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-3 text-xl font-bold">Profilni yuklab bo‘lmadi</h2>
          <p className="mb-5 whitespace-pre-line text-sm text-red-400">
            {error}
          </p>
          <button onClick={loadProfile} className={buttonClass}>
            <RefreshCw size={18} /> Qayta urinish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-purple-400">
              ACCOUNT SETTINGS
            </p>
            <h1 className="text-3xl font-bold sm:text-4xl">Mening profilim</h1>
            <p className="mt-2 text-slate-400">
              Shaxsiy ma’lumotlar va akkaunt sozlamalari
            </p>
          </div>

          <button
            onClick={loadProfile}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-700 px-4 py-3 text-slate-300 transition hover:border-purple-500 hover:text-white"
          >
            <RefreshCw size={17} /> Yangilash
          </button>
        </div>

        <div className="mb-6 grid gap-5 md:grid-cols-[280px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-purple-600/20 text-purple-300">
                <UserRound size={32} />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold">
                  {[user.first_name, user.last_name].filter(Boolean).join(" ") ||
                    user.username}
                </h2>
                <p className="truncate text-sm text-slate-400">
                  {user.email || "Email ko‘rsatilmagan"}
                </p>
              </div>
            </div>

            <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <ShieldCheck size={18} className="text-purple-400" />
                Akkaunt ma’lumotlari
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Foydalanuvchi ID: {user.id}
              </p>
            </div>

            <nav className="space-y-2">
              <button
                onClick={() => {
                  setActiveTab("profile");
                  setMessage("");
                  setError("");
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                  activeTab === "profile"
                    ? "bg-purple-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <UserRound size={18} /> Profil ma’lumotlari
              </button>

              <button
                onClick={() => {
                  setActiveTab("password");
                  setMessage("");
                  setError("");
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                  activeTab === "password"
                    ? "bg-purple-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <LockKeyhole size={18} /> Parolni almashtirish
              </button>
            </nav>
          </aside>

          <main className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-8">
            {message && (
              <div className="mb-5 rounded-xl border border-green-800 bg-green-950/50 p-4 text-sm text-green-300">
                {message}
              </div>
            )}

            {error && (
              <div className="mb-5 whitespace-pre-line rounded-xl border border-red-800 bg-red-950/50 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {activeTab === "profile" && (
              <>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold">Profil ma’lumotlari</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Kerakli ma’lumotlarni o‘zgartirib, saqlashingiz mumkin.
                  </p>
                </div>

                <form onSubmit={saveProfile} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">
                        Ism
                      </label>
                      <input
                        className={inputClass}
                        name="first_name"
                        value={form.first_name}
                        onChange={handleChange}
                        autoComplete="given-name"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-slate-300">
                        Familiya
                      </label>
                      <input
                        className={inputClass}
                        name="last_name"
                        value={form.last_name}
                        onChange={handleChange}
                        autoComplete="family-name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Username
                    </label>
                    <input
                      className={inputClass}
                      name="username"
                      value={form.username}
                      onChange={handleChange}
                      required
                      autoComplete="username"
                    />
                  </div>

                  <div>
                    <label className="mb-2 flex items-center gap-2 text-sm text-slate-300">
                      <Mail size={16} /> Email
                    </label>
                    <input
                      className={inputClass}
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                    />
                  </div>

                  <button disabled={saving} className={buttonClass}>
                    <Save size={18} />
                    {saving ? "Saqlanmoqda..." : "O‘zgarishlarni saqlash"}
                  </button>
                </form>
              </>
            )}

            {activeTab === "password" && (
              <>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold">Parolni almashtirish</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Yangi parolni tasdiqlash uchun uni ikki marta kiriting.
                  </p>
                </div>

                <form onSubmit={changePassword} className="space-y-5">
                  {[
                    ["current_password", "Joriy parol"],
                    ["new_password", "Yangi parol"],
                    ["re_new_password", "Yangi parolni takrorlang"],
                  ].map(([name, label]) => (
                    <div key={name}>
                      <label className="mb-2 block text-sm text-slate-300">
                        {label}
                      </label>
                      <input
                        className={inputClass}
                        type={showPasswords ? "text" : "password"}
                        name={name}
                        value={password[name]}
                        onChange={handlePasswordChange}
                        required
                        autoComplete={
                          name === "current_password"
                            ? "current-password"
                            : "new-password"
                        }
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                  >
                    {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                    {showPasswords ? "Parollarni yashirish" : "Parollarni ko‘rsatish"}
                  </button>

                  <button
                    disabled={changingPassword}
                    className={buttonClass}
                  >
                    <LockKeyhole size={18} />
                    {changingPassword
                      ? "Almashtirilmoqda..."
                      : "Parolni almashtirish"}
                  </button>
                </form>
              </>
            )}
          </main>
        </div>

        <section className="rounded-2xl border border-red-900/60 bg-red-950/20 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-red-300">Xavfli zona</h2>
              <p className="mt-1 text-sm text-slate-400">
                Akkauntni o‘chirishdan oldin yaxshilab o‘ylab ko‘ring.
              </p>
            </div>

            <button
              onClick={deleteAccount}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-800 px-4 py-3 font-semibold text-red-300 transition hover:bg-red-950 disabled:opacity-50"
            >
              <Trash2 size={18} />
              {deleting ? "O‘chirilmoqda..." : "Akkauntni o‘chirish"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
