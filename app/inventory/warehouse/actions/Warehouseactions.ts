'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/WarehouseTypes'; // Import everything from our "source of truth"

// --- Helper Functions ---
const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) { }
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

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) await handleApiError(response);
    if (response.status === 204) return response;
    return response;
}
// --- End of Helper Functions ---

const WAREHOUSE_ENDPOINT = 'inventory/warehouses/';

// We NO LONGER define a local schema here. It's all imported from T.

export type WarehouseListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: string;
};

export const getWarehouses = async (queryParams?: WarehouseListQueryParams): Promise<T.PaginatedWarehouseResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params.append(key, String(value));
            }
        });
    }
    const response = await apiFetch(`${WAREHOUSE_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    return T.paginatedWarehouseSchema.parse(jsonData);
}

export const createWarehouse = async (data: T.WarehousePayload): Promise<T.Warehouse> => {
    const validatedData = T.warehousePayloadSchema.parse(data);
    const response = await apiFetch(WAREHOUSE_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    const jsonData = await response.json();
    revalidatePath('/inventory/warehouses');
    return T.warehouseApiSchema.parse(jsonData);
};

export const updateWarehouse = async (id: number, data: Partial<T.WarehousePayload>): Promise<T.Warehouse> => {
    const validatedData = T.warehousePayloadSchema.partial().parse(data);
    const response = await apiFetch(`${WAREHOUSE_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData),
    });
    const jsonData = await response.json();
    revalidatePath('/inventory/warehouses');
    revalidatePath(`/inventory/warehouses/${id}`);
    return T.warehouseApiSchema.parse(jsonData);
};

export const deleteWarehouse = async (id: number): Promise<void> => {
    const formattedEndpoint = ensureTrailingSlash(WAREHOUSE_ENDPOINT);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath('/inventory/warehouses');
};