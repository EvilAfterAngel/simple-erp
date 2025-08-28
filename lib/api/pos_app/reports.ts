// /lib/api/reports.ts  (api)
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

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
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

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(`${endpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function generateReport(reportEndpoint: string, payload?: { start_date: string; end_date: string }): Promise<{ status: string }> {
    const response = await apiFetch(`pos/reports/${reportEndpoint}/generate/`, {
        method: 'POST',
        body: payload ? JSON.stringify(payload) : undefined,
    });
    return response.json();
}

export const generateInventoryReport = async () => generateReport('inventory');
export const generateSaleReport = async (payload: { start_date: string; end_date: string }) => generateReport('sales', payload);
export const generateStockReport = async (payload: { start_date: string; end_date: string }) => generateReport('stock', payload);
export const generatePurchaseReport = async (payload: { start_date: string; end_date: string }) => generateReport('purchase', payload);
export const generateSupplierReport = async () => generateReport('supplier');
export const generateWarehouseReport = async () => generateReport('warehouse');
export const generateFinancialReport = async (payload: { start_date: string; end_date: string }) => generateReport('financial', payload);
export const generateCustomerReport = async () => generateReport('customer');
export const generateProductPerformanceReport = async () => generateReport('product-performance');
export const generateInventoryValuationReport = async () => generateReport('inventory-valuation');
export const generatePaymentReport = async () => generateReport('payment');

// InventoryAudit (Mostly read-only, but with an update for manual_count)
const auditUpdateSchema = z.object({ manual_count: z.number().min(0) });
export type AuditUpdatePayload = z.infer<typeof auditUpdateSchema>;
export const getInventoryAudits = async (p?: URLSearchParams) => fetchPaginatedData<T.InventoryAudit>('pos/reports/inventory-audits/', p);
export const updateInventoryAudit = async (id: number, data: AuditUpdatePayload) => updateItem('pos/reports/inventory-audits/', id, data, auditUpdateSchema, '/dashboard/audits');