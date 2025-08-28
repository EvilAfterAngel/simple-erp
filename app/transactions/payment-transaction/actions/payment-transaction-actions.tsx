// app/transactions/payment-transaction/actions/payment-transaction-actions.ts
'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/payment-transaction-types';

// =================================================================
// === GENERIC API UTILITIES (Consider moving to a shared file) ====
// =================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
  const errorMessage = `API Error: ${response.status} ${response.statusText}`;
  // You can add more detailed error parsing here if needed
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);
  headers.set('Content-Type', 'application/json');

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, { ...options, headers, cache: 'no-store' });

  if (!response.ok) return handleApiError(response);
  return response;
}

// =================================================================
// === TRANSACTION ACTIONS (GET ONLY) ==============================
// =================================================================

const transactionEndpoint = 'transactions/transactions/';

/**
 * Fetches a paginated list of all financial transactions.
 *
 * @param params - Optional URLSearchParams for pagination and filtering.
 * @returns A promise resolving to a paginated response of Transaction objects.
 */
export const getTransactions = async (
  params?: URLSearchParams,
): Promise<T.PaginatedTransactionResponse> => {
  const response = await apiFetch(`${transactionEndpoint}?${params?.toString() || ''}`);
  return response.json() as Promise<T.PaginatedTransactionResponse>;
};

/**
 * Fetches a single financial transaction by its ID.
 *
 * @param id - The numeric ID of the transaction.
 * @returns A promise resolving to a single Transaction object.
 */
export const getTransaction = async (id: number): Promise<T.Transaction> => {
  const formattedEndpoint = ensureTrailingSlash(transactionEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T.Transaction>;
};