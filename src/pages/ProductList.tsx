import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ADMIN_PRODUCT_SORTS,
  productService,
  type AdminProductSort,
  type AdminStockStatus,
  type Product,
} from '../services/product.service';
import { collectionService, type Collection } from '../services/collection.service';
import { SearchInput } from '../components/common/SearchInput';
import { categoryService, type Category } from '../services/category.service';
import { Table, type Column } from '../components/common/Table';
import { Select } from '../components/common/Select';
import { Plus, Loader2, Trash2, Edit2, Eye, RefreshCw, Check, AlertCircle } from 'lucide-react';
import { getImageUrl } from '../utils/image';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { NumericInput } from '../components/common/NumericInput';

const LIMIT = 10;

const SORT_LABELS: Record<AdminProductSort, string> = {
  stock_desc: 'بیشترین موجودی کل',
  variant_stock_desc: 'بیشترین موجودی یک واریانت',
  stock_asc: 'کمترین موجودی',
  price_desc: 'قیمت: زیاد به کم',
  price_asc: 'قیمت: کم به زیاد',
  newest: 'جدیدترین',
  oldest: 'قدیمی‌ترین',
  best_selling: 'پرفروش‌ترین',
};
const DEFAULT_SORT: AdminProductSort = 'stock_desc';

const STOCK_FILTERS: { label: string; value: AdminStockStatus }[] = [
  { label: 'همه', value: 'all' },
  { label: 'فقط موجود', value: 'in_stock' },
  { label: 'کم‌موجودی (۱ تا ۳)', value: 'low_stock' },
  { label: 'سایز/رنگ تمام‌شده', value: 'partial' },
  { label: 'ناموجود', value: 'out_of_stock' },
];

const FLAG_OPTIONS = [
  { label: 'همه محصولات', value: '' },
  { label: 'منتخب', value: 'isFeatured' },
  { label: 'نمایش در اینترو', value: 'showInIntro' },
  { label: 'نمایش در رگال', value: 'showInRack' },
];

const DISCOUNT_OPTIONS = [
  { label: 'با و بدون تخفیف', value: '' },
  { label: 'فقط تخفیف‌دار', value: 'true' },
  { label: 'بدون تخفیف', value: 'false' },
];

const FILTER_KEYS = [
  'search',
  'categoryId',
  'collectionId',
  'stockStatus',
  'size',
  'color',
  'minPrice',
  'maxPrice',
  'hasDiscount',
  'flag',
] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

