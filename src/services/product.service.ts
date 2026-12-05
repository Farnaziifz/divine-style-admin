import api from './api';

export type SpecificationValue = string | number | boolean | null;

export interface ProductVariant {
  /** فقط در پاسخ API حاضر است؛ در payload ساخت/ویرایش محصول ارسال نمی‌شود */
  id?: string;
  sku: string;
  size?: string;
  color?: string;
  colorCode?: string;
  stock: number;
  specifications?: Record<string, SpecificationValue>;
  /** قیمت سطح محصول است؛ این مقادیر فقط برای خواندن از پاسخ API آینه می‌شوند (قابل ارسال در ساخت/ویرایش نیستند) */
  price?: number;
  discountPrice?: number;
  discountPercent?: number;
  /** فقط در پاسخ API — واریانت soft-delete شده رو تو UI فیلتر کن */
  isDeleted?: boolean;
}

export interface Category {
  id: string;
  title: string;
  profitMultiplier?: number;
}

export interface Collection {
  id: string;
  title: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  category?: Category;
  collectionIds?: string[];
  collections?: Collection[];
  images: string[];
  variants?: ProductVariant[];
  isFeatured?: boolean;
  showInIntro?: boolean;
  showInRack?: boolean;
  /** کد خودکار محصول (بر اساس بازهٔ کد دسته‌بندی) */
  code: number;
  /** بهای تمام‌شدهٔ خالص (ورودی ادمین) */
  costPrice: number;
  /** ضریب سود این محصول (مستقل از دسته‌بندی) */
  profitMultiplier: number;
  /** قیمت نهایی محاسبه‌شده از فرمول */
  finalPrice: number;
  /** تخفیف دستی روی قیمت نهایی */
  discountPrice?: number;
  discountPercent?: number;
  /** گارانتی محصول (برای فید ترب) */
  guarantee?: string;
  /** تیتر سئو — اگر خالی باشد، فرانت از نام محصول استفاده می‌کند */
  metaTitle?: string;
  /** توضیحات متا برای موتورهای جستجو */
  metaDescription?: string;
  /** اولین باری که این محصول توی شبکه‌های اجتماعی پست شد (از تقویم محتوایی) */
  contentPostedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductUpsertPayload {
  title: string;
  description: string;
  categoryId: string;
  collectionIds?: string[];
  images: string[];
  variants?: ProductVariant[];
  isFeatured?: boolean;
  showInIntro?: boolean;
  showInRack?: boolean;
  costPrice: number;
  profitMultiplier?: number;
  discountPrice?: number;
  discountPercent?: number;
  guarantee?: string;
  metaTitle?: string;
  metaDescription?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  lastPage: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  collectionId?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
}

export const ADMIN_PRODUCT_SORTS = [
  'stock_desc',
  'variant_stock_desc',
  'stock_asc',
  'price_desc',
  'price_asc',
  'newest',
  'oldest',
  'best_selling',
] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

export type AdminStockStatus = 'all' | 'in_stock' | 'low_stock' | 'partial' | 'out_of_stock';

export interface AdminProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  collectionId?: string;
  stockStatus?: AdminStockStatus;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  hasDiscount?: boolean;
  isFeatured?: boolean;
  showInIntro?: boolean;
  showInRack?: boolean;
  sort?: AdminProductSort;
}

export interface AdminProductListResponse extends PaginatedResponse<Product> {
  facets: { sizes: string[]; colors: string[] };
}

export interface OutOfStockProduct {
  id: string;
  title: string;
  code: number;
  images: string[];
  outOfStockNotifiedAt: string | null;
  category: Category | null;
  variants: Array<{
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    stock: number;
  }>;
}

export const productService = {
  create: async (data: ProductUpsertPayload): Promise<Product> => {
    const response = await api.post('/products', data);
    return response.data;
  },

  getAll: async (params?: ProductListParams): Promise<PaginatedResponse<Product>> => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  getAdminList: async (params: AdminProductListParams): Promise<AdminProductListResponse> => {
    const response = await api.get('/products/admin-list', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Product> => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  update: async (id: string, data: Partial<ProductUpsertPayload>): Promise<Product> => {
    const response = await api.patch(`/products/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  getOutOfStock: async (): Promise<OutOfStockProduct[]> => {
    const response = await api.get('/products/out-of-stock');
    return response.data;
  },

  recalculatePrices: async (): Promise<{ updatedCount: number }> => {
    const response = await api.post('/products/recalculate-prices');
    return response.data;
  },

  updateVariantStock: async (
    productId: string,
    variantId: string,
    stock: number,
  ): Promise<ProductVariant> => {
    const response = await api.patch(
      `/products/${productId}/variants/${variantId}/stock`,
      { stock },
    );
    return response.data;
  },
};
