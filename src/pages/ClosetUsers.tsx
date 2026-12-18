import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Table, type Column } from '../components/common/Table';
import { SearchInput } from '../components/common/SearchInput';
import { closetService, type ClosetAdminUser } from '../services/closet.service';
import { SOURCE_LABELS, formatNum } from '../utils/closetLabels';
import { persianDateTime } from '../utils/closetDates';

const LIMIT = 20;

const ClosetUsers = () => {
  const [rows, setRows] = useState<ClosetAdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await closetService.listUsers({ page, limit: LIMIT, search: search || undefined });
      setRows(res.data);
      setTotal(res.meta.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: Column<ClosetAdminUser>[] = [
    {
      key: 'user',
      title: 'کاربر',
      render: (u) => (
        <Link to={`/users/${u.id}`} className="text-[#1E6F52] hover:underline">
          {u.name || '—'} <span className="text-xs text-gray-400 dir-ltr">({u.mobile})</span>
        </Link>
      ),
    },
    { key: 'signupSource', title: 'کانال ثبت‌نام', render: (u) => SOURCE_LABELS[u.signupSource ?? 'UNKNOWN'] ?? u.signupSource },
    { key: 'items', title: 'لباس‌ها', render: (u) => formatNum(u.items) },
    { key: 'outfits', title: 'ست‌ها', render: (u) => formatNum(u.outfits) },
    {
      key: 'failed',
      title: 'عکس ناموفق',
      render: (u) => (u.failed ? <span className="font-bold text-red-600">{formatNum(u.failed)}</span> : '—'),
    },
    { key: 'lastAt', title: 'آخرین افزودن', render: (u) => persianDateTime(u.lastAt) },
    {
      key: 'actions',
      title: '',
      render: (u) => (
        <Link to={`/closet/items?userId=${u.id}`} className="text-xs text-[#1E6F52] underline">
          مشاهدهٔ کمد
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zafting-text">کاربران دارای کمد</h1>
        <SearchInput onSearch={(v) => { setSearch(v); setPage(1); }} placeholder="موبایل یا نام..." />
      </header>
      <Table
        columns={columns}
        data={rows}
        isLoading={loading}
        emptyMessage="هنوز کاربری لباسی به کمدش اضافه نکرده"
        pagination={{ page, limit: LIMIT, total, onPageChange: setPage }}
      />
    </div>
  );
};

export default ClosetUsers;
