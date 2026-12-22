import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useId,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";

interface Option {
  label: string;
  value: string | number;
  className?: string;
  selectedClassName?: string;
  disabled?: boolean;
}
interface SelectProps {
  label?: string;
  options: Option[];
  value?: string | number;
  onChange: (e: { target: { value: string | number } }) => void;
  error?: string;
  fullWidth?: boolean;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  size?: "sm" | "md";
}

export const Select = ({
  label,
  options,
  value,
  onChange,
  error,
  fullWidth = true,
  className = "",
  placeholder = "انتخاب کنید",
  disabled = false,
  ariaLabel,
  size = "md",
}: SelectProps) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState({
    left: 0,
    top: 0,
    width: 0,
    maxHeight: 240,
  });
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const selected = options.find((o) => o.value === value);
  const open = (last = false) => {
    if (disabled) return;
    const selectedIndex = options.findIndex(
      (o) => o.value === value && !o.disabled,
    );
    const available = options
      .map((o, i) => (o.disabled ? -1 : i))
      .filter((i) => i >= 0);
    setActive(
      selectedIndex >= 0
        ? selectedIndex
        : ((last ? available[available.length - 1] : available[0]) ?? -1),
    );
    setIsOpen(true);
  };
  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange({ target: { value: option.value } });
    setIsOpen(false);
    trigger.current?.focus();
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    const place = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const upward = below < 180 && above > below;
      const maxHeight = Math.max(48, Math.min(240, upward ? above : below));
      const height = Math.min(maxHeight, menu.current?.scrollHeight || 240);
      const width = Math.min(Math.max(rect.width, 160), window.innerWidth - 24);
      setPosition({
        left: Math.max(
          12,
          Math.min(rect.right - width, window.innerWidth - width - 12),
        ),
        top: upward ? rect.top - height - 8 : rect.bottom + 8,
        width,
        maxHeight,
      });
    };
    place();
    window.addEventListener("resize", place);
    const scroll = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) place();
    };
    window.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [isOpen, options.length]);

  useEffect(() => {
    if (!isOpen) return;
    const outside = (event: PointerEvent) => {
      if (
        !trigger.current?.contains(event.target as Node) &&
        !menu.current?.contains(event.target as Node)
      )
        setIsOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [isOpen]);
  useEffect(() => {
    if (isOpen)
      document
        .getElementById(`${id}-option-${active}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, isOpen, id]);

  const keyboard = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape") {
      if (isOpen) {
        event.stopPropagation();
        event.preventDefault();
        setIsOpen(false);
      }
      return;
    }
    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (isOpen) choose(active);
      else open();
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!isOpen) {
        open(event.key === "ArrowUp" || event.key === "End");
        return;
      }
      const indices = options
        .map((o, i) => (o.disabled ? -1 : i))
        .filter((i) => i >= 0);
      const current = indices.indexOf(active);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? indices.length - 1
            : (current +
                (event.key === "ArrowDown" ? 1 : -1) +
                indices.length) %
              indices.length;
      setActive(indices[next] ?? -1);
    } else if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const text =
        Date.now() - search.current.time > 700
          ? event.key
          : search.current.text + event.key;
      search.current = { text, time: Date.now() };
      const index = options.findIndex(
        (o) =>
          !o.disabled &&
          o.label.toLocaleLowerCase().startsWith(text.toLocaleLowerCase()),
      );
      if (index >= 0) {
        if (!isOpen) setIsOpen(true);
        setActive(index);
      }
    }
  };

  return (
    <div
      className={`${fullWidth ? "w-full" : "inline-block"} min-w-0 ${className}`}
    >
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
        </label>
      )}
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={ariaLabel ?? label ?? placeholder}
        aria-expanded={isOpen && !disabled}
        aria-haspopup="listbox"
        aria-controls={isOpen ? `${id}-list` : undefined}
        aria-activedescendant={
          isOpen && active >= 0 ? `${id}-option-${active}` : undefined
        }
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={keyboard}
        onBlur={() => setIsOpen(false)}
        className={`w-full flex items-center justify-between gap-3 rounded-xl border bg-white text-right transition-colors outline-none focus-visible:ring-2 focus-visible:ring-zafting-accent/25 disabled:cursor-not-allowed disabled:opacity-50 ${size === "sm" ? "px-3 py-2 text-sm min-h-10" : "px-4 py-3 text-sm min-h-12"} ${error ? "border-red-500" : isOpen ? "border-zafting-accent ring-1 ring-zafting-accent/20" : "border-gray-200 hover:border-zafting-accent/40"}`}
      >
        <span
          className={`truncate ${selected ? `text-zafting-text ${selected.className || ""}` : "text-gray-400"}`}
        >
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          size={18}
          aria-hidden
          className={`shrink-0 text-gray-400 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen &&
        !disabled &&
        createPortal(
          <div
            ref={menu}
            id={`${id}-list`}
            role="listbox"
            aria-label={ariaLabel ?? label ?? placeholder}
            dir="rtl"
            style={{ position: "fixed", ...position, zIndex: 10000 }}
            onMouseDown={(event) => event.preventDefault()}
            className="overflow-y-auto overscroll-contain rounded-xl border border-zafting-accent/15 bg-white p-1.5 shadow-xl shadow-zafting-accent/10 text-sm font-persian"
          >
            {options.length ? (
              options.map((option, index) => (
                <div
                  key={option.value}
                  id={`${id}-option-${index}`}
                  role="option"
                  aria-selected={value === option.value}
                  aria-disabled={option.disabled}
                  onPointerMove={() => !option.disabled && setActive(index)}
                  onClick={() => choose(index)}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg transition-colors ${option.disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"} ${value === option.value ? option.selectedClassName || "bg-zafting-accent-soft/60 text-zafting-accent font-medium" : active === index ? "bg-zafting-accent/5 text-zafting-text" : `text-gray-700 ${option.className || ""}`}`}
                >
                  <span>{option.label}</span>
                  {value === option.value && (
                    <Check size={16} aria-hidden className="shrink-0" />
                  )}
                </div>
              ))
            ) : (
              <p className="p-4 text-center text-gray-400">موردی یافت نشد</p>
            )}
          </div>,
          document.body,
        )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  );
};
