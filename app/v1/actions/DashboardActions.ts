// app\v1\dashboard\actions\DashboardActions.ts

'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { DashboardData, QuotationStatusData, UserData } from '../types/DashboardTypes';



const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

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
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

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

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

export async function fetchMonthlySales(): Promise<DashboardData> {
  try {
    const response = await apiFetch('pos/invoices/monthly-sales-summary/');
    const data = await response.json();
    
    // Validate the structure of the response
    if (data && data.summary && Array.isArray(data.monthly_breakdown)) {
      return data as DashboardData;
    }
    
    // If the structure is wrong, throw an error.
    throw new Error('Invalid data structure received from API.');

  } catch (error) {
    console.error('Failed to fetch monthly sales:', error);
    throw new Error(
      error instanceof Error 
        ? error.message 
        : 'Failed to fetch monthly sales data'
    );
  }
}

export async function fetchMonthlySalesWithFilters(
  startDate?: string,
  endDate?: string
): Promise<DashboardData> {
  try {
    const params = new URLSearchParams();
    
    if (startDate) {
      params.append('start_date', startDate);
    }
    
    if (endDate) {
      params.append('end_date', endDate);
    }
    
    const endpoint = 'pos/invoices/monthly-sales-summary/';
    const queryString = params.toString();
    const fullUrl = queryString ? `${endpoint}?${queryString}` : endpoint;
    
    const response = await apiFetch(fullUrl);
    const data = await response.json();
    
    // Validate the structure of the response
    if (data && data.summary && Array.isArray(data.monthly_breakdown)) {
      return data as DashboardData;
    }

    throw new Error('Invalid data structure received from API for filtered sales.');

  } catch (error) {
    console.error('Failed to fetch filtered monthly sales:', error);
    throw new Error(
      error instanceof Error 
        ? error.message 
        : 'Failed to fetch filtered monthly sales data'
    );
  }
}

export async function fetchQuotationStatus(year?: number): Promise<QuotationStatusData[]> {
  try {
    const params = new URLSearchParams();
    if (year) {
      params.append('year', year.toString());
    }
    const endpoint = 'pos/quotations/monthly-status-summary/';
    const queryString = params.toString();
    const fullUrl = queryString ? `${endpoint}?${queryString}` : endpoint;

    const response = await apiFetch(fullUrl);
    const data = await response.json();
    
    if (Array.isArray(data)) {
      return data as QuotationStatusData[];
    }

    throw new Error('Invalid data structure received for quotation status.');
  } catch (error) {
    console.error('Failed to fetch quotation status:', error);
    throw new Error(
      error instanceof Error 
        ? error.message 
        : 'Failed to fetch quotation status data'
    );
  }
}

export async function fetchCurrentUser(): Promise<UserData> {
  try {
    // This endpoint is from your logs and is commonly used for this purpose.
    const response = await apiFetch('auth/me/');
    const data = await response.json();
    return data as UserData;
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    throw new Error(
      error instanceof Error 
        ? error.message 
        : 'Failed to fetch user data'
    );
  }
}