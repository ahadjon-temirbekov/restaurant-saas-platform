import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Store,
    Armchair,
    UtensilsCrossed,
    ClipboardList,
    Tags,
    Wallet,
    BriefcaseBusiness,
    UserPlus,
    CalendarClock,
    Users,
    Zap,
    Carrot,
    ChefHat,
    Sparkles,
    Menu,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    LogOut,
    AlertTriangle,
    UserRound,
    Settings,
    Clock,
} from "lucide-react";
import API from "../api.js";

/* ------------------------------------------------------------------ */
/*  MENYU: bo'limlar ishiga qarab guruhlangan                          */
/* ------------------------------------------------------------------ */
const menuGroups = [
    {
        label: "Main",
        items: [
            {
                title: "Dashboard",
                path: "/",
                icon: LayoutDashboard,
                end: true,
                hint: "Umumiy ko'rsatkichlar",
            },
        ],
    },
    {
        label: "Restaurant",
        items: [
            {
                title: "Restaurants",
                path: "/restaurant/list",
                match: "/restaurant",
                icon: Store,
                hint: "Filiallar va restoranlar",
            },
            {
                title: "Tables",
                path: "/tables",
                icon: Armchair,
                hint: "Stollar va joylashuv",
            },
            {
                title: "Orders",
                path: "/orders",
                icon: ClipboardList,
                hint: "Buyurtmalar nazorati",
            },
        ],
    },
    {
        label: "Menu & Kitchen",
        items: [
            {
                title: "Categories",
                path: "/categories",
                icon: Tags,
                hint: "Menyu kategoriyalari",
            },
            {
                title: "Products",
                path: "/products",
                icon: UtensilsCrossed,
                hint: "Taomlar va ichimliklar",
            },
            {
                title: "Ingredients",
                path: "/ingredients",
                icon: Carrot,
                hint: "Xom-ashyo va ombor",
            },
            {
                title: "Recipe-Item",
                path: "/recipe-item",
                icon: ChefHat,
                hint: "Retseptlar tarkibi",
            },
            {
                title: "Production-Batches",
                path: "/production-batches",
                icon: ChefHat,
                hint: "Retseptlar tarkibi",
            },
            {
                title: "Flash Sale",
                path: "/flash-sale",
                icon: Zap,
                badge: "HOT",
                hint: "Tezkor chegirmalar",
            },
            {
                title: "Kitchen",
                path: "/kitchen",
                icon: ChefHat,
                hint: "Oshxona buyurtmalari va taomlar holati",
            },
        ],
    },
    {
        label: "Finance",
        items: [
            {
                title: "Debts",
                path: "/debts",
                icon: Wallet,
                hint: "Qarzlar hisobi",
            },
        ],
    },
    {
        label: "Team",
        items: [
            {
                title: "Employees",
                path: "/employees",
                icon: Users,
                hint: "Xodimlar ro'yxati",
            },
            {
                title: "Jobs",
                path: "/jobs",
                icon: BriefcaseBusiness,
                hint: "Ish o'rinlari",
            },
            {
                title: "Job Offers",
                path: "/job-offers",
                icon: UserPlus,
                hint: "Ish takliflari",
            },
            {
                title: "Work Schedule",
                path: "/work-schedule",
                icon: CalendarClock,
                hint: "Ish jadvali",
            },
        ],
    },
    {
        label: "Smart Tools",
        items: [
            {
                title: "AI",
                path: "/ai-chat",
                icon: Sparkles,
                badge: "AI",
                hint: "Aqlli yordamchi",
            },
        ],
    },
];

const profileSection = {
    title: "My Profile",
    path: "/profile",
    icon: UserRound,
    group: "Account",
    hint: "Shaxsiy ma'lumotlar",
};

