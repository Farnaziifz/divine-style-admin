import DateObject from 'react-date-object';
import gregorian from 'react-date-object/calendars/gregorian';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';

/** Calendar date in Tehran, independent of the operator's browser timezone. */
export function isoToGregorianYmd(value: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const part = (name: string) => parts.find(p => p.type === name)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** تاریخ میلادی YYYY-MM-DD را به رشتهٔ نمایشی شمسی (مثلاً برای پیش‌نمایش) تبدیل می‌کند */
export function formatGregorianYmdToPersianLong(ymd: string): string {
  if (!ymd?.trim()) return '—';
  try {
    const d = new DateObject({
      date: ymd,
      format: 'YYYY-MM-DD',
      calendar: gregorian,
    })
      .convert(persian)
      .setLocale(persian_fa);
    return d.format('DD MMMM YYYY');
  } catch {
    return ymd;
  }
}

/** امروز محلی به صورت YYYY-MM-DD میلادی */
export function gregorianYmdToday(): string {
  const t = new Date();
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, '0');
  const d = String(t.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** n روز بعد از امروز (تقویم محلی کاربر) */
export function gregorianYmdAddDays(days: number): string {
  const t = new Date();
  t.setDate(t.getDate() + days);
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, '0');
  const d = String(t.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

/** سال و ماه شمسیِ همین الان */
export function getCurrentJalaliYearMonth(): { year: number; month: number } {
  const d = new DateObject({ date: new Date(), calendar: persian }).setLocale(persian_fa);
  return { year: d.year, month: d.month.number };
}
