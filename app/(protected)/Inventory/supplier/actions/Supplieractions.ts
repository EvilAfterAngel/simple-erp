// app\(protected)\Inventory\supplier\actions\Supplieractions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/SupplierTypes';
import { 
    paginatedPurchaseOrderHistorySchema, 
    paginatedSupplierPaymentDetailSchema, 
    paginatedSupplierSchema, 
    supplierApiSchema,
    supplierPayloadSchema,
    SupplierListQueryParams
} from '../types/SupplierTypes';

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
        errorData = `Failed to parse error response: ${e}`;
    }
    console.error("API Error:", { url: response.url, status: response.status, errorMessage, errorData });
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    
    const url = urlOrEndpoint.startsWith('http') 
        ? urlOrEndpoint 
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    if (!response.ok) await handleApiError(response);
    return response.status === 204 ? response : response;
}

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

// Supplier specific logic
const SUPPLIER_ENDPOINT = 'inventory/suppliers/';
const SUPPLIER_REVALIDATION_PATHS = ['/inventory/supplier', '/purchasing/suppliers'];

export type SupplierPayload = z.infer<typeof supplierPayloadSchema>;

export const getSuppliers = async (queryParams?: SupplierListQueryParams): Promise<{ results: T.Supplier[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params.append(key, String(value));
            }
        });
    }
    const response = await apiFetch(`${SUPPLIER_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    const parsedData = paginatedSupplierSchema.parse(jsonData);
    return { results: parsedData.results, count: parsedData.count };
};

export const getAllSuppliers = async (initialParams?: URLSearchParams): Promise<T.Supplier[]> => {
    let allResults: T.Supplier[] = [];
    let nextUrl: string | null = SUPPLIER_ENDPOINT + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        const response = await apiFetch(nextUrl);
        const jsonData = await response.json();
        const data = paginatedSupplierSchema.parse(jsonData);
        allResults = allResults.concat(data.results);
        nextUrl = data.next;
    }
    return allResults;
};

export const getSupplier = async (id: number) => {
    return fetchItemById<T.Supplier>(SUPPLIER_ENDPOINT, id, supplierApiSchema);
};

export const createSupplier = async (data: SupplierPayload) => {
    const result = await createItem(SUPPLIER_ENDPOINT, data, supplierPayloadSchema, supplierApiSchema);
    SUPPLIER_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return result;
};

export const updateSupplier = async (id: number, data: Partial<SupplierPayload>) => {
    const result = await updateItem(SUPPLIER_ENDPOINT, id, data, supplierPayloadSchema.partial(), supplierApiSchema);
    SUPPLIER_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/inventory/supplier/${id}`);
    return result;
};

export const deleteSupplier = async (id: number) => {
    await deleteItem(SUPPLIER_ENDPOINT, id);
    SUPPLIER_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
};

// Soft delete function (if you want to expose it)
export const softDeleteSupplier = async (id: number) => {
    return updateSupplier(id, { is_active: false });
};

// Restore function
export const restoreSupplier = async (id: number) => {
    return updateSupplier(id, { is_active: true });
};

const PURCHASE_ORDER_ENDPOINT = 'inventory/purchase-orders/';

export const getSupplierPurchaseOrders = async (
    supplierId: number,
    queryParams?: { page?: number; page_size?: number }
): Promise<{ results: T.PurchaseOrderHistoryItem[]; count: number }> => {
    const params = new URLSearchParams();
    params.append('supplier', String(supplierId));
    if (queryParams) {
        if (queryParams.page) params.append('page', String(queryParams.page));
        if (queryParams.page_size) params.append('page_size', String(queryParams.page_size));
    }
    const response = await apiFetch(`${PURCHASE_ORDER_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    const parsedData = paginatedPurchaseOrderHistorySchema.parse(jsonData);
    return { results: parsedData.results, count: parsedData.count };
};

const SUPPLIER_PAYMENT_DETAIL_ENDPOINT = 'inventory/supplier-payment-details/';

export const getSupplierTransactionHistory = async (
    supplierId: number,
    queryParams?: { page?: number; page_size?: number }
): Promise<{ results: T.SupplierPaymentDetail[]; count: number }> => {
    const params = new URLSearchParams();
    params.append('supplier', String(supplierId));
    if (queryParams) {
        if (queryParams.page) params.append('page', String(queryParams.page));
        if (queryParams.page_size) params.append('page_size', String(queryParams.page_size));
    }
    const response = await apiFetch(`${SUPPLIER_PAYMENT_DETAIL_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    const parsedData = paginatedSupplierPaymentDetailSchema.parse(jsonData);
    return { results: parsedData.results, count: parsedData.count };
};

// Optional: Get branches for tenant isolation
const BRANCH_ENDPOINT = 'branches/'; // Adjust this endpoint as needed

export const getBranches = async (): Promise<{ id: number; name: string; code: string }[]> => {
    try {
        const response = await apiFetch(BRANCH_ENDPOINT);
        const jsonData = await response.json();
        return jsonData.results || jsonData;
    } catch (error) {
        console.error("Failed to fetch branches:", error);
        return [];
    }
};