/* Rang: butun saytda purple/indigo + slate */
const styles = `
@keyframes fa-slide-in {
    from { opacity: 0; transform: translateX(-14px); }
    to   { opacity: 1; transform: translateX(0); }
}
@keyframes fa-page-in {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
}
@keyframes fa-pop {
    from { opacity: 0; transform: scale(.92) translateY(8px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes fa-drop {
    from { opacity: 0; transform: translateY(-8px) scale(.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes fa-title-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
}
@keyframes fa-glow {
    0%, 100% { box-shadow: 0 0 0 0 rgba(168, 85, 247, .45); }
    50%      { box-shadow: 0 0 0 6px rgba(168, 85, 247, 0); }
}
.fa-slide  { animation: fa-slide-in .45s cubic-bezier(.22,1,.36,1) both; }
.fa-page   { animation: fa-page-in .4s cubic-bezier(.22,1,.36,1) both; }
.fa-pop    { animation: fa-pop .25s cubic-bezier(.22,1,.36,1) both; }
.fa-drop   { animation: fa-drop .2s ease-out both; transform-origin: top right; }
.fa-title  { animation: fa-title-in .35s ease-out both; }
.fa-glow   { animation: fa-glow 2.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
    .fa-slide, .fa-page, .fa-pop, .fa-drop, .fa-title, .fa-glow { animation: none !important; }
}
`;

