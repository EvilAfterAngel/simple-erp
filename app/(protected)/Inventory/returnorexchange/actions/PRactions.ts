// app\(protected)\Inventory\returnorexchange\actions\PRactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as PRT from '../types/PRtype';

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

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

async function createOrUpdateItem<Payload, ResponseType>(
    endpoint: string,
    data: Payload,
    schema: z.ZodType<Payload>,
    method: 'POST' | 'PATCH',
    path: string,
    id?: number
): Promise<ResponseType> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const url = id ? `${formattedEndpoint}${id}/` : formattedEndpoint;

    const response = await apiFetch(url, {
        method: method,
        body: JSON.stringify(validatedData)
    });

    revalidatePath(path);
    if (id) {
        revalidatePath(`${path}/${id}`);
    }
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

const purchaseReturnDetailSchema = z.object({
  product: z.number().int().positive(),
  quantity: z.number().int().positive(),
  reason: z.string().min(1),
  product_name: z.string().optional(),
  max_quantity: z.number().optional(),
}).transform((data) => ({
  product: data.product,
  quantity: data.quantity,
  reason: data.reason,
}));

// Step 2: Update the main creation schema to include an array of detail items.
const purchaseReturnCreateSchema = z.object({
    purchase_order: z.union([
        z.number().int().positive(),
        z.string().min(1).transform(val => parseInt(val, 10))
    ]),
    notes: z.string().optional(),
    details: z.array(purchaseReturnDetailSchema).min(1, "At least one item must be included in the return."),
});
export type PurchaseReturnCreatePayload = z.infer<typeof purchaseReturnCreateSchema>;

const purchaseReturnUpdateSchema = z.object({
    notes: z.string().optional(),
});
export type PurchaseReturnUpdatePayload = z.infer<typeof purchaseReturnUpdateSchema>;


const directRefundSchema = z.object({
    amount: z.coerce.number().positive('Amount must be positive'),
    payment_type: z.number().int().positive('Payment type is required'),
    notes: z.string().optional(),
    bank_account_id: z.number().int().positive().optional().nullable(),
    mfs_account_id: z.number().int().positive().optional().nullable(),
    // --- NEW: Add central_cash_account_id ---
    cash_account_id: z.number().int().positive().optional().nullable(),
    central_cash_account_id: z.number().int().positive().optional().nullable(),
}).refine(data => {
    // --- UPDATED: Refine logic to check all four account types ---
    const accountIds = [data.bank_account_id, data.mfs_account_id, data.cash_account_id, data.central_cash_account_id];
    return accountIds.filter(id => id != null).length === 1;
}, {
    message: "You must provide exactly one account (Bank, MFS, Branch Cash or Central Cash) for the refund.",
    path: ["bank_account_id"], // Error can be attached to any field, this is fine.
});

export type DirectRefundPayload = z.infer<typeof directRefundSchema>;


const purchaseExchangeCreateSchema = z.object({
    returned_item_return: z.coerce.number().int().positive('A returned item claim is required.'),
    new_purchased_item: z.coerce.number().int().positive('A new purchased item is required.'),
});
export type PurchaseExchangeCreatePayload = z.infer<typeof purchaseExchangeCreateSchema>;

// Note: Updating a finalized exchange is uncommon. This schema allows changing the linked items if needed.
const purchaseExchangeUpdateSchema = z.object({
    returned_item_return: z.number().int().positive().optional(),
    new_purchased_item: z.number().int().positive().optional(),
});
export type PurchaseExchangeUpdatePayload = z.infer<typeof purchaseExchangeUpdateSchema>;



const PURCHASE_RETURNS_API_PATH = 'inventory/purchase-returns/';
const PURCHASE_EXCHANGES_API_PATH = 'inventory/purchase-exchanges/';
const REVALIDATE_BASE_PATH = '/inventory/returnorexchange/';


// --- Purchase Return API Actions ---

