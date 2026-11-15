
import React, { useCallback, useEffect, useMemo, useState } from "react";
import API from "../../api";
import {
  Plus, Search, RefreshCw, Pencil, Trash2, X,
  BriefcaseBusiness, Store, Users, Clock,
  CheckCircle2, XCircle, Ban, ChevronLeft,
  ChevronRight, LoaderCircle, AlertCircle,
  RotateCcw, ChevronDown, CircleX,
} from "lucide-react";

const API_URL = "job-offers/";
const RESTAURANTS_URL = "restaurants/restaurant_list/";
const JOBS_URL = "job/";
const USERS_URL = "auth/users/";
const PAGE_SIZE = 8;

const EMPTY_FORM = { restaurant: "", job: "", user: "" };

const STATUSES = [
  { value: "ALL", label: "Barchasi" },
  { value: "PENDING", label: "Kutilmoqda" },
  { value: "ACCEPTED", label: "Qabul qilingan" },
  { value: "REJECTED", label: "Rad etilgan" },
  { value: "CANCELLED", label: "Bekor qilingan" },
];

const STATUS_CONFIG = {
  PENDING: {
    label: "Kutilmoqda",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    icon: Clock,
  },
  ACCEPTED: {
    label: "Qabul qilingan",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rad etilgan",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Bekor qilingan",
    className: "border-slate-500/30 bg-slate-500/10 text-slate-400",
    icon: Ban,
  },
};

const getResults = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

async function fetchAllPages(url) {
  let currentUrl = url;
  const results = [];
  const visited = new Set();

  while (currentUrl) {
    if (visited.has(currentUrl)) {
      throw new Error("API pagination havolasi takrorlandi.");
    }

    visited.add(currentUrl);
    const response = await API.get(currentUrl);
    const data = response.data;

    results.push(...getResults(data));
    currentUrl = Array.isArray(data) ? null : data?.next ?? null;
  }

  return results;
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data === "string") return data;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);

        return `${key}: ${message}`;
      })
      .join(" | ");
  }

  return error?.message || "Noma'lum xatolik yuz berdi.";
}

function getPersonName(user) {
  if (!user) return "Foydalanuvchi";

  const fullName = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  return fullName || user.username || user.email || `Foydalanuvchi #${user.id}`;
}

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon size={14} />
      {config.label}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:-translate-y-0.5 hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-white">{value}</h3>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function SearchableSelect({
  label,
  placeholder,
  value,
  options,
  onChange,
  getLabel,
  disabled = false,
  loading = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = options.find(
    (item) => String(item.id) === String(value)
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((item) =>
      String(getLabel(item)).toLowerCase().includes(query)
    );
  }, [options, search, getLabel]);

  useEffect(() => {
    if (disabled || loading) {
      setOpen(false);
      setSearch("");
    }
  }, [disabled, loading]);

  return (
    <div className="relative min-w-0">
      <label className="mb-2 block text-sm font-medium text-slate-300">
        {label} <span className="text-purple-400">*</span>
      </label>

      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => {
          setOpen((previous) => !previous);
          setSearch("");
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm outline-none transition ${
          open
            ? "border-purple-500 ring-2 ring-purple-500/20"
            : "border-slate-700 hover:border-slate-600"
        } ${
          disabled || loading
            ? "cursor-not-allowed bg-slate-900/50 text-slate-500"
            : "bg-slate-900 text-white"
        }`}
      >
        <span className="truncate">
          {loading
            ? "Yuklanmoqda..."
            : selected
              ? getLabel(selected)
              : placeholder}
        </span>

        {loading ? (
          <LoaderCircle size={17} className="animate-spin" />
        ) : (
          <ChevronDown
            size={17}
            className={`text-slate-400 transition ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {open && !disabled && !loading && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
          <div className="border-b border-slate-800 p-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3">
              <Search size={16} className="text-slate-500" />
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOpen(false);
                }}
                placeholder="Qidirish..."
                className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-slate-500"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")}>
                  <X size={15} className="text-slate-400" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">
                {options.length === 0
                  ? "Ma'lumotlar mavjud emas."
                  : "Natija topilmadi."}
              </p>
            ) : (
              filtered.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    onChange(String(item.id));
                    setSearch("");
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                    String(item.id) === String(value)
                      ? "bg-purple-500/15 text-purple-300"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="truncate">{getLabel(item)}</span>
                  {String(item.id) === String(value) && (
                    <CheckCircle2 size={16} />
                  )}
                </button>
              ))
            )}
          </div>

          <div className="border-t border-slate-800 px-3 py-2 text-xs text-slate-500">
            {filtered.length} ta natija
          </div>
        </div>
      )}
    </div>
  );
}

