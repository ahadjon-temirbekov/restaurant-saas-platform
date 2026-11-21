
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound, LockKeyhole, Save, RefreshCw, Trash2,
  Eye, EyeOff, Mail, ShieldCheck, AtSign,
  CheckCircle2, AlertCircle, LoaderCircle, LogOut,
} from "lucide-react";
import API from "../../api";

const initialProfile = {
  first_name: "",
  last_name: "",
  email: "",
};

const initialUsername = {
  current_password: "",
  new_username: "",
};

const initialPassword = {
  current_password: "",
  new_password: "",
  re_new_password: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 font-medium text-slate-300 transition hover:border-purple-500 hover:text-white disabled:opacity-50";

function getErrorMessage(err) {
  const data = err.response?.data;

  if (!data) {
    return "Server bilan bog‘lanib bo‘lmadi. Backend va internetni tekshiring.";
  }

  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;

  return Object.entries(data)
    .map(([key, value]) => {
      const messages = Array.isArray(value)
        ? value.map((item) =>
            typeof item === "string" ? item : JSON.stringify(item)
          ).join(", ")
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);

      return `${key}: ${messages}`;
    })
    .join("\n");
}

function Field({ label, name, value, onChange, type = "text", placeholder, autoComplete }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputClass}
      />
    </div>
  );
}

