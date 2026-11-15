import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import API from '../../api.js'; // <-- sizning axios fayl (yo'lni o'zingizga moslang)

/* ================= SOZLAMALAR ================= */
const SCHEDULE_URL = 'work-schedule/';
const RESTAURANTS_URL = 'restaurants/';
const employeesUrl = (restaurantId) => `restaurants/${restaurantId}/employee/`;

const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const DAYS_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const PALETTE = ['#e0357d', '#8b5cf6', '#12b76a', '#06a6e0', '#f59e0b', '#2f5bff'];
const AVATARS = [
  'from-[#2f5bff] to-[#8aa4ff]', 'from-[#e0357d] to-[#ff8fb8]', 'from-[#12b76a] to-[#7de3b0]',
  'from-[#8b5cf6] to-[#c2a8ff]', 'from-[#f59e0b] to-[#ffd27a]', 'from-[#06a6e0] to-[#8fe0ff]',
];

/* ================= RANG TEMASI =================
   Saytingiz ranglarini faqat shu yerda o'zgartirasiz — butun sahifa shundan oladi. */
const THEME = {
  '--primary': '#2f5bff',
  '--primary-2': '#6a8bff',
  '--primary-soft': '#eaf0ff',
  '--primary-dark': '#2447c9',
  '--page': '#f3f5fb',
  '--card': '#ffffff',
  '--head': '#fafbfe',
  '--line': '#eceef6',
  '--soft': '#f4f5f9',
  '--ink': '#0f1535',
  '--ink-2': '#4b516b',
  '--muted': '#8a90a8',
  '--danger': '#ef4458',
  '--danger-soft': '#fff1f3',
  '--badge': '#12b76a',
};

/* ================= SANA YORDAMCHILARI ================= */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const fmtShort = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const fmtLong = (d) => `${d.getDate()}-${MONTHS[d.getMonth()]}`;
const hhmm = (t = '') => t.slice(0, 5);
const addMonthMinusDay = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
  if (x.getDate() !== d.getDate()) x.setDate(0);
  return addDays(x, -1);
};
const errText = (e) => {
  const d = e?.response?.data;
  if (!d) return e?.message || 'Xatolik yuz berdi';
  if (typeof d === 'string') return d;
  return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n');
};

/* ================= ICONLAR ================= */
const svg = (p, s = 16, w = 2.2) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round">{p}</svg>
);
const I = {
  left: svg(<path d="M15 6l-6 6 6 6" />),
  right: svg(<path d="M9 6l6 6-6 6" />),
  plus: svg(<path d="M12 5v14M5 12h14" />, 14, 2.5),
  x: svg(<path d="M6 6l12 12M18 6L6 18" />),
  search: svg(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>, 16, 2),
  cal: svg(<><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></>, 16, 2),
  chevron: svg(<path d="M6 9l6 6 6-6" />, 16, 2),
  check: svg(<path d="M5 12l5 5 9-10" />, 14, 2.5),
};

/* ================= API ================= */
async function fetchPaged(url, params) {
  let next = url;
  let p = { page_size: 1000, ...params };
  const all = [];
  for (let i = 0; i < 50 && next; i++) {
    const { data } = await API.get(next, { params: p });
    if (Array.isArray(data)) return data;
    // DRF pagination: { results: [...] }. Ba'zi backendlar { data: [...] } yoki { restaurants: [...] } qaytaradi.
    const rows = data?.results ?? data?.data ?? data?.restaurants ?? [];
    all.push(...(Array.isArray(rows) ? rows : []));
    next = data?.next;
    p = undefined; // `next` havolasida parametrlar bor
  }
  return all;
}

async function fetchRestaurants() {
  let list = [];
  let apiError = null;
  try {
    list = await fetchPaged(RESTAURANTS_URL); // GET /api/v1/restaurants/
  } catch (e) {
    apiError = e;
    console.error('Restoranlar API xatosi:', RESTAURANTS_URL, e?.response?.status, e?.response?.data || e);
  }

  let result = list
    .map((r) => ({ id: r.id ?? r.pk, name: r.name || r.title || r.restaurant_name || `Restoran #${r.id ?? r.pk}` }))
    .filter((r) => r.id != null);

  // Zaxira: restoranlar API bo'sh yoki xato bersa, restoranlarni ish jadvali API'sidan
  // (restaurant + restaurant_name maydonlari) yig'amiz.
  if (result.length === 0) {
    try {
      const schedules = await fetchPaged(SCHEDULE_URL);
      const map = new Map();
      schedules.forEach((s) => {
        const id = foreignKeyId(s.restaurant);
        if (id != null && !map.has(Number(id))) {
          map.set(Number(id), { id: Number(id), name: s.restaurant_name || `Restoran #${id}` });
        }
      });
      result = [...map.values()];
    } catch (e) {
      if (!apiError) apiError = e;
    }
  }

  if (result.length === 0 && apiError) throw apiError;
  return result.sort((a, b) => a.id - b.id);
}

