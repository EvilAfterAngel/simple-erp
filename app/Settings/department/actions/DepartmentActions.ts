'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    Department,
    departmentApiSchema,
    paginatedDepartmentSchema,
} from '../types/DepartmentTypes';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

// --- Zod Schemas for Validation ---
const departmentPayloadSchema = z.object({
    department_name: z.string().min(1, "Department name is required")
});

// --- API Fetching Logic ---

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

async function fetchPaginatedData(endpoint: string, params?: URLSearchParams): Promise<Department[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const jsonData = await response.json();
    const parsedData = paginatedDepartmentSchema.parse(jsonData);
    return parsedData.results;
}

export const fetchAllPaginatedData = async (
    baseUrl: string,
    initialParams?: URLSearchParams
): Promise<Department[]> => {
    let allResults: Department[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);  // Use apiFetch here

            const jsonData = await response.json();
            const data = paginatedDepartmentSchema.parse(jsonData); // Validate response

            if (!Array.isArray(data.results)) {
                console.warn("Unexpected API response format: 'results' is not an array. Full response:", data);
                throw new Error("Unexpected API response format: 'results' is not an array.");
            }

            allResults = allResults.concat(data.results);
            nextUrl = data.next;
        } catch (error) {
            console.error("Error fetching paginated data:", error);
            throw error;
        }
    }

    return allResults;
};

async function fetchItemById<T>(endpoint: string, id: number, schema: z.ZodType<T>): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, responseSchema: z.ZodType<Response>): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, responseSchema: z.ZodType<Response>): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function deleteItem(endpoint: string, id: number): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
}

// --- Department-Specific Actions ---
const DEPARTMENT_ENDPOINT = 'department/departments/';
const DEPARTMENT_REVALIDATION_PATHS = ['/department/departments', '/department/'];

export type DepartmentPayload = z.infer<typeof departmentPayloadSchema>;

export const getDepartments = async (queryParams?: { [key: string]: string | number }): Promise<{ results: Department[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }
    try {
        console.log("getDepartments - queryParams:", queryParams);
        const response = await apiFetch(`${DEPARTMENT_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        const parsedData = paginatedDepartmentSchema.parse(jsonData);

        console.log("getDepartments - data:", parsedData);
        return { results: parsedData.results, count: parsedData.count };
    } catch (error) {
        console.error("getDepartments - Error:", error);
        throw error;
    }
};

export const getAllDepartments = async (): Promise<Department[]> => {
    return fetchAllPaginatedData(DEPARTMENT_ENDPOINT);
};

export const getDepartmentById = async (id: number) => {
    try {
        return await fetchItemById<Department>(DEPARTMENT_ENDPOINT, id, departmentApiSchema);
    } catch (error) {
        console.error(`Error fetching department ${id}:`, error);
        throw new Error(`Failed to fetch department ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createDepartment = async (data: DepartmentPayload) => {
    const result = await createItem(DEPARTMENT_ENDPOINT, data, departmentPayloadSchema, departmentApiSchema);
    DEPARTMENT_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return result;
};

export const updateDepartment = async (id: number, data: Partial<DepartmentPayload>) => {
    const result = await updateItem(DEPARTMENT_ENDPOINT, id, data, departmentPayloadSchema.partial(), departmentApiSchema);
    DEPARTMENT_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/department/departments/${id}`);
    return result;
};

export const deleteDepartment = async (id: number) => {
    await deleteItem(DEPARTMENT_ENDPOINT, id);
    DEPARTMENT_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
};