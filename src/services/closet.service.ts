import api from './api';

export type ClosetCategory =
  | 'TOP' | 'BOTTOM' | 'DRESS' | 'MANTO' | 'OUTERWEAR' | 'SHOES'
  | 'BAG' | 'SCARF' | 'JEWELRY' | 'ACCESSORY' | 'OTHER';
export type ClosetImageStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface ClosetOverview {
  rangeDays: number;
  kpis: {
    totalUsers: number;
    usersWithCloset: number;
    adoptionRate: number;
    totalItems: number;
    avgItemsPerUser: number;
    itemsInRange: number;
    newClosetUsersInRange: number;
    outfits: number;
    calendarEntries: number;
    wornEntries: number;
    aiTaggedRate: number;
  };
  queue: {
    pending: number;
    processing: number;
    ready: number;
    failed: number;
    avgProcessingSeconds24h: number | null;
  };
  bySource: { source: 'UPLOAD' | 'DIVINE_ORDER'; count: number }[];
  byCategory: { category: ClosetCategory | null; count: number }[];
  itemsDaily: { day: string; count: number }[];
  newClosetUsersDaily: { day: string; count: number }[];
  topColors: { color: string; count: number }[];
  topBrands: { brand: string; count: number }[];
  itemsPerUserDistribution: { bucket: string; users: number }[];
  signupsBySource: { source: string; count: number }[];
  signupsDaily: { day: string; source: string; count: number }[];
  topUsers: { id: string; mobile: string; name: string | null; items: number }[];
}

export interface ClosetAdminItem {
  id: string;
  name: string | null;
  category: ClosetCategory | null;
  colors: string[];
  brand: string | null;
  source: 'UPLOAD' | 'DIVINE_ORDER';
  imageUrl: string | null;
  thumbUrl: string | null;
  imageStatus: ClosetImageStatus;
  imageError: string | null;
  imageAttempts: number;
  aiTagged: boolean;
  wearCount: number;
  createdAt: string;
  user: { id: string; mobile: string; name: string | null; lastName: string | null };
}

export interface ClosetAdminUser {
  id: string;
  mobile: string;
  name: string | null;
  signupSource: string | null;
  items: number;
  failed: number;
  outfits: number;
  lastAt: string;
}

export interface ClosetSettings {
  enabled: boolean;
  maxItemsPerUser: number;
  aiTagging: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; lastPage: number };
}

export const closetService = {
  overview: async (days: number): Promise<ClosetOverview> =>
    (await api.get('/admin/closet/overview', { params: { days } })).data,

  listItems: async (params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: ClosetImageStatus;
    category?: ClosetCategory;
    userId?: string;
  }): Promise<Paginated<ClosetAdminItem>> =>
    (await api.get('/admin/closet/items', { params })).data,

  listUsers: async (params: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<Paginated<ClosetAdminUser>> =>
    (await api.get('/admin/closet/users', { params })).data,

  reprocess: async (id: string) =>
    (await api.post(`/admin/closet/items/${id}/reprocess`)).data,

  reprocessFailed: async (): Promise<{ requeued: number }> =>
    (await api.post('/admin/closet/items/reprocess-failed')).data,

  removeItem: async (id: string) =>
    (await api.delete(`/admin/closet/items/${id}`)).data,

  getSettings: async (): Promise<ClosetSettings> =>
    (await api.get('/admin/closet/settings')).data,

  updateSettings: async (data: Partial<ClosetSettings>): Promise<ClosetSettings> =>
    (await api.put('/admin/closet/settings', data)).data,
};
