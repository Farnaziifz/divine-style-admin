import { Select } from '../common/Select';
import { useEffect } from 'react';
import { PersianDatePicker } from '../common/PersianDatePicker';
import { NumericInput } from '../common/NumericInput';
import { snappFinanceService } from '../../services/snappFinance.service';

export interface ManualPayment { method: 'CASH' | 'CARD' | 'SNAPPPAY'; fee: string; expected: string; reference: string }

export function SnappPaymentFields({ value, onChange }: { value: ManualPayment; onChange: (v: ManualPayment) => void }) {
  useEffect(() => {
    if (value.method !== 'SNAPPPAY' || value.fee !== '') return;
    let cancelled = false;
    snappFinanceService.settings().then(s => { if (!cancelled) onChange({ ...value, fee: String(s.feePercent) }); }).catch(() => {});
    return () => { cancelled = true; };
  }, [value, onChange]);
  const input = 'w-full rounded-xl border border-gray-200 p-3 bg-white';
  return <div className="sm:col-span-2 rounded-xl border border-zafting-accent/15 bg-zafting-accent/5 p-4 space-y-3">
    <label className="block text-sm">روش پرداخت
      <Select value={value.method} onChange={e => onChange({ ...value, method: e.target.value as ManualPayment['method'] })} options={[{ value: 'CASH', label: 'نقدی / انتقال وجه' }, { value: 'CARD', label: 'کارت‌خوان' }, { value: 'SNAPPPAY', label: 'لینک پرداخت اسنپ‌پی' }]} ariaLabel="روش پرداخت"  />
    </label>
    {value.method === 'SNAPPPAY' && <>
      <p className="text-sm text-zafting-text">تاریخ فروش را برابر تاریخ پرداخت موفق اسنپ‌پی انتخاب کنید؛ درآمد در همان ماه ثبت می‌شود. موعد دریافت پول مستقل است.</p>
      <label className="block text-sm">درصد مؤثر کارمزد اسنپ‌پی (شامل کسورات قراردادی)
        <NumericInput decimal min={0} max={100} className={input} value={value.fee} onValueChange={fee => onChange({ ...value, fee })} />
      </label>
      <label className="block text-sm">موعد اعلام‌شده در پرتال (اختیاری؛ در نبود آن طبق الگوی تنظیمات برآورد می‌شود)
        <PersianDatePicker value={value.expected} onChange={expected => onChange({ ...value, expected })} />
      </label>
      <label className="block text-sm">شناسهٔ تراکنش یا سفارش لینک پرداخت
        <input className={input} value={value.reference} onChange={e => onChange({ ...value, reference: e.target.value })} />
      </label>
    </>}
  </div>;
}
