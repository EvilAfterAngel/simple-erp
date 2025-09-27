'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/cctypes';

// =================================================================
// === 1. GENERIC API UTILITIES ========================
// =================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    /* Fallback if the error response is not JSON */
  }
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  return response.json() as Promise<T.PaginatedResponse<T>>;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T>;
}

async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
  revalidatePath(path);
  return response.json() as Promise<Response>;
}

async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json() as Promise<Response>;
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath(path);
}

// =================================================================
// === 2. CENTRAL CASH ACTIONS =====================================
// =================================================================

// Updated endpoint paths to match Django URLs
const centralCashEndpoint = 'transactions/central-cash/';
const centralCashDepositEndpoint = 'transactions/central-cash-deposits/';
const centralCashWithdrawalEndpoint = 'transactions/central-cash-withdrawals/';

// --- Schemas ---
const centralCashSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  location: z.string().min(1, 'Location is required'),
  balance: z.string().optional(),
});

const centralCashDepositSchema = z.object({
  central_cash: z.number().min(1, 'Central Cash account is required'),
  amount: z.union([
    z.number().positive('Amount must be positive'),
    z.string().regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount format')
  ]).transform(val => Number(val)),
  notes: z.string().nullable().optional(),
});

const centralCashWithdrawalSchema = z.object({
  central_cash: z.number().min(1, 'Central Cash account is required'),
  amount: z.union([
    z.number().positive('Amount must be positive'),
    z.string().regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount format')
  ]).transform(val => Number(val)),
  notes: z.string().nullable().optional(),
});


// --- API Functions ---

// Central Cash Accounts
export const getCentralCashes = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.CentralCash>> => {
  return fetchPaginatedData<T.CentralCash>(centralCashEndpoint, params);
};

export const getCentralCash = async (id: number): Promise<T.CentralCash> => {
  return fetchItemById<T.CentralCash>(centralCashEndpoint, id);
};

export const createCentralCash = async (data: T.CreateCentralCashPayload): Promise<T.CentralCash> => {
  const validatedData = centralCashSchema.parse(data);
  return createItem(centralCashEndpoint, validatedData, centralCashSchema, '/transactions/central-cash');
};

export const updateCentralCash = async (id: number, data: T.UpdateCentralCashPayload): Promise<T.CentralCash> => {
  const validatedData = centralCashSchema.partial().parse(data);
  return updateItem(centralCashEndpoint, id, validatedData, centralCashSchema.partial(), '/transactions/central-cash');
};

export const deleteCentralCash = async (id: number): Promise<void> => {
  return deleteItem(centralCashEndpoint, id, '/transactions/central-cash');
};

// Deposits
export const getAllCentralCashes = async (): Promise<T.CentralCash[]> => {
  // Request a large page size to get all accounts. Adjust if you have more than 100.
  const params = new URLSearchParams({ page_size: '100' });
  const paginatedResponse = await getCentralCashes(params);
  return paginatedResponse.results; // We only need the results array
};
export const getCentralCashDeposits = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.CentralCashDeposit>> => {
  return fetchPaginatedData<T.CentralCashDeposit>(centralCashDepositEndpoint, params);
};

export const getCentralCashDeposit = async (id: number): Promise<T.CentralCashDeposit> => {
  return fetchItemById<T.CentralCashDeposit>(centralCashDepositEndpoint, id);
};

export const createCentralCashDeposit = async (data: T.CreateCentralCashDepositPayload): Promise<T.CentralCashDeposit> => {
  return createItem(
    centralCashDepositEndpoint, 
    data, 
    centralCashDepositSchema, 
    '/transactions/central-cash'
  );
};

export const updateCentralCashDeposit = async (id: number, data: T.UpdateCentralCashDepositPayload): Promise<T.CentralCashDeposit> => {
  const validatedData = centralCashDepositSchema.partial().parse(data);
  return updateItem(centralCashDepositEndpoint, id, validatedData, centralCashDepositSchema.partial(), '/transactions/central-cash');
};

export const deleteCentralCashDeposit = async (id: number): Promise<void> => {
  return deleteItem(centralCashDepositEndpoint, id, '/transactions/central-cash');
};

// Withdrawals
export const getCentralCashWithdrawals = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.CentralCashWithdrawal>> => {
  return fetchPaginatedData<T.CentralCashWithdrawal>(centralCashWithdrawalEndpoint, params);
};

export const getCentralCashWithdrawal = async (id: number): Promise<T.CentralCashWithdrawal> => {
  return fetchItemById<T.CentralCashWithdrawal>(centralCashWithdrawalEndpoint, id);
};

export const createCentralCashWithdrawal = async (data: T.CreateCentralCashWithdrawalPayload): Promise<T.CentralCashWithdrawal> => {
  const validatedData = centralCashWithdrawalSchema.parse(data);
  const response = await apiFetch(centralCashWithdrawalEndpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData)
  });
  revalidatePath('/transactions/central-cash');
  return response.json();
};

export const updateCentralCashWithdrawal = async (id: number, data: T.UpdateCentralCashWithdrawalPayload): Promise<T.CentralCashWithdrawal> => {
  const validatedData = centralCashWithdrawalSchema.partial().parse(data);
  return updateItem(centralCashWithdrawalEndpoint, id, validatedData, centralCashWithdrawalSchema.partial(), '/transactions/central-cash');
};

export const deleteCentralCashWithdrawal = async (id: number): Promise<void> => {
  return deleteItem(centralCashWithdrawalEndpoint, id, '/transactions/central-cash');
};

// =================================================================
// === 3. NEW LEDGER ACTION ========================================
// =================================================================

/**
 * Fetches all deposits and withdrawals for a specific Central Cash account,
 * then combines and sorts them into a chronological ledger.
 * @param accountId The ID of the Central Cash account.
 * @returns A sorted array of all transactions for the account.
 */
export const getCentralCashLedger = async (accountId: number): Promise<T.CentralCashTransaction[]> => {
  // Create the filter parameter to send to the API
  const params = new URLSearchParams({ central_cash: String(accountId) });

  // Fetch both deposits and withdrawals in parallel for better performance
  const [depositsResponse, withdrawalsResponse] = await Promise.all([
    getCentralCashDeposits(params),
    getCentralCashWithdrawals(params)
  ]);

  // Add a 'type' property to each transaction so we can identify them in the UI
  const depositsWithType = depositsResponse.results.map(d => ({ ...d, type: 'deposit' as const }));
  const withdrawalsWithType = withdrawalsResponse.results.map(w => ({ ...w, type: 'withdrawal' as const }));

  // Combine the two arrays
  const allTransactions = [...depositsWithType, ...withdrawalsWithType];

  // Sort the final combined array by date, with the newest transactions first
  allTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  return allTransactions;
};