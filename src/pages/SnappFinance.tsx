import { Table, type Column } from "../components/common/Table";
import { Modal } from "../components/common/Modal";
import { ConfirmModal } from "../components/common/ConfirmModal";
import {
  Wallet,
  Store,
  Percent,
  TrendingUp,
  CalendarClock,
  Banknote,
  ReceiptText,
  Settings2,
  ChevronDown,
  ArrowUpLeft,
  Trash2,
  Loader2,
  Info,
  RefreshCw,
} from "lucide-react";
import { Select } from "../components/common/Select";
import { useCallback, useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  snappFinanceService,
  type FinanceReport,
  type FinanceRow,
  type FinanceSettings,
} from "../services/snappFinance.service";
import { PersianDatePicker } from "../components/common/PersianDatePicker";
import { NumericInput } from "../components/common/NumericInput";
import {
  getCurrentJalaliYearMonth,
  JALALI_MONTH_NAMES,
  gregorianYmdToday,
  isoToGregorianYmd,
} from "../utils/persianDate";

const toman = (n: number | string) =>
  `${Number(n).toLocaleString("fa-IR")} تومان`;
const date = (value: string) =>
  new Date(value).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" });
const labels: Record<string, string> = {
  CANCELED: "لغوشده؛ واریزها نیازمند تطبیق مرجوعی",
  PENDING: "در انتظار واریز",
  OVERDUE: "موعد گذشته؛ نیازمند بررسی",
  PARTIAL: "دریافت بخشی از مبلغ",
  RECEIVED: "دریافت ثبت شده",
};
const errorText = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data
    ?.message || "ثبت یا دریافت اطلاعات انجام نشد";

