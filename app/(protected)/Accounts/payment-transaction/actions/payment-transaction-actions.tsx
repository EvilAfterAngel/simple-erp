// app/Accounts/payment-transaction/actions/payment-transaction-actions.ts
'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/payment-transaction-types';

/**
 * CORE UTILS
 */
const formatUrl = (endpoint: string) => {
    const clean = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    return `${API_BASE_URL}${clean}${clean.endsWith('/') ? '' : '/'}`;
};

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `Error: ${response.status}`;
    try {
        const errorData = await response.json();
        if (typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
                .join(' | ');
        } else {
            errorMessage = errorData?.detail || response.statusText;
        }
    } catch {
        errorMessage = response.statusText;
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);
  headers.set('Content-Type', 'application/json');

  const response = await fetch(formatUrl(endpoint), { 
    ...options, 
    headers, 
    cache: 'no-store' 
  });

  if (!response.ok) await handleApiError(response);
  return response;
}

const ENDPOINT = 'transactions/transactions/';

/**
 * EXPORTED ACTIONS
 */

export const getTransactions = async (params?: URLSearchParams): Promise<T.PaginatedTransactions> => {
  const response = await apiFetch(`${ENDPOINT}?${params?.toString() || ''}`);
  return await response.json();
};

export const getTransaction = async (id: number): Promise<T.Transaction> => {
  const response = await apiFetch(`${ENDPOINT}${id}/`);
  return await response.json();
};