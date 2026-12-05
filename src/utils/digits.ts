const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** ارقام فارسی و عربی را به انگلیسی تبدیل می‌کند؛ بقیهٔ کاراکترها دست‌نخورده می‌مانند */
export const toEnglishDigits = (str: string): string =>
  str
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));

/**
 * ورودی کاربر را به رشتهٔ عددی انگلیسی تبدیل می‌کند و هر چیز غیرعددی را حذف می‌کند.
 * در حالت اعشاری، «.»، «٫» (ممیز فارسی) و «/» ممیز حساب می‌شوند.
 * جداکنندهٔ هزارگان («,»، «٬»، «،») همیشه حذف می‌شود.
 */
export const sanitizeNumber = (input: string, decimal = false): string => {
  const english = toEnglishDigits(input);
  if (!decimal) {
    // اگر انتهای متن کسر اعشاری باشد حذفش کن؛ چسباندن آن به عدد مقدار را ۱۰ یا ۱۰۰ برابر می‌کند
    return english.replace(/[.٫]\d{0,2}$/, '').replace(/[^0-9]/g, '');
  }

  const cleaned = english.replace(/[٫/]/g, '.').replace(/[^0-9.]/g, '');
  const [integer, ...rest] = cleaned.split('.');
  if (rest.length === 0) return integer;
  return `${integer || '0'}.${rest.join('')}`;
};

/** رشتهٔ رقمی را سه‌رقم سه‌رقم جدا می‌کند (بدون تبدیل به Number تا دقت از دست نرود) */
export const groupThousands = (digits: string): string =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
