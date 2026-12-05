import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { closetService, type ClosetSettings as Settings } from '../services/closet.service';
import { NumericInput } from '../components/common/NumericInput';

const ClosetSettings = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    closetService.getSettings().then(setSettings).catch(() => setMessage({ ok: false, text: 'دریافت تنظیمات ناموفق بود' }));
  }, []);

  if (!settings) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#6B5B54]" size={32} /></div>;
  }

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      setSettings(await closetService.updateSettings(settings));
      setMessage({ ok: true, text: 'تنظیمات ذخیره شد' });
    } catch {
      setMessage({ ok: false, text: 'ذخیره ناموفق بود' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-zafting-text">تنظیمات کمد دیجیتال</h1>

      <section className="space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <label className="flex items-start justify-between gap-4">
          <span>
            <b className="block text-sm">فعال بودن کمد دیجیتال</b>
            <span className="text-xs text-gray-500">با خاموش شدن، افزودن لباس جدید در اپ متوقف می‌شود (لباس‌های قبلی دیده می‌شوند).</span>
          </span>
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[#6B5B54]" checked={settings.enabled} onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })} />
        </label>

        <label className="flex items-start justify-between gap-4">
          <span>
            <b className="block text-sm">تگ‌گذاری خودکار با هوش مصنوعی</b>
            <span className="text-xs text-gray-500">دسته، رنگ و فصل لباس را از روی عکس تشخیص می‌دهد. هر عکس یک بار هزینهٔ vision API دارد.</span>
          </span>
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[#6B5B54]" checked={settings.aiTagging} onChange={(e) => setSettings({ ...settings, aiTagging: e.target.checked })} />
        </label>

        <label className="block">
          <b className="block text-sm">حداکثر لباس برای هر کاربر</b>
          <span className="text-xs text-gray-500">برای کنترل هزینهٔ ذخیره‌سازی و پردازش (۱۰ تا ۵۰۰۰).</span>
          <NumericInput
            min={10}
            max={5000}
            value={settings.maxItemsPerUser}
            onValueChange={(v) => setSettings({ ...settings, maxItemsPerUser: Number(v) })}
            className="mt-2 w-40 rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
        </label>

        <div className="flex items-center gap-3">
          <button onClick={() => void save()} disabled={saving} className="flex items-center gap-2 rounded-lg bg-[#6B5B54] px-5 py-2 text-sm text-white disabled:opacity-50">
            {saving && <Loader2 size={14} className="animate-spin" />} ذخیره
          </button>
          {message && <span className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>{message.text}</span>}
        </div>
      </section>
    </div>
  );
};

export default ClosetSettings;
