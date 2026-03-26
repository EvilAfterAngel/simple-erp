// Projects/actions/server-fetch.ts
"use server";

import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import { revalidatePath } from "next/cache";

/**
 * Ensure URL has trailing slash for consistent endpoint building
 */
const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

/**
 * Handle API errors consistently
 */
export async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (
      response.status === 400 &&
      typeof errorData === "object" &&
      errorData !== null
    ) {
      errorMessage = Object.entries(errorData)
        .map(
          ([key, value]) =>
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
        )
        .join("; ");
    } else if (errorData?.error) {
      errorMessage = errorData.error;
      if (errorData.details) errorMessage += ` (${errorData.details})`;
    } else if (errorData?.detail) {
      errorMessage = errorData.detail;
    } else {
      errorMessage = JSON.stringify(errorData);
    }
  } catch (e) {
    // If JSON parsing fails, use status text
  }
  throw new Error(errorMessage);
}

/**
 * Authenticated fetch wrapper
 */
export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed: No access token.");

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

/**
 * Fetch paginated data
 */
export async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams | Record<string, string>,
): Promise<{
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}> {
  let queryString = "";
  if (params instanceof URLSearchParams) {
    queryString = params.toString();
  } else if (typeof params === "object") {
    queryString = new URLSearchParams(params).toString();
  }
  const fullEndpoint = queryString ? `${endpoint}?${queryString}` : endpoint;
  const response = await apiFetch(fullEndpoint);
  return response.json();
}

/**
 * Fetch list data (non-paginated)
 */
export async function fetchListData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T[]> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

/**
 * Fetch single item by ID
 */
export async function fetchItemById<T>(
  endpoint: string,
  id: number | string,
): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

/**
 * Create item
 */
export async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  path: string,
): Promise<Response> {
  const response = await apiFetch(endpoint, {
    method: "POST",
    body: JSON.stringify(data),
  });
  revalidatePath(path);
  return response.json();
}

/**
 * Update item
 */
export async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  path: string,
): Promise<Response> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json();
}

/**
 * Delete item (soft delete)
 */
export async function deleteItem(
  endpoint: string,
  id: number,
  path: string,
): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath(path);
}
