import type { ClosetCategory } from '../services/closet.service';

export const CATEGORY_LABELS: Record<ClosetCategory, string> = {
  TOP: 'بالاتنه',
  BOTTOM: 'شلوار و دامن',
  DRESS: 'پیراهن و لباس مجلسی',
  MANTO: 'مانتو',
  OUTERWEAR: 'کت و پالتو',
  SHOES: 'کفش',
  BAG: 'کیف',
  SCARF: 'شال و روسری',
  JEWELRY: 'زیورآلات',
  ACCESSORY: 'اکسسوری',
  OTHER: 'سایر',
};

export const categoryLabel = (c: ClosetCategory | null) =>
  c ? CATEGORY_LABELS[c] : 'دسته‌بندی‌نشده';

export const COLOR_LABELS: Record<string, { label: string; hex: string }> = {
  black: { label: 'مشکی', hex: '#1a1a1a' },
  white: { label: 'سفید', hex: '#f5f5f5' },
  gray: { label: 'طوسی', hex: '#9ca3af' },
  beige: { label: 'بژ', hex: '#d9c7a7' },
  brown: { label: 'قهوه‌ای', hex: '#7b5136' },
  red: { label: 'قرمز', hex: '#c0262d' },
  pink: { label: 'صورتی', hex: '#f0a6c0' },
  orange: { label: 'نارنجی', hex: '#ea7a2c' },
  yellow: { label: 'زرد', hex: '#f2cc3d' },
  green: { label: 'سبز', hex: '#3f9a5b' },
  olive: { label: 'زیتونی', hex: '#7d8040' },
  blue: { label: 'آبی', hex: '#3b7ddd' },
  navy: { label: 'سرمه‌ای', hex: '#1f2f5c' },
  purple: { label: 'بنفش', hex: '#7b4fb3' },
  gold: { label: 'طلایی', hex: '#c9a227' },
  silver: { label: 'نقره‌ای', hex: '#b8bcc4' },
  multicolor: { label: 'چندرنگ', hex: 'linear-gradient(135deg,#ea7a2c,#3b7ddd,#3f9a5b)' },
};

export const colorLabel = (c: string) => COLOR_LABELS[c]?.label ?? c;
export const colorHex = (c: string) => COLOR_LABELS[c]?.hex ?? '#ccc';

export const SOURCE_LABELS: Record<string, string> = {
  UPLOAD: 'آپلود کاربر',
  DIVINE_ORDER: 'خرید از دیواین',
  WEB: 'سایت',
  APP: 'اپلیکیشن',
  UNKNOWN: 'نامشخص (قدیمی)',
};

export const formatNum = (n: number | null | undefined) =>
  n == null || !Number.isFinite(n) ? '—' : new Intl.NumberFormat('fa-IR').format(n);

export const formatPct = (r: number) =>
  `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(r * 100)}٪`;
