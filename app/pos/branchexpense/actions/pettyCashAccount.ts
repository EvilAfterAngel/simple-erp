// app/pos/shopexpense/actions/pettyCashAccount.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/pettyCashAccountTypes';

const queryParamsSchema = z.object({
    page: z.number().optional(),
    page_size: z.number().optional(),
    search: z.string().optional(),
}).optional();

export type PettyCashListQueryParams = z.infer<typeof queryParamsSchema>;
// --------------------------------------------------------

class AuthenticationError extends Error {}
class PermissionDeniedError extends Error {}
class NotFoundError extends Error {}
class ValidationError extends Error {}

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : url + '/';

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
        console.error("API Error:", response.status, errorMessage, errorData);

        switch (response.status) {
            case 401: throw new AuthenticationError("Authentication required.");
            case 403: throw new PermissionDeniedError("You don't have permission.");
            case 404: throw new NotFoundError("Resource not found.");
            case 400: throw new ValidationError(errorMessage);
            case 500: throw new Error("An unexpected error occurred. Please try again later.");
            default: throw new Error(errorMessage);
        }
    } catch (e) {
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


const pettyCashEndpoint = 'transactions/petty-cash-accounts/';

export const getPettyCashAccounts = async (
    queryParams?: PettyCashListQueryParams
): Promise<T.PaginatedResponse<T.PettyCash>> => {
    
    queryParamsSchema.parse(queryParams);

    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params.append(key, String(value));
            }
        });
    }

    const response = await apiFetch(`${pettyCashEndpoint}?${params.toString()}`);
    return response.json();
}

export const getPettyCashAccountById = async (id: number) => {
    const response = await apiFetch(`${pettyCashEndpoint}${id}/`);
    return response.json();
}
