// app/inventory/audit/actions/InventoryAuditActions.ts
'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    InventoryAudit,
    inventoryAuditApiSchema,
    paginatedInventoryAuditSchema,
} from '../types/AuditTypes';


const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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
        // Fallback if parsing error response fails
        errorMessage = `API Error: ${response.status} ${response.statusText}`;
    }
    console.error("API Error:", { url: response.url, status: response.status, errorMessage, errorData });
    throw new Error(errorMessage);
}



// --- Generic API Logic ---

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        // Use a centralized error handler for consistency
        await handleApiError(response);
    }
    return response;
}

// --- Specific API Functions ---

const INVENTORY_AUDIT_ENDPOINT = 'inventory/inventory-audits/';
const INVENTORY_AUDIT_LIST_PATH = '/inventory/audits'; // Your Next.js page path

/**
 * Fetches a paginated list of inventory audit records.
 * @param queryParams - Optional query parameters for filtering, searching, and pagination.
 */
export const getInventoryAudits = async (queryParams?: { [key: string]: string | number }): Promise<{ results: InventoryAudit[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }
    const response = await apiFetch(`${INVENTORY_AUDIT_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    const parsedData = paginatedInventoryAuditSchema.parse(jsonData);
    return { results: parsedData.results, count: parsedData.count };
};

/**
 * Fetches a single inventory audit record by its ID.
 * @param id - The ID of the inventory audit record.
 */
export const getInventoryAuditById = async (id: number): Promise<InventoryAudit> => {
    const response = await apiFetch(`${ensureTrailingSlash(INVENTORY_AUDIT_ENDPOINT)}${id}/`);
    const jsonData = await response.json();
    return inventoryAuditApiSchema.parse(jsonData);
};