export default function SnappFinance() {
  const current = getCurrentJalaliYearMonth();
  const [year, setYear] = useState(current.year),
    [month, setMonth] = useState(current.month);
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [settings, setSettings] = useState<FinanceSettings | null>(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<FinanceRow | null>(null);
  const [fee, setFee] = useState(""),
    [expected, setExpected] = useState(""),
    [reference, setReference] = useState(""),
    [note, setNote] = useState("");
  const [amount, setAmount] = useState(""),
    [receivedAt, setReceivedAt] = useState(gregorianYmdToday());
  const [receiptKey, setReceiptKey] = useState("");
  const [basis, setBasis] = useState("all");
  const [showSettings, setShowSettings] = useState(false);
  const [receiptToDelete, setReceiptToDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadSequence = useRef(0);
  let canWrite = false;
  try {
    canWrite =
      JSON.parse(localStorage.getItem("user") || "{}").role === "ADMIN";
  } catch {
    /* no session */
  }
  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setError("");
    setLoading(true);
    try {
      const r = await snappFinanceService.report(year, month);
      if (sequence !== loadSequence.current) return;
      setReport(r);
      setSettings(r.settings);
    } catch (e) {
      if (sequence === loadSequence.current) {
        setError(errorText(e));
        setReport(null);
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [year, month]);
  useEffect(() => {
    void load();
  }, [load]);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      await load();
      setEditing(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const open = (row: FinanceRow) => {
    setEditing(row);
    setFee(String(row.feePercent));
    setExpected(isoToGregorianYmd(row.expectedAt));
    setReference(row.reference);
    setNote(row.note);
    setAmount("");
    setReceivedAt(gregorianYmdToday());
    setReceiptKey(crypto.randomUUID());
  };
  const inMonth = (value: string) => {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
      year: "numeric",
      month: "numeric",
      timeZone: "Asia/Tehran",
    }).formatToParts(new Date(value));
    return (
      Number(parts.find((p) => p.type === "year")?.value) === year &&
      Number(parts.find((p) => p.type === "month")?.value) === month
    );
  };
  const input =
    "w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm outline-none transition-colors focus:border-zafting-accent focus:ring-2 focus:ring-zafting-accent/10 disabled:opacity-50";
  const primary =
    "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-zafting-accent text-white text-sm font-medium hover:bg-zafting-accent-deep transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const secondary =
    "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50";
  const statusStyle: Record<string, string> = {
    RECEIVED: "bg-zafting-accent-soft text-zafting-accent",
    PENDING: "bg-amber-50 text-amber-700",
    PARTIAL: "bg-amber-50 text-amber-700",
    OVERDUE: "bg-red-50 text-red-600",
    CANCELED: "bg-gray-100 text-gray-500",
  };
  const visibleRows = (report?.rows ?? [])
    .filter(
      (r) =>
        basis === "all" ||
        (basis === "sales" && inMonth(r.paidAt)) ||
        (basis === "due" && inMonth(r.expectedAt)) ||
        (basis === "received" && r.receipts.some((x) => inMonth(x.receivedAt))),
    )
    .map((row) => ({ ...row, id: row.sourceKey }));
  const columns: Column<FinanceRow & { id: string }>[] = [
    {
      key: "title",
      title: "معامله",
      render: (row) => (
        <div className="space-y-1">
          <div className="font-medium">
            {row.source === "ONLINE" ? (
              <Link
                className="text-zafting-accent hover:underline"
                to={`/orders/${row.title}`}
              >
                {row.title}
              </Link>
            ) : (
              row.title
            )}
          </div>
          <p className="text-xs text-gray-400">
            {row.source === "ONLINE" ? "فروش سایت" : "لینک پرداخت / فروش دستی"}
          </p>
          {row.reference && (
            <p className="text-xs text-gray-500">{row.reference}</p>
          )}
        </div>
      ),
    },
    {
      key: "paidAt",
      title: "پرداخت مشتری",
      render: (row) => (
        <span className="whitespace-nowrap">{date(row.paidAt)}</span>
      ),
    },
    {
      key: "grossAmount",
      title: "فروش و کارمزد",
      render: (row) => (
        <div className="space-y-1 whitespace-nowrap">
          <p className="font-medium">{toman(row.grossAmount)}</p>
          <p className="text-xs text-gray-500">
            {row.feePercent}٪ · {toman(row.feeAmount)}
          </p>
          {row.feeEstimated && (
            <span className="text-[11px] text-amber-700">کارمزد برآوردی</span>
          )}
        </div>
      ),
    },
    {
      key: "netReceivable",
      title: "طلب خالص و سود",
      render: (row) => (
        <div className="space-y-1 whitespace-nowrap">
          <p className="font-medium">{toman(row.netReceivable)}</p>
          <p
            className={`text-xs ${row.profit < 0 ? "text-red-600" : "text-zafting-accent"}`}
          >
            سود: {toman(row.profit)}
          </p>
        </div>
      ),
    },
    {
      key: "expectedAt",
      title: "موعد دریافت",
      render: (row) => (
        <div className="space-y-1">
          <p className="whitespace-nowrap">{date(row.expectedAt)}</p>
          <p
            className={`text-xs ${row.expectedSource === "ESTIMATE" ? "text-amber-700" : "text-gray-400"}`}
          >
            {row.expectedSource === "MANUAL"
              ? "طبق ثبت پرتال"
              : row.expectedSource === "RULE"
                ? "الگوی قرارداد"
                : "برآورد؛ نیازمند تأیید"}
          </p>
        </div>
      ),
    },
    {
      key: "receivedAmount",
      title: "دریافت و مانده",
      render: (row) => (
        <div className="space-y-1 whitespace-nowrap">
          <p>{toman(row.receivedAmount)}</p>
          <p className="text-xs text-gray-500">
            مانده: {toman(row.outstanding)}
          </p>
          {row.difference > 0 && (
            <p className="text-xs text-red-600">
              اضافه‌دریافت: {toman(row.difference)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      title: "وضعیت",
      render: (row) => (
        <span
          className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${statusStyle[row.status] || "bg-gray-100 text-gray-500"}`}
        >
          {labels[row.status]}
        </span>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            title: "عملیات",
            render: (row: FinanceRow) => (
              <button
                type="button"
                onClick={() => open(row)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-zafting-accent hover:bg-zafting-accent/5 px-3 py-2 rounded-lg transition-colors"
              >
                <ReceiptText size={15} />
                مدیریت تسویه
              </button>
            ),
          },
        ]
      : []),
  ];
  const periodSelects = (
    <div className="flex items-center gap-2">
      <Select
        disabled={busy}
        value={month}
        onChange={(e) => setMonth(Number(e.target.value))}
        options={JALALI_MONTH_NAMES.map((label, i) => ({
          value: i + 1,
          label,
        }))}
        ariaLabel="ماه گزارش"
        size="sm"
        fullWidth={false}
        className="min-w-28"
      />
      <Select
        disabled={busy}
        value={year}
        onChange={(e) => setYear(Number(e.target.value))}
        options={Array.from({ length: 7 }, (_, i) => ({
          value: current.year - 4 + i,
          label: String(current.year - 4 + i),
        }))}
        ariaLabel="سال گزارش"
        size="sm"
        fullWidth={false}
        className="min-w-28"
      />
    </div>
  );
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-zafting-accent">
            حساب اسنپ‌پی
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            فروش، مطالبات و دریافت‌های بانکی در یک نگاه
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {periodSelects}
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading || busy}
            className={secondary}
            aria-label="به‌روزرسانی گزارش"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </header>
      <div className="flex gap-3 rounded-xl border border-zafting-accent/10 bg-zafting-accent/5 p-4 text-sm leading-7 text-zafting-text">
        <Info size={19} className="mt-1 shrink-0 text-zafting-accent" />
        <p>
          فروش در ماه پرداخت مشتری ثبت می‌شود؛ واریز بانکی درآمد دوباره نیست.
          موعدهای برآوردی را با پرتال و دریافت واقعی را با گردش حساب تطبیق دهید.
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {loading && !report && (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-zafting-accent" size={30} />
        </div>
      )}
      {report && (
        <div
          className={`space-y-6 ${loading ? "opacity-50 pointer-events-none" : ""}`}
          aria-busy={loading}
        >
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-zafting-text">
              <Store size={18} className="text-zafting-accent" />
              <h2 className="font-bold">عملکرد فروش</h2>
              <span className="text-xs text-gray-400">
                {JALALI_MONTH_NAMES[month - 1]} {year}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "فروش اسنپ‌پی",
                  value: report.sales.grossAmount,
                  icon: Store,
                },
                {
                  label: "کارمزد فروش",
                  value: report.sales.feeAmount,
                  icon: Percent,
                },
                {
                  label: "طلب خالص حاصل از فروش",
                  value: report.sales.netReceivable,
                  icon: Wallet,
                },
                {
                  label: "سود پس از کارمزد",
                  value: report.sales.profit,
                  icon: TrendingUp,
                },
              ].map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-xl border border-zafting-accent/10 bg-white/60 p-5 shadow-sm"
                >
                  <div className="flex justify-between items-center gap-2">
                    <p className="text-sm text-gray-500">{label}</p>
                    <Icon size={18} className="text-zafting-accent/60" />
                  </div>
                  <p
                    className={`mt-4 text-xl font-bold tabular-nums ${value < 0 ? "text-red-600" : "text-zafting-text"}`}
                  >
                    {toman(value)}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Banknote size={18} className="text-zafting-accent" />
              <h2 className="font-bold text-zafting-text">
                گردش وجه و دریافت‌ها
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "دارای موعد در این ماه",
                  value: report.cashflow.expectedAmount,
                  icon: CalendarClock,
                },
                {
                  label: "ماندهٔ موعدهای این ماه",
                  value: report.cashflow.outstandingDue,
                  icon: CalendarClock,
                },
                {
                  label: "واریز واقعی این ماه",
                  value: report.cashflow.receivedAmount,
                  icon: Banknote,
                },
                {
                  label: "کل مطالبات باز",
                  value: report.cashflow.totalOutstanding,
                  icon: Wallet,
                },
              ].map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-xl border border-zafting-accent/10 bg-white/60 p-5 shadow-sm"
                >
                  <div className="flex justify-between items-center gap-2">
                    <p className="text-sm text-gray-500">{label}</p>
                    <Icon size={18} className="text-zafting-accent/60" />
                  </div>
                  <p className="mt-4 text-xl font-bold text-zafting-accent tabular-nums">
                    {toman(value)}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-zafting-text">ریز معاملات</h2>
                <p className="mt-1 text-xs text-gray-400">
                  {visibleRows.length.toLocaleString("fa-IR")} معامله در بازه و
                  فیلتر انتخاب‌شده
                </p>
              </div>
              <Select
                value={basis}
                onChange={(e) => setBasis(String(e.target.value))}
                options={[
                  { value: "all", label: "فروش، موعد یا دریافت" },
                  { value: "sales", label: "فروش این ماه" },
                  { value: "due", label: "موعد این ماه" },
                  { value: "received", label: "دریافت این ماه" },
                ]}
                ariaLabel="مبنای نمایش معاملات"
                size="sm"
                fullWidth={false}
                className="w-full sm:w-56"
              />
            </div>
            <Table
              columns={columns}
              data={visibleRows}
              emptyMessage="در این بازه و فیلتر، معامله‌ای ثبت نشده است."
            />
          </section>
        </div>
      )}
      {settings && (
        <section className="rounded-xl border border-zafting-accent/10 bg-white/60 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            aria-controls="snapp-contract-settings"
            className="flex w-full items-center justify-between gap-3 p-5 text-right"
          >
            <span className="flex items-center gap-2 font-bold text-zafting-text">
              <Settings2 size={18} className="text-zafting-accent" />
              تنظیمات قرارداد و کارمزد
            </span>
            <ChevronDown
              size={18}
              className={`text-gray-400 transition-transform ${showSettings ? "rotate-180" : ""}`}
            />
          </button>
          {showSettings && (
            <div
              id="snapp-contract-settings"
              className="border-t border-zafting-accent/10 p-5 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-2 text-sm text-gray-600">
                  <span className="block">درصد مؤثر کارمزد</span>
                  <NumericInput
                    decimal
                    min={0}
                    max={100}
                    disabled={!canWrite}
                    className={input}
                    value={String(settings.feePercent)}
                    onValueChange={(v) =>
                      setSettings({ ...settings, feePercent: Number(v) })
                    }
                  />
                </label>
                <label className="space-y-2 text-sm text-gray-600">
                  <span className="block">فاصله از ماه فروش (ماه شمسی)</span>
                  <NumericInput
                    min={0}
                    max={12}
                    disabled={!canWrite}
                    className={input}
                    value={String(settings.monthOffset)}
                    onValueChange={(v) =>
                      setSettings({ ...settings, monthOffset: Number(v) })
                    }
                  />
                </label>
                <label className="space-y-2 text-sm text-gray-600">
                  <span className="block">روز ماه تسویه</span>
                  <NumericInput
                    min={1}
                    max={31}
                    disabled={!canWrite}
                    className={input}
                    value={String(settings.paymentDay)}
                    onValueChange={(v) =>
                      setSettings({ ...settings, paymentDay: Number(v) })
                    }
                  />
                </label>
              </div>
              <p className="rounded-xl bg-white/70 p-3 text-xs leading-6 text-gray-500">
                الگوی اولیه: فروش آذر ← پنجم بهمن. کارمزد اولیهٔ ۱۶٫۶٪ از مثال
                شماست؛ نرخ واقعی قرارداد را وارد کنید. تغییر تنظیمات، سوابق
                ثبت‌شده را بازنویسی نمی‌کند.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    disabled={!canWrite}
                    className="h-4 w-4 accent-zafting-accent"
                    checked={settings.scheduleConfirmed}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        scheduleConfirmed: e.target.checked,
                      })
                    }
                  />
                  برنامهٔ زمانی را با قرارداد تطبیق داده‌ام
                </label>
                {canWrite && (
                  <button
                    type="button"
                    disabled={busy}
                    className={primary}
                    onClick={() =>
                      void run(() => snappFinanceService.saveSettings(settings))
                    }
                  >
                    {busy && <Loader2 size={16} className="animate-spin" />}
                    ذخیرهٔ تنظیمات
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}
      <Modal
        isOpen={!!editing}
        onClose={() => {
          if (!busy) setEditing(null);
        }}
        title={`مدیریت تسویه · ${editing?.title ?? ""}`}
        maxWidthClassName="max-w-2xl"
      >
        {editing && (
          <div className="space-y-6">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-zafting-accent/5 p-4">
              <div>
                <p className="text-xs text-gray-500">طلب خالص</p>
                <p className="mt-2 font-bold text-zafting-accent">
                  {toman(editing.netReceivable)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">ماندهٔ دریافت</p>
                <p className="mt-2 font-bold text-zafting-text">
                  {toman(editing.outstanding)}
                </p>
              </div>
            </div>
            <section className="space-y-4">
              <h3 className="font-bold text-zafting-text flex items-center gap-2">
                <CalendarClock size={17} className="text-zafting-accent" />
                موعد و اطلاعات قرارداد
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm text-gray-600 space-y-2">
                  <span className="block">درصد کارمزد</span>
                  <NumericInput
                    decimal
                    min={0}
                    max={100}
                    className={input}
                    value={fee}
                    onValueChange={setFee}
                  />
                </label>
                <label className="block text-sm text-gray-600 space-y-2">
                  <span className="block">موعد دریافت طبق پرتال</span>
                  <PersianDatePicker value={expected} onChange={setExpected} />
                </label>
              </div>
              <label className="block text-sm text-gray-600 space-y-2">
                <span className="block">شناسه یا شمارهٔ پیگیری</span>
                <input
                  className={input}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
              <label className="block text-sm text-gray-600 space-y-2">
                <span className="block">یادداشت مالی</span>
                <textarea
                  rows={2}
                  className={input}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={busy || !expected || fee === ""}
                className={primary}
                onClick={() =>
                  void run(() =>
                    snappFinanceService.update(editing.sourceKey, {
                      feePercent: Number(fee),
                      expectedAt: `${expected}T12:00:00+03:30`,
                      reference,
                      note,
                    }),
                  )
                }
              >
                {busy && <Loader2 size={16} className="animate-spin" />}ذخیرهٔ
                موعد و کارمزد
              </button>
            </section>
            <section className="space-y-4 border-t border-gray-100 pt-5">
              <div>
                <h3 className="font-bold text-zafting-text flex items-center gap-2">
                  <Banknote size={17} className="text-zafting-accent" />
                  ثبت واریز واقعی
                </h3>
                <p className="mt-2 text-xs leading-6 text-gray-500">
                  فقط مبلغ این مرحله را ثبت کنید؛ واریزهای قبلی حفظ می‌شوند.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm text-gray-600 space-y-2">
                  <span className="block">مبلغ واریز (تومان)</span>
                  <NumericInput
                    thousands
                    min={0}
                    className={input}
                    value={amount}
                    onValueChange={setAmount}
                    placeholder="۰"
                  />
                </label>
                <label className="block text-sm text-gray-600 space-y-2">
                  <span className="block">تاریخ واریز بانکی</span>
                  <PersianDatePicker
                    value={receivedAt}
                    onChange={setReceivedAt}
                    maxDate={gregorianYmdToday()}
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={busy || !receivedAt || Number(amount) <= 0}
                className={primary}
                onClick={() =>
                  void run(() =>
                    snappFinanceService.receive(editing.sourceKey, {
                      amount: Number(amount),
                      receivedAt: `${receivedAt}T00:00:00+03:30`,
                      reference,
                      idempotencyKey: receiptKey,
                    }),
                  )
                }
              >
                <ArrowUpLeft size={16} />
                ثبت دریافت واقعی
              </button>
            </section>
            {!!editing.receipts.length && (
              <section className="space-y-3 border-t border-gray-100 pt-5">
                <h3 className="text-sm font-bold text-zafting-text">
                  واریزهای ثبت‌شده
                </h3>
                {editing.receipts.map((r) => (
                  <div
                    key={r.id}
                    className="flex justify-between items-center gap-3 rounded-xl border border-gray-100 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{toman(r.amount)}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {date(r.receivedAt)} {r.reference && `· ${r.reference}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="حذف واریز اشتباه"
                      disabled={busy}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      onClick={() => setReceiptToDelete(r.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </section>
            )}
            <div className="flex justify-end border-t border-gray-100 pt-4">
              <button
                type="button"
                disabled={busy}
                className={secondary}
                onClick={() => setEditing(null)}
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmModal
        isOpen={!!receiptToDelete}
        onClose={() => setReceiptToDelete(null)}
        title="حذف ثبت واریز اشتباه"
        message="این ثبت از دریافت‌ها حذف می‌شود و ماندهٔ حساب دوباره محاسبه خواهد شد. ادامه می‌دهید؟"
        confirmText="حذف ثبت"
        isLoading={busy}
        onConfirm={() => {
          if (receiptToDelete) {
            const id = receiptToDelete;
            setReceiptToDelete(null);
            void run(() => snappFinanceService.removeReceipt(id));
          }
        }}
      />
    </div>
  );
}
