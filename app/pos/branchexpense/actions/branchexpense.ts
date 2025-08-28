// app/pos/branchexpense/actions/branchexpense.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/branchexpenseTypes';

const ensureTrailingSlash = (url: string) =>
  url.endsWith('/') ? url : `${url.endsWith('/') ? '' : '/'}`;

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

        // Log the full error to the server (use a proper logging library in a real app)
        console.error("API Error:", response.status, errorMessage, errorData);

        switch (response.status) {
            case 401:
                // Redirect to login (adjust URL as needed)
                window.location.href = "/login";
                throw new Error("Authentication required. Redirecting to login.");
            case 403:
                throw new Error("You don't have permission to perform this action.");
            case 404:
                throw new Error("Resource not found.");
            case 500:
                throw new Error("An unexpected error occurred. Please try again later.");
            default:
                throw new Error(errorMessage);
        }
    } catch (e) {
        // Fallback if the error response is not JSON
        console.error("Non-JSON API Error:", response.status, response.statusText);
        throw new Error(errorMessage);
    }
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

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams
): Promise<T.PaginatedResponse<T>> { // Use T.PaginatedResponse
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  return response.json();
}

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  const data = await response.json();
  if (data && 'results' in data) return data.results as T[];
  return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  // Use the helper to guarantee the base endpoint has a slash
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
  revalidatePath(path);
  return response.json();
}

async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string
): Promise<Response> {
  const validatedData = schema.parse(data);
  // Use the helper here as well
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData),
  });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
  // And here
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath(path);
}


// Petty Cash Expense Actions
const pettyCashExpenseSchema = z.object({
  name: z.string().min(1),
  petty_cash_account_id: z.number().int().positive(),
  notes: z.string().nullable().optional(),
  date: z.string(),
  amount: z.string(),
});

export type PettyCashExpensePayload = z.infer<typeof pettyCashExpenseSchema>;
const pettyCashExpensesEndpoint = 'branch/petty-cash-expenses/';
const pettyCashExpensesPath = '/inventory/petty-cash-expenses';
const pettyCashAccountsEndpoint = 'branch/petty-cash-accounts/';

export const getPettyCashExpenses = async (p?: URLSearchParams) =>
  fetchPaginatedData<T.PettyCashExpense>(pettyCashExpensesEndpoint, p);

export const createPettyCashExpense = async (data: PettyCashExpensePayload): Promise<T.PettyCashExpense> =>
  createItem<PettyCashExpensePayload, T.PettyCashExpense>(
    pettyCashExpensesEndpoint,
    data,
    pettyCashExpenseSchema,
    pettyCashExpensesPath
  );

export const updatePettyCashExpense = async (
  id: number,
  data: Partial<PettyCashExpensePayload>
): Promise<T.PettyCashExpense> =>
  updateItem<Partial<PettyCashExpensePayload>, T.PettyCashExpense>(
    pettyCashExpensesEndpoint,
    id,
    data,
    pettyCashExpenseSchema.partial(),
    pettyCashExpensesPath
  );

export const deletePettyCashExpense = async (id: number) =>
  deleteItem(pettyCashExpensesEndpoint, id, pettyCashExpensesPath);

export const getPettyCashAccountWithExpensesById = async (id: number): Promise<T.PettyCashAccountWithExpenses> => {
  return fetchItemById<T.PettyCashAccountWithExpenses>(pettyCashAccountsEndpoint, id);
};

export const getPettyCashExpenseById = async (id: number): Promise<T.PettyCashAccountWithExpenses> => {
  return fetchItemById<T.PettyCashAccountWithExpenses>(pettyCashExpensesEndpoint, id);
};