// ============================================================
// DATAHUB API Service Layer
// Connects Sescohubs React frontend → DATAHUB Express backend
// ============================================================

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// ── Token storage ─────────────────────────────────────────────
export const token = {
  get: () => localStorage.getItem('dh_token'),
  set: (t: string) => localStorage.setItem('dh_token', t),
  clear: () => localStorage.removeItem('dh_token'),
};

// ── Base fetch helper ──────────────────────────────────────────
async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (auth) {
    const t = token.get();
    if (t) headers['Authorization'] = `Bearer ${t}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data as T;
}

// ============================================================
// AUTH
// ============================================================
export interface AuthUser {
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  walletBalance?: number;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: AuthUser;
}

export const auth = {
  register: (name: string, email: string, password: string, phone?: string) =>
    apiFetch<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone }),
    }),

  login: (email: string, password: string) =>
    apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

// ============================================================
// PRODUCTS / PLANS
// ============================================================
export interface Product {
  id: string;
  name: string;
  cat: 'data' | 'airtime' | 'cable' | 'education' | 'recharge';
  prov: string; // 'mtn' | 'airtel' | 'glo' | '9mobile' | 'dstv' | ...
  price: number;
  validity?: string;
  planType?: 'sme' | 'sme2' | 'gifting' | 'corporate';
  apiSource?: string;
  featured?: boolean;
  enabled?: boolean;
}

export interface ProductsResponse {
  success: boolean;
  products: Product[];
}

export const products = {
  list: () => apiFetch<ProductsResponse>('/api/products'),

  byNetwork: async (network: string, cat = 'data') => {
    const res = await products.list();
    return res.products.filter(
      (p) => p.prov.toLowerCase() === network.toLowerCase() && p.cat === cat,
    );
  },

  byCategory: async (cat: Product['cat']) => {
    const res = await products.list();
    return res.products.filter((p) => p.cat === cat);
  },
};

// ============================================================
// PAYMENT / PURCHASES
// ============================================================
export interface PaymentInitResponse {
  success: boolean;
  paymentUrl: string;
  reference: string;
}

export const payment = {
  /**
   * Initiate a Paystack payment for a product purchase.
   * Returns a checkout URL — redirect user there to pay.
   */
  initiate: (params: {
    productId: string;
    recipient: string; // phone number or smartcard number
    quantity?: number;
    customerEmail: string;
  }) =>
    apiFetch<PaymentInitResponse>('/api/payment/initiate', {
      method: 'POST',
      body: JSON.stringify({ ...params, quantity: params.quantity ?? 1 }),
    }),
};

// ============================================================
// TRANSACTIONS
// ============================================================
export interface Transaction {
  id: string;
  ref: string;
  product: string;
  category: string;
  recipient: string;
  amount: number;
  status: 'success' | 'pending' | 'failed';
  deliveryStatus: 'delivered' | 'pending' | 'failed';
  date: string;
  statusMessage?: string;
}

export interface TransactionsResponse {
  success: boolean;
  transactions: Transaction[];
}

export const transactions = {
  list: () =>
    apiFetch<TransactionsResponse>('/api/my/transactions', {}, true),

  retry: (txnId: string) =>
    apiFetch(`/api/my/retry/${txnId}`, { method: 'POST' }, true),
};

// ============================================================
// PLATFORM INFO
// ============================================================
export interface InfoResponse {
  business: string;
  version: string;
  support: { phone: string; whatsapp: string };
}

export const info = {
  get: () => apiFetch<InfoResponse>('/api/info'),
};

// ============================================================
// ADMIN
// ============================================================
export const admin = {
  stats: () => apiFetch('/api/admin/stats', {}, true),
  transactions: (limit = 500) =>
    apiFetch(`/api/admin/transactions?limit=${limit}`, {}, true),
  users: () => apiFetch('/api/admin/users', {}, true),
  getMarkup: () => apiFetch('/api/admin/markup', {}, true),
  setMarkup: (markup: Record<string, number>) =>
    apiFetch('/api/admin/markup', { method: 'PUT', body: JSON.stringify(markup) }, true),
  getServices: () => apiFetch('/api/admin/services', {}, true),
  setServices: (enabled: Record<string, boolean>) =>
    apiFetch('/api/admin/services', { method: 'PUT', body: JSON.stringify({ enabled }) }, true),
  wallet: () => apiFetch('/api/admin/wallet', {}, true),
  providerStatus: () => apiFetch('/api/admin/providers/status', {}, true),
  diagnostics: () => apiFetch('/api/admin/diagnostics', {}, true),
  retryTxn: (txnId: string) =>
    apiFetch(`/api/admin/retry/${txnId}`, { method: 'POST' }, true),
  refreshPlans: () =>
    apiFetch('/api/admin/plans/refresh', { method: 'POST' }, true),
};

// ============================================================
// UTILITIES
// ============================================================
export const NETWORKS = [
  { id: 'mtn', name: 'MTN Nigeria', shortColor: '#FFCB04', bg: 'bg-yellow-400', textColor: 'text-gray-900' },
  { id: 'airtel', name: 'Airtel Nigeria', shortColor: '#EF4444', bg: 'bg-red-600', textColor: 'text-white' },
  { id: 'glo', name: 'Glo World', shortColor: '#16A34A', bg: 'bg-green-600', textColor: 'text-white' },
  { id: '9mobile', name: '9Mobile', shortColor: '#065F46', bg: 'bg-emerald-900', textColor: 'text-white' },
] as const;

export const CABLE_PROVIDERS = [
  { id: 'dstv', name: 'DSTV', bg: 'bg-blue-700', textColor: 'text-white' },
  { id: 'gotv', name: 'GOTV', bg: 'bg-orange-500', textColor: 'text-white' },
  { id: 'startimes', name: 'StarTimes', bg: 'bg-red-700', textColor: 'text-white' },
] as const;

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleString('en-NG', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}
