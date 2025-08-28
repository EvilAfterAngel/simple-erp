//lib/api/pos_app/inventory.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '@/types/inventory';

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
    // Use the helper to guarantee the base endpoint has a slash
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
    // Use the helper here as well
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    // And here
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}


// Stock & StockTransfer
export const getStocks = async (p?: URLSearchParams) => fetchPaginatedData<T.Stock>('pos/stock/', p);
const stockTransferSchema = z.object({ from_warehouse: z.number(), to_warehouse: z.number(), product: z.number(), quantity: z.number().positive() });
export type StockTransferPayload = z.infer<typeof stockTransferSchema>;
export const createStockTransfer = async (data: StockTransferPayload) => createItem('pos/stock-transfers/', data, stockTransferSchema, '/inventory/stock');

// PurchaseOrder
// Schema for a single line item, used in both create and update.
const poDetailSchema = z.object({
    product: z.coerce.number().min(1, "Product selection is required."),
    quantity: z.coerce.number().positive("Quantity must be a positive number.")
});

// Schema for creating a new Purchase Order.
const createPOSchema = z.object({
    supplier_id: z.coerce.number().min(1, "Supplier selection is required."),
    warehouse_id: z.coerce.number().min(1, "Warehouse selection is required."),
    details: z.array(poDetailSchema).min(1, "You must add at least one product."),
    estimated_delivery_date: z.string().optional().nullable()
});

// **FIXED**: Schema for updating a Purchase Order.
// Now includes the optional 'details' array to allow editing on draft orders.
const updatePOSchema = z.object({
    status: z.enum(['draft', 'ordered', 'completed']).optional(),
    estimated_delivery_date: z.string().optional().nullable(),
    details: z.array(poDetailSchema).min(1, "You must have at least one product.").optional()
});

export type CreatePurchaseOrderPayload = z.infer<typeof createPOSchema>;
export type UpdatePurchaseOrderPayload = z.infer<typeof updatePOSchema>;
export const getPurchaseOrders = async (p?: URLSearchParams) => fetchPaginatedData<T.PurchaseOrder>('pos/purchase-orders/', p);
export const getPurchaseOrder = async (id: number) => fetchItemById<T.PurchaseOrder>('pos/purchase-orders/', id);
export const createPurchaseOrder = async (data: CreatePurchaseOrderPayload) => createItem('pos/purchase-orders/', data, createPOSchema, '/purchasing/orders');
export const updatePurchaseOrder = async (id: number, data: UpdatePurchaseOrderPayload) => updateItem('pos/purchase-orders/', id, data, updatePOSchema, '/purchasing/orders');
export const deletePurchaseOrder = async (id: number) => deleteItem('pos/purchase-orders/', id, '/purchasing/orders');



// InventoryAdjustment
const adjustmentSchema = z.object({ product: z.number(), warehouse: z.number(), quantity: z.number(), adjustment_type: z.enum(['manual_count', 'shrinkage', 'found', 'other']), reason: z.string().min(1) });
export type AdjustmentPayload = z.infer<typeof adjustmentSchema>;
export const createInventoryAdjustment = async (data: AdjustmentPayload) => createItem('pos/inventory-adjustments/', data, adjustmentSchema, '/inventory/stock');
