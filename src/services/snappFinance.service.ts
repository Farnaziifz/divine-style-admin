import api from './api';

export interface FinanceSettings { feePercent: number; monthOffset: number; paymentDay: number; scheduleConfirmed: boolean }
export interface FinanceReceipt { id: string; amount: string; receivedAt: string; reference?: string }
export interface FinanceRow {
  sourceKey: string; source: string; title: string; paidAt: string;
  grossAmount: number; feePercent: number; feeAmount: number; netReceivable: number; profit: number;
  expectedAt: string; expectedSource: string; feeEstimated: boolean;
  receivedAmount: number; outstanding: number; difference: number; status: string;
  reference: string; note: string; receipts: FinanceReceipt[];
}
export interface FinanceReport {
  settings: FinanceSettings;
  sales: { count: number; grossAmount: number; feeAmount: number; netReceivable: number; profit: number };
  cashflow: { expectedAmount: number; outstandingDue: number; receivedAmount: number; totalOutstanding: number };
  rows: FinanceRow[];
}
export const snappFinanceService = {
  settings: async () => (await api.get<FinanceSettings>('/admin/reports/snapp-finance/settings')).data,
  saveSettings: async (value: FinanceSettings) => (await api.patch('/admin/reports/snapp-finance/settings', value)).data,
  report: async (year: number, month: number) => (await api.get<FinanceReport>('/admin/reports/snapp-finance', { params: { year, month } })).data,
  update: async (key: string, value: { feePercent: number; expectedAt: string; reference: string; note: string }) => api.patch(`/admin/reports/snapp-finance/${encodeURIComponent(key)}`, value),
  receive: async (key: string, value: { amount: number; receivedAt: string; reference: string; idempotencyKey: string }) => api.post(`/admin/reports/snapp-finance/${encodeURIComponent(key)}/receipts`, value),
  removeReceipt: async (id: string) => api.delete(`/admin/reports/snapp-finance/receipts/${id}`),
};
