import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, RefreshCw, Trash2, Wand2, AlertTriangle } from 'lucide-react';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { SearchInput } from '../components/common/SearchInput';
import {
  closetService,
  type ClosetAdminItem,
  type ClosetImageStatus,
} from '../services/closet.service';
import { getImageUrl } from '../utils/image';
import { SOURCE_LABELS, categoryLabel, colorHex, colorLabel, formatNum } from '../utils/closetLabels';

const LIMIT = 24;

const STATUS_META: Record<ClosetImageStatus, { label: string; cls: string }> = {
  PENDING: { label: 'در صف', cls: 'bg-gray-100 text-gray-600' },
  PROCESSING: { label: 'در حال پردازش', cls: 'bg-blue-50 text-blue-700' },
  READY: { label: 'آماده', cls: 'bg-green-50 text-green-700' },
  FAILED: { label: 'ناموفق', cls: 'bg-red-50 text-red-700' },
};

const ClosetItems = () => {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as ClosetImageStatus | null) ?? undefined;
  const userId = params.get('userId') ?? undefined;

  const [rows, setRows] = useState<ClosetAdminItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState<ClosetAdminItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await closetService.listItems({ page, limit: LIMIT, search: search || undefined, status, userId });
      setRows(res.data);
      setTotal(res.meta.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = (s?: ClosetImageStatus) => {
    const next = new URLSearchParams(params);
    if (s) next.set('status', s);
    else next.delete('status');
    setParams(next);
    setPage(1);
  };

  const reprocess = async (id: string) => {
    await closetService.reprocess(id);
    void load();
  };

  const reprocessAll = async () => {
    setBusy(true);
    try {
      const r = await closetService.reprocessFailed();
      setNotice(`${formatNum(r.requeued)} عکس دوباره به صف رفت`);
      void load();
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await closetService.removeItem(toDelete.id);
      setToDelete(null);
      void load();
    } finally {
      setBusy(false);
    }
  };

  const lastPage = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zafting-text">لباس‌های کمد کاربران</h1>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput onSearch={(v) => { setSearch(v); setPage(1); }} placeholder="نام، برند یا موبایل..." />
          <button
            onClick={() => void reprocessAll()}
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-[#6B5B54] px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <Wand2 size={16} /> پردازش مجدد همهٔ ناموفق‌ها
          </button>
        </div>
      </header>

      {notice && <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">{notice}</p>}
      {userId && (
        <p className="text-sm text-gray-500">
          فیلتر روی یک کاربر فعال است.{' '}
          <button className="text-[#6B5B54] underline" onClick={() => { const n = new URLSearchParams(params); n.delete('userId'); setParams(n); }}>
            حذف فیلتر
          </button>
        </p>
      )}

      <div className="flex gap-2 text-sm">
        {([undefined, 'PENDING', 'PROCESSING', 'READY', 'FAILED'] as const).map((s) => (
          <button
            key={s ?? 'all'}
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3 py-1 ${status === s ? 'border-[#6B5B54] bg-[#6B5B54] text-white' : 'border-gray-200 bg-white text-gray-600'}`}
          >
            {s ? STATUS_META[s].label : 'همه'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#6B5B54]" size={32} /></div>
      ) : rows.length === 0 ? (
        <p className="py-20 text-center text-gray-400">موردی یافت نشد</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {rows.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="relative aspect-square bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]">
                {item.thumbUrl ? (
                  <img src={getImageUrl(item.thumbUrl)} alt={item.name ?? ''} loading="lazy" className="h-full w-full object-contain" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-gray-400">
                    {item.imageStatus === 'FAILED' ? <AlertTriangle className="text-red-400" /> : <Loader2 className="animate-spin" size={20} />}
                  </div>
                )}
                <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_META[item.imageStatus].cls}`}>
                  {STATUS_META[item.imageStatus].label}
                </span>
              </div>
              <div className="space-y-1.5 p-3 text-xs">
                <p className="truncate font-bold text-gray-800">{item.name || categoryLabel(item.category)}</p>
                <p className="text-gray-500">{categoryLabel(item.category)} · {SOURCE_LABELS[item.source]}</p>
                {item.colors.length > 0 && (
                  <div className="flex gap-1">
                    {item.colors.map((c) => (
                      <span key={c} title={colorLabel(c)} className="h-3.5 w-3.5 rounded-full border border-gray-200" style={{ background: colorHex(c) }} />
                    ))}
                  </div>
                )}
                <button
                  className="block text-[#6B5B54] hover:underline dir-ltr"
                  onClick={() => { const n = new URLSearchParams(params); n.set('userId', item.user.id); setParams(n); setPage(1); }}
                >
                  {item.user.mobile}
                </button>
                {item.imageError && <p className="line-clamp-2 text-[10px] text-red-500" title={item.imageError}>{item.imageError}</p>}
                <div className="flex justify-end gap-1 pt-1">
                  {(item.imageStatus === 'FAILED' || item.imageStatus === 'PENDING') && item.source === 'UPLOAD' && (
                    <button onClick={() => void reprocess(item.id)} title="پردازش مجدد" className="rounded p-1.5 text-gray-500 hover:bg-gray-100">
                      <RefreshCw size={14} />
                    </button>
                  )}
                  <button onClick={() => setToDelete(item)} title="حذف" className="rounded p-1.5 text-red-500 hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">قبلی</button>
          <span>{formatNum(page)} از {formatNum(lastPage)}</span>
          <button disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">بعدی</button>
        </div>
      )}

      <ConfirmModal
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void remove()}
        isLoading={busy}
        title="حذف لباس"
        message="این لباس و عکس‌هایش برای همیشه از کمد کاربر حذف می‌شود. ادامه می‌دهید؟"
        confirmText="حذف"
      />
    </div>
  );
};

export default ClosetItems;