/** فیلد قیمت؛ با خروج از فیلد یا Enter اعمال می‌شود */
const PriceFilter = ({
  value,
  placeholder,
  onCommit,
}: {
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}) => {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  // وقتی مقدار از بیرون عوض شد (پاک کردن فیلترها / دکمهٔ back) پیش‌نویس را هم‌گام کن
  if (committed !== value) {
    setCommitted(value);
    setDraft(value);
  }

  return (
    <NumericInput
      thousands
      value={draft}
      onValueChange={setDraft}
      onBlur={() => draft !== value && onCommit(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:border-[#1E6F52] outline-none"
    />
  );
};

const ProductList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get('page') || '1');
  const sortParam = searchParams.get('sort') as AdminProductSort;
  const sort = ADMIN_PRODUCT_SORTS.includes(sortParam) ? sortParam : DEFAULT_SORT;
  const filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']),
  ) as Record<FilterKey, string>;
  const stockStatus = (filters.stockStatus || 'all') as AdminStockStatus;
  const hasActiveFilters = FILTER_KEYS.some((key) => filters[key]);
  const queryKey = searchParams.toString();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [facets, setFacets] = useState<{ sizes: string[]; colors: string[] }>({
    sizes: [],
    colors: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(page);
  // پاسخ‌های دیررسِ فیلتر قبلی نباید روی نتیجهٔ جدید بنویسند
  const requestRef = useRef(0);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productIdToDelete, setProductIdToDelete] = useState<string | null>(null);
  const [isRecalcModalOpen, setIsRecalcModalOpen] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [recalcMessage, setRecalcMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [savingVariantIds, setSavingVariantIds] = useState<Set<string>>(new Set());
  const [stockErrors, setStockErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    categoryService
      .getAll(1, 100)
      .then((res) => setCategories(res.data))
      .catch((error) => console.error(error));
    collectionService
      .getAll(1, 100)
      .then((res) => setCollections(res.data))
      .catch((error) => console.error(error));
  }, []);

  const fetchProducts = useCallback(async () => {
    const requestId = ++requestRef.current;
    setIsLoading(true);
    setLoadError(false);
    const params = new URLSearchParams(queryKey);
    const text = (key: FilterKey) => params.get(key) || undefined;
    const number = (key: FilterKey) => (params.get(key) ? Number(params.get(key)) : undefined);
    const flag = params.get('flag');
    try {
      const response = await productService.getAdminList({
        page: Number(params.get('page') || '1'),
        limit: LIMIT,
        sort: ADMIN_PRODUCT_SORTS.find((s) => s === params.get('sort')) ?? DEFAULT_SORT,
        search: text('search'),
        categoryId: text('categoryId'),
        collectionId: text('collectionId'),
        stockStatus: text('stockStatus') as AdminStockStatus | undefined,
        size: text('size'),
        color: text('color'),
        minPrice: number('minPrice'),
        maxPrice: number('maxPrice'),
        hasDiscount: params.get('hasDiscount') ? params.get('hasDiscount') === 'true' : undefined,
        isFeatured: flag === 'isFeatured' || undefined,
        showInIntro: flag === 'showInIntro' || undefined,
        showInRack: flag === 'showInRack' || undefined,
      });
      if (requestId !== requestRef.current) return;
      setProducts(response.data);
      setTotal(response.meta.total);
      setCurrentPage(response.meta.page);
      setFacets(response.facets);
    } catch (error) {
      if (requestId !== requestRef.current) return;
      console.error(error);
      setProducts([]);
      setTotal(0);
      setLoadError(true);
    } finally {
      if (requestId === requestRef.current) setIsLoading(false);
    }
  }, [queryKey]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  /** هر تغییر فیلتر یا مرتب‌سازی به صفحهٔ اول برمی‌گردد */
  const updateParams = (
    updates: Partial<Record<FilterKey | 'sort', string>> & { page?: number },
  ) => {
    const { page: nextPage = 1, ...values } = updates;
    const next = new URLSearchParams(searchParams);
    Object.entries(values).forEach(([key, value]) => {
      const isDefault =
        !value ||
        (key === 'sort' && value === DEFAULT_SORT) ||
        (key === 'stockStatus' && value === 'all');
      if (isDefault) next.delete(key);
      else next.set(key, value);
    });
    if (nextPage > 1) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    [...FILTER_KEYS, 'page'].forEach((key) => next.delete(key));
    setSearchParams(next);
  };

  const handleDeleteClick = (id: string) => {
    setProductIdToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (productIdToDelete) {
      try {
        await productService.delete(productIdToDelete);
        fetchProducts();
        setProductIdToDelete(null);
        setIsDeleteModalOpen(false);
      } catch (error) {
        console.error('Failed to delete product:', error);
      }
    }
  };

  const handleDeleteCancel = () => {
    setProductIdToDelete(null);
    setIsDeleteModalOpen(false);
  };

  const handleRecalculateConfirm = async () => {
    setIsRecalcModalOpen(false);
    setIsRecalculating(true);
    setRecalcMessage(null);
    try {
      const { updatedCount } = await productService.recalculatePrices();
      setRecalcMessage({
        type: 'success',
        text: `قیمت ${updatedCount.toLocaleString('fa-IR')} محصول موجود به‌روزرسانی شد.`,
      });
      fetchProducts();
    } catch (error) {
      console.error('Failed to recalculate prices:', error);
      setRecalcMessage({ type: 'error', text: 'به‌روزرسانی قیمت‌ها با خطا مواجه شد.' });
    } finally {
      setIsRecalculating(false);
    }
  };

  const formatPrice = (value: number) =>
    value.toLocaleString('fa-IR', { maximumFractionDigits: 0 });

  const clearMapEntry = (map: Record<string, string>, key: string): Record<string, string> => {
    const next = { ...map };
    delete next[key];
    return next;
  };

  const handleStockSave = async (productId: string, variantId: string, currentStock: number) => {
    const draft = stockDrafts[variantId];
    if (draft === undefined) return;
    // فیلد خالی یعنی «منصرف شدم»، نه موجودی صفر
    if (draft === '') {
      setStockDrafts((prev) => clearMapEntry(prev, variantId));
      return;
    }
    const nextStock = Number(draft);
    if (!Number.isFinite(nextStock) || nextStock < 0 || Math.trunc(nextStock) !== nextStock) {
      setStockErrors((prev) => ({ ...prev, [variantId]: 'عدد صحیح و مثبت وارد کن' }));
      return;
    }
    if (nextStock === currentStock) {
      setStockDrafts((prev) => clearMapEntry(prev, variantId));
      return;
    }
    setStockErrors((prev) => clearMapEntry(prev, variantId));
    setSavingVariantIds((prev) => new Set(prev).add(variantId));
    try {
      await productService.updateVariantStock(productId, variantId, nextStock);
      setProducts((prev) =>
        prev.map((p) =>
          p.id !== productId
            ? p
            : {
                ...p,
                variants: (p.variants ?? []).map((v) =>
                  v.id === variantId ? { ...v, stock: nextStock } : v,
                ),
              },
        ),
      );
      setStockDrafts((prev) => clearMapEntry(prev, variantId));
    } catch (error) {
      console.error('Failed to update variant stock:', error);
      setStockErrors((prev) => ({ ...prev, [variantId]: 'ذخیره نشد، دوباره امتحان کن' }));
    } finally {
      setSavingVariantIds((prev) => {
        const next = new Set(prev);
        next.delete(variantId);
        return next;
      });
    }
  };

  const columns: Column<Product>[] = [
    {
      key: 'code',
      title: 'کد محصول',
      render: (item) => <span className="font-mono text-sm">{item.code}</span>,
    },
    {
      key: 'image',
      title: 'تصویر',
      render: (item) => (
        <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100">
          {item.images && item.images.length > 0 && (
            <img
              src={getImageUrl(item.images[0])}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      ),
    },
    {
      key: 'title',
      title: 'عنوان',
      render: (item) => (
        <div className="flex items-center gap-2 flex-wrap">
          <span>{item.title}</span>
          {item.isFeatured && (
            <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-800 rounded-full">
              منتخب
            </span>
          )}
          {item.showInIntro && (
            <span className="px-2 py-0.5 text-xs font-medium bg-sky-100 text-sky-800 rounded-full">
              اینترو
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      title: 'دسته بندی',
      render: (item) => item.category?.title || 'نامشخص',
    },
    {
      key: 'collection',
      title: 'کالکشن',
      render: (item) => item.collections?.[0]?.title || 'نامشخص',
    },
    {
      key: 'finalPrice',
      title: 'قیمت نهایی (تومان)',
      render: (item) => (
        <span className="font-medium">{formatPrice(Number(item.finalPrice))}</span>
      ),
    },
    {
      key: 'stock',
      title: 'موجودی',
      render: (item) => {
        const activeVariants = (item.variants ?? []).filter((v) => !v.isDeleted);
        if (activeVariants.length === 0) {
          return <span className="text-gray-400 text-sm">بدون واریانت</span>;
        }
        const totalStock = activeVariants.reduce((sum, v) => sum + v.stock, 0);
        return (
          <div className="flex flex-col gap-1.5 min-w-36">
            <span
              className={`self-start px-2 py-0.5 text-xs font-medium rounded-full ${
                totalStock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {totalStock > 0 ? `مجموع: ${totalStock.toLocaleString('fa-IR')}` : 'ناموجود'}
            </span>
            {activeVariants.map((v) => {
              const variantId = v.id ?? v.sku;
              const label = [v.size, v.color].filter(Boolean).join(' / ') || 'پیش‌فرض';
              const isSaving = savingVariantIds.has(variantId);
              const error = stockErrors[variantId];
              const value = stockDrafts[variantId] ?? String(v.stock);
              return (
                <div key={variantId} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 truncate max-w-20" title={label}>
                    {label}
                  </span>
                  <NumericInput
                    min={0}
                    value={value}
                    disabled={isSaving || !v.id}
                    onValueChange={(next) =>
                      setStockDrafts((prev) => ({ ...prev, [variantId]: next }))}
                    onBlur={() => v.id && handleStockSave(item.id, v.id, v.stock)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    className={`w-16 px-2 py-1 rounded-lg border text-sm outline-none ${
                      error
                        ? 'border-red-300 focus:border-red-400'
                        : 'border-gray-200 focus:border-[#1E6F52]'
                    } ${v.stock === 0 ? 'text-red-600' : ''}`}
                  />
                  {isSaving ? (
                    <Loader2 size={14} className="animate-spin text-gray-400" />
                  ) : error ? (
                    <span title={error}>
                      <AlertCircle size={14} className="text-red-500" />
                    </span>
                  ) : (
                    <Check size={14} className="text-transparent" />
                  )}
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'actions',
      title: 'عملیات',
      render: (item) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/products/${item.id}`)}
            className="p-1 text-gray-500 hover:bg-gray-100 rounded"
            title="مشاهده جزئیات"
          >
            <Eye size={18} />
          </button>
          <button
            onClick={() => navigate(`/products/${item.id}/edit`)}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
            title="ویرایش"
          >
            <Edit2 size={18} />
          </button>
          <button
            onClick={() => handleDeleteClick(item.id)}
            className="p-1 text-red-600 hover:bg-red-50 rounded"
            title="حذف"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-800">مدیریت محصولات</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRecalcModalOpen(true)}
            disabled={isRecalculating}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {isRecalculating ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <RefreshCw size={18} />
            )}
            <span>به‌روزرسانی قیمت محصولات موجود</span>
          </button>
          <button
            onClick={() => navigate('create')}
            className="flex items-center gap-2 bg-zafting-accent text-white px-4 py-2 rounded-lg hover:bg-zafting-accent/90 transition-colors"
          >
            <Plus size={20} />
            <span>افزودن محصول</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex gap-3 flex-wrap items-center">
          <SearchInput
            className="flex-1 min-w-64 [&_input]:bg-white"
            placeholder="جستجو در نام، کد یا SKU محصول..."
            initialValue={filters.search}
            onSearch={(value) => {
              if (value.trim() !== filters.search) updateParams({ search: value.trim() });
            }}
          />
          <div className="w-64">
            <Select
              value={sort}
              onChange={(e) => updateParams({ sort: String(e.target.value) })}
              options={ADMIN_PRODUCT_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
            />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap" role="group" aria-label="وضعیت موجودی">
          {STOCK_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={stockStatus === option.value}
              onClick={() => updateParams({ stockStatus: option.value })}
              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                stockStatus === option.value
                  ? 'bg-[#1E6F52] border-[#1E6F52] text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Select
            value={filters.categoryId}
            onChange={(e) => updateParams({ categoryId: String(e.target.value) })}
            options={[
              { label: 'همه دسته‌بندی‌ها', value: '' },
              ...categories.map((c) => ({ label: c.title, value: c.id })),
            ]}
          />
          <Select
            value={filters.collectionId}
            onChange={(e) => updateParams({ collectionId: String(e.target.value) })}
            options={[
              { label: 'همه کالکشن‌ها', value: '' },
              ...collections.map((c) => ({ label: c.title, value: c.id })),
            ]}
          />
          <Select
            value={filters.size}
            onChange={(e) => updateParams({ size: String(e.target.value) })}
            options={[
              { label: 'همه سایزها', value: '' },
              ...facets.sizes.map((v) => ({ label: v, value: v })),
            ]}
          />
          <Select
            value={filters.color}
            onChange={(e) => updateParams({ color: String(e.target.value) })}
            options={[
              { label: 'همه رنگ‌ها', value: '' },
              ...facets.colors.map((v) => ({ label: v, value: v })),
            ]}
          />
          <PriceFilter
            value={filters.minPrice}
            placeholder="قیمت از (تومان)"
            onCommit={(value) => updateParams({ minPrice: value })}
          />
          <PriceFilter
            value={filters.maxPrice}
            placeholder="قیمت تا (تومان)"
            onCommit={(value) => updateParams({ maxPrice: value })}
          />
          <Select
            value={filters.hasDiscount}
            onChange={(e) => updateParams({ hasDiscount: String(e.target.value) })}
            options={DISCOUNT_OPTIONS}
          />
          <Select
            value={filters.flag}
            onChange={(e) => updateParams({ flag: String(e.target.value) })}
            options={FLAG_OPTIONS}
          />
        </div>

        <div className="flex items-center justify-between gap-3 text-sm text-gray-500">
          <span>{isLoading ? '...' : `${total.toLocaleString('fa-IR')} محصول`}</span>
          {hasActiveFilters && (
            <button type="button" onClick={clearFilters} className="text-[#1E6F52] underline">
              پاک کردن فیلترها
            </button>
          )}
        </div>
        {(filters.size || filters.color) && (
          <p className="text-xs text-gray-500">
            وضعیت و مرتب‌سازی موجودی فقط روی سایز/رنگ انتخاب‌شده حساب می‌شود.
          </p>
        )}
      </div>

      {loadError && (
        <div className="rounded-xl p-4 text-sm border bg-red-50 border-red-100 text-red-700">
          دریافت لیست محصولات با خطا مواجه شد.{' '}
          <button type="button" onClick={fetchProducts} className="underline">
            تلاش دوباره
          </button>
        </div>
      )}

      {recalcMessage && (
        <div
          className={`rounded-xl p-4 text-sm border ${
            recalcMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
              : 'bg-red-50 border-red-100 text-red-700'
          }`}
        >
          {recalcMessage.text}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="animate-spin text-zafting-accent" size={32} />
          </div>
        ) : (
          <Table
            data={products}
            columns={columns}
            emptyMessage="محصولی با این فیلترها پیدا نشد"
            pagination={{
              page: currentPage,
              limit: LIMIT,
              total,
              onPageChange: (p) => updateParams({ page: p }),
            }}
          />
        )}
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="حذف محصول"
        message="آیا از حذف این محصول اطمینان دارید؟ این عمل غیرقابل بازگشت است."
      />

      <ConfirmModal
        isOpen={isRecalcModalOpen}
        onClose={() => setIsRecalcModalOpen(false)}
        onConfirm={handleRecalculateConfirm}
        title="به‌روزرسانی قیمت محصولات موجود"
        message="قیمت نهایی همهٔ محصولاتی که حداقل یک واریانت با موجودی دارند، بر اساس هزینه بسته‌بندی و مالیات فعلی دوباره محاسبه می‌شود. ادامه می‌دهید؟"
      />
    </div>
  );
};

export default ProductList;
