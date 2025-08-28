'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/WarehouseTypes';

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
    headers.set('Content-Type', 'application/json');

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
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

// Warehouse
const warehouseSchema = z.object({
    warehouse_name: z.string().min(1),
    warehouse_address: z.string().min(1),
    warehouse_telephone_number: z.string().optional(),
    is_active: z.boolean().optional(), // ✅ now allowed
});


export type WarehousePayload = z.infer<typeof warehouseSchema>;

export const getWarehouses = async (p?: URLSearchParams) => fetchPaginatedData<T.Warehouse>('inventory/warehouses/', p);
export const getAllWarehouses = async (p?: URLSearchParams) => fetchAllData<T.Warehouse>('inventory/warehouses/', p);
export const getWarehouse = async (id: number) => fetchItemById<T.Warehouse>('inventory/warehouses/', id);

export const createWarehouse = async (data: WarehousePayload) => {
    const validatedData = warehouseSchema.parse(data);
    const response = await apiFetch('inventory/warehouses/', {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/inventory/warehouses');
    return response.json();
};

export const updateWarehouse = async (id: number, data: Partial<WarehousePayload>) => {
    const validatedData = warehouseSchema.partial().parse(data);
    const response = await apiFetch(`inventory/warehouses/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/inventory/warehouses');
    revalidatePath(`/inventory/warehouses/${id}`);
    return response.json();
};

export const deleteWarehouse = async (id: number) => deleteItem('inventory/warehouses/', id, '/inventory/warehouses');