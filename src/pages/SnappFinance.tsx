import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { snappFinanceService, type FinanceReport, type FinanceRow, type FinanceSettings } from '../services/snappFinance.service';
import { PersianDatePicker } from '../components/common/PersianDatePicker';
import { NumericInput } from '../components/common/NumericInput';
import { getCurrentJalaliYearMonth, JALALI_MONTH_NAMES, gregorianYmdToday, isoToGregorianYmd } from '../utils/persianDate';

const toman = (n: number | string) => `${Number(n).toLocaleString('fa-IR')} تومان`;
const date = (value: string) => new Date(value).toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran' });
const labels: Record<string, string> = { CANCELED: 'لغوشده؛ واریزها نیازمند تطبیق مرجوعی', PENDING: 'در انتظار واریز', OVERDUE: 'موعد گذشته؛ نیازمند بررسی', PARTIAL: 'دریافت بخشی از مبلغ', RECEIVED: 'دریافت ثبت شده' };
const errorText = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'ثبت یا دریافت اطلاعات انجام نشد';

export default function SnappFinance() {
  const current = getCurrentJalaliYearMonth();
  const [year, setYear] = useState(current.year), [month, setMonth] = useState(current.month);
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [settings, setSettings] = useState<FinanceSettings | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<FinanceRow | null>(null);
  const [fee, setFee] = useState(''), [expected, setExpected] = useState(''), [reference, setReference] = useState(''), [note, setNote] = useState('');
  const [amount, setAmount] = useState(''), [receivedAt, setReceivedAt] = useState(gregorianYmdToday());
  const [receiptKey, setReceiptKey] = useState('');
  const [basis, setBasis] = useState('all');
  let canWrite = false;
  try { canWrite = JSON.parse(localStorage.getItem('user') || '{}').role === 'ADMIN'; } catch { /* no session */ }
  const load = useCallback(async () => {
    setError('');
    try { const r = await snappFinanceService.report(year, month); setReport(r); setSettings(r.settings); }
    catch (e) { setError(errorText(e)); setReport(null); }
  }, [year, month]);
  useEffect(() => { void load(); }, [load]);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await work(); await load(); setEditing(null); } catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  };
  const open = (row: FinanceRow) => {
    setEditing(row); setFee(String(row.feePercent)); setExpected(isoToGregorianYmd(row.expectedAt)); setReference(row.reference); setNote(row.note);
    setAmount(''); setReceivedAt(gregorianYmdToday()); setReceiptKey(crypto.randomUUID());
  };
  const inMonth = (value: string) => {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', timeZone: 'Asia/Tehran' }).formatToParts(new Date(value));
    return Number(parts.find(p => p.type === 'year')?.value) === year && Number(parts.find(p => p.type === 'month')?.value) === month;
  };
  const input = 'rounded-lg border border-gray-200 bg-white p-2';
  return <div className="space-y-5">
    <div className="flex flex-wrap justify-between gap-3"><h1 className="text-2xl font-bold">حساب اسنپ‌پی و زمان دریافت پول</h1>
      <div className="flex gap-2"><select className={input} value={year} onChange={e => setYear(+e.target.value)}>{Array.from({ length: 7 }, (_, i) => current.year - 4 + i).map(y => <option key={y}>{y}</option>)}</select>
        <select className={input} value={month} onChange={e => setMonth(+e.target.value)}>{JALALI_MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
    </div>
    <p className="rounded-xl bg-blue-50 p-4 text-sm leading-7">فروش در ماه پرداخت موفق ثبت می‌شود؛ دریافت بانکی، درآمد دوباره نیست. وضعیت SETTLE درگاه به معنی واریز به حساب شما نیست. موعدهای برآوردی را با پرتال تطبیق دهید؛ دریافت واقعی را از گردش حساب ثبت کنید.</p>
    {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    {!report && !error && <p>در حال دریافت اطلاعات…</p>}
    {report && <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[
        ['فروش اسنپ‌پی این ماه', report.sales.grossAmount], ['کارمزد فروش این ماه', report.sales.feeAmount],
        ['طلب خالص حاصل از فروش این ماه', report.sales.netReceivable], ['سود این ماه پس از کارمزد', report.sales.profit],
        ['مبلغ با موعد دریافت در این ماه', report.cashflow.expectedAmount], ['ماندهٔ موعدهای این ماه', report.cashflow.outstandingDue],
        ['واریز واقعی ثبت‌شده در این ماه', report.cashflow.receivedAmount], ['کل مطالبات باز', report.cashflow.totalOutstanding],
      ].map(([name, value]) => <div key={String(name)} className="rounded-xl bg-white p-4 border border-gray-100"><p className="text-sm text-gray-500">{name}</p><strong className="block mt-3">{toman(Number(value))}</strong></div>)}</div>
      <div className="flex gap-2 items-center"><span>ردیف‌های ماه انتخاب‌شده:</span><select className={input} value={basis} onChange={e => setBasis(e.target.value)}>
        <option value="all">فروش یا موعد یا دریافت</option><option value="sales">فروش این ماه</option><option value="due">موعد این ماه</option><option value="received">دریافت این ماه</option></select></div>
      <div className="overflow-x-auto rounded-xl border bg-white"><table className="min-w-full text-sm text-right"><thead className="bg-gray-50"><tr>{['معامله', 'تاریخ پرداخت مشتری', 'مبلغ / کارمزد', 'طلب خالص / سود', 'موعد دریافت', 'دریافت / مانده', 'وضعیت', 'عملیات'].map(x => <th key={x} className="p-3 whitespace-nowrap">{x}</th>)}</tr></thead><tbody>
        {report.rows.filter(r => basis === 'all' || (basis === 'sales' && inMonth(r.paidAt)) || (basis === 'due' && inMonth(r.expectedAt)) || (basis === 'received' && r.receipts.some(x => inMonth(x.receivedAt)))).map(row => <tr key={row.sourceKey} className="border-t">
          <td className="p-3">{row.source === 'ONLINE' ? <Link className="text-blue-700" to={`/orders/${row.title}`}>{row.title}</Link> : row.title}<small className="block">{row.source === 'ONLINE' ? 'سایت' : 'لینک پرداخت / فروش دستی'}</small>{row.reference && <small>{row.reference}</small>}</td>
          <td className="p-3 whitespace-nowrap">{date(row.paidAt)}</td>
          <td className="p-3 whitespace-nowrap">{toman(row.grossAmount)}<small className="block">کارمزد {row.feePercent}٪: {toman(row.feeAmount)} {row.feeEstimated && '(برآورد)'}</small></td>
          <td className="p-3 whitespace-nowrap">{toman(row.netReceivable)}<small className="block">سود: {toman(row.profit)}</small></td>
          <td className="p-3 whitespace-nowrap">{date(row.expectedAt)}<small className="block">{row.expectedSource === 'MANUAL' ? 'ثبت دستی طبق پرتال' : row.expectedSource === 'RULE' ? 'الگوی تنظیم‌شده' : 'برآورد؛ قرارداد تأیید نشده'}</small></td>
          <td className="p-3 whitespace-nowrap">{toman(row.receivedAmount)}<small className="block">مانده: {toman(row.outstanding)}</small>{row.difference > 0 && <small className="block text-red-600">اضافه‌دریافت: {toman(row.difference)}</small>}</td>
          <td className="p-3">{labels[row.status]}</td><td className="p-3">{canWrite && <button className="text-blue-700" onClick={() => open(row)}>موعد / ثبت واریز</button>}</td>
        </tr>)}
      </tbody></table>{report.rows.length === 0 && <p className="p-5">معامله‌ای در این ماه نیست.</p>}</div>
    </>}
    {settings && <details className="rounded-xl border bg-white p-4"><summary className="cursor-pointer font-bold">تنظیمات قرارداد و کارمزد</summary>
      <div className="grid gap-3 sm:grid-cols-3 mt-4">
        <label>درصد مؤثر کارمزد<NumericInput decimal min={0} max={100} className={input} value={String(settings.feePercent)} onValueChange={v => setSettings({ ...settings, feePercent: Number(v) })} /></label>
        <label>چند ماه شمسی بعد از ماه فروش؟<NumericInput min={0} max={12} className={input} value={String(settings.monthOffset)} onValueChange={v => setSettings({ ...settings, monthOffset: Number(v) })} /></label>
        <label>روز ماه تسویه<NumericInput min={1} max={31} className={input} value={String(settings.paymentDay)} onValueChange={v => setSettings({ ...settings, paymentDay: Number(v) })} /></label>
      </div><p className="my-3 text-sm text-gray-500">الگوی اولیه بر اساس مثال شما: فروش آذر ← پنجم بهمن. درصد اولیه ۱۶٫۶٪ از مثال مبلغ ۵۰هزار و دریافتی ۴۱۷۰۰ است؛ نرخ مؤثر واقعی قرارداد را وارد کنید. تغییر تنظیمات، رکوردهای ثبت‌شده را بازنویسی نمی‌کند.</p>
      <label className="flex gap-2"><input type="checkbox" checked={settings.scheduleConfirmed} onChange={e => setSettings({ ...settings, scheduleConfirmed: e.target.checked })} />برنامهٔ زمانی را با قرارداد بررسی کرده‌ام</label>
      {canWrite && <button disabled={busy} className="mt-3 rounded-lg bg-blue-700 text-white px-4 py-2" onClick={() => void run(() => snappFinanceService.saveSettings(settings))}>ذخیرهٔ تنظیمات</button>}
    </details>}
    {editing && <div className="fixed inset-0 z-50 bg-black/40 flex justify-center items-center p-4"><div role="dialog" aria-modal="true" className="bg-white rounded-2xl p-5 w-full max-w-xl max-h-[90vh] overflow-auto space-y-3">
      <h2 className="font-bold">حساب معاملهٔ {editing.title}</h2><label className="block">درصد کارمزد<NumericInput decimal min={0} max={100} className={input} value={fee} onValueChange={setFee} /></label>
      <label className="block">موعد دریافت طبق پرتال<PersianDatePicker value={expected} onChange={setExpected} /></label>
      <input className={`${input} w-full`} placeholder="شناسه یا شماره پیگیری" value={reference} onChange={e => setReference(e.target.value)} />
      <textarea className={`${input} w-full`} placeholder="یادداشت مالی" value={note} onChange={e => setNote(e.target.value)} />
      <button disabled={busy || !expected || fee === ''} className="bg-blue-700 text-white rounded-lg p-2" onClick={() => void run(() => snappFinanceService.update(editing.sourceKey, { feePercent: Number(fee), expectedAt: `${expected}T12:00:00+03:30`, reference, note }))}>ذخیرهٔ موعد و کارمزد</button>
      <hr /><h3 className="font-bold">ثبت یک واریز واقعی جدید</h3><p className="text-xs text-gray-500">برای واریز جزئی، فقط مبلغ همین مرحله را وارد کنید؛ واریزهای قبلی حفظ می‌شوند.</p>
      <NumericInput thousands min={0} className={`${input} w-full`} value={amount} onValueChange={setAmount} placeholder="مبلغ واریز جدید به تومان" />
      <PersianDatePicker value={receivedAt} onChange={setReceivedAt} maxDate={gregorianYmdToday()} />
      <button disabled={busy || !receivedAt || Number(amount) <= 0} className="bg-emerald-700 text-white rounded-lg p-2" onClick={() => void run(() => snappFinanceService.receive(editing.sourceKey, { amount: Number(amount), receivedAt: `${receivedAt}T00:00:00+03:30`, reference, idempotencyKey: receiptKey }))}>ثبت دریافت واقعی</button>
      {editing.receipts.map(r => <div key={r.id} className="flex justify-between text-sm border-t py-2"><span>{date(r.receivedAt)} — {toman(r.amount)} {r.reference}</span><button disabled={busy} className="text-red-600" onClick={() => { if (window.confirm('این واریز اشتباه ثبت شده و باید حذف شود؟')) void run(() => snappFinanceService.removeReceipt(r.id)); }}>حذف ثبت اشتباه</button></div>)}
      <button disabled={busy} className="block text-gray-600" onClick={() => setEditing(null)}>بستن</button>
    </div></div>}
  </div>;
}
