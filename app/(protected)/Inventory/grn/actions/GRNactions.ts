// app\(protected)\Inventory\grn\actions\GRNactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/GRNTypes';

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            if (errorData.non_field_errors) {
                errorMessage = errorData.non_field_errors.join('; ');
            } else if (errorData.items && typeof errorData.items === 'object') {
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
                errorMessage = Object.entries(errorData)
                    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                    .join('; ');
            }
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error("Failed to parse API error response as JSON:", e);
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;
    
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    
    if (!response.ok) return handleApiError(response);
    return response;
}


async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const response = await apiFetch(`${endpoint}/${id}/`);
    return response.json();
}

export type GrnListQueryParams = {
  page?: number;
  page_size?: number;
  search?: string;
  status?: T.GRNStatus;
  ordering?: string; 
};


export const getGrns = async (queryParams?: GrnListQueryParams): Promise<T.PaginatedResponse<T.GoodsReceiptNote>> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '' && value !== 'all') {
                params.append(key, String(value));
            }
        });
    }
    const response = await apiFetch(`inventory/grn/?${params.toString()}`);
    return response.json();
};

export const getGrn = async (id: number) => fetchItemById<T.GoodsReceiptNote>('inventory/grn', id);
export async function reviewGRN(id: number): Promise<T.ReviewGRNResponse> {
    const response = await apiFetch(`inventory/grn/${id}/review/`, {
        method: 'POST',
    });

    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${id}`);
    return response.json();
}

export async function approveGRN(grnId: number, options: { createReturnForDiscrepancies: boolean }): Promise<T.ApproveGRNResponse> {
    const response = await apiFetch(`inventory/grn/${grnId}/approve/`, {
        method: "POST",
        body: JSON.stringify({ create_return: options.createReturnForDiscrepancies }),
    });

    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${grnId}`);
    revalidatePath('/purchasing/orders');
    revalidatePath('/inventory/stock');
    revalidatePath('/returns/claims');

    return response.json();
}

const updateGrnSchema = z.object({
    notes: z.string().optional().nullable(),
    items: z.array(z.object({
        id: z.number().int(),
        quantity_received: z.coerce.number().int().min(0, "Received quantity cannot be negative."),
        quantity_damaged: z.coerce.number().int().min(0, "Damaged quantity cannot be negative."),
    })).optional(),
});

export type UpdateGrnPayload = z.infer<typeof updateGrnSchema>;

export const updateGrn = async (id: number, data: UpdateGrnPayload): Promise<T.GoodsReceiptNote> => {
    const validatedData = updateGrnSchema.parse(data);

    const response = await apiFetch(`inventory/grn/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(validatedData)
    });

    revalidatePath('/inventory/grn');
    revalidatePath(`/inventory/grn/${id}`);
    return response.json();
};