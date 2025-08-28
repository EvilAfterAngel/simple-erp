// lib/api/damagedProductApi.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/DamageProductsTypes';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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

    if (!response.ok) {
        return handleApiError(response);
    }
    if (response.status === 204) {
        return response;
    }
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint); // Ensure trailing slash
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

async function createItem<Payload, Response>(
    endpoint: string,
    data: Payload,
    schema: z.ZodType<Payload>,
    path: string
): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}

async function updateItem<Payload, Response>(
    endpoint: string,
    id: number,
    data: Payload,
    schema: z.ZodType<Payload>,
    path: string
): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint); // Ensure trailing slash
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint); // Ensure trailing slash
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

const DAMAGED_PRODUCT_ENDPOINT = 'inventory/damaged-products/'; // Adjust if your URL structure is different
const DAMAGED_PRODUCT_PATH = '/inventory/damaged-products'; // Adjust as needed

export const getDamagedProducts = async (params?: URLSearchParams) =>
    fetchPaginatedData<T.DamagedProduct>(DAMAGED_PRODUCT_ENDPOINT, params);

export const getAllDamagedProducts = async (params?: URLSearchParams) =>
    fetchAllData<T.DamagedProduct>(DAMAGED_PRODUCT_ENDPOINT, params);

export const getDamagedProductById = async (id: number) =>
    fetchItemById<T.DamagedProduct>(DAMAGED_PRODUCT_ENDPOINT, id);

export const createDamagedProduct = async (data: T.DamagedProductPayload) =>
    createItem<T.DamagedProductPayload, T.DamagedProduct>(
        DAMAGED_PRODUCT_ENDPOINT,
        data,
        T.damagedProductSchema.omit({ id: true, date_occurred: true }), // Use the schema, omitting auto-generated fields
        DAMAGED_PRODUCT_PATH
    );

export const updateDamagedProduct = async (id: number, data: Partial<T.DamagedProductPayload>) =>
    updateItem<Partial<T.DamagedProductPayload>, T.DamagedProduct>(
        DAMAGED_PRODUCT_ENDPOINT,
        id,
        data,
        T.damagedProductSchema.partial(),
        DAMAGED_PRODUCT_PATH
    );

export const deleteDamagedProduct = async (id: number) =>
    deleteItem(DAMAGED_PRODUCT_ENDPOINT, id, DAMAGED_PRODUCT_PATH);