// Foreign key qiymati ID yoki { id, name, ... } obyekt bo'lishi mumkin.
const foreignKeyId = (value) => {
  if (value && typeof value === 'object') return value.id ?? value.pk ?? null;
  return value ?? null;
};

async function fetchEmployees(restaurantId) {
  if (!restaurantId) return [];
  const list = await fetchPaged(employeesUrl(restaurantId));
  // Endpoint restoran bo'yicha filtrlaydi, lekin frontendda ham ID'ni tekshiramiz.
  return list
    .filter((e) => {
      const employeeRestaurantId = foreignKeyId(e.restaurant);
      return employeeRestaurantId == null || Number(employeeRestaurantId) === Number(restaurantId);
    })
    .map((e) => ({
      id: Number(e.id),
      restaurant: foreignKeyId(e.restaurant),
      name: [e.first_name, e.last_name].filter(Boolean).join(' ') || e.full_name || e.name || `Xodim #${e.id}`,
      role: e.job_title || e.role || e.position || '',
    }));
}

async function fetchSchedules(restaurantId) {
  if (!restaurantId) return [];
  // Backend: GET /work-schedule/?restaurant_id=1 — faqat shu restoran jadvali.
  // Pagination yoqilgan bo'lsa, fetchPaged barcha sahifalarni o'qiydi.
  const list = await fetchPaged(SCHEDULE_URL, { restaurant_id: restaurantId });
  // Qo'shimcha himoya: backend filtrni e'tiborsiz qoldirsa ham faqat kerakli restoran qoladi.
  return list.filter((s) => {
    const scheduleRestaurantId = foreignKeyId(s.restaurant);
    return scheduleRestaurantId != null && Number(scheduleRestaurantId) === Number(restaurantId);
  });
}

/* ================= TAILWIND TO'PLAMLARI ================= */
const btn = 'inline-flex h-[42px] items-center gap-2 rounded-xl px-[18px] text-[13px] font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)]';
const btnPrimary = `${btn} bg-[linear-gradient(135deg,var(--primary),var(--primary-2))] text-white shadow-[0_8px_20px_-8px_var(--primary)] hover:shadow-[0_10px_24px_-8px_var(--primary)]`;
const btnGhost = `${btn} border border-[color:var(--line)] bg-[color:var(--card)] hover:bg-[color:var(--soft)]`;
const btnDanger = `${btn} bg-[color:var(--danger-soft)] text-[color:var(--danger)] hover:brightness-95`;
const input = 'w-full rounded-xl border border-[color:var(--line)] bg-[color:var(--card)] px-3.5 text-[13px] text-[color:var(--ink)] outline-none transition focus:border-[color:var(--primary)] focus:ring-4 focus:ring-[color:var(--primary-soft)] disabled:bg-[color:var(--soft)] disabled:text-[color:var(--muted)]';
const label = 'mb-1.5 block text-xs font-semibold text-[color:var(--ink-2)]';
const focusBox = 'transition focus-within:border-[color:var(--primary)] focus-within:ring-4 focus-within:ring-[color:var(--primary-soft)]';

