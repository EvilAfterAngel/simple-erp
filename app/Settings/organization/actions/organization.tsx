//erp/app/organization/actions/organization.tsx
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Organization, OrganizationCreateData } from '../types/organization';

// --- Reusable API Utilities (Your existing code is great) ---

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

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
    } catch (e) { /* Fallback if the error response is not JSON */ }

    console.error("API Error:", { url: response.url, status: response.status, errorMessage, errorData });
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    
    const headers = new Headers(options.headers || {});
    // Only add Auth token if it exists and it's not a public endpoint
    if (accessToken) {
        headers.set('Authorization', `Bearer ${accessToken}`);
    }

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
    if (response.status === 204) return new Response(null, { status: 204 });
    return response;
}

// --- Schemas for Validation ---
const organizationCreateSchema = z.object({
    name: z.string().min(1, "Name is required"),
    address: z.string().min(1, "Address is required"),
    phone: z.string().min(1, "Phone is required"),
});


// --- Organization Actions ---

const ORG_ENDPOINT = 'organization/organizations/';
const ORG_REVALIDATE_PATH = '/organization';

// Fetch list of organizations (public access)
export const getAllOrganizations = async (): Promise<Organization[]> => {
    const response = await apiFetch(ORG_ENDPOINT);
    return response.json();
};

// Fetch details for a single organization (public access)
export const getOrganizationDetail = async (id: number): Promise<Organization> => {
    const response = await apiFetch(`${ensureTrailingSlash(ORG_ENDPOINT)}${id}/`);
    return response.json();
};

// Create a new organization (Admin only)
export const createOrganization = async (data: OrganizationCreateData): Promise<Organization> => {
    const validatedData = organizationCreateSchema.parse(data);
    const response = await apiFetch(`${ORG_ENDPOINT}create/`, {
        method: 'POST',
        body: JSON.stringify(validatedData)
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    return response.json();
};

// Update organization (Admin only) - FormData is needed for file uploads
export const updateOrganization = async (id: number, data: FormData): Promise<Organization> => {
    const response = await apiFetch(`${ensureTrailingSlash(ORG_ENDPOINT)}${id}/update/`, {
        method: 'PATCH',
        body: data, // No JSON.stringify for FormData
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    revalidatePath(`${ORG_REVALIDATE_PATH}/edit/${id}`);
    return response.json();
};

// Delete an organization (Admin only)
export const deleteOrganization = async (id: number): Promise<void> => {
    // FIX: Use the correct URL from your urls.py
    await apiFetch(`${ensureTrailingSlash(ORG_ENDPOINT)}${id}/delete/`, {
        method: 'DELETE'
    });
    revalidatePath(ORG_REVALIDATE_PATH);
};


// --- Organization Preference Actions ---

const PREF_ENDPOINT = 'organization/organization-preferences/';

// Fetch list of organization preferences
export const getOrganizationPreferences = async (): Promise<any[]> => {
    const response = await apiFetch(PREF_ENDPOINT);
    return response.json();
};

// Set an active organization for the current user
export const setActiveOrganization = async (organizationId: number, isActive: boolean): Promise<void> => {
    await apiFetch(`${PREF_ENDPOINT}set-active/`, {
        method: 'PATCH',
        body: JSON.stringify({
            organization: organizationId,
            is_active: isActive,
        }),
    });
    // Maybe revalidate a path that uses this data, like a user profile page
    revalidatePath('/profile/settings'); 
};

// Get the globally active organization (public)
export const getActiveOrganization = async (): Promise<Organization> => {
    // Note: This fetch doesn't need an auth token, so we can call fetch directly or adapt apiFetch
    const response = await fetch(`${API_BASE_URL}organization/organization-preferences/active/`);
    if (!response.ok) await handleApiError(response);
    const data = await response.json();
    if (!data || !data.organization) {
        throw new Error('Active organization data is missing or malformed.');
    }
    return data.organization;
};

export const getUserActiveOrganizationId = async (): Promise<number | null> => {
    try {
        const org = await getActiveOrganization(); // Use your existing function
        return org.id;
    } catch (error) {
        console.error("Error fetching user active organization ID:", error);
        return null;
    }
};