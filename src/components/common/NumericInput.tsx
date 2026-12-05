import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
} from 'react';
import { groupThousands, sanitizeNumber } from '../../utils/digits';

export interface NumericInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'defaultValue' | 'onChange' | 'type' | 'min' | 'max'
  > {
  value: string | number | null | undefined;
  /** همیشه رشتهٔ عددی با ارقام انگلیسی (یا رشتهٔ خالی) برمی‌گرداند */
  onValueChange: (value: string) => void;
  decimal?: boolean;
  /** نمایش با جداکنندهٔ هزارگان (فقط عدد صحیح) */
  thousands?: boolean;
  min?: number;
  max?: number;
}

/**
 * ورودی عددی که با کیبرد فارسی/عربی هم کار می‌کند.
 * از type="number" استفاده نمی‌کنیم چون مرورگر ارقام فارسی را کلاً رد می‌کند.
 */
export const NumericInput = ({
  value,
  onValueChange,
  decimal = false,
  thousands = false,
  min,
  max,
  maxLength,
  onBlur,
  className = '',
  style,
  ...props
}: NumericInputProps) => {
  const ref = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);
  // متن در حال تایپ؛ تا «2.» یا فیلد خالی وسط تایپ با مقدار والد بازنویسی نشود
  const [draft, setDraft] = useState<string | null>(null);

  const external = value === null || value === undefined ? '' : String(value);
  const useDraft =
    draft !== null &&
    (draft === '' || (external !== '' && Number(draft) === Number(external)));
  const raw = useDraft ? draft : external;
  const display = thousands ? groupThousands(raw) : raw;

  // بعد از تبدیل ارقام، مکان‌نما سر جای خودش بماند
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && caretRef.current !== null && document.activeElement === el) {
      el.setSelectionRange(caretRef.current, caretRef.current);
    }
    caretRef.current = null;
  });

  // معادل اعتبارسنجی min/max در type="number" هنگام submit فرم
  useEffect(() => {
    let message = '';
    if (raw !== '') {
      const n = Number(raw);
      if (min !== undefined && n < min) message = `حداقل مقدار ${min} است`;
      else if (max !== undefined && n > max) message = `حداکثر مقدار ${max} است`;
    }
    ref.current?.setCustomValidity(message);
  }, [raw, min, max]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const typed = e.target.value;
    const caret = e.target.selectionStart ?? typed.length;
    let next = sanitizeNumber(typed, decimal);
    if (maxLength !== undefined) next = next.slice(0, maxLength);

    // تعداد کاراکترهای معنادار قبل از مکان‌نما، سپس نگاشت آن روی متن نمایشی
    const before = sanitizeNumber(typed.slice(0, caret), decimal).length;
    const nextDisplay = thousands ? groupThousands(next) : next;
    let position = 0;
    for (let seen = 0; position < nextDisplay.length && seen < before; position++) {
      if (nextDisplay[position] !== ',') seen++;
    }
    caretRef.current = position;

    // اگر چیزی غیرعددی تایپ شده باشد state تغییر نمی‌کند؛ DOM را دستی برگردان
    e.target.value = nextDisplay;
    e.target.setSelectionRange(position, position);

    setDraft(next);
    if (next !== raw) onValueChange(next);
  };

  return (
    <input
      // عدد همیشه چپ‌به‌راست نمایش داده شود («2.» نباید «.2» دیده شود)؛ placeholder فارسی راست‌به‌چپ می‌ماند
      dir={raw ? 'ltr' : 'rtl'}
      {...props}
      className={className}
      style={className.includes('text-left') ? style : { textAlign: 'right', ...style }}
      ref={ref}
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      autoComplete={props.autoComplete ?? 'off'}
      value={display}
      onChange={handleChange}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
    />
  );
};
