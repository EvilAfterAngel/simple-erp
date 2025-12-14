// app\Settings\RolePermissions\actions\RolePermissionsActions.tsx
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    // Import the correct types and schemas for Roles and Permissions
    GroupWithPermissions,
    Permission,
    RolePayload,
    PartialRolePayload,
    paginatedGroupsWithPermissionsSchema,
    paginatedPermissionsSchema,
    groupWithPermissionsSchema,
    rolePayloadSchema,
    permissionSchema,
} from '../types/RolePermissionsTypes';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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
        errorData = `Failed to parse error response: ${e}`;
    }

    console.error("API Error:", {
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        errorMessage,
        errorData
    });

    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();

    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store' // Disable caching
    });

    if (!response.ok) {
        return handleApiError(response);
    }

    return response.status === 204 ? response : response;
}

// --- Generic Data Fetchers ---

async function fetchAllPaginatedData<T>(
    baseUrl: string,
    schema: z.ZodSchema<{ results: T[], next: string | null }>,
    initialParams?: URLSearchParams
): Promise<T[]> {
    let allResults: T[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);
            const jsonData = await response.json();
            const data = schema.parse(jsonData); // Validate with the provided schema

            allResults = allResults.concat(data.results);
            nextUrl = data.next;
        } catch (error) {
            console.error("Error fetching paginated data:", error);
            throw error; // Re-throw to be handled by the caller
        }
    }
    return allResults;
};

// --- API Endpoints & Revalidation Paths ---
const ROLE_ENDPOINT = 'roles/';
const PERMISSION_ENDPOINT = 'permissions/';
const ROLE_REVALIDATION_PATHS = ['RolePermissions/']; // Example path

// --- Role-Specific Actions ---

export const getRoles = async (queryParams?: { [key: string]: string | number }): Promise<{ results: GroupWithPermissions[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }
    try {
        const response = await apiFetch(`${ROLE_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        // Use the correct schema for paginated roles
        const parsedData = paginatedGroupsWithPermissionsSchema.parse(jsonData);
        return { results: parsedData.results, count: parsedData.count };
    } catch (error) {
        console.error("getRoles - Error:", error);
        throw error;
    }
};

export const getAllRoles = async (): Promise<GroupWithPermissions[]> => {
    // Pass the correct schema to the generic helper
    return fetchAllPaginatedData(ROLE_ENDPOINT, paginatedGroupsWithPermissionsSchema);
};

export const getRoleById = async (id: number): Promise<GroupWithPermissions> => {
    try {
        const formattedEndpoint = ensureTrailingSlash(ROLE_ENDPOINT);
        const response = await apiFetch(`${formattedEndpoint}${id}/`);
        const jsonData = await response.json();
        // Use the schema for a single role
        return groupWithPermissionsSchema.parse(jsonData);
    } catch (error) {
        console.error(`Error fetching role ${id}:`, error);
        throw new Error(`Failed to fetch role: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createRole = async (data: RolePayload): Promise<GroupWithPermissions> => {
    // Validate the payload before sending
    const validatedData = rolePayloadSchema.parse(data);
    const response = await apiFetch(ROLE_ENDPOINT, { method: 'POST', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();

    revalidatePath(ROLE_REVALIDATION_PATHS[0]);
    // Validate the response from the server
    return groupWithPermissionsSchema.parse(jsonData);
};

export const updateRole = async (id: number, data: PartialRolePayload): Promise<GroupWithPermissions> => {
    // Use the partial schema for updates
    const validatedData = rolePayloadSchema.partial().parse(data);
    const formattedEndpoint = ensureTrailingSlash(ROLE_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();

    revalidatePath(ROLE_REVALIDATION_PATHS[0]);
    revalidatePath(`${ROLE_REVALIDATION_PATHS[0]}/${id}`); // Example for revalidating a specific role page
    return groupWithPermissionsSchema.parse(jsonData);
};

export const deleteRole = async (id: number): Promise<void> => {
    const formattedEndpoint = ensureTrailingSlash(ROLE_ENDPOINT);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(ROLE_REVALIDATION_PATHS[0]);
};

// --- Permission-Specific Actions (NEW & ESSENTIAL) ---

export const getPermissions = async (queryParams?: { [key: string]: string | number }): Promise<{ results: Permission[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }
    try {
        const response = await apiFetch(`${PERMISSION_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        const parsedData = paginatedPermissionsSchema.parse(jsonData);
        return { results: parsedData.results, count: parsedData.count };
    } catch (error) {
        console.error("getPermissions - Error:", error);
        throw error;
    }
};

export const getAllPermissions = async (): Promise<Permission[]> => {
    // This is crucial for your UI to display all available permissions in a checklist
    return fetchAllPaginatedData(PERMISSION_ENDPOINT, paginatedPermissionsSchema);
};