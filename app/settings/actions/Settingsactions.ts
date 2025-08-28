//lib/api/pos_app/inventory.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Organization } from '../types/SettingsTypes';


export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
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
    } catch (e) { /* Fallback if the error response is not JSON */ }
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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    // Use the helper to guarantee the base endpoint has a slash
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    // Use the helper here as well
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    // And here
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

// Fetch list of organizations (public access)
export const getAllOrganizations = async (): Promise<{ id: number; name: string }[]> => {
    try {
        const response = await fetch(`${API_BASE_URL}organization/organizations/`, {
            method: 'GET',
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.message || response.statusText;
            throw new Error(`Failed to fetch organizations: ${errorMessage}`);
        }

        const data = await response.json();

        // Validate the response structure
        if (!Array.isArray(data) || data.some(item => !item.id || !item.name)) {
            throw new Error('Invalid response: Expected an array of organizations with id and name.');
        }

        return data;
    } catch (error) {
        console.error('Failed to fetch organizations:', error);
        throw new Error('Could not retrieve organization list. Please try again later.');
    }
};

// Fetch details for a single organization (public access)
export const getOrganizationDetail = async (organizationId: number): Promise<Organization> => {
    try {
        const response = await fetch(`${API_BASE_URL}organization/organizations/${organizationId}/`, { method: 'GET' });

        if (!response.ok) {
            throw new Error(`Failed to fetch organization details: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching organization details:', error);
        throw new Error('Could not retrieve organization details. Please try again later.');
    }
};

// Update organization (Admin only)
export const updateOrganization = async (
    organizationId: number,
    organizationData: FormData | { name: string }
): Promise<boolean> => {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error('No valid access token found. Please log in.');
    }

    try {
        const headers: HeadersInit = {
            Authorization: `Bearer ${accessToken}`,
        };

        // Ensure FormData is used correctly for file uploads
        let body: FormData | string | undefined;
        
        if (organizationData instanceof FormData) {
            // If it's FormData, ensure the file is appended properly
            body = organizationData;
        } else {
            // If it's a JSON object, convert it to JSON
            body = JSON.stringify(organizationData);
            headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE_URL}organization/organizations/${organizationId}/update/`, {
            method: 'PATCH',  // Update this line from PUT to PATCH
            headers,
            body,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.message || response.statusText;
            throw new Error(`Failed to update organization: ${errorMessage}`);
        }

        return true; // Indicate success
    } catch (error) {
        console.error('Failed to update organization:', error);
        throw new Error('Could not update organization. Please try again later.');
    }
};

// Create a new organization (Admin only)
export const createOrganization = async (organizationData: { name: string; address: string; phone: string }) => {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error('No valid access token found. Please log in.');
    }

    try {
        const response = await fetch(`${API_BASE_URL}organization/organizations/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify(organizationData),
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data?.message || `HTTP Error: ${response.status} ${response.statusText}`);
        }

        return data;
    } catch (error) {
        console.error('Failed to create organization:', error);
        throw new Error('Could not create an organization. Please try again later.');
    }
};

// Delete an organization (Admin only)
export const deleteOrganization = async (organizationId: number): Promise<void> => {
    try {
        const accessToken = await getValidAccessToken();
        if (!accessToken) throw new Error('Unauthorized. Please log in.');

        const response = await fetch(`${API_BASE_URL}organization/organizations/${organizationId}/`, {
            method: 'DELETE',  // Corrected URL
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to delete organization (Error ${response.status}): ${response.statusText}`);
        }
    } catch (error) {
        console.error('Error deleting organization:', error);
        throw new Error('Could not delete organization. Please try again later.');
    }
};

// Fetch organization preferences (for user settings)
// Fetch list of organization preferences for the current user
export const getOrganizationPreferences = async (): Promise<any[]> => {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error('No valid access token found. Please log in.');
    }

    try {
        const response = await fetch(`${API_BASE_URL}organization/organization-preferences/`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.message || response.statusText;
            throw new Error(`Failed to fetch organization preferences: ${errorMessage}`);
        }

        return await response.json(); // Return the list of preferences
    } catch (error) {
        console.error('Failed to fetch organization preferences:', error);
        throw new Error('Could not retrieve organization preferences. Please try again later.');
    }
};
// Set an active organization for the current user
export const setActiveOrganization = async (organizationId: number, isActive: boolean): Promise<void> => {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error('No valid access token found. Please log in.');
    }

    try {
        const response = await fetch(`${API_BASE_URL}organization/organization-preferences/set-active/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
                organization: organizationId,
                is_active: isActive,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.message || response.statusText;
            throw new Error(`Failed to set active organization: ${errorMessage}`);
        }

        // Optionally, return some response or confirmation data
        return; // success
    } catch (error) {
        console.error('Failed to set active organization:', error);
        throw new Error('Could not set active organization. Please try again later.');
    }
};

export const getActiveOrganization = async (): Promise<Organization> => {
    try {
        const response = await fetch(`${API_BASE_URL}organization/organization-preferences/active/`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            let errorMessage = response.statusText;
            try {
                const errorData = await response.json();
                errorMessage = errorData?.message || errorData?.detail || response.statusText;
            } catch (e) {
                // Ignore JSON parsing error for errorData, stick with statusText
            }
            throw new Error(`Failed to fetch active organization: ${errorMessage}. Status: ${response.status}`);
        }

        const data = await response.json();
        // Crucial: check if 'organization' property exists within the data
        if (!data || !data.organization) {
             throw new Error('Active organization data is missing or malformed in the API response.');
        }

        return data.organization; // Return the actual organization object

    } catch (error: any) {
        console.error('Failed to fetch active organization:', error);
        // This is for true technical failures or malformed responses
        throw new Error(error.message || 'Could not fetch active organization. Please try again later.');
    }
};