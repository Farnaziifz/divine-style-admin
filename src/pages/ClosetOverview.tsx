import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Loader2, RefreshCw, Shirt, Smartphone, Users } from 'lucide-react';
import { closetService, type ClosetOverview as Overview } from '../services/closet.service';
import {
  SOURCE_LABELS,
  categoryLabel,
  colorHex,
  colorLabel,
  formatNum,
  formatPct,
} from '../utils/closetLabels';

const ACCENT = '#6B5B54';
const PALETTE = ['#6B5B54', '#c9a227', '#3b7ddd', '#3f9a5b', '#c0262d', '#7b4fb3', '#ea7a2c', '#9ca3af'];
const DAY_OPTIONS = [7, 30, 90];

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat('fa-IR', { month: 'numeric', day: 'numeric' }).format(new Date(iso));

const Card = ({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-gray-100 bg-white p-5 shadow-sm ${className}`}>
    <h2 className="mb-4 text-sm font-bold text-gray-600">{title}</h2>
    {children}
  </section>
);

const Kpi = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-1 text-2xl font-bold text-zafting-text">{value}</p>
    {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
  </div>
);

const ClosetOverview = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setData(await closetService.overview(days));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  // ثبت‌نام روزانه به تفکیک کانال (سایت/اپ) → یک ردیف به ازای هر روز
  const signupSeries = useMemo(() => {
    if (!data) return [];
    const byDay = new Map<string, { day: string; WEB: number; APP: number; UNKNOWN: number }>();
    for (const s of data.signupsDaily) {
      const row = byDay.get(s.day) ?? { day: s.day, WEB: 0, APP: 0, UNKNOWN: 0 };
      const key = (s.source === 'WEB' || s.source === 'APP' ? s.source : 'UNKNOWN') as 'WEB' | 'APP' | 'UNKNOWN';
      row[key] += s.count;
      byDay.set(s.day, row);
    }
    return [...byDay.values()];
  }, [data]);

  if (loading && !data) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="animate-spin text-[#6B5B54]" size={32} />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-gray-500">
        <AlertTriangle size={40} className="text-amber-500" />
        <p>دریافت آمار ناموفق بود</p>
        <button onClick={() => void load()} className="rounded-lg bg-[#6B5B54] px-4 py-2 text-sm text-white">
          تلاش مجدد
        </button>
      </div>
    );
  }

  const { kpis, queue } = data;
  const maxColor = Math.max(1, ...data.topColors.map((c) => c.count));
  const maxBrand = Math.max(1, ...data.topBrands.map((b) => b.count));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-zafting-text">
            <Smartphone size={24} /> اپلیکیشن و کمد دیجیتال
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            کاربران سایت و اپ یک حساب واحد دیواین دارند؛ آمار زیر روی همین حساب‌ها حساب می‌شود.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-gray-200 bg-white text-sm">
            {DAY_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 ${days === d ? 'bg-[#6B5B54] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                {formatNum(d)} روز
              </button>
            ))}
          </div>
          <button
            onClick={() => void load()}
            className="rounded-lg border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50"
            aria-label="بروزرسانی"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="کاربران دارای کمد" value={formatNum(kpis.usersWithCloset)} hint={`${formatPct(kpis.adoptionRate)} از ${formatNum(kpis.totalUsers)} کاربر`} />
        <Kpi label="کل لباس‌ها" value={formatNum(kpis.totalItems)} hint={`میانگین ${formatNum(Math.round(kpis.avgItemsPerUser * 10) / 10)} لباس برای هر کاربر`} />
        <Kpi label={`لباس جدید (${formatNum(days)} روز)`} value={formatNum(kpis.itemsInRange)} />
        <Kpi label={`کمد جدید (${formatNum(days)} روز)`} value={formatNum(kpis.newClosetUsersInRange)} hint="کاربرانی که اولین لباسشان را اضافه کردند" />
        <Kpi label="ست‌های ساخته‌شده" value={formatNum(kpis.outfits)} />
        <Kpi label="برنامه‌های تقویم" value={formatNum(kpis.calendarEntries)} hint={`${formatNum(kpis.wornEntries)} مورد «پوشیده‌شده»`} />
        <Kpi label="تگ‌گذاری خودکار AI" value={formatPct(kpis.aiTaggedRate)} />
        <Kpi
          label="میانگین زمان پردازش عکس (۲۴ ساعت)"
          value={queue.avgProcessingSeconds24h == null ? '—' : `${formatNum(Math.round(queue.avgProcessingSeconds24h))} ثانیه`}
        />
      </div>

      <Card title="صف پردازش عکس">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <span>در صف: <b>{formatNum(queue.pending)}</b></span>
          <span>در حال پردازش: <b>{formatNum(queue.processing)}</b></span>
          <span>آماده: <b>{formatNum(queue.ready)}</b></span>
          <span className={queue.failed ? 'font-bold text-red-600' : ''}>
            ناموفق: {formatNum(queue.failed)}
          </span>
          {queue.failed > 0 && (
            <Link to="/closet/items?status=FAILED" className="text-[#6B5B54] underline">
              مشاهده و پردازش مجدد
            </Link>
          )}
          {queue.pending > 50 && (
            <span className="flex items-center gap-1 text-amber-600">
              <AlertTriangle size={14} /> صف شلوغ است؛ هم‌زمانی rembg را بالا ببرید یا instance اضافه کنید
            </span>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="لباس‌های جدید به ازای روز">
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.itemsDaily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tickFormatter={shortDay} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip labelFormatter={(l) => shortDay(String(l))} formatter={(v) => [formatNum(Number(v)), 'لباس']} />
                <Bar dataKey="count" fill={ACCENT} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="ثبت‌نام جدید به تفکیک کانال (سایت / اپ)">
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signupSeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tickFormatter={shortDay} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip labelFormatter={(l) => shortDay(String(l))} />
                <Legend formatter={(v) => SOURCE_LABELS[String(v)] ?? String(v)} />
                <Bar dataKey="APP" stackId="s" fill="#c9a227" />
                <Bar dataKey="WEB" stackId="s" fill={ACCENT} />
                <Bar dataKey="UNKNOWN" stackId="s" fill="#d1d5db" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-gray-400">
            کل حساب‌ها:{' '}
            {data.signupsBySource.map((s) => `${SOURCE_LABELS[s.source] ?? s.source}: ${formatNum(s.count)}`).join(' · ')}
          </p>
        </Card>

        <Card title="توزیع دسته‌بندی لباس‌ها">
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.byCategory.map((c) => ({ name: categoryLabel(c.category), value: c.count }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={90}
                >
                  {data.byCategory.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatNum(Number(v))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="کاربران به ازای تعداد لباس">
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.itemsPerUserDistribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [formatNum(Number(v)), 'کاربر']} />
                <Bar dataKey="users" fill="#3f9a5b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="رنگ‌های پرتکرار">
          <ul className="space-y-2">
            {data.topColors.length === 0 && <li className="text-sm text-gray-400">هنوز دیتایی نیست</li>}
            {data.topColors.map((c) => (
              <li key={c.color} className="flex items-center gap-3 text-sm">
                <span className="h-4 w-4 shrink-0 rounded-full border border-gray-200" style={{ background: colorHex(c.color) }} />
                <span className="w-20 shrink-0">{colorLabel(c.color)}</span>
                <div className="h-2 flex-1 rounded bg-gray-100">
                  <div className="h-2 rounded bg-[#6B5B54]" style={{ width: `${(c.count / maxColor) * 100}%` }} />
                </div>
                <span className="w-10 text-left text-gray-500">{formatNum(c.count)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="برندهای پرتکرار">
          <ul className="space-y-2">
            {data.topBrands.length === 0 && <li className="text-sm text-gray-400">هنوز دیتایی نیست</li>}
            {data.topBrands.map((b) => (
              <li key={b.brand} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 truncate dir-ltr">{b.brand}</span>
                <div className="h-2 flex-1 rounded bg-gray-100">
                  <div className="h-2 rounded bg-[#c9a227]" style={{ width: `${(b.count / maxBrand) * 100}%` }} />
                </div>
                <span className="w-10 text-left text-gray-500">{formatNum(b.count)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="فعال‌ترین کاربران کمد">
          <ul className="space-y-3">
            {data.topUsers.length === 0 && <li className="text-sm text-gray-400">هنوز دیتایی نیست</li>}
            {data.topUsers.map((u) => (
              <li key={u.id} className="flex items-center justify-between text-sm">
                <Link to={`/users/${u.id}`} className="flex items-center gap-2 text-[#6B5B54] hover:underline">
                  <Users size={14} />
                  {u.name || '—'} <span className="text-xs text-gray-400 dir-ltr">{u.mobile}</span>
                </Link>
                <span className="flex items-center gap-1 text-gray-600">
                  <Shirt size={14} /> {formatNum(u.items)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="منبع لباس‌ها">
        <div className="flex flex-wrap gap-6 text-sm">
          {data.bySource.map((s) => (
            <span key={s.source}>
              {SOURCE_LABELS[s.source] ?? s.source}: <b>{formatNum(s.count)}</b>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default ClosetOverview;
