// app\(protected)\Inventory\actions\DashboardActions.ts

'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { User } from '@/types/user';
import { InventoryDashboardData } from '../types/InventoryDashboardTypes';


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

export async function fetchInventoryDashboardData(): Promise<InventoryDashboardData> {
  try {
    const response = await apiFetch('inventory/dashboard/summary/');
    const data = await response.json();

    // You can add validation here similar to your POS actions
    if (data && data.kpis && data.operational_status && data.insights) {
      return data as InventoryDashboardData;
    }

    throw new Error('Invalid data structure received for inventory dashboard.');

  } catch (error) {
    console.error('Failed to fetch inventory dashboard data:', error);
    throw new Error(
      error instanceof Error 
        ? error.message 
        : 'Failed to fetch inventory dashboard data'
    );
  }
}
export async function fetchCurrentUser(): Promise<User | null> { // <-- FIX #1: Change UserData to User
  try {
    const response = await apiFetch('auth/me/');
    // The API returns the full user object, so we type it as our complete User type
    return await response.json() as User; // <-- FIX #2: Change UserData to User
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    return null;
  }
}