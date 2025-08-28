'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/audit-adjustmentTypes';

// =========================================================================
// GENERIC API HELPERS (Copied from your provided template)
// =========================================================================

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
    headers.set('Content-Type', 'application/json');

    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store', // Adjustments should always be fresh
    });

    if (!response.ok) return handleApiError(response);
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    // Handle both paginated and non-paginated responses gracefully
    if (data && 'results' in data && Array.isArray(data.results)) {
        return data.results as T[];
    }
    return data as T[];
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(ensureTrailingSlash(endpoint), { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}


// =========================================================================
// INVENTORY ADJUSTMENT SPECIFIC ACTIONS
// =========================================================================

const REVALIDATE_PATH = '/inventory/inventory-adjustments';
const ADJUSTMENTS_ENDPOINT = '/inventory/inventory-adjustments/';
const PRODUCTS_ENDPOINT = '/inventory/products/';
const WAREHOUSES_ENDPOINT = '/inventory/warehouses/';

// --- Zod Schema for Validation ---

const inventoryAdjustmentSchema = z.object({
  product: z.number().int().positive({ message: 'A product must be selected.' }),
  warehouse: z.number().int().positive({ message: 'A warehouse must be selected.' }),
  quantity: z.number().int().refine(val => val !== 0, { message: 'Quantity cannot be zero.' }),
  adjustment_type: z.string().min(1, { message: 'An adjustment type is required.' }),
  reason: z.string().min(1, { message: 'A reason for the adjustment is required.' }),
});

export type InventoryAdjustmentPayload = z.infer<typeof inventoryAdjustmentSchema>;


// --- Main Adjustment Actions ---

/**
 * Fetches a paginated list of inventory adjustments.
 * @param params - URLSearchParams for pagination, filtering, and searching.
 */
export const getInventoryAdjustments = async (params?: URLSearchParams) => 
    fetchPaginatedData<T.InventoryAdjustment>(ADJUSTMENTS_ENDPOINT, params);

/**
 * Creates a new inventory adjustment.
 * @param data - The payload for the new adjustment.
 */
export const createInventoryAdjustment = async (data: InventoryAdjustmentPayload) =>
    createItem<InventoryAdjustmentPayload, T.InventoryAdjustment>(
        ADJUSTMENTS_ENDPOINT,
        data,
        inventoryAdjustmentSchema,
        REVALIDATE_PATH
    );

// NOTE: update and delete actions are intentionally omitted for Inventory Adjustments.
// An adjustment is a historical record, similar to a financial transaction. 
// It should not be altered or deleted. To correct a mistake, a new, opposite
// adjustment should be created. This preserves the integrity of the audit trail.


// --- Actions for Form Dropdowns ---

/**
 * Searches for products based on a query string for the combobox.
 * @param searchTerm The string to search for (name or SKU).
 */
export async function searchProducts(searchTerm: string): Promise<T.ProductForSelect[]> {
    if (!searchTerm.trim()) return [];
    
    const params = new URLSearchParams({ 
        search: searchTerm, 
        page_size: '20' // Limit results for performance
    });
    
    // Using fetchAllData as it correctly extracts the 'results' array
    return fetchAllData<T.ProductForSelect>(PRODUCTS_ENDPOINT, params);
}

/**
 * Fetches all active warehouses for the select dropdown.
 * This is acceptable as the number of warehouses is expected to be small.
 */
export async function getAllWarehouses(): Promise<T.WarehouseForSelect[]> {
    const params = new URLSearchParams({ page_size: '100' });
    return fetchAllData<T.WarehouseForSelect>(WAREHOUSES_ENDPOINT, params);
}