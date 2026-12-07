import axios from 'axios';
import type {
  Receipt,
  PANValidation,
  Pagination,
  VATSummary,
  MonthData,
  AnnexResponse,
  D2AuditDetail,
} from '../types';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const GEMINI_KEY_STORAGE = 'kaji_gemini_api_key';
export const GEMINI_MODEL_STORAGE = 'kaji_gemini_model';
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export const GEMINI_MODELS = {
  free: [
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Free Tier · Default)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Free Tier · Fast)' },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Free Tier)' },
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Free Tier · 1M context)' },
  ],
  pro: [
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Paid / Pro)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Paid / Ultra)' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Paid / Ultra)' },
  ],
} as const;

export function getUploadUrl(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/uploads/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export function getStoredGeminiKey(): string {
  return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
}

export function setStoredGeminiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) {
    localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
  } else {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
  }
}

export function getStoredGeminiModel(): string {
  return localStorage.getItem(GEMINI_MODEL_STORAGE) || DEFAULT_GEMINI_MODEL;
}

export function setStoredGeminiModel(model: string): void {
  const trimmed = model.trim();
  if (trimmed) {
    localStorage.setItem(GEMINI_MODEL_STORAGE, trimmed);
  } else {
    localStorage.removeItem(GEMINI_MODEL_STORAGE);
  }
}

export function formatGeminiError(err: any): { title: string; message: string; retryable: boolean } {
  const status = err?.response?.status;
  const code = err?.response?.data?.errorCode;
  const serverMsg = err?.response?.data?.error || err?.message || 'Request failed';
  const retryable = Boolean(err?.response?.data?.retryable);

  switch (code) {
    case 'GEMINI_UNAVAILABLE':
      return { title: 'Model Overloaded (503)', message: serverMsg, retryable: true };
    case 'GEMINI_PERMISSION_DENIED':
      return { title: 'Pro / Billing Required (403)', message: serverMsg, retryable: false };
    case 'GEMINI_BILLING_REQUIRED':
      return { title: 'Credits Depleted (402)', message: serverMsg, retryable: false };
    case 'GEMINI_RATE_LIMIT':
      return { title: 'Quota / Rate Limit (429)', message: serverMsg, retryable: true };
    case 'GEMINI_INVALID_KEY':
    case 'GEMINI_NO_KEY':
      return { title: 'API Key Issue (400)', message: serverMsg, retryable: false };
    case 'GEMINI_MODEL_NOT_FOUND':
      return { title: 'Model Not Found (404)', message: serverMsg, retryable: false };
    case 'GEMINI_TIMEOUT':
      return { title: 'Upstream Timeout (504)', message: serverMsg, retryable: true };
    case 'GEMINI_INTERNAL_ERROR':
      return { title: 'Gemini Server Error (500)', message: serverMsg, retryable: true };
    default:
      if (status === 503) {
        return { title: 'Service Unavailable (503)', message: serverMsg, retryable: true };
      }
      return { title: 'Extraction Error', message: serverMsg, retryable };
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token, optional BYOK Gemini API key, and selected model to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kaji_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const geminiKey = getStoredGeminiKey();
  if (geminiKey) {
    config.headers['x-gemini-api-key'] = geminiKey;
  }
  config.headers['x-gemini-model'] = getStoredGeminiModel();
  return config;
});

export async function checkGeminiAccess(): Promise<{
  valid: boolean;
  proAccess: boolean;
  proReason: string;
  availableCount: number;
}> {
  const { data } = await api.post('/api/receipts/check-gemini');
  return data;
}

// ============================================================
// Receipt operations
// ============================================================