/* ================= QIDIRUVLI TANLASH (foreign key uchun) ================= */
function SearchSelect({ value, options, onChange, placeholder = 'Tanlang', searchPlaceholder = 'Qidirish...', disabled, loading, emptyText = 'Hech narsa topilmadi', className = '', height = 'h-11' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const selected = options.find((o) => String(o.value) === String(value));
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(s)) : options;
  }, [options, q]);

  const pick = (o) => { onChange(o.value); setOpen(false); setQ(''); };
  const close = () => { setOpen(false); setQ(''); };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${input} ${height} flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed`}
      >
        <span className={`truncate ${selected ? '' : 'text-[color:var(--muted)]'}`}>
          {loading ? 'Yuklanmoqda…' : selected ? selected.label : placeholder}
        </span>
        <span className={`flex-none text-[color:var(--muted)] transition ${open ? 'rotate-180' : ''}`}>{I.chevron}</span>
      </button>

      {open && (
        <div className="ws-pop absolute left-0 right-0 top-[calc(100%+6px)] z-[1200] overflow-hidden rounded-xl border border-[color:var(--line)] bg-[color:var(--card)] shadow-[0_20px_40px_-12px_rgba(15,21,53,.35)]">
          <div className="flex items-center gap-2 border-b border-[color:var(--line)] px-3 py-2 text-[color:var(--muted)]">
            {I.search}
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { e.stopPropagation(); close(); }
                if (e.key === 'Enter') { e.preventDefault(); if (list[0]) pick(list[0]); }
              }}
              className="w-full min-w-0 border-0 bg-transparent text-[13px] text-[color:var(--ink)] outline-none"
            />
          </div>
          <ul role="listbox" className="m-0 max-h-56 list-none overflow-auto p-1">
            {list.length === 0 && <li className="px-3 py-4 text-center text-[12.5px] text-[color:var(--muted)]">{emptyText}</li>}
            {list.map((o) => {
              const active = String(o.value) === String(value);
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pick(o)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition hover:bg-[color:var(--soft)] ${active ? 'bg-[color:var(--primary-soft)] font-semibold text-[color:var(--primary)]' : ''}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{o.label}</span>
                      {o.sub && <span className="block truncate text-[11px] font-normal text-[color:var(--muted)]">{o.sub}</span>}
                    </span>
                    {active && <span className="flex-none">{I.check}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ================= ASOSIY SAHIFA ================= */
export default function WorkSchedule() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantId, setRestaurantId] = useState(null); // tanlangan restoran (o'zgarsa jadval avtomatik yangilanadi)
  const [restLoading, setRestLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const reqRef = useRef(0); // eski so'rov javobi yangisini bosib ketmasligi uchun

  const notify = useCallback((msg, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 3200);
  }, []);

  /* restoranlar — default: birinchisi */
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const list = await fetchRestaurants();
        if (off) return;
        setRestaurants(list);
        const firstId = list[0]?.id ?? null;
        setRestaurantId((cur) => cur ?? firstId);
      } catch (e) {
        if (!off) notify(errText(e), true);
      } finally {
        if (!off) setRestLoading(false);
      }
    })();
    return () => { off = true; };
  }, [notify]);

  /* tanlangan restoran bo'yicha xodimlar + jadvallar */
  const load = useCallback(async () => {
    if (!restaurantId) { setLoading(false); return; }
    const reqId = ++reqRef.current;
    setLoading(true);
    try {
      const [sch, emp] = await Promise.all([fetchSchedules(restaurantId), fetchEmployees(restaurantId)]);
      if (reqId !== reqRef.current) return; // eski javob — tashlab yuboramiz
      setItems(sch);
      const map = new Map();
      emp.forEach((e) => map.set(Number(e.id), e));
      sch.forEach((s) => {
        const employeeId = foreignKeyId(s.employee);
        const scheduleRestaurantId = foreignKeyId(s.restaurant);
        // Faqat aynan tanlangan restoranning smenasidan fallback xodim qo'shiladi.
        if (
          Number(scheduleRestaurantId) === Number(restaurantId) &&
          employeeId != null &&
          !map.has(Number(employeeId))
        ) {
          const employeeName = s.employee_name ||
            (s.employee && typeof s.employee === 'object'
              ? [s.employee.first_name, s.employee.last_name].filter(Boolean).join(' ')
              : '') ||
            `Xodim #${employeeId}`;
          map.set(Number(employeeId), { id: Number(employeeId), name: employeeName, role: '' });
        }
      });
      setEmployees([...map.values()].sort((a, b) => a.id - b.id));
    } catch (e) {
      if (reqId !== reqRef.current) return;
      setItems([]);
      setEmployees([]);
      notify(errText(e), true);
    } finally {
      if (reqId === reqRef.current) setLoading(false);
    }
  }, [restaurantId, notify]);
  useEffect(() => { load(); }, [load]);

  const restaurantOptions = useMemo(() => restaurants.map((r) => ({ value: r.id, label: r.name })), [restaurants]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const todayISO = toISO(new Date());

  const byKey = useMemo(() => {
    const m = {};
    items.forEach((s) => {
      const employeeId = foreignKeyId(s.employee);
      if (employeeId != null && s.date) (m[`${employeeId}|${s.date}`] ||= []).push(s);
    });
    Object.values(m).forEach((a) => a.sort((x, y) => x.start_time.localeCompare(y.start_time)));
    return m;
  }, [items]);

  const q = query.trim().toLowerCase();
  const shown = employees.filter((e) => `${e.name} ${e.role}`.toLowerCase().includes(q));
  const isThisWeek = toISO(weekStart) === toISO(startOfWeek(new Date()));
  const weekLabel = `${fmtLong(weekDays[0])} – ${fmtLong(weekDays[6])}, ${weekDays[6].getFullYear()}`;

  return (
    <div style={THEME} className="ws-root min-h-screen bg-[color:var(--page)] px-3 pb-10 pt-4 font-['Poppins',system-ui,sans-serif] text-[color:var(--ink)] sm:px-8 sm:pb-12 sm:pt-7">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
        @keyframes wsFade{from{opacity:0}}
        @keyframes wsPop{from{opacity:0;transform:translateY(10px) scale(.97)}}
        .ws-fade{animation:wsFade .15s ease}
        .ws-pop{animation:wsPop .2s cubic-bezier(.2,.9,.3,1.2)}
        @media (prefers-reduced-motion:reduce){.ws-fade,.ws-pop{animation:none}}
      `}</style>

      {/* sarlavha */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-[22px] font-bold tracking-tight">Work schedule</h1>
          <p className="mt-0.5 text-[13px] text-[color:var(--muted)]">Xodimlarning haftalik ish jadvali</p>
        </div>
        <button
          className={btnPrimary}
          disabled={!restaurantId}
          onClick={() => setModal({ date: isThisWeek ? todayISO : toISO(weekStart) })}
        >
          {I.plus} Jadval qo‘shish
        </button>
      </div>

      <div className="rounded-[20px] bg-[color:var(--card)] p-[18px] shadow-[0_1px_2px_rgba(15,21,53,.04),0_12px_40px_-18px_var(--primary)]">
        {/* toolbar */}
        <div className="flex flex-wrap items-center gap-3 px-1 pb-[18px] pt-1">
          {/* Restoran tanlanishi bilan jadval avtomatik yuklanadi (OK tugmasi kerak emas) */}
          <SearchSelect
            className="w-full sm:w-[230px]"
            height="h-[42px]"
            value={restaurantId ?? ''}
            options={restaurantOptions}
            loading={restLoading}
            placeholder="Restoran tanlang"
            searchPlaceholder="Restoran qidirish..."
            onChange={(id) => {
              setRestaurantId(Number(id)); // load() avtomatik ishga tushadi
              setQuery('');
            }}
          />

          <label className={`flex h-[42px] min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-[color:var(--line)] bg-[color:var(--card)] px-3.5 text-[color:var(--muted)] ${focusBox}`}>
            {I.search}
            <input
              className="w-full min-w-0 border-0 bg-transparent text-[13px] text-[color:var(--ink)] outline-none"
              placeholder="Xodim qidirish..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <div className="flex items-center gap-1.5 rounded-[14px] bg-[color:var(--soft)] p-1">
            <button
              aria-label="Oldingi hafta"
              className="grid h-[34px] w-[34px] place-items-center rounded-[10px] transition hover:bg-[color:var(--card)] hover:shadow-[0_2px_8px_rgba(15,21,53,.08)]"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
            >{I.left}</button>
            <div className="min-w-[130px] px-2.5 text-center text-[13px] font-semibold sm:min-w-[168px]">{weekLabel}</div>
            <button
              aria-label="Keyingi hafta"
              className="grid h-[34px] w-[34px] place-items-center rounded-[10px] transition hover:bg-[color:var(--card)] hover:shadow-[0_2px_8px_rgba(15,21,53,.08)]"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
            >{I.right}</button>
          </div>

          <label title="Sanaga o‘tish" className={`flex h-[42px] items-center gap-2 rounded-xl border border-[color:var(--line)] bg-[color:var(--card)] px-3.5 text-[color:var(--muted)] ${focusBox}`}>
            {I.cal}
            <input
              type="date"
              className="border-0 bg-transparent text-[13px] text-[color:var(--ink)] outline-none"
              value={toISO(weekStart)}
              onChange={(e) => e.target.value && setWeekStart(startOfWeek(fromISO(e.target.value)))}
            />
          </label>

          <button className={btnGhost} onClick={() => { setWeekStart(startOfWeek(new Date())); setQuery(''); }}>
            {isThisWeek ? 'Reset' : 'Shu hafta'}
          </button>
        </div>

        {/* jadval */}
        <div className="overflow-x-auto rounded-2xl border border-[color:var(--line)]">
          <div className="grid min-w-[1270px] grid-cols-[220px_repeat(7,minmax(150px,1fr))]">
            <div className="sticky top-0 border-b border-r border-[color:var(--line)] bg-[color:var(--head)] px-2.5 py-3.5 text-center text-[13px] font-semibold">Employee</div>
            {weekDays.map((d, i) => {
              const today = toISO(d) === todayISO;
              return (
                <div
                  key={i}
                  className={`sticky top-0 border-b border-[color:var(--line)] px-2.5 py-3.5 text-center text-[13px] font-semibold ${i < 6 ? 'border-r' : ''} ${today ? 'bg-[color:var(--primary-soft)] text-[color:var(--primary)]' : 'bg-[color:var(--head)]'}`}
                >
                  {DAYS[i]}
                  <small className={`mt-px block text-[11px] font-medium ${today ? 'text-[color:var(--primary)]' : 'text-[color:var(--muted)]'}`}>{fmtShort(d)}</small>
                </div>
              );
            })}

            {(loading || restLoading) && Array.from({ length: 3 }).map((_, r) => <Skeleton key={r} />)}

            {!loading && !restLoading && !restaurantId && (
              <div className="col-span-full px-5 py-14 text-center text-[13px] text-[color:var(--muted)]">
                Restoran topilmadi. Avval restoran yarating.
              </div>
            )}

            {!loading && !restLoading && restaurantId && shown.length === 0 && (
              <div className="col-span-full px-5 py-14 text-center text-[13px] text-[color:var(--muted)]">
                {employees.length === 0
                  ? 'Bu restoranda xodim yo‘q. Avval xodim qo‘shing.'
                  : 'Qidiruv bo‘yicha xodim topilmadi.'}
              </div>
            )}

            {!loading && !restLoading && shown.map((emp) => (
              <Row
                key={emp.id}
                emp={emp}
                days={weekDays}
                todayISO={todayISO}
                byKey={byKey}
                onAdd={(date) => setModal({ employee: emp.id, date })}
                onEdit={(item) => setModal({ item })}
              />
            ))}
          </div>
        </div>
      </div>

      {modal && (
        <ScheduleModal
          {...modal}
          restaurants={restaurantOptions}
          defaultRestaurant={restaurantId}
          existing={items}
          onClose={() => setModal(null)}
          onDone={(msg, jump, savedRestaurant) => {
            setModal(null);
            notify(msg);
            if (jump) setWeekStart(startOfWeek(fromISO(jump)));
            if (savedRestaurant && Number(savedRestaurant) !== Number(restaurantId)) {
              setRestaurantId(Number(savedRestaurant)); // filter o'zgaradi → load() avtomatik ishlaydi
            } else {
              load();
            }
          }}
          onError={(m) => notify(m, true)}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`ws-pop fixed bottom-6 right-6 z-[1300] max-w-sm whitespace-pre-wrap rounded-[14px] px-[18px] py-3 text-[13px] text-white shadow-[0_20px_40px_-12px_rgba(15,21,53,.5)] ${toast.err ? 'bg-[color:var(--danger)]' : 'bg-[color:var(--ink)]'}`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-r border-[color:var(--line)] p-4">
        <div className="h-[42px] w-[42px] animate-pulse rounded-full bg-[color:var(--soft)]" />
        <div className="h-7 flex-1 animate-pulse rounded-[10px] bg-[color:var(--soft)]" />
      </div>
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className={`min-h-[124px] border-b border-[color:var(--line)] p-2.5 ${i < 6 ? 'border-r' : ''}`}>
          <div className="h-14 animate-pulse rounded-[10px] bg-[color:var(--soft)]" />
        </div>
      ))}
    </>
  );
}

function Row({ emp, days, todayISO, byKey, onAdd, onEdit }) {
  const initials = emp.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <>
      <div className="flex items-center gap-3 border-b border-r border-[color:var(--line)] bg-[color:var(--card)] px-4 py-3.5">
        <div className={`grid h-[42px] w-[42px] flex-none place-items-center rounded-full bg-gradient-to-br ${AVATARS[emp.id % AVATARS.length]} text-sm font-semibold text-white shadow-[0_0_0_3px_#fff,0_0_0_4px_var(--line)]`}>
          {initials}
        </div>
        <div className="min-w-0">
          <b className="block text-[13px] font-semibold leading-snug">{emp.name}</b>
          {emp.role && <span className="block text-[11px] text-[color:var(--muted)]">{emp.role}</span>}
          <span className="mt-[3px] inline-block rounded-md bg-[color:var(--badge)] px-2 py-px text-[10px] font-semibold text-white">
            ID{String(emp.id).padStart(3, '0')}
          </span>
        </div>
      </div>

      {days.map((d, i) => {
        const iso = toISO(d);
        const list = byKey[`${emp.id}|${iso}`] || [];
        return (
          <div
            key={iso}
            className={`flex min-h-[124px] flex-col gap-[7px] border-b border-[color:var(--line)] p-2.5 ${i < 6 ? 'border-r' : ''} ${iso === todayISO ? 'bg-[color:var(--head)]' : 'bg-[color:var(--card)]'}`}
          >
            <div className="flex items-center justify-between rounded-lg bg-[color:var(--soft)] py-[3px] pl-2.5 pr-1">
              <span className="text-xs font-semibold">{fmtShort(d)}</span>
              {list.length > 0 && (
                <button
                  aria-label="Smena qo‘shish"
                  onClick={() => onAdd(iso)}
                  className="grid h-[22px] w-[22px] place-items-center rounded-[7px] text-[color:var(--muted)] transition hover:bg-[color:var(--primary)] hover:text-white"
                >{I.plus}</button>
              )}
            </div>

            {list.length === 0 ? (
              <button
                aria-label="Jadval qo‘shish"
                onClick={() => onAdd(iso)}
                className="grid min-h-14 flex-1 place-items-center rounded-[10px] bg-[color:var(--soft)] text-[22px] text-[#7b8199] transition hover:bg-[color:var(--primary-soft)] hover:text-[color:var(--primary)]"
              >+</button>
            ) : (
              list.map((s, k) => (
                <button
                  key={s.id}
                  title={s.note || ''}
                  onClick={() => onEdit(s)}
                  style={{ '--c': PALETTE[(parseInt(s.start_time, 10) + k) % PALETTE.length] }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[color:var(--c)] bg-[color-mix(in_srgb,var(--c)_7%,#fff)] px-2.5 py-[5px] text-xs font-medium text-[color:var(--c)] transition hover:-translate-y-px hover:bg-[color-mix(in_srgb,var(--c)_14%,#fff)] hover:shadow-[0_6px_14px_-8px_var(--c)]"
                >
                  {s.note && <i className="h-1.5 w-1.5 rounded-full bg-[color:var(--c)]" />}
                  {hhmm(s.start_time)} - {hhmm(s.end_time)}
                </button>
              ))
            )}
          </div>
        );
      })}
    </>
  );
}

/* ================= MODAL ================= */
function ScheduleModal({ item, employee, date, restaurants, defaultRestaurant, existing, onClose, onDone, onError }) {
  const editing = !!item;
  const [form, setForm] = useState(() => ({
    restaurant: foreignKeyId(item?.restaurant) ?? defaultRestaurant ?? restaurants[0]?.value ?? '',
    employee: foreignKeyId(item?.employee) ?? employee ?? '',
    date: item?.date ?? date ?? toISO(new Date()),
    start: item ? hhmm(item.start_time) : '08:00',
    end: item ? hhmm(item.end_time) : '20:00',
    note: item?.note ?? '',
  }));
  const [mode, setMode] = useState('day');
  const [weekdays, setWeekdays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emps, setEmps] = useState([]);
  const [empLoading, setEmpLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  /* tanlangan restoran xodimlari */
  useEffect(() => {
    if (!form.restaurant) { setEmps([]); return undefined; }
    let off = false;
    setEmpLoading(true);
    fetchEmployees(form.restaurant)
      .then((list) => {
        if (off) return;
        setEmps(list);
        // tanlangan xodim bu restoranga tegishli bo'lmasa — birinchisini qo'yamiz
        setForm((f) => (list.some((x) => Number(x.id) === Number(f.employee)) ? f : { ...f, employee: editing ? f.employee : list[0]?.id ?? '' }));
      })
      .catch((e) => { if (!off) { setEmps([]); setError(errText(e)); } })
      .finally(() => { if (!off) setEmpLoading(false); });
    return () => { off = true; };
  }, [form.restaurant, editing]);

  const empOptions = useMemo(() => {
    const list = emps.map((e) => ({ value: e.id, label: `${e.name} (ID${String(e.id).padStart(3, '0')})`, sub: e.role }));
    if (editing && form.employee && !list.some((o) => Number(o.value) === Number(form.employee))) {
      const itemEmployeeName = item?.employee_name ||
        (item?.employee && typeof item.employee === 'object'
          ? [item.employee.first_name, item.employee.last_name].filter(Boolean).join(' ')
          : '');
      list.unshift({ value: Number(form.employee), label: itemEmployeeName || `Xodim #${form.employee}` });
    }
    return list;
  }, [emps, editing, form.employee, item]);

  const dates = useMemo(() => {
    if (editing || !form.date) return [];
    const from = fromISO(form.date);
    const to = mode === 'day' ? from : mode === 'week' ? addDays(from, 6) : addMonthMinusDay(from);
    const out = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (mode === 'day' || weekdays.includes((d.getDay() + 6) % 7)) out.push(toISO(d));
    }
    return out;
  }, [editing, form.date, mode, weekdays]);

  const toggleDay = (i) => setWeekdays((w) => (w.includes(i) ? w.filter((x) => x !== i) : [...w, i]));

  const payload = (d) => ({
    restaurant: Number(form.restaurant),
    employee: Number(form.employee),
    date: d,
    start_time: form.start,
    end_time: form.end,
    note: form.note,
  });

  const validate = () => {
    if (!form.restaurant) return 'Restoranni tanlang';
    if (!form.employee) return 'Xodimni tanlang';
    if (!form.date) return 'Sanani tanlang';
    if (!form.start || !form.end) return 'Boshlanish va tugash vaqtini kiriting';
    if (form.end <= form.start) return 'Tugash vaqti boshlanishdan keyin bo‘lishi kerak';
    if (!editing && dates.length === 0) return 'Kamida bitta hafta kunini tanlang';
    return '';
  };

  const save = async () => {
    const v = validate();
    if (v) return setError(v);
    setBusy(true); setError('');
    try {
      if (editing) {
        await API.put(`${SCHEDULE_URL}${item.id}/`, payload(form.date));
        return onDone('Jadval yangilandi', form.date, form.restaurant);
      }
      const dup = new Set(
        existing
          .filter((s) =>
            Number(foreignKeyId(s.restaurant)) === Number(form.restaurant) &&
            Number(foreignKeyId(s.employee)) === Number(form.employee) &&
            hhmm(s.start_time) === form.start &&
            hhmm(s.end_time) === form.end
          )
          .map((s) => s.date)
      );
      const todo = dates.filter((d) => !dup.has(d));
      const results = await Promise.allSettled(todo.map((d) => API.post(SCHEDULE_URL, payload(d))));
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length === results.length && results.length) throw failed[0].reason;
      const skipped = dates.length - todo.length;
      let msg = `${results.length - failed.length} ta kun qo‘shildi`;
      if (skipped) msg += `, ${skipped} tasi oldindan bor edi`;
      if (failed.length) msg += `, ${failed.length} tasida xatolik`;
      onDone(msg, dates[0], form.restaurant);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Bu smenani o‘chirmoqchimisiz?')) return;
    setBusy(true);
    try {
      await API.delete(`${SCHEDULE_URL}${item.id}/`);
      onDone('Smena o‘chirildi');
    } catch (e) {
      onError(errText(e));
      setBusy(false);
    }
  };

  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const empName = emps.find((e) => Number(e.id) === Number(form.employee))?.name;

  return (
    <div
      className="ws-fade fixed inset-0 z-[1000] grid place-items-center bg-[color:var(--ink)]/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" className="ws-pop max-h-[94vh] w-full max-w-[520px] overflow-auto rounded-[22px] bg-[color:var(--card)] shadow-[0_30px_80px_-20px_rgba(15,21,53,.5)]">
        <div className="flex items-center justify-between px-6 pb-1 pt-5">
          <h3 className="m-0 text-lg font-bold">{editing ? 'Smenani tahrirlash' : 'Ish jadvali qo‘shish'}</h3>
          <button onClick={onClose} aria-label="Yopish" className="grid h-[34px] w-[34px] place-items-center rounded-[10px] text-[color:var(--muted)] hover:bg-[color:var(--soft)] hover:text-[color:var(--ink)]">{I.x}</button>
        </div>

        <div className="grid gap-4 px-6 pb-2 pt-3">
          <div>
            <label className={label}>Restoran</label>
            <SearchSelect
              value={form.restaurant}
              options={restaurants}
              disabled={editing}
              placeholder="Restoran tanlang"
              searchPlaceholder="Restoran qidirish..."
              onChange={(v) => setForm((f) => ({ ...f, restaurant: v }))}
            />
          </div>

          <div>
            <label className={label}>Xodim</label>
            <SearchSelect
              value={form.employee}
              options={empOptions}
              disabled={editing}
              loading={empLoading}
              placeholder="Xodim tanlang"
              searchPlaceholder="Xodim qidirish..."
              emptyText="Bu restoranda xodim topilmadi"
              onChange={(v) => setForm((f) => ({ ...f, employee: v }))}
            />
          </div>

          {!editing && (
            <div>
              <label className={label}>Davomiyligi</label>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[color:var(--soft)] p-1">
                {[['day', '1 kun'], ['week', '1 hafta'], ['month', '1 oy']].map(([k, t]) => (
                  <button
                    key={k}
                    onClick={() => setMode(k)}
                    className={`h-9 rounded-[9px] text-[13px] transition ${mode === k ? 'bg-[color:var(--card)] font-semibold text-[color:var(--primary)] shadow-[0_2px_8px_rgba(15,21,53,.1)]' : 'font-medium text-[#6b7190]'}`}
                  >{t}</button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className={label}>{editing || mode === 'day' ? 'Sana' : 'Boshlanish sanasi'}</label>
            <input className={`${input} h-11`} type="date" value={form.date} onChange={set('date')} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Boshlanishi</label>
              <input className={`${input} h-11`} type="time" value={form.start} onChange={set('start')} />
            </div>
            <div>
              <label className={label}>Tugashi</label>
              <input className={`${input} h-11`} type="time" value={form.end} onChange={set('end')} />
            </div>
          </div>

          {!editing && mode !== 'day' && (
            <div>
              <label className={label}>Ish kunlari (dam olish kunlarini o‘chirib qo‘ying)</label>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_SHORT.map((d, i) => (
                  <button
                    key={d}
                    onClick={() => toggleDay(i)}
                    className={`h-9 w-11 rounded-[10px] border text-xs font-medium transition ${weekdays.includes(i) ? 'border-[color:var(--primary)] bg-[color:var(--primary)] text-white' : 'border-[color:var(--line)] text-[#6b7190]'}`}
                  >{d}</button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className={label}>Izoh</label>
            <textarea className={`${input} h-[72px] resize-y py-2.5`} placeholder="Masalan: Ish" value={form.note} onChange={set('note')} />
          </div>

          {!editing && dates.length > 0 && (
            <div className="rounded-xl bg-[color:var(--primary-soft)] px-3.5 py-2.5 text-[12.5px] text-[color:var(--primary-dark)]">
              {empName && <b>{empName}</b>} uchun <b>{dates.length}</b> ta kun yaratiladi
              {dates.length > 1 && <> ({fmtLong(fromISO(dates[0]))} – {fmtLong(fromISO(dates[dates.length - 1]))})</>}.
            </div>
          )}
          {error && <div role="alert" className="whitespace-pre-wrap rounded-xl bg-[color:var(--danger-soft)] px-3.5 py-2.5 text-[12.5px] text-[color:var(--danger)]">{error}</div>}
        </div>

        <div className="flex justify-between gap-2.5 px-6 pb-[22px] pt-4">
          {editing && <button className={btnDanger} onClick={remove} disabled={busy}>O‘chirish</button>}
          <div className="ml-auto flex gap-2.5">
            <button className={btnGhost} onClick={onClose}>Bekor qilish</button>
            <button className={btnPrimary} onClick={save} disabled={busy || empLoading}>
              {busy ? 'Saqlanmoqda…' : editing ? 'Saqlash' : 'Qo‘shish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}