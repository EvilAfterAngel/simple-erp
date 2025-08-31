// app/inventory/purchasechallan/actions/PCactions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/PCtype';
import { getGrn } from '../../grn/actions/GRNactions';
import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';



// --- Common Utility Functions (copied from your POactions.ts) ---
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
        cache: 'no-store', // Always bypass cache for API calls to ensure fresh data
    });

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response; // No Content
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
const purchaseChallanItemEndpoint = 'inventory/purchase-challan-items/'; // DEFINE THIS!
const revalidateChallanPath = 'inventory/purchasechallan';
const revalidateChallanItemPath = 'inventory/purchasechallanitem'; // Define this!
/**
 * Fetches a paginated list of Purchase Challans.
 * @param params Optional URLSearchParams for filtering, searching, and pagination.
 */
export const getPurchaseChallans = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.PurchaseChallan>> => {
    return fetchPaginatedData<T.PurchaseChallan>(purchaseChallanEndpoint, params);
};

/**
 * Fetches a single Purchase Challan by its ID.
 * @param id The ID of the Purchase Challan to fetch.
 */
export const getPurchaseChallan = async (id: number): Promise<T.PurchaseChallan> => {
    return fetchItemById<T.PurchaseChallan>(purchaseChallanEndpoint, id);
};

/**
 * Fetches a paginated list of Purchase Challan Items.
 * @param params Optional URLSearchParams for filtering, searching, and pagination.
 */
export const getPurchaseChallanItems = async (params?: URLSearchParams): Promise<T.PaginatedPurchaseChallanItems> => {
    const response = await apiFetch(`${purchaseChallanItemEndpoint}?${params?.toString() || ''}`);
    return response.json() as Promise<T.PaginatedPurchaseChallanItems>;
};

/**
 * Fetches a single Purchase Challan Item by its ID.
 * @param id The ID of the Purchase Challan Item to fetch.
 */
export const getPurchaseChallanItem = async (id: number): Promise<T.PurchaseChallanItem> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

/**
 * Creates a new Purchase Challan Item.
 * @param data The data for the new Purchase Challan Item.
 */
export const createPurchaseChallanItem = async (data: T.PurchaseChallanItemCreateRequest): Promise<T.PurchaseChallanItem> => {
    const response = await apiFetch(purchaseChallanItemEndpoint, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath(revalidateChallanItemPath);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

/**
 * Updates an existing Purchase Challan Item.
 * @param id The ID of the Purchase Challan Item to update.
 * @param data The updated data for the Purchase Challan Item.
 */
export const updatePurchaseChallanItem = async (id: number, data: T.PurchaseChallanItemUpdateRequest): Promise<T.PurchaseChallanItem> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    revalidatePath(revalidateChallanItemPath);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

/**
 * Deletes a Purchase Challan Item.
 * @param id The ID of the Purchase Challan Item to delete.
 */
export const deletePurchaseChallanItem = async (id: number): Promise<void> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'DELETE',
    });
    revalidatePath(revalidateChallanItemPath);
};

/**
 * Marks a Purchase Challan Item as returned.
 * @param id The ID of the Purchase Challan Item to mark as returned.
 * @param returnDate The date the item was returned.
 */
export const markItemAsReturned = async (id: number, returnDate: string | null): Promise<T.PurchaseChallanItem> => {
    const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ is_returned: true, return_date: returnDate }),
    });
    revalidatePath(revalidateChallanItemPath);
    return response.json() as Promise<T.PurchaseChallanItem>;
};

//for purchase challan print

/**
 * Fetches all necessary data for printing a Purchase Challan.
 * It combines the GRN data with the active organization's data.
 * @param challanId The ID of the GRN (Challan) to fetch.
 * @returns A promise that resolves to the combined data structure for the print component.
 */
export async function getPurchaseChallanPrintData(challanId: number): Promise<T.PurchaseChallanPrintData> {
  try {
    // 1. Fetch both the GRN details and the active organization in parallel.
    // This is more efficient than awaiting them one by one.
    const [grnData, organizationData] = await Promise.all([
      getGrn(challanId),
      getActiveOrganization() // This already returns the nested organization object
    ]);

    // 2. Perform the data transformation to match the component's expected structure.
    // As we identified, the supplier from the API needs to be nested inside the purchase_order object.
    const purchaseOrderWithSupplier = {
      ...grnData.purchase_order,
      supplier: grnData.supplier, // Nesting the supplier from the top level
    };

    // 3. Assemble the final, combined data object.
    const finalData: T.PurchaseChallanPrintData = {
      organization: organizationData, // Directly use the result from getActiveOrganization
      warehouse: grnData.warehouse,
      status: grnData.status,
      delivery_date: grnData.received_at, // Map API field name to component's expected name
      goodsReceiptNote: {
        notes: grnData.notes,
        reviewed_by: grnData.reviewed_by,
        items: grnData.items,
        purchase_order: purchaseOrderWithSupplier, // Use the restructured PO object
      },
    };

    return finalData;

  } catch (error) {
    console.error("Error assembling purchase challan print data:", error);
    // Re-throw the error so the calling component's try/catch block can handle it
    // and display an error message to the user.
    throw new Error("Failed to prepare challan data for printing.");
  }
}