import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  onSearch: (value: string) => void;
  placeholder?: string;
  className?: string;
  initialValue?: string;
}

export const SearchInput = ({
  onSearch,
  placeholder = 'جستجو...',
  className = '',
  initialValue = '',
}: SearchInputProps) => {
  const [value, setValue] = useState(initialValue);
  const [syncedValue, setSyncedValue] = useState(initialValue);
  const lastSentRef = useRef(initialValue);
  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;

  // اگر مقدار از بیرون عوض شد (پاک کردن فیلترها / دکمهٔ back) فیلد را هم‌گام کن
  if (syncedValue !== initialValue) {
    setSyncedValue(initialValue);
    if (initialValue !== value.trim()) setValue(initialValue);
  }

  useEffect(() => {
    if (value === lastSentRef.current) return;

    const timer = setTimeout(() => {
      lastSentRef.current = value;
      onSearchRef.current(value);
    }, 500);

    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className={`relative ${className}`}>
      <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-full pr-10 pl-10 py-3 rounded-xl border border-gray-200 focus:border-[#1E6F52] outline-none transition-all"
      />
      {value && (
        <button
          onClick={() => { setValue(''); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};