function PasswordField({ label, name, value, onChange, show, autoComplete }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required
          className={`${inputClass} pr-12`}
        />
      </div>
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [form, setForm] = useState(initialProfile);
  const [usernameForm, setUsernameForm] = useState(initialUsername);
  const [password, setPassword] = useState(initialPassword);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingUsername, setChangingUsername] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [sendingActivation, setSendingActivation] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showPasswords, setShowPasswords] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  const loadProfile = useCallback(async () => {
    setLoading(true);
    clearFeedback();

    try {
      const response = await API.get("auth/users/me/");
      const data = response.data;

      setUser(data);

      setForm({
        first_name: data.first_name ?? "",
        last_name: data.last_name ?? "",
        email: data.email ?? "",
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUsernameChange = (e) => {
    const { name, value } = e.target;

    setUsernameForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPassword((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // UPDATE PROFILE
  const saveProfile = async (e) => {
    e.preventDefault();
    clearFeedback();

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("Ism va familiyani kiriting.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
      };

      const response = await API.patch("auth/users/me/", payload);

      setUser((prev) => ({
        ...prev,
        ...payload,
        ...response.data,
      }));

      setMessage("Shaxsiy ma'lumotlar muvaffaqiyatli saqlandi.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // CHANGE USERNAME
  const changeUsername = async (e) => {
    e.preventDefault();
    clearFeedback();

    const newUsername = usernameForm.new_username.trim();

    if (!newUsername) {
      setError("Yangi username kiriting.");
      return;
    }

    if (newUsername === user.username) {
      setError("Yangi username hozirgi username bilan bir xil.");
      return;
    }

    setChangingUsername(true);

    try {
      await API.post("auth/users/set_username/", {
        current_password: usernameForm.current_password,
        new_username: newUsername,
      });

      setUser((prev) => ({
        ...prev,
        username: newUsername,
      }));

      setUsernameForm(initialUsername);
      setMessage("Username muvaffaqiyatli o‘zgartirildi.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setChangingUsername(false);
    }
  };

  // CHANGE PASSWORD
  const changePassword = async (e) => {
    e.preventDefault();
    clearFeedback();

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

      setPassword(initialPassword);
      setShowPasswords(false);

      setMessage("Parol muvaffaqiyatli almashtirildi.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  };

  // RESEND EMAIL ACTIVATION
  const resendActivation = async () => {
    clearFeedback();
    setSendingActivation(true);

    try {
      await API.post("auth/users/resend_activation/", {
        email: user.email,
      });

      setMessage("Tasdiqlash xabari emailingizga yuborildi.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSendingActivation(false);
    }
  };

  // DELETE ACCOUNT
  const deleteAccount = async () => {
    const confirmed = window.confirm(
      "Akkauntingizni butunlay o‘chirishni xohlaysizmi? Bu amalni ortga qaytarib bo‘lmaydi."
    );

    if (!confirmed) return;

    const passwordConfirmed = window.confirm(
      "Bu akkauntga bog‘langan ma'lumotlarga ham ta'sir qilishi mumkin. Davom etasizmi?"
    );

    if (!passwordConfirmed) return;

    clearFeedback();
    setDeleting(true);

    try {
      await API.delete("auth/users/me/");

      const tokenKeys = [
        "access",
        "refresh",
        "access_token",
        "refresh_token",
        "token",
      ];

      tokenKeys.forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      navigate("/login", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const changeTab = (tab) => {
    setActiveTab(tab);
    clearFeedback();
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-950 text-slate-300">
        <LoaderCircle className="mr-3 animate-spin text-purple-400" size={24} />
        Profil yuklanmoqda...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-950 p-5 text-white">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7">
          <AlertCircle className="mb-4 text-red-400" size={32} />
          <h2 className="text-xl font-bold">Profilni yuklab bo‘lmadi</h2>
          <p className="my-4 whitespace-pre-line text-sm text-red-300">
            {error}
          </p>
          <button onClick={loadProfile} className={buttonClass}>
            <RefreshCw size={18} /> Qayta urinish
          </button>
        </div>
      </div>
    );
  }

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username;

  const tabs = [
    { id: "profile", label: "Shaxsiy ma'lumotlar", icon: UserRound },
    { id: "username", label: "Username", icon: AtSign },
    { id: "password", label: "Xavfsizlik", icon: LockKeyhole },
  ];

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-6xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-purple-400">
              ACCOUNT SETTINGS
            </p>
            <h1 className="text-3xl font-bold sm:text-4xl">
              Mening profilim
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Shaxsiy ma'lumotlaringiz va akkaunt xavfsizligini boshqaring.
            </p>
          </div>

          <button onClick={loadProfile} className={secondaryButton}>
            <RefreshCw size={17} /> Yangilash
          </button>
        </div>

        {/* PROFILE SUMMARY */}
        <div className="mb-7 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-purple-600/20 text-purple-300 ring-1 ring-purple-500/30">
              <UserRound size={38} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-bold">{fullName}</h2>
              <p className="mt-1 truncate text-slate-400">
                @{user.username}
              </p>
              <p className="mt-1 truncate text-sm text-slate-500">
                {user.email || "Email mavjud emas"}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300 sm:self-center">
              <ShieldCheck size={19} className="text-purple-400" />
              ID: {user.id}
            </div>
          </div>
        </div>

        {/* ACTIVATION NOTICE */}
        {user.is_active === false && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-amber-800/60 bg-amber-950/20 p-5 sm:flex-row sm:items-center">
            <div className="flex gap-3">
              <Mail className="shrink-0 text-amber-400" size={22} />
              <div>
                <h3 className="font-semibold text-amber-300">
                  Email tasdiqlanmagan
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Akkauntingizni faollashtirish uchun emailni tasdiqlang.
                </p>
              </div>
            </div>

            <button
              onClick={resendActivation}
              disabled={sendingActivation}
              className="rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
            >
              {sendingActivation ? "Yuborilmoqda..." : "Emailni qayta yuborish"}
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">

          {/* SIDEBAR */}
          <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="mb-4 px-3 text-xs font-bold tracking-wider text-slate-500">
              ACCOUNT
            </p>

            <nav className="space-y-2">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => changeTab(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                    activeTab === id
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-900/20"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </nav>

            <div className="mt-6 border-t border-slate-800 pt-5">
              <div className="rounded-xl bg-slate-950 p-4">
                <ShieldCheck size={22} className="mb-2 text-purple-400" />
                <h3 className="text-sm font-semibold">Akkaunt xavfsizligi</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Login va parolingizni xavfsiz saqlang.
                </p>
              </div>
            </div>
          </aside>

          {/* CONTENT */}
          <main className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-8">

            {/* FEEDBACK */}
            {message && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-green-800 bg-green-950/30 p-4 text-sm text-green-300">
                <CheckCircle2 size={20} className="shrink-0" />
                <p>{message}</p>
              </div>
            )}

            {error && (
              <div className="mb-6 flex items-start gap-3 whitespace-pre-line rounded-xl border border-red-800 bg-red-950/30 p-4 text-sm text-red-300">
                <AlertCircle size={20} className="shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* PERSONAL INFORMATION */}
            {activeTab === "profile" && (
              <section>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold">Shaxsiy ma'lumotlar</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Ism, familiya va emailingizni yangilang.
                  </p>
                </div>

                <form onSubmit={saveProfile} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      label="Ism"
                      name="first_name"
                      value={form.first_name}
                      onChange={handleProfileChange}
                      placeholder="Ismingiz"
                      autoComplete="given-name"
                    />

                    <Field
                      label="Familiya"
                      name="last_name"
                      value={form.last_name}
                      onChange={handleProfileChange}
                      placeholder="Familiyangiz"
                      autoComplete="family-name"
                    />
                  </div>

                  <Field
                    label="Email manzili"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleProfileChange}
                    placeholder="example@gmail.com"
                    autoComplete="email"
                  />

                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-sm font-medium text-slate-300">
                      Username: @{user.username}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Username alohida bo‘limdan o‘zgartiriladi.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button type="submit" disabled={saving} className={buttonClass}>
                      {saving ? (
                        <LoaderCircle size={18} className="animate-spin" />
                      ) : (
                        <Save size={18} />
                      )}
                      {saving ? "Saqlanmoqda..." : "O‘zgarishlarni saqlash"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* USERNAME */}
            {activeTab === "username" && (
              <section>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold">Username o‘zgartirish</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Yangi username o‘rnatish uchun joriy parolingizni kiriting.
                  </p>
                </div>

                <div className="mb-6 rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Hozirgi username</p>
                  <p className="mt-1 font-semibold text-white">
                    @{user.username}
                  </p>
                </div>

                <form onSubmit={changeUsername} className="space-y-5">
                  <Field
                    label="Yangi username"
                    name="new_username"
                    value={usernameForm.new_username}
                    onChange={handleUsernameChange}
                    placeholder="Yangi username"
                    autoComplete="username"
                  />

                  <PasswordField
                    label="Joriy parol"
                    name="current_password"
                    value={usernameForm.current_password}
                    onChange={handleUsernameChange}
                    show={showPasswords}
                    autoComplete="current-password"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                  >
                    {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                    {showPasswords ? "Parolni yashirish" : "Parolni ko‘rsatish"}
                  </button>

                  <button
                    type="submit"
                    disabled={changingUsername}
                    className={buttonClass}
                  >
                    {changingUsername ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <AtSign size={18} />
                    )}
                    {changingUsername ? "O‘zgartirilmoqda..." : "Username o‘zgartirish"}
                  </button>
                </form>
              </section>
            )}

            {/* PASSWORD */}
            {activeTab === "password" && (
              <section>
                <div className="mb-7">
                  <h2 className="text-2xl font-bold">Xavfsizlik</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Akkauntingiz parolini yangilang.
                  </p>
                </div>

                <form onSubmit={changePassword} className="space-y-5">
                  <PasswordField
                    label="Joriy parol"
                    name="current_password"
                    value={password.current_password}
                    onChange={handlePasswordChange}
                    show={showPasswords}
                    autoComplete="current-password"
                  />

                  <PasswordField
                    label="Yangi parol"
                    name="new_password"
                    value={password.new_password}
                    onChange={handlePasswordChange}
                    show={showPasswords}
                    autoComplete="new-password"
                  />

                  <PasswordField
                    label="Yangi parolni takrorlang"
                    name="re_new_password"
                    value={password.re_new_password}
                    onChange={handlePasswordChange}
                    show={showPasswords}
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                  >
                    {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                    {showPasswords ? "Parollarni yashirish" : "Parollarni ko‘rsatish"}
                  </button>

                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="mb-2 text-sm font-semibold text-slate-300">
                      Parol talablari
                    </p>
                    <ul className="space-y-1 text-xs text-slate-500">
                      <li>• Kamida 8 ta belgi</li>
                      <li>• Yangi parollar bir xil bo‘lishi kerak</li>
                      <li>• Joriy parol to‘g‘ri kiritilishi kerak</li>
                    </ul>
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className={buttonClass}
                  >
                    {changingPassword ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <LockKeyhole size={18} />
                    )}
                    {changingPassword ? "Almashtirilmoqda..." : "Parolni almashtirish"}
                  </button>
                </form>
              </section>
            )}
          </main>
        </div>

        {/* DANGER ZONE */}
        <section className="mt-7 rounded-2xl border border-red-900/60 bg-red-950/10 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-red-500/10 p-3 text-red-400">
                <Trash2 size={22} />
              </div>
              <div>
                <h2 className="font-bold text-red-300">Xavfli zona</h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-slate-400">
                  Akkauntingizni o‘chirsangiz, unga tegishli ma'lumotlar
                  yo‘qolishi mumkin. Bu amalni bajarishdan oldin yaxshilab o‘ylang.
                </p>
              </div>
            </div>

            <button
              onClick={deleteAccount}
              disabled={deleting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-800 px-5 py-3 font-semibold text-red-300 transition hover:bg-red-950 disabled:opacity-50"
            >
              {deleting ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Trash2 size={18} />
              )}
              {deleting ? "O‘chirilmoqda..." : "Akkauntni o‘chirish"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
