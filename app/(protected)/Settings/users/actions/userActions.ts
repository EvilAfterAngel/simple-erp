// app/users/actions/userActions.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    User,
    userApiSchema,
    paginatedUserSchema,
    userCreatePayloadSchema,
    userUpdatePayloadSchema,
    userChangePasswordPayloadSchema,
    UserCreatePayload,
    UserUpdatePayload,
    UserChangePasswordPayload,
    PaginatedResponse,
} from '../types/UserTypes';

// Make this function async
export const ensureTrailingSlash = async (url: string): Promise<string> => {
    return url.endsWith('/') ? url : `${url}/`;
};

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

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error('Authentication failed: No access token.');

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = endpoint.startsWith('http')
        ? endpoint
        : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint.slice(1) : endpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) {
        await handleApiError(response);
    }

    return response;
}

export async function fetchPaginatedData<T>(
    endpoint: string,
    schema: z.ZodType<PaginatedResponse<T>>, // Expecting the schema for the paginated response
    params?: URLSearchParams
): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

export async function fetchAllPaginatedData<T>(
    endpoint: string,
    schema: z.ZodType<PaginatedResponse<T>>, // Expecting the schema for the paginated response
    initialParams?: URLSearchParams
): Promise<T[]> {
    let allResults: T[] = [];
    let nextUrl: string | null = endpoint + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        const nextEndpoint = nextUrl.replace(API_BASE_URL, '');
        const response = await apiFetch(nextEndpoint);
        const jsonData = await response.json();
        const data = schema.parse(jsonData); // Validate the entire paginated response

        allResults = allResults.concat(data.results);
        nextUrl = data.next;
    }
    return allResults;
}

export async function fetchItemById<T>(
    endpoint: string,
    id: number,
    schema: z.ZodType<T> // Expecting schema for a single item
): Promise<T> {
    const formattedEndpoint = await ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

export async function createItem<Payload, Response>(
    endpoint: string,
    data: Payload,
    payloadSchema: z.ZodType<Payload>,
    responseSchema: z.ZodType<Response>,
    revalidationPaths: string[]
): Promise<Response> {
    const validatedData = payloadSchema.parse(data);
    const response = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(validatedData)
    });
    const jsonData = await response.json();
    revalidationPaths.forEach(path => revalidatePath(path));
    return responseSchema.parse(jsonData);
}

export async function updateItem<Payload, Response>(
    endpoint: string,
    id: number,
    data: Payload,
    payloadSchema: z.ZodType<Payload>,
    responseSchema: z.ZodType<Response>,
    revalidationPaths: string[]
): Promise<Response> {
    const validatedData = payloadSchema.parse(data);
    const formattedEndpoint = await ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData)
    });
    const jsonData = await response.json();
    
    // TEMPORARY DEBUG: Only log for user updates
    if (endpoint.includes('users/')) {
        console.log('=== USER UPDATE DEBUG ===');
        console.log('Full response:', jsonData);
        console.log('last_login:', jsonData.last_login);
        console.log('last_login type:', typeof jsonData.last_login);
        console.log('last_login is null?', jsonData.last_login === null);
        console.log('last_login is undefined?', jsonData.last_login === undefined);
        console.log('=== END DEBUG ===');
    }
    
    revalidationPaths.forEach(path => {
        revalidatePath(path);
        revalidatePath(`${path}/${id}`);
    });
    return responseSchema.parse(jsonData);
}

export async function deleteItem(
    endpoint: string,
    id: number,
    revalidationPaths: string[]
): Promise<void> {
    const formattedEndpoint = await ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidationPaths.forEach(path => revalidatePath(path));
}

// --- User-Specific Actions ---
const USER_ENDPOINT = 'users/';
const USER_REVALIDATION_PATHS = ['/users', '/dashboard'];

export const getUsers = async (queryParams?: { [key: string]: string | number }): Promise<{ results: User[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }

    try {
        // Here, we are correctly passing paginatedUserSchema to fetchPaginatedData
        const paginatedResponse = await fetchPaginatedData(USER_ENDPOINT, paginatedUserSchema, params);
        return { results: paginatedResponse.results, count: paginatedResponse.count };
    } catch (error) {
        console.error("getUsers - Error:", error);
        throw error;
    }
};

export const getAllUsers = async (): Promise<User[]> => {
    // Here, we are correctly passing paginatedUserSchema to fetchAllPaginatedData
    return fetchAllPaginatedData(USER_ENDPOINT, paginatedUserSchema);
};

export const getUserById = async (id: number): Promise<User> => {
    try {
        return await fetchItemById(USER_ENDPOINT, id, userApiSchema);
    } catch (error) {
        console.error(`Error fetching user ${id}:`, error);
        throw new Error(`Failed to fetch user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createUser = async (data: UserCreatePayload): Promise<User> => {
    const result = await createItem(
        USER_ENDPOINT,
        data,
        userCreatePayloadSchema,
        userApiSchema,
        USER_REVALIDATION_PATHS
    );
    return result;
};

export const updateUser = async (id: number, data: Partial<UserUpdatePayload>): Promise<User> => {
    const result = await updateItem(
        USER_ENDPOINT,
        id,
        data,
        userUpdatePayloadSchema.partial(),
        userApiSchema,
        USER_REVALIDATION_PATHS
    );
    return result;
};

export const deleteUser = async (id: number): Promise<void> => {
    await deleteItem(USER_ENDPOINT, id, USER_REVALIDATION_PATHS);
};

export const changePassword = async (data: UserChangePasswordPayload): Promise<void> => {
    try {
        const validatedData = userChangePasswordPayloadSchema.parse(data);
        await apiFetch(`${USER_ENDPOINT}change-password/`, {
            method: 'POST',
            body: JSON.stringify(validatedData),
        });
        revalidatePath('/profile');
    } catch (error) {
        console.error("Error changing password:", error);
        throw new Error(`Failed to change password: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

// Utility function to get user options for dropdowns
export const getUserOptions = async (): Promise<{ value: number; label: string }[]> => {
    try {
        const users = await getAllUsers(); // This now correctly returns User[]
        return users.map(user => ({
            value: user.id,
            label: `${user.full_name} (${user.email})`,
        }));
    } catch (error) {
        console.error("Error fetching user options:", error);
        return [];
    }
};

export const getUserQrCode = async (userId: number): Promise<string> => {
    try {
        const response = await apiFetch(`users/${userId}/qr-code/`);

        // 1. Get the image data as an ArrayBuffer
        const imageBuffer = await response.arrayBuffer();

        // 2. Convert the ArrayBuffer to a Base64 string
        const base64Image = Buffer.from(imageBuffer).toString('base64');

        // 3. Get the image content type from the response headers (e.g., 'image/png')
        const contentType = response.headers.get('content-type') || 'image/png';

        // 4. Construct and return a proper Data URL
        const dataUrl = `data:${contentType};base64,${base64Image}`;

        return dataUrl;

    } catch (error) {
        console.error(`Error fetching QR code for user ${userId}:`, error);
        throw new Error(`Failed to fetch QR code: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};
