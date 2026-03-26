// app\(protected)\Inventory\damageProducts\actions\DamageProductsactions.ts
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
    } catch (e) { }
    console.error("API Error Response:", errorMessage);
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
        await handleApiError(response);
    }
    return response.status === 204 ? new Response(null, { status: 204 }) : response;
}

const DAMAGED_PRODUCT_ENDPOINT = 'inventory/damaged-products/';
const DAMAGED_PRODUCT_PATH = '/inventory/damaged-products';

export const getDamagedProducts = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.DamagedProduct>> => {
    const response = await apiFetch(`${DAMAGED_PRODUCT_ENDPOINT}?${params?.toString() || ''}`);
    const jsonData = await response.json();
    return T.paginatedDamagedProductSchema.parse(jsonData);
}

export const getDamagedProductById = async (id: number): Promise<T.DamagedProduct> => {
    const formattedEndpoint = ensureTrailingSlash(DAMAGED_PRODUCT_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return T.damagedProductApiSchema.parse(jsonData);
}

export const createDamagedProduct = async (data: T.DamagedProductPayload): Promise<T.DamagedProduct> => {
    const validatedData = T.damagedProductPayloadSchema.parse(data);
    const response = await apiFetch(DAMAGED_PRODUCT_ENDPOINT, { method: 'POST', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    const newRecord = T.damagedProductApiSchema.parse(jsonData);
    
    revalidatePath(DAMAGED_PRODUCT_PATH);
    if (newRecord.product) {
        revalidatePath(`/inventory/products/${newRecord.product}`);
    }
    return newRecord;
}

export const updateDamagedProduct = async (id: number, data: Partial<T.DamagedProductPayload>): Promise<T.DamagedProduct> => {
    const validatedData = T.damagedProductPayloadSchema.partial().parse(data);
    const formattedEndpoint = ensureTrailingSlash(DAMAGED_PRODUCT_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    const updatedRecord = T.damagedProductApiSchema.parse(jsonData);

    revalidatePath(DAMAGED_PRODUCT_PATH);
    revalidatePath(`${DAMAGED_PRODUCT_PATH}/${id}`);
    if (updatedRecord.product) {
        revalidatePath(`/inventory/products/${updatedRecord.product}`);
    }
    return updatedRecord;
}

export const deleteDamagedProduct = async (id: number): Promise<void> => {
    // Fetch the record first to know which product page to revalidate
    const recordToDelete = await getDamagedProductById(id);
    const formattedEndpoint = ensureTrailingSlash(DAMAGED_PRODUCT_ENDPOINT);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    
    revalidatePath(DAMAGED_PRODUCT_PATH);
    if (recordToDelete.product) {
        revalidatePath(`/inventory/products/${recordToDelete.product}`);
    }
}

export const createMultipleDamagedProducts = async (data: T.CreateMultipleDamagedProductsPayload): Promise<T.DamagedProduct[]> => {
    const validatedData = T.createMultipleDamagedProductsPayloadSchema.parse(data);
    
    // Note the new endpoint path
    const response = await apiFetch(`${DAMAGED_PRODUCT_ENDPOINT}bulk-create/`, { 
        method: 'POST', 
        body: JSON.stringify(validatedData) 
    });
    
    const jsonData = await response.json();
    const newRecords = z.array(T.damagedProductApiSchema).parse(jsonData);

    // Revalidate the main list page
    revalidatePath(DAMAGED_PRODUCT_PATH);

    // Revalidate each affected product's page
    if (newRecords.length > 0) {
        const productIds = new Set(newRecords.map(record => record.product));
        productIds.forEach(id => {
            revalidatePath(`/inventory/products/${id}`);
        });
    }

    return newRecords;
}

export const softDeleteDamagedProduct = async (id: number): Promise<void> => {
    // Fetch the record first to know which product page to revalidate
    const recordToDelete = await getDamagedProductById(id);
    const formattedEndpoint = ensureTrailingSlash(DAMAGED_PRODUCT_ENDPOINT);
    
    // Use the soft-delete endpoint (you'll need to create this on the backend)
    // If you don't have a specific endpoint, you can PATCH with is_active=false
    await apiFetch(`${formattedEndpoint}${id}/soft_delete/`, { 
        method: 'POST' 
    });
    
    revalidatePath(DAMAGED_PRODUCT_PATH);
    revalidatePath(`${DAMAGED_PRODUCT_PATH}/${id}`);
    if (recordToDelete.product) {
        revalidatePath(`/inventory/products/${recordToDelete.product}`);
    }
}

export const restoreDamagedProduct = async (id: number): Promise<void> => {
    const recordToRestore = await getDamagedProductById(id);
    const formattedEndpoint = ensureTrailingSlash(DAMAGED_PRODUCT_ENDPOINT);
    
    await apiFetch(`${formattedEndpoint}${id}/restore/`, { 
        method: 'POST' 
    });
    
    revalidatePath(DAMAGED_PRODUCT_PATH);
    revalidatePath(`${DAMAGED_PRODUCT_PATH}/${id}`);
    if (recordToRestore.product) {
        revalidatePath(`/inventory/products/${recordToRestore.product}`);
    }
}