const DashboardLayout = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [user, setUser] = useState(null);
    const [userLoading, setUserLoading] = useState(true);
    const [scrolled, setScrolled] = useState(false);
    const [progress, setProgress] = useState(0);
    const [now, setNow] = useState(new Date());
    const [openGroups, setOpenGroups] = useState(() =>
        Object.fromEntries(menuGroups.map((g) => [g.label, true]))
    );

    const userMenuRef = useRef(null);
    const navigate = useNavigate();
    const { pathname } = useLocation();

    /* Hozirgi bo'limni aniqlash */
    const allItems = useMemo(
        () =>
            menuGroups.flatMap((g) =>
                g.items.map((item) => ({ ...item, group: g.label }))
            ),
        []
    );

    const current = useMemo(() => {
        const found = allItems.find((item) => {
            if (item.end) return pathname === item.path;
            const base = item.match || item.path;
            return pathname === base || pathname.startsWith(base + "/");
        });
        if (found) return found;
        if (pathname.startsWith("/profile")) return profileSection;
        return null;
    }, [allItems, pathname]);

    const CurrentIcon = current?.icon || LayoutDashboard;

    /* Foydalanuvchi ma'lumotlarini backenddan olish */
    const loadUser = async () => {
        setUserLoading(true);

        try {
            const response = await API.get("auth/users/me/");
            setUser(response.data);
        } catch (error) {
            console.error("Foydalanuvchi ma'lumotini olishda xato:", error);

            const savedUser =
                localStorage.getItem("user") ||
                localStorage.getItem("user_data");

            if (savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                } catch {
                    setUser(null);
                }
            }
        } finally {
            setUserLoading(false);
        }
    };

    useEffect(() => {
        loadUser();
    }, []);

    /* User menyusidan tashqariga bosilganda yopish */
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                userMenuRef.current &&
                !userMenuRef.current.contains(event.target)
            ) {
                setUserMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    /* Sahifa o'zgarganda: mobil menyuni yopish, tepaga qaytish, guruhni ochish */
    useEffect(() => {
        setMobileOpen(false);
        setUserMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });

        if (current?.group && openGroups[current.group] === false) {
            setOpenGroups((prev) => ({ ...prev, [current.group]: true }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    /* Scroll effekti: topbar soyasi + progress chizig'i */
    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            const max =
                document.documentElement.scrollHeight - window.innerHeight;
            setScrolled(y > 8);
            setProgress(max > 0 ? Math.min(100, (y / max) * 100) : 0);
        };

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [pathname]);

    /* Soat */
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30000);
        return () => clearInterval(timer);
    }, []);

    /* Mobil menyu ochiqligida sahifa scrollini qulflash */
    useEffect(() => {
        document.body.style.overflow =
            mobileOpen || showLogoutModal ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileOpen, showLogoutModal]);

    /* Escape bilan yopish */
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") {
                setMobileOpen(false);
                setUserMenuOpen(false);
                setShowLogoutModal(false);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const username = user?.username || user?.email || "Foydalanuvchi";

    const fullName =
        [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
        username;

    const avatarLetter = (
        user?.first_name?.[0] ||
        user?.username?.[0] ||
        user?.email?.[0] ||
        "U"
    ).toUpperCase();

    const timeText = now.toLocaleTimeString("uz-UZ", {
        hour: "2-digit",
        minute: "2-digit",
    });

    const openProfile = () => {
        setUserMenuOpen(false);
        setMobileOpen(false);
        navigate("/profile");
    };

    const handleLogout = () => {
        [
            "token",
            "access",
            "refresh",
            "access_token",
            "refresh_token",
            "user",
            "user_data",
        ].forEach((key) => localStorage.removeItem(key));

        sessionStorage.clear();

        setShowLogoutModal(false);
        setUserMenuOpen(false);
        navigate("/login", { replace: true });
    };

    const toggleGroup = (label) =>
        setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));

    /* Sidebar yig'ilganda (faqat desktop) yozuvlarni yashirish */
    const labelCls = (extra = "") =>
        `overflow-hidden whitespace-nowrap transition-all duration-300 ${
            sidebarOpen
                ? "w-40 opacity-100"
                : "w-40 opacity-100 lg:w-0 lg:opacity-0"
        } ${extra}`;

    let itemIndex = 0;

    return (
        <div className="min-h-screen overflow-x-hidden bg-slate-950 text-white">
            <style>{styles}</style>

            {/* MOBILE OVERLAY */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Menyuni yopish"
                    onClick={() => setMobileOpen(false)}
                    className="fa-pop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
                />
            )}

            {/* SIDEBAR */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex h-dvh flex-col
                    border-r border-slate-800 bg-slate-900
                    transition-all duration-300 ease-in-out
                    ${
                        mobileOpen
                            ? "translate-x-0 shadow-2xl shadow-black/60"
                            : "-translate-x-full lg:translate-x-0"
                    }
                    ${sidebarOpen ? "w-72 max-w-[85vw] lg:w-64" : "w-72 max-w-[85vw] lg:w-20"}
                `}
            >
                {/* LOGO */}
                <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-800 px-4">
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="group flex min-w-0 items-center gap-3 text-left"
                    >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-xl shadow-lg shadow-purple-500/20 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
                            🍽️
                        </div>

                        <div
                            className={`min-w-0 overflow-hidden transition-all duration-300 ${
                                sidebarOpen
                                    ? "w-40 opacity-100"
                                    : "w-40 opacity-100 lg:w-0 lg:opacity-0"
                            }`}
                        >
                            <h1 className="whitespace-nowrap text-lg font-black">
                                Food<span className="text-purple-500">Admin</span>
                            </h1>
                            <p className="whitespace-nowrap text-[10px] tracking-wider text-slate-500">
                                MANAGEMENT SYSTEM
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Yopish"
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:rotate-90 hover:bg-slate-800 hover:text-white lg:hidden"
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* SCROLLABLE MENU */}
                <nav className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-color:#475569_transparent] [scrollbar-width:thin]">
                    {menuGroups.map((group) => {
                        const isOpen = openGroups[group.label];
                        const hasActive = current?.group === group.label;

                        return (
                            <div key={group.label} className="mb-2">
                                {/* Guruh sarlavhasi (kengaytirilgan holat) */}
                                <button
                                    type="button"
                                    onClick={() => toggleGroup(group.label)}
                                    aria-expanded={isOpen}
                                    className={`mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition hover:text-slate-300 ${
                                        hasActive
                                            ? "text-purple-400"
                                            : "text-slate-500"
                                    } ${!sidebarOpen ? "lg:hidden" : ""}`}
                                >
                                    <span>{group.label}</span>
                                    <ChevronDown
                                        size={14}
                                        className={`transition-transform duration-300 ${
                                            isOpen ? "" : "-rotate-90"
                                        }`}
                                    />
                                </button>

                                {/* Yig'ilgan holatdagi ajratgich (faqat desktop) */}
                                {!sidebarOpen && (
                                    <div className="mx-3 mb-2 mt-1 hidden h-px bg-slate-800 lg:block" />
                                )}

                                {/* Guruh elementlari */}
                                <div
                                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                                        isOpen
                                            ? "grid-rows-[1fr]"
                                            : "grid-rows-[0fr]"
                                    } ${!sidebarOpen ? "lg:grid-rows-[1fr]" : ""}`}
                                >
                                    <div className="min-h-0 space-y-1 overflow-hidden">
                                        {group.items.map((item) => {
                                            const Icon = item.icon;
                                            const active =
                                                current?.path === item.path;
                                            const delay = itemIndex++ * 35;

                                            return (
                                                <NavLink
                                                    key={item.path}
                                                    to={item.path}
                                                    end={item.end ?? false}
                                                    onClick={() =>
                                                        setMobileOpen(false)
                                                    }
                                                    title={
                                                        !sidebarOpen
                                                            ? item.title
                                                            : undefined
                                                    }
                                                    style={{
                                                        animationDelay: `${delay}ms`,
                                                    }}
                                                    className={`fa-slide group relative flex min-h-12 items-center gap-3 overflow-hidden rounded-xl px-2 py-1.5 transition-all duration-200 ${
                                                        active
                                                            ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25"
                                                            : "text-slate-400 hover:translate-x-0.5 hover:bg-slate-800 hover:text-white"
                                                    }`}
                                                >
                                                    {/* Aktiv chiziq */}
                                                    <span
                                                        className={`absolute left-0 top-1/2 w-1 -translate-y-1/2 rounded-r-full bg-white transition-all duration-300 ${
                                                            active
                                                                ? "h-6 opacity-100"
                                                                : "h-0 opacity-0"
                                                        }`}
                                                    />

                                                    {/* Ikonka tile */}
                                                    <span
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                                                            active
                                                                ? "bg-white/15 text-white"
                                                                : "bg-slate-800/70 text-slate-400 group-hover:bg-purple-500/15 group-hover:text-purple-300"
                                                        }`}
                                                    >
                                                        <Icon
                                                            size={20}
                                                            className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6"
                                                        />
                                                    </span>

                                                    <span
                                                        className={labelCls(
                                                            "flex flex-1 items-center justify-between gap-2"
                                                        )}
                                                    >
                                                        <span className="truncate font-semibold">
                                                            {item.title}
                                                        </span>

                                                        {item.badge && (
                                                            <span
                                                                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wide ${
                                                                    active
                                                                        ? "bg-white/20 text-white"
                                                                        : "bg-purple-500/15 text-purple-300"
                                                                }`}
                                                            >
                                                                {item.badge}
                                                            </span>
                                                        )}
                                                    </span>

                                                    {/* Yig'ilgan holatda badge nuqtasi */}
                                                    {item.badge && !sidebarOpen && (
                                                        <span className="fa-glow absolute right-2 top-2 hidden h-2 w-2 rounded-full bg-purple-400 lg:block" />
                                                    )}
                                                </NavLink>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </nav>

                {/* SIDEBAR FOOTER */}
                <div className="shrink-0 border-t border-slate-800 bg-slate-900 p-3">
                    <button
                        type="button"
                        onClick={openProfile}
                        title={!sidebarOpen ? "Profile" : undefined}
                        className={`group mb-1 flex w-full items-center gap-3 overflow-hidden rounded-xl px-2 py-1.5 transition ${
                            current?.path === "/profile"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:bg-slate-800 hover:text-white"
                        }`}
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800/70 transition group-hover:bg-purple-500/15 group-hover:text-purple-300">
                            <UserRound size={20} />
                        </span>
                        <span className={labelCls("font-semibold text-left")}>
                            My Profile
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowLogoutModal(true)}
                        title={!sidebarOpen ? "Logout" : undefined}
                        className="group flex w-full items-center gap-3 overflow-hidden rounded-xl px-2 py-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800/70 transition group-hover:bg-red-500/15">
                            <LogOut
                                size={20}
                                className="transition-transform group-hover:translate-x-0.5"
                            />
                        </span>
                        <span className={labelCls("font-semibold text-left")}>
                            Logout
                        </span>
                    </button>
                </div>

                {/* DESKTOP COLLAPSE */}
                <button
                    type="button"
                    onClick={() => setSidebarOpen((prev) => !prev)}
                    aria-label={
                        sidebarOpen
                            ? "Menyuni kichraytirish"
                            : "Menyuni kengaytirish"
                    }
                    className="absolute -right-3 top-24 z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 shadow-lg transition hover:scale-110 hover:border-purple-500 hover:bg-purple-600 hover:text-white lg:flex"
                >
                    {sidebarOpen ? (
                        <ChevronLeft size={15} />
                    ) : (
                        <ChevronRight size={15} />
                    )}
                </button>
            </aside>

            {/* MAIN AREA */}
            <div
                className={`min-h-screen transition-all duration-300 ${
                    sidebarOpen ? "lg:ml-64" : "lg:ml-20"
                }`}
            >
                {/* TOPBAR */}
                <header
                    className={`fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-3 backdrop-blur-xl transition-all duration-300 sm:h-20 sm:px-6 lg:px-8 ${
                        sidebarOpen ? "lg:left-64" : "lg:left-20"
                    } ${
                        scrolled
                            ? "border-slate-800 bg-slate-950/95 shadow-lg shadow-black/30"
                            : "border-slate-800/60 bg-slate-950/80"
                    }`}
                >
                    {/* Scroll progress */}
                    <div
                        className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-purple-600 via-purple-400 to-indigo-500 transition-[width] duration-150"
                        style={{ width: `${progress}%` }}
                    />

                    {/* Chap: menyu tugmasi + joriy bo'lim */}
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Menyuni ochish"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white active:scale-90 lg:hidden"
                        >
                            <Menu size={24} />
                        </button>

                        {/* Hozirgi bo'lim: key o'zgarganda animatsiya qayta ishlaydi */}
                        <div
                            key={pathname}
                            className="fa-title flex min-w-0 items-center gap-3"
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300 ring-1 ring-purple-500/30 sm:h-11 sm:w-11">
                                <CurrentIcon size={21} />
                            </div>

                            <div className="min-w-0">
                                <div className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
                                    <span>{current?.group || "FoodAdmin"}</span>
                                    <ChevronRight size={12} />
                                    <span className="text-purple-400">
                                        {current?.title || "Page"}
                                    </span>
                                </div>
                                <h2 className="truncate text-base font-bold tracking-tight sm:text-xl">
                                    {current?.title || "FoodAdmin"}
                                </h2>
                                <p className="truncate text-[11px] text-slate-500 sm:hidden">
                                    {current?.group || "Management"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* O'ng: soat + user */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm text-slate-300 md:flex">
                            <Clock size={15} className="text-purple-400" />
                            <span className="font-semibold tabular-nums">
                                {timeText}
                            </span>
                        </div>

                        {/* USER DROPDOWN */}
                        <div ref={userMenuRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setUserMenuOpen((prev) => !prev)}
                                aria-expanded={userMenuOpen}
                                className="flex max-w-[240px] items-center gap-3 rounded-xl border border-transparent p-1.5 transition hover:border-slate-800 hover:bg-slate-900 sm:p-2"
                            >
                                <div className="hidden min-w-0 text-right sm:block">
                                    <p className="max-w-40 truncate text-sm font-bold">
                                        {userLoading
                                            ? "Yuklanmoqda..."
                                            : username}
                                    </p>
                                    <p className="max-w-40 truncate text-xs text-slate-500">
                                        {user?.is_staff
                                            ? "Administrator"
                                            : "Foydalanuvchi"}
                                    </p>
                                </div>

                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 font-bold shadow-lg shadow-purple-500/20 transition-transform hover:scale-105">
                                    {avatarLetter}
                                </div>

                                <ChevronDown
                                    size={16}
                                    className={`hidden text-slate-400 transition-transform duration-300 sm:block ${
                                        userMenuOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {userMenuOpen && (
                                <div className="fa-drop absolute right-0 top-full z-50 mt-3 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-2 shadow-2xl shadow-black/40">
                                    <div className="border-b border-slate-800 px-3 py-3">
                                        <p className="truncate font-semibold">
                                            {fullName}
                                        </p>
                                        <p className="mt-1 truncate text-xs text-slate-400">
                                            {user?.email || username}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={openProfile}
                                        className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                                    >
                                        <UserRound size={18} />
                                        My Profile
                                    </button>

                                    <button
                                        type="button"
                                        onClick={openProfile}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                                    >
                                        <Settings size={18} />
                                        Account Settings
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUserMenuOpen(false);
                                            setShowLogoutModal(true);
                                        }}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
                                    >
                                        <LogOut size={18} />
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <main className="min-h-screen w-full px-3 pb-6 pt-20 sm:px-6 sm:pb-8 sm:pt-28 lg:px-8">
                    <div key={pathname} className="fa-page">
                        <Outlet />
                    </div>
                </main>
            </div>

            {/* LOGOUT MODAL */}
            {showLogoutModal && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowLogoutModal(false);
                        }
                    }}
                >
                    <div className="fa-pop w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-6">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                                <AlertTriangle size={24} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold">
                                    Tizimdan chiqish
                                </h3>
                                <p className="mt-1 text-sm text-slate-400">
                                    Haqiqatan ham chiqmoqchimisiz?
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setShowLogoutModal(false)}
                                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            >
                                Bekor qilish
                            </button>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-95"
                            >
                                Ha, chiqish
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardLayout;