// /lib/api/pointofsale.ts  (api)
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '@/types/pointofsale';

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

async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const response = await apiFetch(`${endpoint}${id}/`);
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
    const response = await apiFetch(`${endpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    await apiFetch(`${endpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}


// --- Point of Sale Endpoints ---

// Shop
const shopSchema = z.object({ shop_name: z.string().min(1), shop_address: z.string().min(1), phone_number: z.string().optional(), warehouse: z.number().int().positive() });
export type ShopPayload = z.infer<typeof shopSchema>;
export const getShops = async (p?: URLSearchParams) => fetchPaginatedData<T.Shop>('pos/shops/', p);
export const getAllShops = async (p?: URLSearchParams) => fetchAllData<T.Shop>('pos/shops/', p);
export const getShop = async (id: number) => fetchItemById<T.Shop>('pos/shops/', id);
export const createShop = async (data: ShopPayload) => createItem<ShopPayload, T.Shop>('pos/shops/', data, shopSchema, '/dashboard/shops');
export const updateShop = async (id: number, data: Partial<ShopPayload>) => updateItem('pos/shops/', id, data, shopSchema.partial(), '/dashboard/shops');
export const deleteShop = async (id: number) => deleteItem('pos/shops/', id, '/dashboard/shops');

// PettyCashExpense
const pettyCashExpenseSchema = z.object({ name: z.string().min(1), shop: z.number().int().positive(), notes: z.string().optional(), amount: z.number().positive(), date: z.string() });
export type PettyCashExpensePayload = z.infer<typeof pettyCashExpenseSchema>;
export const getPettyCashExpenses = async (p?: URLSearchParams) => fetchPaginatedData<T.PettyCashExpense>('pos/petty-cash-expenses/', p);
export const createPettyCashExpense = async (data: PettyCashExpensePayload) => createItem('pos/petty-cash-expenses/', data, pettyCashExpenseSchema, '/dashboard/expenses');

// Customer
const customerSchema = z.object({ customer_name: z.string().min(1), phone_number1: z.string().min(1), address: z.string().min(1), title: z.enum(['Mr', 'Sir', 'Miss', 'Mrs']).optional().nullable() /* ...and other fields */ });
export type CustomerPayload = z.infer<typeof customerSchema>;
export const getCustomers = async (p?: URLSearchParams) => fetchPaginatedData<T.Customer>('pos/customers/', p);
export const getAllCustomers = async (p?: URLSearchParams) => fetchAllData<T.Customer>('pos/customers/', p);
export const getCustomer = async (id: number) => fetchItemById<T.Customer>('pos/customers/', id);
export const createCustomer = async (data: CustomerPayload) => createItem('pos/customers/', data, customerSchema, '/dashboard/customers');
export const updateCustomer = async (id: number, data: Partial<CustomerPayload>) => updateItem('pos/customers/', id, data, customerSchema.partial(), '/dashboard/customers');

// Invoice & InvoiceItem
const invoiceItemSchema = z.object({ product: z.number(), quantity: z.number(), discount: z.number().optional() });
const invoiceSchema = z.object({ customer: z.number(), shop: z.number(), items: z.array(invoiceItemSchema).min(1) });
export const getInvoices = async (p?: URLSearchParams) => fetchPaginatedData<T.Invoice>('pos/invoices/', p);
export const getInvoice = async (id: number) => fetchItemById<T.Invoice>('pos/invoices/', id);

// Quotation
const quotationItemSchema = z.object({ product: z.number(), quantity: z.number(), unit_cost: z.number() });
const quotationSchema = z.object({ customer: z.number(), date_issued: z.string(), valid_until: z.string(), items: z.array(quotationItemSchema).min(1) });
export type QuotationPayload = z.infer<typeof quotationSchema>;
export const getQuotations = async (p?: URLSearchParams) => fetchPaginatedData<T.Quotation>('pos/quotations/', p);
export const createQuotation = async (data: QuotationPayload) => createItem('pos/quotations/', data, quotationSchema, '/dashboard/sales/quotations');
