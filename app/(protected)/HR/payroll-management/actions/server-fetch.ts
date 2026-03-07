//app\(protected)\HR\payroll-management\actions\server-fetch.ts
'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error("Failed to parse error response:", e);
    }
    throw new Error(errorMessage);
}

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    
    if (!accessToken) {
        throw new Error("Authentication required");
    }

    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    
    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    
    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store'
    });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response;
}
