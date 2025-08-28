// app\transactions\accountaudits\actions\accountauditsactions.tsx
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/auditTypes'; // Import your newly created audit types

// =================================================================
// === 1. GENERIC API UTILITIES ====================================
// =================================================================
// Note: These helpers are generic. It's a good practice to move them
// to a shared utility file (e.g., `lib/apiUtils.ts`) to avoid repetition.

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
    // Fallback if the error response is not JSON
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
    cache: 'no-store', // Audits should not be cached
  });

  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response; // Handle no content responses
  return response;
}

// =================================================================
// === 2. ACCOUNT AUDIT ACTIONS ====================================
// =================================================================

const accountAuditEndpoint = 'transactions/accountaudits/';

/**
 * Fetches a paginated list of all account audit records.
 *
 * @param params - Optional URLSearchParams for pagination (`page`, `page_size`) and filtering.
 * @returns A promise that resolves to a paginated response of AccountAudit objects.
 */
export const getAccountAudits = async (
  params?: URLSearchParams,
): Promise<T.PaginatedAccountAuditResponse> => {
  const response = await apiFetch(`${accountAuditEndpoint}?${params?.toString() || ''}`);
  return response.json() as Promise<T.PaginatedAccountAuditResponse>;
};

/**
 * Fetches a single AccountAudit record by its primary key.
 *
 * @param id - The numeric ID of the account audit record.
 * @returns A promise that resolves to a single AccountAudit object.
 */
export const getAccountAudit = async (id: number): Promise<T.AccountAudit> => {
  const formattedEndpoint = ensureTrailingSlash(accountAuditEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T.AccountAudit>;
};

/**
 * A specialized action to fetch all audit records for a specific object.
 * This is useful for displaying an audit trail on a specific transaction or transfer page.
 *
 * @param contentTypeId - The ID of the content type for the model (e.g., the ID for the 'Transaction' model).
 * @param objectId - The primary key of the specific object instance (e.g., the ID of the transaction).
 * @returns A promise that resolves to a paginated response of relevant AccountAudit objects.
 */
export const getAuditsForObject = async (
  contentTypeId: number,
  objectId: number,
): Promise<T.PaginatedAccountAuditResponse> => {
  const params = new URLSearchParams({
    content_type: String(contentTypeId),
    object_id: String(objectId),
  });
  return getAccountAudits(params);
};

// No create, update, or delete actions are provided as the AccountAudit
// model is designed to be immutable and managed by the system automatically.