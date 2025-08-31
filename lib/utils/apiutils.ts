// /lib/utils/apiUtils.ts


import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '../auth'; // Assuming path is correct

// =================================================================
// === TYPE DEFINITIONS for Generic Functions ======================
// =================================================================

/**
 * Defines the shape of a paginated API response.
 * It's a generic type, so it can wrap any kind of data (e.g., Product, Customer).
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// =================================================================
// === CORE API HELPERS ============================================
// =================================================================

/**
 * Ensures a URL string ends with a forward slash.
 */
export const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

/**
 * Parses and throws a standardized error from a failed API response.
 */
async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  let errorData;
  try {
    errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
     errorData = `Failed to parse error response: ${e}`;
  }
   console.error("API Error:", {
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        errorMessage,
        errorData
    });

  throw new Error(errorMessage);
}

/**
 * A wrapper around `fetch` that adds the base URL, authentication headers,
 * caching rules, and centralized error handling.
 * @param endpoint - The API endpoint to call (e.g., 'inventory/products/').
 * @param options - Standard `fetch` options (method, body, etc.).
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint.slice(1) : endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    await handleApiError(response);
  }

  return response;
}

// =================================================================
// === GENERIC DATA FETCHING & MUTATION HOOKS ======================
// =================================================================

/**
 * Fetches a single page of data from a paginated endpoint.
 */
export async function fetchPaginatedData<T>(
    endpoint: string,
    params?: URLSearchParams
): Promise<PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  return response.json();
}

/**
 * Fetches ALL items from a paginated endpoint by following the 'next' links.
 */
export async function fetchAllPaginatedData<T>(
    endpoint: string,
    initialParams?: URLSearchParams
): Promise<T[]> {
    let allResults: T[] = [];
    let nextUrl: string | null = endpoint + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        // apiFetch expects an endpoint, not a full URL. We strip the base URL part.
        const nextEndpoint = nextUrl.replace(API_BASE_URL, '');
        const response = await apiFetch(nextEndpoint);
        const data: PaginatedResponse<T> = await response.json();
        
        allResults = allResults.concat(data.results);
        nextUrl = data.next;
    }
    return allResults;
}

/**
 * Fetches a single item by its ID.
 */
export async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

/**
 * Creates a new item.
 */
export async function createItem<Payload, Response>(
    endpoint: string,
    data: Payload,
    schema: z.ZodType<Payload>,
    revalidationPaths: string[],
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData)
  });
  revalidationPaths.forEach(path => revalidatePath(path));
  return response.json();
}

/**
 * Updates an item by its ID.
 */
export async function updateItem<Payload, Response>(
    endpoint: string,
    id: number,
    data: Payload,
    schema: z.ZodType<Payload>,
    revalidationPaths: string[],
): Promise<Response> {
  const validatedData = schema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData)
  });
  revalidationPaths.forEach(path => {
    revalidatePath(path);
    revalidatePath(`${path}/${id}`); // Also revalidate the specific item's page
  });
  return response.json();
}

/**
 * Deletes an item by its ID.
 */
export async function deleteItem(
    endpoint: string,
    id: number,
    revalidationPaths: string[]
): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidationPaths.forEach(path => revalidatePath(path));
}