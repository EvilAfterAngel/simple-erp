'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { GlobalHoliday, GlobalHolidayFormData, PaginatedGlobalHolidayResponse } from "../types/GlobalHolidayTypes";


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
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error("API Error: Failed to parse JSON response.", { status: response.status, statusText: response.statusText });
    }
    console.error("API Error Details:", { url: response.url, status: response.status, statusText: response.statusText, errorMessage, errorData });
    throw new Error(errorMessage);
}

export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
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
        return handleApiError(response);
    }
    return response;
}

// CORRECTED: Use the actual endpoint from Django router
const GLOBAL_HOLIDAY_ENDPOINT = 'attendance/global-holidays/';

// Helper function to build URL with query parameters
function buildUrlWithParams(baseUrl: string, params: Record<string, string | number> = {}): string {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.append(key, String(value));
        }
    });
    const queryString = searchParams.toString();
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

export async function fetchGlobalHolidays(queryParams: Record<string, string | number> = {}): Promise<PaginatedGlobalHolidayResponse> {
  try {
    const url = buildUrlWithParams(GLOBAL_HOLIDAY_ENDPOINT, queryParams);
    
    const response = await apiFetch(url);
    const data: PaginatedGlobalHolidayResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch global holidays:", error);
    throw error;
  }
}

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

export async function createGlobalHoliday(holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(GLOBAL_HOLIDAY_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(holidayData),
    });
    const newHoliday: GlobalHoliday = await response.json();
    
    // Revalidate relevant paths - adjust based on your actual routes
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath('/HR-Department/Holidays');
    revalidatePath('/HR-Department/dashboard'); // If dashboard shows holiday stats
    
    return newHoliday;
  } catch (error) {
    console.error("Failed to create global holiday:", error);
    throw error;
  }
}

// Use PATCH for partial updates (or create separate functions for PUT/PATCH)
export async function updateGlobalHoliday(holidayId: number, holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'PATCH', // Changed from PUT to PATCH for partial updates
      body: JSON.stringify(holidayData),
    });
    const updatedHoliday: GlobalHoliday = await response.json();
    
    // Revalidate relevant paths
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath(`/HR-Department/Holidays/GlobalHoliday/${holidayId}`);
    revalidatePath('/HR-Department/Holidays');
    
    return updatedHoliday;
  } catch (error) {
    console.error(`Failed to update global holiday ${holidayId}:`, error);
    throw error;
  }
}

// If you need PUT for full replacement
export async function replaceGlobalHoliday(holidayId: number, holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'PUT', // Full replacement
      body: JSON.stringify(holidayData),
    });
    const updatedHoliday: GlobalHoliday = await response.json();
    
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath(`/HR-Department/Holidays/GlobalHoliday/${holidayId}`);
    revalidatePath('/HR-Department/Holidays');
    
    return updatedHoliday;
  } catch (error) {
    console.error(`Failed to replace global holiday ${holidayId}:`, error);
    throw error;
  }
}

export async function deleteGlobalHoliday(holidayId: number): Promise<void> {
  try {
    await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'DELETE',
    });
    
    // Revalidate relevant paths
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath('/HR-Department/Holidays');
    revalidatePath('/HR-Department/dashboard');
    
  } catch (error) {
    console.error(`Failed to delete global holiday ${holidayId}:`, error);
    throw error;
  }
}

// Optional: Additional helper functions
export async function checkGlobalHolidayExists(date: string): Promise<{ exists: boolean }> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}check-existing/`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    });
    return await response.json();
  } catch (error) {
    console.error(`Failed to check if global holiday exists for date ${date}:`, error);
    throw error;
  }
}

export async function getGlobalHolidayTotals(year?: number, overall?: boolean): Promise<any> {
  try {
    const queryParams = new URLSearchParams();
    if (year) queryParams.append('year', year.toString());
    if (overall) queryParams.append('overall', overall.toString());
    
    const url = `${GLOBAL_HOLIDAY_ENDPOINT}totals/?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error("Failed to get global holiday totals:", error);
    throw error;
  }
}