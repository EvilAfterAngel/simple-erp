// app/pos/shopexpense/actions/pettyCashAccount.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/pettyCashAccountTypes';

class AuthenticationError extends Error {}
class PermissionDeniedError extends Error {}
class NotFoundError extends Error {}
class ValidationError extends Error {}

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : url + '/';

function zArray<T>(schema: z.ZodType<T>): z.ZodArray<z.ZodType<T>> {
    return z.array(schema);
}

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
                throw new AuthenticationError("Authentication required.");
            case 403:
                throw new PermissionDeniedError("You don't have permission.");
            case 404:
                throw new NotFoundError("Resource not found.");
            case 400:
                throw new ValidationError(errorMessage);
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
  const data: T.PaginatedResponse<T> = await response.json(); // Explicitly type as PaginatedResponse
  return data.results; // Access the 'results' array from the PaginatedResponse
}

// Usage example:
export const getAllPettyCashAccounts = async (p?: URLSearchParams) => {
    return fetchAllData<T.PettyCash>(pettyCashEndpoint, p);
};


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

const PettyCashUpdateSchema = z.object({
    branch: z.number().optional(),
    branch_name: z.string().optional(),
    balance: z.string().optional(),
}).partial();

async function updateItem<Payload, Response>(
    endpoint: string,
    id: number,
    data: Payload,
    schema: z.ZodType<Payload>,
    path: string
): Promise<Response> {
  const validatedData = schema.parse(data);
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

const pettyCashEndpoint = 'transactions/petty-cash-accounts/';

export const getPettyCashAccounts = async (
    p?: URLSearchParams
): Promise<T.PaginatedResponse<T.PettyCash>> =>
    fetchPaginatedData<T.PettyCash>(pettyCashEndpoint, p);

export const getPettyCashAccountById = async (id: number) => fetchItemById<T.PettyCash>(pettyCashEndpoint, id);