export async function uploadReceipt(
  file: File,
  type: 'sale' | 'purchase'
): Promise<{ message: string; receipt: Receipt; panValidation: PANValidation | null }> {
  const formData = new FormData();
  formData.append('receipt', file);
  formData.append('type', type);
  const res = await api.post('/api/receipts/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function getReceipts(
  params?: { type?: string; month?: number | ''; year?: number | ''; limit?: number; page?: number }
): Promise<{ receipts: Receipt[]; pagination: Pagination }> {
  const res = await api.get('/api/receipts', { params });
  return res.data;
}

export async function getReceipt(id: string): Promise<Receipt> {
  const res = await api.get(`/api/receipts/${id}`);
  return res.data;
}

export async function createReceipt(
  data: Partial<Receipt>
): Promise<{ message: string; receipt: Receipt; panValidation: PANValidation | null }> {
  const res = await api.post('/api/receipts', data);
  return res.data;
}

export async function updateReceipt(
  id: string,
  data: Partial<Receipt>
): Promise<{ message: string; receipt: Receipt; panValidation: PANValidation | null }> {
  const res = await api.put(`/api/receipts/${id}`, data);
  return res.data;
}

export async function deleteReceipt(id: string): Promise<{ message: string }> {
  const res = await api.delete(`/api/receipts/${id}`);
  return res.data;
}

export async function validatePAN(
  id: string,
  pan?: string
): Promise<{ pan: string; validation: PANValidation }> {
  const res = await api.post(`/api/receipts/${id}/validate-pan`, pan ? { pan } : {});
  return res.data;
}

// ============================================================
// VAT operations
// ============================================================

export async function getVATSummary(
  params?: { month?: number | ''; year?: number | '' }
): Promise<VATSummary> {
  const res = await api.get('/api/vat/summary', { params });
  return res.data;
}

export async function getMonthlyBreakdown(
  year?: number
): Promise<{ year: number; months: MonthData[] }> {
  const res = await api.get('/api/vat/monthly-breakdown', { params: { year } });
  return res.data;
}

// ============================================================
// Annex operations
// ============================================================

export async function getAnnexSales(
  params?: { month?: number | ''; year?: number | '' }
): Promise<AnnexResponse> {
  const res = await api.get('/api/annex/sales', { params });
  return res.data;
}

export async function getAnnexPurchases(
  params?: { month?: number | ''; year?: number | '' }
): Promise<AnnexResponse> {
  const res = await api.get('/api/annex/purchases', { params });
  return res.data;
}

export async function downloadAnnexExcel(
  type: 'sales' | 'purchases',
  params?: { month?: number | ''; year?: number | '' }
): Promise<void> {
  const res = await api.get(`/api/annex/export/${type}`, {
    params,
    responseType: 'blob',
  });
  const annexNum = type === 'sales' ? '10' : '13';
  const period =
    params?.month && params?.year
      ? `${params.year}-${String(params.month).padStart(2, '0')}`
      : 'all';
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Annex_${annexNum}_${period}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================
// D2 Tax Return operations
// ============================================================

export interface D2Return {
  _id: string;
  userId: string;
  fiscalYear: string;
  month: number;
  totalSales: number;
  totalPurchases: number;
  outputVAT: number;
  inputVAT: number;
  creditBroughtForward: number;
  netVATPayable: number;
  isSubmitted: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getD2Returns(
  params?: { fiscalYear?: string }
): Promise<D2Return[]> {
  const res = await api.get('/api/d2', { params });
  return res.data;
}

export async function getD2Detail(id: string): Promise<D2AuditDetail> {
  const res = await api.get(`/api/d2/${id}`);
  return res.data;
}

export async function downloadD2Export(id: string, fiscalYear: string, month: number): Promise<void> {
  const res = await api.get(`/api/d2/${id}/export`, {
    responseType: 'blob',
  });
  const filename = `D2_Audit_${fiscalYear}_M${month}.xlsx`.replace(/[/]/g, '-');
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function calculateD2(data: {
  fiscalYear: string;
  month: number;
}): Promise<{ message: string; d2: D2Return; receiptsCount: number }> {
  const res = await api.post('/api/d2/calculate', data);
  return res.data;
}

export async function deleteD2Return(id: string): Promise<{ message: string }> {
  const res = await api.delete(`/api/d2/${id}`);
  return res.data;
}

export async function automateIRD(data: {
  fiscalYear: string;
  month: number;
}): Promise<{ message: string; screenshotUrl: string }> {
  const res = await api.post('/api/automation/ird', data);
  return res.data;
}

// ============================================================
// Auth operations
// ============================================================

export interface RegisterPayload {
  businessName: string;
  ownerName?: string;
  pan: string;
  address?: string;
  municipality?: string;
  district?: string;
  province?: number;
  phone?: string;
  email?: string;
  password?: string;
  vatRegistered?: boolean;
  isNewBusiness: boolean;
  fiscalYearStart?: string;
  latestD2?: {
    fiscalYear: string;
    month: number;
    totalSales?: number;
    totalPurchases?: number;
    outputVAT?: number;
    inputVAT?: number;
    creditBroughtForward?: number;
    netVATPayable?: number;
  };
}

export async function registerUser(data: RegisterPayload) {
  const res = await api.post('/api/users/register', data);
  return res.data;
}

export async function loginUser(data: { email?: string; phone?: string; password?: string }) {
  const res = await api.post('/api/users/login', data);
  return res.data;
}

export async function getMe() {
  const res = await api.get('/api/users/me');
  return res.data;
}

export async function updateMe(data: Partial<RegisterPayload>) {
  const res = await api.put('/api/users/me', data);
  return res.data;
}

// ============================================================
// Utility
// ============================================================

export function formatNPR(amount: number | undefined | null): string {
  const safeAmount = Number(amount) || 0;
  return `NPR ${safeAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
