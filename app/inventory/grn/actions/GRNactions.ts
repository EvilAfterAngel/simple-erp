// app/inventory/grn/actions/GRNactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/GRNTypes'; // Using T as alias for clarity

// --- Helper Functions ---

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            // Check for specific backend error format (e.g., serializer validation errors)
            if (errorData.non_field_errors) {
                errorMessage = errorData.non_field_errors.join('; ');
            } else if (errorData.items && typeof errorData.items === 'object') {
                // Handle nested item errors (e.g., from GoodsReceiptItemSerializer validation)
                const itemErrors = Object.entries(errorData.items)
                    .map(([itemId, itemError]) => {
                        if (typeof itemError === 'object' && itemError !== null) {
                            return `Item ${itemId}: ${Object.entries(itemError)
                                .map(([field, msg]) => `${field}: ${Array.isArray(msg) ? msg.join(', ') : msg}`)
                                .join(', ')}`;
                        }
                        return `Item ${itemId}: ${itemError}`;
                    })
                    .join('; ');
                errorMessage = `Item errors: ${itemErrors}`;
            } else {
                // General 400 error where keys are fields
                errorMessage = Object.entries(errorData)
                    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                    .join('; ');
            }
        } else {
            // General error details
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error("Failed to parse API error response as JSON:", e);
        /* Fallback if the error response is not JSON or parsing fails */
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    // Only set Content-Type: application/json if body is not FormData AND body exists.
    // This is important because a POST/PATCH request might have no body.
    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;
    
    // DEBUG: Log the outgoing request
    console.log(`DEBUG (Server Action): Fetching ${options.method || 'GET'} ${url} with headers:`, headers, 'and body:', options.body ? JSON.parse(options.body as string) : 'N/A');

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    
    // DEBUG: Log the incoming response status
    console.log(`DEBUG (Server Action): Response from ${url} - Status: ${response.status}`);

    if (!response.ok) return handleApiError(response);
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const formattedEndpoint = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
    const response = await apiFetch(`${formattedEndpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const response = await apiFetch(`${endpoint}/${id}/`);
    return response.json();
}

// --- GoodsReceiptNote (GRN) Actions ---

export const getGrns = async (p?: URLSearchParams) => fetchPaginatedData<T.GoodsReceiptNote>('inventory/grn', p);
export const getGrn = async (id: number) => fetchItemById<T.GoodsReceiptNote>('inventory/grn', id);

// Action: Mark GRN as Reviewed
export async function reviewGRN(id: number): Promise<T.ReviewGRNResponse> { // Use the new type
    const response = await apiFetch(`inventory/grn/${id}/review/`, {
        method: 'POST',
        // No body needed as per backend endpoint
    });

    // Revalidate paths affected by status change
    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${id}`);
    return response.json();
}

// Action: Approve GRN
export async function approveGRN(grnId: number, options: { createReturnForDiscrepancies: boolean }): Promise<T.ApproveGRNResponse> {
    // FIX: Use apiFetch helper for consistency and automatic auth/error handling
    const response = await apiFetch(`inventory/grn/${grnId}/approve/`, { // Ensure path matches your Django URL conf
        method: "POST",
        body: JSON.stringify({ create_return: options.createReturnForDiscrepancies }),
    });

    // Revalidate paths affected by status change (GRN status, potentially PO status)
    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${grnId}`);
    revalidatePath('/purchasing/orders'); // GRN approval might change PO status
    revalidatePath('/inventory/stock');   // GRN approval updates stock
    revalidatePath('/returns/claims');    // If a return claim is created

    return response.json();
}

// Zod schema for update payload validation
const updateGrnSchema = z.object({
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
        id: z.number().int(),
        quantity_received: z.coerce.number().int().min(0, "Received quantity cannot be negative."),
        quantity_damaged: z.coerce.number().int().min(0, "Damaged quantity cannot be negative."),
    })).optional(), // FIX: Made 'items' optional, as backend handles if it's not present (PATCH)
});

// FIX: Renamed type to distinguish from Zod schema, and made items optional
export type UpdateGrnPayload = z.infer<typeof updateGrnSchema>;

export const updateGrn = async (id: number, data: UpdateGrnPayload): Promise<T.GoodsReceiptNote> => {
    const validatedData = updateGrnSchema.parse(data);

    const response = await apiFetch(`inventory/grn/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData)
    });

    // Revalidate paths affected by GRN data changes
    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${id}`);
    return response.json();
};