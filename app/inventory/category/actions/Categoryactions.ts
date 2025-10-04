'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    Category,
    categoryApiSchema,
    paginatedCategorySchema,
} from '../types/CategoryTypes';

// This file is well-structured, only minor changes needed below.

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

const categoryPayloadSchema = z.object({
    category_name: z.string().min(1, "Category name is required")
});

// The plural schema is needed for bulk creation
const bulkCategoryPayloadSchema = z.array(categoryPayloadSchema);


// handleApiError and apiFetch are excellent, no changes needed.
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
        cache: 'no-store'
    });

    if (!response.ok) {
        await handleApiError(response); // Use await here
    }

    return response.status === 204 ? response : response;
}


// --- Generic CRUD functions are great, just need one for bulk creation ---

async function fetchItemById<T>(endpoint: string, id: number, schema: z.ZodType<T>): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, responseSchema: z.ZodType<Response>): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(ensureTrailingSlash(endpoint), { method: 'POST', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

// --- IMPROVEMENT 1: Add a generic function for bulk creation ---
async function createBulkItems<Payload, Response>(endpoint: string, data: Payload[], schema: z.ZodType<Payload[]>, responseSchema: z.ZodType<Response[]>) : Promise<Response[]> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(ensureTrailingSlash(endpoint), { method: 'POST', body: JSON.stringify(validatedData) });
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


// --- Category-Specific Actions ---
const CATEGORY_ENDPOINT = 'inventory/categories/';
const CATEGORY_REVALIDATION_PATHS = ['/inventory/categories', '/inventory/products'];

export type CategoryPayload = z.infer<typeof categoryPayloadSchema>;

// --- IMPROVEMENT 2: Update getCategories to explicitly handle search and ordering ---
export type CategoryListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: 'category_name' | '-category_name';
};

export const getCategories = async (queryParams?: CategoryListQueryParams): Promise<{ results: Category[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) { // Ensure not to append undefined values
                params.append(key, String(value));
            }
        });
    }
    try {
        console.log("getCategories - queryParams:", queryParams);
        const response = await apiFetch(`${CATEGORY_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        const parsedData = paginatedCategorySchema.parse(jsonData);

        console.log("getCategories - data:", parsedData);
        return { results: parsedData.results, count: parsedData.count };
    } catch (error) {
        console.error("getCategories - Error:", error);
        throw error;
    }
};

// fetchAllPaginatedData is great, but ensure it can pass initial search/ordering params.
// The existing implementation already supports this via initialParams. No change needed.
export const getAllCategories = async (initialParams?: URLSearchParams): Promise<Category[]> => {
    // This existing function is already flexible enough to handle this.
    // Example usage:
    // const params = new URLSearchParams();
    // params.append('ordering', 'category_name');
    // const sortedCategories = await getAllCategories(params);
    let allResults: Category[] = [];
    let nextUrl: string | null = CATEGORY_ENDPOINT + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);

            const jsonData = await response.json();
            const data = paginatedCategorySchema.parse(jsonData);

            if (!Array.isArray(data.results)) {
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


export const getCategoryById = async (id: number) => {
    try {
        return await fetchItemById<Category>(CATEGORY_ENDPOINT, id, categoryApiSchema);
    } catch (error) {
        console.error(`Error fetching category ${id}:`, error);
        throw new Error(`Failed to fetch category ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createCategory = async (data: CategoryPayload) => {
    const result = await createItem(CATEGORY_ENDPOINT, data, categoryPayloadSchema, categoryApiSchema);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return result;
};

// --- IMPROVEMENT 1 (cont.): Implement the specific bulk creation action ---
export const createCategories = async (data: CategoryPayload[]) => {
    const results = await createBulkItems(
        CATEGORY_ENDPOINT, 
        data, 
        bulkCategoryPayloadSchema, 
        z.array(categoryApiSchema)
    );
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return results;
};

export const updateCategory = async (id: number, data: Partial<CategoryPayload>) => {
    const result = await updateItem(CATEGORY_ENDPOINT, id, data, categoryPayloadSchema.partial(), categoryApiSchema);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/inventory/categories/${id}`);
    return result;
};

export const deleteCategory = async (id: number) => {
    await deleteItem(CATEGORY_ENDPOINT, id);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
};