export const getPurchaseReturns = async (
    page: number = 1,
    pageSize: number = 10,
    searchTerm: string = '',
    statusFilter: PRT.PurchaseReturnStatus | 'all' = 'all'
): Promise<PaginatedResponse<PRT.PurchaseReturn>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));

    if (searchTerm) {
        params.append('search', searchTerm);
    }
    if (statusFilter !== 'all') {
        params.append('status', statusFilter);
    }
    return fetchPaginatedData<PRT.PurchaseReturn>(PURCHASE_RETURNS_API_PATH, params);
};

export const getPurchaseReturn = async (id: number) =>
    fetchItemById<PRT.PurchaseReturn>(PURCHASE_RETURNS_API_PATH, id);

export const createPurchaseReturn = async (data: PurchaseReturnCreatePayload) =>
    createOrUpdateItem<PurchaseReturnCreatePayload, PRT.PurchaseReturn>(
        PURCHASE_RETURNS_API_PATH,
        data,
        purchaseReturnCreateSchema,
        'POST',
        REVALIDATE_BASE_PATH
    );

export const updatePurchaseReturn = async (id: number, data: PurchaseReturnUpdatePayload) =>
    createOrUpdateItem<PurchaseReturnUpdatePayload, PRT.PurchaseReturn>(
        PURCHASE_RETURNS_API_PATH,
        data,
        purchaseReturnUpdateSchema,
        'PATCH',
        REVALIDATE_BASE_PATH,
        id
    );

export const deletePurchaseReturn = async (id: number) =>
    deleteItem(PURCHASE_RETURNS_API_PATH, id, REVALIDATE_BASE_PATH);

export async function approvePurchaseReturn(id: number): Promise<{ status: string }> {
    const formattedEndpoint = ensureTrailingSlash(PURCHASE_RETURNS_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}${id}/approve/`, {
        method: 'POST',
    });
    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/${id}`);
    return response.json();
}


/**
 * Approves a purchase return and processes a direct monetary refund.
 * @param id The ID of the PurchaseReturn to process.
 * @param data The refund details, including amount, payment type, and destination account ID.
 * @returns A promise with the success status message.
 */
export async function processDirectRefund(id: number, data: DirectRefundPayload): Promise<{ status: string }> {
    const validatedData = directRefundSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(PURCHASE_RETURNS_API_PATH);
    const url = `${formattedEndpoint}${id}/process-direct-refund/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/${id}`);

    return response.json();
}


export const getPurchaseExchanges = async (
  page: number = 1,
  pageSize: number = 10,
  searchTerm: string = '',
  branchId?: number 
): Promise<PaginatedResponse<PRT.PurchaseExchange>> => {
  const params = new URLSearchParams();
  params.append('page', String(page));
  params.append('page_size', String(pageSize));

  if (searchTerm) {
    params.append('search', searchTerm);
  }
  if (branchId) {
    params.append('branch', String(branchId));
  }
  
  return fetchPaginatedData<PRT.PurchaseExchange>(PURCHASE_EXCHANGES_API_PATH, params);
};

export const getPurchaseExchange = async (id: number) =>
    fetchItemById<PRT.PurchaseExchange>(PURCHASE_EXCHANGES_API_PATH, id);

export const createPurchaseExchange = async (data: PurchaseExchangeCreatePayload) => {
    console.log("Data received by createPurchaseExchange:", JSON.stringify(data, null, 2));

    return createOrUpdateItem<PurchaseExchangeCreatePayload, PRT.PurchaseExchange>(
        PURCHASE_EXCHANGES_API_PATH,
        data,
        purchaseExchangeCreateSchema,
        'POST',
        REVALIDATE_BASE_PATH
    );
}

export const updatePurchaseExchange = async (id: number, data: PurchaseExchangeUpdatePayload) =>
    createOrUpdateItem<PurchaseExchangeUpdatePayload, PRT.PurchaseExchange>(
        PURCHASE_EXCHANGES_API_PATH,
        data,
        purchaseExchangeUpdateSchema,
        'PATCH',
        REVALIDATE_BASE_PATH,
        id
    );

export const deletePurchaseExchange = async (id: number) => {
  return deleteItem(PURCHASE_EXCHANGES_API_PATH, id, REVALIDATE_BASE_PATH);
}