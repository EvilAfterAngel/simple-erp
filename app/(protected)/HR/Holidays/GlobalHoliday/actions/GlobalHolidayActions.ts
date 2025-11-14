// app/HR-Department/Holidays/GlobalHoliday/actions/GlobalHolidayActions.ts

'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { GlobalHoliday, GlobalHolidayFormData, PaginatedGlobalHolidayResponse } from "../types/GlobalHolidayTypes";

// This is a helper function to handle API errors gracefully. It remains unchanged.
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


const GLOBAL_HOLIDAY_ENDPOINT = 'attendance/admin/global-holidays/';

// ====================================================================
// =================== CORRECTED & NEW FUNCTIONS ======================
// ====================================================================

/**
 * Fetches a paginated, sorted, and filtered list of global holidays.
 * @param queryParams An object containing page, page_size, ordering, and search.
 * @returns A promise that resolves to the paginated response object.
 */
export async function fetchGlobalHolidays(queryParams: Record<string, string | number>): Promise<PaginatedGlobalHolidayResponse> {
  try {
    const url = new URL(`${API_BASE_URL}${GLOBAL_HOLIDAY_ENDPOINT}`);
    // Append query parameters to the URL
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, String(value));
    });
    
    const response = await apiFetch(url.toString());
    const data: PaginatedGlobalHolidayResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch global holidays:", error);
    throw error;
  }
}

/**
 * Fetches a single global holiday by its ID.
 * @param holidayId The ID of the holiday to fetch.
 * @returns A promise that resolves to a single GlobalHoliday object.
 */
export async function fetchGlobalHolidayById(holidayId: number): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`);
    const holiday: GlobalHoliday = await response.json();
    return holiday;
  } catch (error) {
    console.error(`Failed to fetch global holiday with ID ${holidayId}:`, error);
    throw error;
  }
}

/**
 * Creates a new global holiday.
 * @param holidayData The data for the new holiday.
 * @returns A promise that resolves to the newly created GlobalHoliday object.
 */
export async function createGlobalHoliday(holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(GLOBAL_HOLIDAY_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(holidayData),
    });
    const newHoliday: GlobalHoliday = await response.json();
    revalidatePath('/admin/global-holidays'); // Use a more specific path if possible
    return newHoliday;
  } catch (error) {
    console.error("Failed to create global holiday:", error);
    throw error;
  }
}

/**
 * Updates an existing global holiday.
 * @param holidayId The ID of the holiday to update.
 * @param holidayData The new data for the holiday.
 * @returns A promise that resolves to the updated GlobalHoliday object.
 */
export async function updateGlobalHoliday(holidayId: number, holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'PUT',
      body: JSON.stringify(holidayData),
    });
    const updatedHoliday: GlobalHoliday = await response.json();
    revalidatePath('/admin/global-holidays');
    return updatedHoliday;
  } catch (error) {
    console.error(`Failed to update global holiday ${holidayId}:`, error);
    throw error;
  }
}

/**
 * Deletes a global holiday.
 * @param holidayId The ID of the holiday to delete.
 * @returns A promise that resolves when the deletion is complete.
 */
export async function deleteGlobalHoliday(holidayId: number): Promise<void> {
  try {
    await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'DELETE',
    });
    revalidatePath('/admin/global-holidays');
  } catch (error) {
    console.error(`Failed to delete global holiday ${holidayId}:`, error);
    throw error;
  }
}