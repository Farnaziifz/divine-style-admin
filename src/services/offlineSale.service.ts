import api from './api';

export interface OfflineSaleItem {
  id: string;
  productId: string;
  productVariantId: string;
  sku: string;
  title: string;
  quantity: number;
  unitPrice: string;
  unitCostPrice: string;
  createdAt: string;
}

export interface OfflineSale {
  id: string;
  channel: string;
  paymentMethod?: 'CASH' | 'CARD' | 'SNAPPPAY';
  paymentReference?: string;
  snappFeeAmount?: string;
  snappFinance?: { feePercent: string; expectedAt: string | null; expectedSource?: string };
  commissionPercent: string | null;
  discountAmount: string;
  totalAmount: string;
  commissionAmount: string;
  payableAmount: string;
  netAmount: string;
  costOfGoods: string;
  note: string | null;
  soldAt: string;
  createdAt: string;
  updatedAt: string;
  customer?: { mobile: string; name: string | null } | null;
  items: OfflineSaleItem[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    lastPage: number;
  };
}

export interface CreateOfflineSaleItemPayload {
  productId: string;
  productVariantId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateOfflineSalePayload {
  paymentMethod?: 'CASH' | 'CARD' | 'SNAPPPAY';
  paymentReference?: string;
  snappFeePercent?: number;
  snappExpectedAt?: string;
  channel: string;
  commissionPercent?: number;
  discountAmount?: number;
  note?: string;
  soldAt?: string;
  customerMobile?: string;
  customerName?: string;
  sendSms?: boolean;
  items: CreateOfflineSaleItemPayload[];
}

export const offlineSaleService = {
  create: async (data: CreateOfflineSalePayload): Promise<OfflineSale> => {
    const response = await api.post('/admin/offline-sales', data);
    return response.data;
  },

  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    from?: string;
    to?: string;
  }): Promise<PaginatedResponse<OfflineSale>> => {
    const response = await api.get('/admin/offline-sales', { params });
    return response.data;
  },

  getById: async (id: string): Promise<OfflineSale> => {
    const response = await api.get(`/admin/offline-sales/${id}`);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/admin/offline-sales/${id}`);
  },

  update: async (id: string, data: CreateOfflineSalePayload): Promise<OfflineSale> => {
    const response = await api.patch(`/admin/offline-sales/${id}`, data);
    return response.data;
  },
};