export default function JobOffers() {
  const [jobOffers, setJobOffers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const [pageError, setPageError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [deletingOffer, setDeletingOffer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchJobOffers = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      setJobOffers(await fetchAllPages(API_URL));
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOptions = useCallback(async () => {
    setOptionsLoading(true);
    setOptionsError("");

    const requests = await Promise.allSettled([
      fetchAllPages(RESTAURANTS_URL),
      fetchAllPages(JOBS_URL),
      fetchAllPages(USERS_URL),
    ]);

    const setters = [setRestaurants, setJobs, setUsers];
    const labels = ["Restoranlar", "Ish o'rinlari", "Foydalanuvchilar"];
    const errors = [];

    requests.forEach((result, index) => {
      if (result.status === "fulfilled") {
        setters[index](result.value);
      } else {
        errors.push(`${labels[index]}: ${getErrorMessage(result.reason)}`);
      }
    });

    setOptionsError(errors.join("\n"));
    setOptionsLoading(false);
  }, []);

  useEffect(() => {
    fetchJobOffers();
    fetchOptions();
  }, [fetchJobOffers, fetchOptions]);

  const restaurantJobs = useMemo(() => {
    if (!form.restaurant) return [];

    return jobs.filter(
      (item) => String(item.restaurant) === String(form.restaurant)
    );
  }, [jobs, form.restaurant]);

  const restaurantName = useCallback((id) => {
    const item = restaurants.find((row) => String(row.id) === String(id));
    return item?.name || `Restoran #${id ?? "?"}`;
  }, [restaurants]);

  const jobTitle = useCallback((id) => {
    const item = jobs.find((row) => String(row.id) === String(id));
    return item?.title || `Ish o'rni #${id ?? "?"}`;
  }, [jobs]);

  const userName = useCallback((id) => {
    const item = users.find((row) => String(row.id) === String(id));
    return getPersonName(item);
  }, [users]);

  const openCreateModal = () => {
    setEditingOffer(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (offer) => {
    setEditingOffer(offer);
    setForm({
      restaurant: String(offer.restaurant ?? ""),
      job: String(offer.job ?? ""),
      user: String(offer.user ?? ""),
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingOffer(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
  };

  const closeDeleteModal = () => {
    if (deleting) return;

    setDeleteModalOpen(false);
    setDeletingOffer(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.restaurant || !form.job || !form.user) {
      setFormError("Restoran, ish o'rni va foydalanuvchini tanlang.");
      return;
    }

    const selectedJob = jobs.find(
      (item) => String(item.id) === String(form.job)
    );

    if (
      !selectedJob ||
      String(selectedJob.restaurant) !== String(form.restaurant)
    ) {
      setFormError("Ish o'rni tanlangan restoranga tegishli emas.");
      return;
    }

    const payload = {
      restaurant: Number(form.restaurant),
      job: Number(form.job),
      user: Number(form.user),
    };

    setSaving(true);

    try {
      if (editingOffer) {
        // Statusni tahrirlash formasi o'zgartirmaydi.
        await API.patch(`${API_URL}${editingOffer.id}/`, payload);
      } else {
        // Yangi taklif PENDING holatida yaratiladi.
        await API.post(API_URL, {
          ...payload,
          status: "PENDING",
        });
      }

      setModalOpen(false);
      setEditingOffer(null);
      setForm({ ...EMPTY_FORM });
      await fetchJobOffers();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOffer = async (offer) => {
      if (offer.status !== "PENDING") return;

      const confirmed = window.confirm(
        `#${offer.id} raqamli ish taklifini bekor qilmoqchimisiz?`
      );

      if (!confirmed) return;

      setCancellingId(offer.id);
      setPageError("");

      try {
        await API.post(`${API_URL}${offer.id}/cancel/`);

        await fetchJobOffers();
      } catch (error) {
        setPageError(getErrorMessage(error));
      } finally {
        setCancellingId(null);
      }
    };

  const handleDelete = async () => {
    if (!deletingOffer) return;

    setDeleting(true);
    setPageError("");

    try {
      await API.delete(`${API_URL}${deletingOffer.id}/`);
      setDeleteModalOpen(false);
      setDeletingOffer(null);
      await fetchJobOffers();
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const filteredOffers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return jobOffers.filter((offer) => {
      const matchesStatus =
        statusFilter === "ALL" || offer.status === statusFilter;

      const text = [
        offer.id,
        offer.restaurant_name,
        restaurantName(offer.restaurant),
        offer.job_title,
        jobTitle(offer.job),
        offer.user_name,
        userName(offer.user),
        STATUS_CONFIG[offer.status]?.label,
        offer.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && text.includes(query);
    });
  }, [
    jobOffers, search, statusFilter,
    restaurantName, jobTitle, userName,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredOffers.length / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedOffers = useMemo(
    () => filteredOffers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredOffers, page]
  );

  const pendingCount = jobOffers.filter(
    (item) => item.status === "PENDING"
  ).length;

  const acceptedCount = jobOffers.filter(
    (item) => item.status === "ACCEPTED"
  ).length;

  const rejectedCount = jobOffers.filter(
    (item) => item.status === "REJECTED"
  ).length;

  const cancelledCount = jobOffers.filter(
    (item) => item.status === "CANCELLED"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-purple-400">
              <BriefcaseBusiness size={17} />
              <span>Boshqaruv / Ish takliflari</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ish takliflari
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Restoran, ish o'rni va foydalanuvchi takliflarini boshqaring.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                fetchJobOffers();
                fetchOptions();
              }}
              disabled={loading || optionsLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-300 transition hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading || optionsLoading ? "animate-spin" : ""}
              />
              Yangilash
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition hover:bg-purple-500"
            >
              <Plus size={18} />
              Yangi taklif
            </button>
          </div>
        </div>

        {pageError && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Xatolik</p>
              <p className="mt-1 break-words">{pageError}</p>
            </div>
            <button type="button" onClick={() => setPageError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {optionsError && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
            <p className="font-semibold">Tanlash ma'lumotlari yuklanmadi</p>
            <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs">
              {optionsError}
            </pre>
            <button
              type="button"
              onClick={fetchOptions}
              className="mt-3 font-semibold underline"
            >
              Qayta yuklash
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Jami takliflar"
            value={jobOffers.length}
            icon={BriefcaseBusiness}
            color="bg-purple-500/10 text-purple-400"
            description="Barcha ish takliflari"
          />
          <StatCard
            title="Kutilmoqda"
            value={pendingCount}
            icon={Clock}
            color="bg-amber-500/10 text-amber-400"
            description="Ko'rib chiqilmagan"
          />
          <StatCard
            title="Qabul qilingan"
            value={acceptedCount}
            icon={CheckCircle2}
            color="bg-emerald-500/10 text-emerald-400"
            description="Tasdiqlangan takliflar"
          />
          <StatCard
            title="Rad etilgan"
            value={rejectedCount}
            icon={XCircle}
            color="bg-red-500/10 text-red-400"
            description="Rad etilgan takliflar"
          />
          <StatCard
            title="Bekor qilingan"
            value={cancelledCount}
            icon={Ban}
            color="bg-slate-500/10 text-slate-400"
            description="Bekor qilingan takliflar"
          />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <div className="flex flex-col gap-4">
            <div className="relative min-w-0">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Restoran, ish o'rni yoki foydalanuvchini qidiring..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {STATUSES.map((status) => (
                <button
                  type="button"
                  key={status.value}
                  onClick={() => setStatusFilter(status.value)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${
                    statusFilter === status.value
                      ? "bg-purple-600 text-white"
                      : "border border-slate-700 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  {status.label}
                  {status.value === "CANCELLED" && (
                    <span className="ml-2 opacity-70">{cancelledCount}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            {filteredOffers.length} ta taklif topildi
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-white">Takliflar ro'yxati</h2>
            <span className="text-xs text-slate-500">
              {loading ? "Yuklanmoqda..." : `${filteredOffers.length} ta yozuv`}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-400">
              <LoaderCircle size={30} className="animate-spin text-purple-400" />
              <p className="text-sm">Ma'lumotlar yuklanmoqda...</p>
            </div>
          ) : filteredOffers.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="mb-4 rounded-2xl bg-slate-800 p-4 text-slate-500">
                <BriefcaseBusiness size={30} />
              </div>
              <h3 className="font-semibold text-white">Takliflar topilmadi</h3>
              <p className="mt-2 text-sm text-slate-500">
                Qidiruvni o'zgartiring yoki yangi taklif yarating.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-purple-400"
              >
                <RotateCcw size={15} />
                Filtrlarni tozalash
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4">ID</th>
                      <th className="px-5 py-4">Restoran</th>
                      <th className="px-5 py-4">Ish o'rni</th>
                      <th className="px-5 py-4">Foydalanuvchi</th>
                      <th className="px-5 py-4">Holati</th>
                      <th className="px-5 py-4">Sana</th>
                      <th className="px-5 py-4 text-right">Amallar</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {paginatedOffers.map((offer) => (
                      <tr
                        key={offer.id}
                        className="transition hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-4 font-medium text-slate-400">
                          #{offer.id}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-400">
                              <Store size={17} />
                            </div>
                            <span className="max-w-48 truncate font-medium text-white">
                              {offer.restaurant_name ||
                                restaurantName(offer.restaurant)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-slate-300">
                            <BriefcaseBusiness
                              size={16}
                              className="shrink-0 text-slate-500"
                            />
                            <span className="max-w-48 truncate">
                              {offer.job_title || jobTitle(offer.job)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-slate-300">
                            <Users
                              size={16}
                              className="shrink-0 text-slate-500"
                            />
                            <span className="max-w-48 truncate">
                              {offer.user_name || userName(offer.user)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={offer.status} />
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                          {formatDate(offer.created_at)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {offer.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => handleCancelOffer(offer)}
                                disabled={cancellingId === offer.id}
                                title="Taklifni bekor qilish"
                                className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-400 disabled:opacity-50"
                              >
                                {cancellingId === offer.id ? (
                                  <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <CircleX size={16} />
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditModal(offer)}
                              title="Tahrirlash"
                              className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-slate-300 transition hover:border-purple-500/40 hover:text-purple-300"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingOffer(offer);
                                setDeleteModalOpen(true);
                              }}
                              title="O'chirish"
                              className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-slate-300 transition hover:border-red-500/40 hover:text-red-400"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col justify-between gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-sm text-slate-500">
                  {filteredOffers.length
                    ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                        page * PAGE_SIZE,
                        filteredOffers.length
                      )} / ${filteredOffers.length}`
                    : "0 ta yozuv"}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((previous) => previous - 1)}
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:border-purple-500 disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span className="px-3 text-sm text-slate-400">
                    {page} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((previous) => previous + 1)}
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:border-purple-500 disabled:opacity-30"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingOffer ? "Taklifni tahrirlash" : "Yangi ish taklifi"}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Kerakli ma'lumotlarni tanlang.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span className="break-words">{formError}</span>
                </div>
              )}

              <SearchableSelect
                label="Restoran"
                placeholder="Restoranni tanlang"
                value={form.restaurant}
                options={restaurants}
                onChange={(value) =>
                  setForm((previous) => ({
                    ...previous,
                    restaurant: value,
                    job: "",
                  }))
                }
                getLabel={(item) =>
                  `${item.name || `Restoran #${item.id}`} (#${item.id})`
                }
                loading={optionsLoading}
              />

              <SearchableSelect
                label="Ish o'rni"
                placeholder={
                  form.restaurant
                    ? "Ish o'rnini tanlang"
                    : "Avval restoran tanlang"
                }
                value={form.job}
                options={restaurantJobs}
                onChange={(value) =>
                  setForm((previous) => ({ ...previous, job: value }))
                }
                getLabel={(item) =>
                  `${item.title || `Ish o'rni #${item.id}`} (#${item.id})`
                }
                disabled={!form.restaurant}
                loading={optionsLoading}
              />

              {form.restaurant &&
                !optionsLoading &&
                restaurantJobs.length === 0 && (
                  <p className="-mt-3 text-xs text-amber-400">
                    Bu restoranga tegishli ish o'rni topilmadi.
                  </p>
                )}

              <SearchableSelect
                label="Foydalanuvchi"
                placeholder="Foydalanuvchini tanlang"
                value={form.user}
                options={users}
                onChange={(value) =>
                  setForm((previous) => ({ ...previous, user: value }))
                }
                getLabel={(item) =>
                  `${getPersonName(item)} (#${item.id})`
                }
                loading={optionsLoading}
              />

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-slate-400">
                <p className="font-medium text-slate-300">Taklif holati</p>
                <p className="mt-1">
                  {editingOffer
                    ? "Tahrirlash statusni o'zgartirmaydi."
                    : "Yangi taklif avtomatik ravishda Kutilmoqda holatida yaratiladi."}
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Bekor qilish
                </button>

                <button
                  type="submit"
                  disabled={saving || optionsLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle size={17} className="animate-spin" />
                  )}
                  {saving
                    ? "Saqlanmoqda..."
                    : editingOffer
                      ? "O'zgarishlarni saqlash"
                      : "Taklif yaratish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {deleteModalOpen && deletingOffer && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
              <Trash2 size={23} />
            </div>

            <h2 className="text-xl font-bold text-white">
              Taklifni o'chirish
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              <span className="font-semibold text-white">
                #{deletingOffer.id} —{" "}
                {deletingOffer.job_title || jobTitle(deletingOffer.job)}
              </span>{" "}
              taklifini butunlay o'chirmoqchimisiz?
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Bekor qilish
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {deleting && (
                  <LoaderCircle size={17} className="animate-spin" />
                )}
                {deleting ? "O'chirilmoqda..." : "Ha, o'chirish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
