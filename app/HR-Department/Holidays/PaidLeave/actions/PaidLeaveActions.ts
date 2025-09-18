// app/HR-Department/Holidays/PaidLeave/actions/PaidLeaveActions.ts

'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { PaidLeave, PaidLeaveFormData, PaginatedPaidLeaveResponse, EmployeeListItem } from '../types/PaidLeaveTypes';

async function handleApiError(response: Response): Promise<never> {
    // ... (Your existing handleApiError function is fine)
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    let errorData;
    try {
        errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error("API Error: Failed to parse JSON response.", { status: response.status, statusText: response.statusText });
    }
    console.error("API Error Details:", { url: response.url, status: response.status, statusText: response.statusText, errorMessage, errorData });
    throw new Error(errorMessage);
}

// This is your base fetch function. It remains unchanged.
export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    // ... (Your existing apiFetch function is fine)
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        console.error("Authentication failed: No access token found.");
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        if (options.body || ['POST', 'PUT', 'PATCH'].includes(options.method?.toUpperCase() || 'GET')) {
             headers.set('Content-Type', 'application/json');
        }
    }
    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        await handleApiError(response);
    }
    return response;
}

const PAID_LEAVE_ENDPOINT = 'attendance/admin/entitlements/';
const EMPLOYEE_LIST_ENDPOINT = 'attendance/employees/';

/**
 * Fetches ALL active employees by handling pagination automatically.
 * This is the correct, scalable way to load a long list for a dropdown.
 * @returns A promise that resolves to an array of all EmployeeListItem objects.
 */
export async function fetchEmployees(): Promise<EmployeeListItem[]> {
  let allEmployees: EmployeeListItem[] = [];
  let nextPageUrl: string | null = `${API_BASE_URL}${EMPLOYEE_LIST_ENDPOINT}`;

  try {
    while (nextPageUrl) {
      const response = await apiFetch(nextPageUrl);
      const data = await response.json();
      allEmployees = allEmployees.concat(data.results || []);
      nextPageUrl = data.next; // Get the URL for the next page
    }
    return allEmployees;
  } catch (error) {
    console.error("Failed to fetch all employees:", error);
    throw error;
  }
}

/**
 * Fetches a paginated, sorted, and filtered list of paid leave entitlements.
 * @param queryParams An object containing page, page_size, ordering, and search.
 * @returns A promise that resolves to the paginated response object.
 */
export async function fetchPaidLeaves(queryParams: Record<string, string | number>): Promise<PaginatedPaidLeaveResponse> {
  try {
    const url = new URL(`${API_BASE_URL}${PAID_LEAVE_ENDPOINT}`);
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, String(value));
    });
    
    const response = await apiFetch(url.toString());
    const data: PaginatedPaidLeaveResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch paid leave entitlements:", error);
    throw error;
  }
}

/**
 * Fetches a single paid leave entitlement by its ID.
 * @param id The ID of the entitlement to fetch.
 * @returns A promise that resolves to a single PaidLeave object.
 */
export async function fetchPaidLeaveById(id: number): Promise<PaidLeave> {
  try {
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`);
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch paid leave with ID ${id}:`, error);
    throw error;
  }
}

/**
 * Creates a new paid leave entitlement.
 * @param formData The data for the new entitlement.
 * @returns A promise that resolves to the newly created PaidLeave object.
 */
export async function createPaidLeave(formData: PaidLeaveFormData): Promise<PaidLeave> {
  try {
    const response = await apiFetch(PAID_LEAVE_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    revalidatePath('/hr/entitlements'); // Adjust path as needed
    return await response.json();
  } catch (error) {
    console.error("Failed to create paid leave entitlement:", error);
    throw error;
  }
}

/**
 * Updates an existing paid leave entitlement.
 * @param id The ID of the entitlement to update.
 * @param formData The new data for the entitlement.
 * @returns A promise that resolves to the updated PaidLeave object.
 */
export async function updatePaidLeave(id: number, formData: Omit<PaidLeaveFormData, 'employee' | 'year'>): Promise<PaidLeave> {
  try {
    // Note: We typically don't allow changing the employee or year of an existing record.
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, {
      method: 'PATCH', // PATCH is better for updates
      body: JSON.stringify(formData),
    });
    revalidatePath('/hr/entitlements'); // Adjust path as needed
    return await response.json();
  } catch (error) {
    console.error(`Failed to update paid leave ${id}:`, error);
    throw error;
  }
}

/**
 * Deletes a paid leave entitlement.
 * @param id The ID of the entitlement to delete.
 */
export async function deletePaidLeave(id: number): Promise<void> {
  try {
    await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, {
      method: 'DELETE',
    });
    revalidatePath('/hr/entitlements'); // Adjust path as needed
  } catch (error) {
    console.error(`Failed to delete paid leave ${id}:`, error);
    throw error;
  }
}