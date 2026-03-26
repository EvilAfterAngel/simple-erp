// app\(protected)\Settings\organization\actions\organization.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Organization, OrganizationCreateData, OrganizationUpdateData, OrganizationPreference } from '../types/organization';

// Helper functions (keep as is)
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
    } catch (e) {
        // If JSON parsing fails, use the default error message
    }

    console.error("API Error:", { url: response.url, status: response.status, errorMessage, errorData });
    throw new Error(errorMessage);
}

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

// Validation schemas
const organizationCreateSchema = z.object({
    name: z.string().min(1, "Name is required"),
    address: z.string().min(1, "Address is required"),
    phone: z.string().min(1, "Phone is required"),
});

const organizationUpdateSchema = z.object({
    name: z.string().min(1, "Name is required").optional(),
    address: z.string().min(1, "Address is required").optional(),
    phone: z.string().min(1, "Phone is required").optional(),
});

// API Endpoints
const ORG_PUBLIC_ENDPOINT = 'organization/organizations/';
const ORG_ADMIN_ENDPOINT = 'organization/organizations/admin/';
const PREF_ENDPOINT = 'organization/organizations/preferences/';

const ORG_REVALIDATE_PATH = '/organization';

// --- Organization CRUD Operations ---

// Fetch list of organizations (public access - only active)
export const getAllOrganizations = async (): Promise<Organization[]> => {
    const response = await apiFetch(ORG_PUBLIC_ENDPOINT);
    const data = await response.json();
    return data.results;
};

// Fetch details for a single organization (public access)
export const getOrganizationDetail = async (id: number): Promise<Organization> => {
    const response = await apiFetch(`${ORG_PUBLIC_ENDPOINT}${id}/`);
    return response.json();
};

// Create a new organization (Admin only)
export const createOrganization = async (data: OrganizationCreateData): Promise<Organization> => {
    const validatedData = organizationCreateSchema.parse(data);
    const response = await apiFetch(ORG_ADMIN_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(validatedData)
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    return response.json();
};

// Update organization (Admin only)
export const updateOrganization = async (id: number, data: OrganizationUpdateData): Promise<Organization> => {
    const validatedData = organizationUpdateSchema.parse(data);
    const response = await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData)
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    revalidatePath(`${ORG_REVALIDATE_PATH}/edit/${id}`);
    return response.json();
};

// Update organization with logo (using FormData)
export const updateOrganizationWithLogo = async (id: number, formData: FormData): Promise<Organization> => {
    const response = await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: formData,
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    revalidatePath(`${ORG_REVALIDATE_PATH}/edit/${id}`);
    return response.json();
};

// Archive (soft delete) organization
export const archiveOrganization = async (id: number): Promise<void> => {
    await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/archive/`, {
        method: 'POST'
    });
    revalidatePath(ORG_REVALIDATE_PATH);
};

// Restore organization (superuser only)
export const restoreOrganization = async (id: number): Promise<void> => {
    await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/restore/`, {
        method: 'POST'
    });
    revalidatePath(ORG_REVALIDATE_PATH);
};

// Hard delete organization (superuser only)
export const hardDeleteOrganization = async (id: number): Promise<void> => {
    await apiFetch(`${ORG_ADMIN_ENDPOINT}${id}/hard-delete/`, {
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
export const getOrganizationPreferences = async (): Promise<OrganizationPreference[]> => {
    const response = await apiFetch(PREF_ENDPOINT);
    const data = await response.json();
    return data.results;
};

// Create a new organization preference
export const createOrganizationPreference = async (organizationId: number): Promise<OrganizationPreference> => {
    const response = await apiFetch(PREF_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify({
            organization: organizationId,
            is_active: false // Default to inactive unless setting as active
        })
    });
    revalidatePath('/profile/settings');
    return response.json();
};

// Update organization preference
export const updateOrganizationPreference = async (preferenceId: number, isActive: boolean): Promise<OrganizationPreference> => {
    const response = await apiFetch(`${PREF_ENDPOINT}${preferenceId}/`, {
        method: 'PATCH',
        body: JSON.stringify({
            is_active: isActive
        })
    });
    revalidatePath('/profile/settings');
    return response.json();
};

// Delete organization preference
export const deleteOrganizationPreference = async (preferenceId: number): Promise<void> => {
    await apiFetch(`${PREF_ENDPOINT}${preferenceId}/`, {
        method: 'DELETE'
    });
    revalidatePath('/profile/settings');
};

// Set an active organization for the current user
export const setActiveOrganization = async (organizationId: number): Promise<OrganizationPreference> => {
    const response = await apiFetch(`${PREF_ENDPOINT}set-active/`, {
        method: 'POST',
        body: JSON.stringify({
            organization_id: organizationId, // Changed from 'organization' to 'organization_id' to match SetActiveOrganizationSerializer
        }),
    });
    revalidatePath('/profile/settings');
    revalidatePath('/dashboard');
    return response.json();
};

// Get the active organization preference for the current user
export const getActiveOrganizationPreference = async (): Promise<OrganizationPreference | null> => {
    try {
        const response = await apiFetch(`${PREF_ENDPOINT}get-active/`);
        return response.json();
    } catch (error) {
        console.warn("Could not fetch active organization preference:", (error as Error).message);
        return null;
    }
};

// Get the active organization for the current user (returns organization object)
export const getActiveOrganization = async (): Promise<Organization | null> => {
    try {
        const preference = await getActiveOrganizationPreference();
        return preference?.organization || null;
    } catch (error) {
        console.warn("Could not fetch active organization:", (error as Error).message);
        return null;
    }
};

// Get the active organization ID for the current user
export const getUserActiveOrganizationId = async (): Promise<number | null> => {
    try {
        const activeOrg = await getActiveOrganization();
        return activeOrg?.id || null;
    } catch (error) {
        console.error("Error fetching user active organization ID:", error);
        return null;
    }
};

// Check if user has active organization
export const hasActiveOrganization = async (): Promise<boolean> => {
    const activeOrgId = await getUserActiveOrganizationId();
    return activeOrgId !== null;
};

// Get public organization (first organization for public pages)
export const getPublicOrganization = async (): Promise<Organization | null> => {
    try {
        const response = await apiFetch(`${ORG_PUBLIC_ENDPOINT}get-default-public/`);
        if (response.status === 204 || !response.body) {
            return null;
        }
        return response.json();
    } catch (error) {
        console.warn("Could not fetch public organization:", (error as Error).message);
        return null;
    }
};

export const createOrganizationWithLogo = async (formData: FormData): Promise<Organization> => {
    const response = await apiFetch(ORG_ADMIN_ENDPOINT, {
        method: 'POST',
        body: formData, // Don't set Content-Type header, let browser set it with boundary
    });
    revalidatePath(ORG_REVALIDATE_PATH);
    return response.json();
};