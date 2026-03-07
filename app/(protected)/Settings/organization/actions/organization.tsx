// erp/app/organization/actions/organization.tsx
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Organization, OrganizationCreateData } from '../types/organization';

// This helper function is excellent, no changes needed here.
const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

// This error handler is robust, no changes needed here.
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
        // If JSON parsing fails, use the default error message
    }

    console.error("API Error:", { url: response.url, status: response.status, errorMessage, errorData });
    throw new Error(errorMessage);
}

// This API fetch utility is perfect, now with optional authentication.
async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    
    const headers = new Headers(options.headers || {});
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

const organizationCreateSchema = z.object({
    name: z.string().min(1, "Name is required"),
    address: z.string().min(1, "Address is required"),
    phone: z.string().min(1, "Phone is required"),
});


// --- CHANGE #1: Update Endpoints to Match New URL Structure ---
// The main project urls.py has a prefix of 'organization/'
// The app's urls.py has 'organizations/...'
const ORG_PUBLIC_ENDPOINT = 'organization/organizations/';
const ORG_ADMIN_ENDPOINT = 'organization/organizations/admin/';
const PREF_ENDPOINT = 'organization/organizations/preferences/';
// --- END OF CHANGE #1 ---


const ORG_REVALIDATE_PATH = '/organization';

// Fetch list of organizations (public access) - Uses public endpoint
export const getAllOrganizations = async (): Promise<Organization[]> => {
    const response = await apiFetch(ORG_PUBLIC_ENDPOINT);
    const data = await response.json();
    return data.results; // Ensure you are returning the results array from pagination
};

// Fetch details for a single organization (public access)
export const getOrganizationDetail = async (id: number): Promise<Organization> => {
    const response = await apiFetch(`${ORG_PUBLIC_ENDPOINT}${id}/`);
    return response.json();
};

// Create a new organization (Admin only) - Uses admin endpoint
export const createOrganization = async (data: OrganizationCreateData): Promise<Organization> => {
    const validatedData = organizationCreateSchema.parse(data);
    const response = await apiFetch(ORG_ADMIN_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(validatedData)
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    return response.json();
};

// Update organization (Admin only) - Uses admin endpoint
export const updateOrganization = async (id: number, data: FormData | Partial<Organization>): Promise<Organization> => {
    const isFormData = data instanceof FormData;
    const body = isFormData ? data : JSON.stringify(data);
    
    const response = await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: body,
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    revalidatePath(`${ORG_REVALIDATE_PATH}/edit/${id}`);
    return response.json();
};

// Delete an organization (Admin only) - Uses admin endpoint
export const deleteOrganization = async (id: number): Promise<void> => {
    await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/`, {
        method: 'DELETE'
    });
    revalidatePath(ORG_REVALIDATE_PATH);
};
// Delete only the logo of an organization (Admin only)
export const deleteOrganizationLogo = async (id: number): Promise<void> => {
    await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/delete-logo/`, {
        method: 'DELETE',
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    revalidatePath(`${ORG_REVALIDATE_PATH}/edit/${id}`);
};

// --- Organization Preference Actions ---

// Fetch user's organization preferences
export const getOrganizationPreferences = async (): Promise<any[]> => {
    const response = await apiFetch(PREF_ENDPOINT);
    const data = await response.json();
    return data.results; // Ensure you are returning the results array
};

// Set an active organization for the current user
export const setActiveOrganization = async (organizationId: number, p0: boolean): Promise<void> => {
    await apiFetch(`${PREF_ENDPOINT}set-active/`, {
        method: 'POST',
        body: JSON.stringify({
            // --- CHANGE #2: Fix the payload key ---
            // The backend serializer expects the key "organization".
            organization: organizationId,
            // --- END OF CHANGE #2 ---
        }),
    });
    revalidatePath('/profile/settings');
    revalidatePath('/dashboard'); 
};

export const getPublicOrganization = async (): Promise<Organization | null> => {
    try {
        // Call the new, specific endpoint we created.
        const response = await apiFetch(`${ORG_PUBLIC_ENDPOINT}get-default-public/`);
        if (response.status === 204 || !response.body) {
            return null;
        }
        return response.json();
    } catch (error) {
        // This will happen if no organizations exist in the DB (404).
        console.warn("Could not fetch public organization:", (error as Error).message);
        return null;
    }
};

// Get the active organization for the current user
export const getActiveOrganization = async (): Promise<any | null> => {
    try {
        const response = await apiFetch(`${PREF_ENDPOINT}get-active/`);
        // The backend returns the full preference object, which includes the nested organization
        const data = await response.json();
        // The Organization details are nested under the 'organization' key in the response
        return data.organization || null;
    } catch (error) {
        // If the API returns a 404 (no active org), handleApiError will throw.
        // We can catch it here to return null gracefully.
        console.warn("Could not fetch active organization:", (error as Error).message);
        return null;
    }
};

// Get the active organization ID for the current user
export const getUserActiveOrganizationId = async (): Promise<number | null> => {
    try {
        const activeOrgPreference = await getActiveOrganization();
        return activeOrgPreference?.id || null;
    } catch (error) {
        console.error("Error fetching user active organization ID:", error);
        return null;
    }
};

// Additional utility function to check if user has active organization
export const hasActiveOrganization = async (): Promise<boolean> => {
    const activeOrgId = await getUserActiveOrganizationId();
    return activeOrgId !== null;
};