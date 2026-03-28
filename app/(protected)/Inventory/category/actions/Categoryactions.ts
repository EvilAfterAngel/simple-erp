//app\(protected)\Inventory\category\actions\Categoryactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { 
    Category, 
    categoryApiSchema, 
    paginatedCategorySchema,
    CategoryPayload,
    categoryPayloadSchema,
    bulkCategoryPayloadSchema,
    CategoryListQueryParams 
} from '../types/CategoryTypes';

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
        cache: 'no-store'
    });

    if (!response.ok) {
        await handleApiError(response);
    }

    return response.status === 204 ? response : response;
}

async function fetchItemById<T>(endpoint: string, id: number, schema: z.ZodType<T>): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

async function createItem<Payload, Response>(
    endpoint: string, 
    data: Payload, 
    schema: z.ZodType<Payload>, 
    responseSchema: z.ZodType<Response>
): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(ensureTrailingSlash(endpoint), { 
        method: 'POST', 
        body: JSON.stringify(validatedData) 
    });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function createBulkItems<Payload, Response>(
    endpoint: string, 
    data: Payload[], 
    schema: z.ZodType<Payload[]>, 
    responseSchema: z.ZodType<Response[]>
): Promise<Response[]> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(ensureTrailingSlash(endpoint), { 
        method: 'POST', 
        body: JSON.stringify(validatedData) 
    });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function updateItem<Payload, Response>(
    endpoint: string, 
    id: number, 
    data: Payload, 
    schema: z.ZodType<Payload>, 
    responseSchema: z.ZodType<Response>
): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { 
        method: 'PATCH', 
        body: JSON.stringify(validatedData) 
    });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function deleteItem(endpoint: string, id: number): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
}

async function softDeleteItem(endpoint: string, id: number): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/soft_delete/`, { method: 'POST' });
}

async function restoreItem(endpoint: string, id: number): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/restore/`, { method: 'POST' });
}

const CATEGORY_ENDPOINT = 'inventory/categories/';
const CATEGORY_REVALIDATION_PATHS = ['/inventory/categories', '/inventory/products'];

export const getCategories = async (queryParams?: CategoryListQueryParams): Promise<{ results: Category[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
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

export const getAllCategories = async (initialParams?: URLSearchParams): Promise<Category[]> => {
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

export const getCategoryById = async (id: number): Promise<Category> => {
    try {
        return await fetchItemById<Category>(CATEGORY_ENDPOINT, id, categoryApiSchema);
    } catch (error) {
        console.error(`Error fetching category ${id}:`, error);
        throw new Error(`Failed to fetch category ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createCategory = async (data: CategoryPayload): Promise<Category> => {
    const result = await createItem(CATEGORY_ENDPOINT, data, categoryPayloadSchema, categoryApiSchema);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return result;
};

export const createCategories = async (data: CategoryPayload[]): Promise<Category[]> => {
    const results = await createBulkItems(
        CATEGORY_ENDPOINT, 
        data, 
        bulkCategoryPayloadSchema, 
        z.array(categoryApiSchema)
    );
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return results;
};

export const updateCategory = async (id: number, data: Partial<CategoryPayload>): Promise<Category> => {
    const result = await updateItem(
        CATEGORY_ENDPOINT, 
        id, 
        data, 
        categoryPayloadSchema.partial(), 
        categoryApiSchema
    );
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/inventory/categories/${id}`);
    return result;
};

export const deleteCategory = async (id: number): Promise<void> => {
    await deleteItem(CATEGORY_ENDPOINT, id);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
};

export const softDeleteCategory = async (id: number): Promise<void> => {
    await softDeleteItem(CATEGORY_ENDPOINT, id);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/inventory/categories/${id}`);
};

export const restoreCategory = async (id: number): Promise<void> => {
    await restoreItem(CATEGORY_ENDPOINT, id);
    CATEGORY_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/inventory/categories/${id}`);
};