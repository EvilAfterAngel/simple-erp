// app\(protected)\Inventory\purchasechallan\actions\PCactions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/PCtype';
import { getGrn } from '../../grn/actions/GRNactions';
import { getActiveOrganization } from '@/app/(protected)/Settings/organization/actions/organization';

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
    } catch (e) {}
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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json() as Promise<T.PaginatedResponse<T>>;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json() as Promise<T>;
}

const purchaseChallanEndpoint = 'inventory/purchase-challans/';
const purchaseChallanItemEndpoint = 'inventory/purchase-challan-items/';
const revalidateChallanPath = 'inventory/purchasechallan';
const revalidateChallanItemPath = 'inventory/purchasechallanitem';

export const getPurchaseChallans = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.PurchaseChallan>> => {
    return fetchPaginatedData<T.PurchaseChallan>(purchaseChallanEndpoint, params);
};

export const getPurchaseChallan = async (id: number): Promise<T.PurchaseChallan> => {
    return fetchItemById<T.PurchaseChallan>(purchaseChallanEndpoint, id);
};

export const getPurchaseChallanItems = async (params?: URLSearchParams): Promise<T.PaginatedPurchaseChallanItems> => {
    const response = await apiFetch(`${purchaseChallanItemEndpoint}?${params?.toString() || ''}`);
    return response.json() as Promise<T.PaginatedPurchaseChallanItems>;
};

export const getPurchaseChallanItem = async (id: number): Promise<T.PurchaseChallanItem> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

export const createPurchaseChallanItem = async (data: T.PurchaseChallanItemCreateRequest): Promise<T.PurchaseChallanItem> => {
    const response = await apiFetch(purchaseChallanItemEndpoint, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath(revalidateChallanItemPath);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

export const updatePurchaseChallanItem = async (id: number, data: T.PurchaseChallanItemUpdateRequest): Promise<T.PurchaseChallanItem> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    revalidatePath(revalidateChallanItemPath);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

export const deletePurchaseChallanItem = async (id: number): Promise<void> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'DELETE',
    });
    revalidatePath(revalidateChallanItemPath);
};

// New soft delete operations for Purchase Challan
export const softDeletePurchaseChallan = async (id: number): Promise<T.PurchaseChallan> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/soft_delete/`, {
        method: 'POST',
    });
    revalidatePath(revalidateChallanPath);
    return response.json() as Promise<T.PurchaseChallan>;
};

export const restorePurchaseChallan = async (id: number): Promise<T.PurchaseChallan> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/restore/`, {
        method: 'POST',
    });
    revalidatePath(revalidateChallanPath);
    return response.json() as Promise<T.PurchaseChallan>;
};

// Note: getPurchaseChallanPrintData function remains the same as it uses GRN data
export async function getPurchaseChallanPrintData(challanId: number): Promise<T.PurchaseChallanPrintData> {
    try {
        const [grnData, organizationData] = await Promise.all([
            getGrn(challanId),
            getActiveOrganization()
        ]);
        const purchaseOrderWithSupplier = {
            ...grnData.purchase_order,
            supplier: grnData.supplier,
        };
        const finalData: T.PurchaseChallanPrintData = {
            organization: organizationData,
            warehouse: grnData.warehouse,
            status: grnData.status,
            delivery_date: grnData.received_at,
            goodsReceiptNote: {
                notes: grnData.notes,
                reviewed_by: grnData.reviewed_by,
                items: grnData.items,
                purchase_order: purchaseOrderWithSupplier,
            },
        };

        return finalData;
    } catch (error) {
        console.error("Error assembling purchase challan print data:", error);
        throw new Error("Failed to prepare challan data for printing.");
    }
}