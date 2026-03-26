// app\(protected)\Sale\customers\actions\customers.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/CustomerTypes';

// --- Constants (matching Accounts.ts pattern) ---
const customersEndpoint = 'pos/customers/';
const customerPaymentDetailsEndpoint = 'pos/customer-payment-details/';
const transactionsEndpoint = 'transactions/transactions/';
const invoicesEndpoint = 'pos/invoices/';

// --- Helper Functions (exactly like Accounts.ts) ---
const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else if (errorData?.error) {
      errorMessage = errorData.error;
      if (errorData.details) errorMessage += ` (${errorData.details})`;
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {}
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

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

  if (!response.ok) await handleApiError(response);
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams | string | Record<string, string>): Promise<T.PaginatedResponse<T>> {
  let queryString = "";
  
  if (params instanceof URLSearchParams) {
    queryString = params.toString();
  } else if (typeof params === 'object') {
    queryString = new URLSearchParams(params).toString();
  } else if (typeof params === 'string') {
    queryString = params;
  }
  
  const fullEndpoint = queryString ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}${queryString}` : endpoint;
  
  const response = await apiFetch(fullEndpoint);
  return response.json();
}

async function fetchListData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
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
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json();
}

// NOTE: No deleteItem helper for hard deletes - we use soft delete via update

// --- Zod Schemas (from your types file) ---
const customerCreateSchema = z.object({
  title: z.string().nullable(),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable(),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable(),
  city: z.string().nullable(),
  house_or_flat_no: z.string().nullable(),
  is_active: z.boolean().default(true),
});

// --- Customer Actions ---

export async function getCustomers(params?: { page?: number; page_size?: number; search?: string }) {
  const cleanParams: Record<string, string> = {};
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        cleanParams[key] = String(value);
      }
    });
  }
  return fetchPaginatedData<T.Customer>(customersEndpoint, cleanParams);
}

export async function getAllCustomers() {
  const params = new URLSearchParams({ limit: '1000' });
  return fetchListData<T.Customer>(customersEndpoint, params);
}

export async function getCustomer(id: number) {
  return fetchItemById<T.Customer>(customersEndpoint, id);
}

export async function createCustomer(data: T.CreateCustomerPayload) {
  return createItem<T.CreateCustomerPayload, T.Customer>(
    customersEndpoint, 
    data, 
    customerCreateSchema, 
    '/Sale/customers'
  );
}

export async function updateCustomer(id: number, data: T.UpdateCustomerPayload) {
  return updateItem<T.UpdateCustomerPayload, T.Customer>(
    customersEndpoint, 
    id, 
    data, 
    customerCreateSchema.partial(), 
    '/Sale/customers'
  );
}

// SOFT DELETE - sets is_active to false
export async function deleteCustomer(id: number) {
  return updateItem<T.UpdateCustomerPayload, T.Customer>(
    customersEndpoint,
    id,
    { is_active: false },
    customerCreateSchema.partial(),
    '/Sale/customers'
  );
}

// Optional: Restore a soft-deleted customer
export async function restoreCustomer(id: number) {
  return updateItem<T.UpdateCustomerPayload, T.Customer>(
    customersEndpoint,
    id,
    { is_active: true },
    customerCreateSchema.partial(),
    '/Sale/customers'
  );
}

// --- Customer Payment Details ---

export async function getCustomerPaymentDetails(
  customerId: number,
  params?: { page?: number; page_size?: number }
) {
  const queryParams: Record<string, string> = {
    customer: String(customerId),
    ...(params?.page && { page: String(params.page) }),
    ...(params?.page_size && { page_size: String(params.page_size) }),
  };
  return fetchPaginatedData<T.CustomerPaymentDetailType>(customerPaymentDetailsEndpoint, queryParams);
}

export async function getAllCustomerPaymentDetails(customerId: number) {
  const params = new URLSearchParams({ 
    customer: String(customerId),
    limit: '1000' 
  });
  return fetchListData<T.CustomerPaymentDetailType>(customerPaymentDetailsEndpoint, params);
}

// --- Customer Invoices ---

export async function getCustomerInvoices(
  customerId: number,
  params?: { page?: number; page_size?: number }
) {
  const queryParams: Record<string, string> = {
    customer: String(customerId),
    ...(params?.page && { page: String(params.page) }),
    ...(params?.page_size && { page_size: String(params.page_size) }),
  };
  return fetchPaginatedData<T.InvoiceHistoryItem>(invoicesEndpoint, queryParams);
}

// --- Customer Financial Transactions ---

export async function getCustomerFinancialTransactions(
  customerId: number,
  params?: { page?: number; page_size?: number }
) {
  const queryParams: Record<string, string> = {
    // Use 'customer' as the parameter name (matches your filter)
    'customer': String(customerId),
    ...(params?.page && { page: String(params.page) }),
    ...(params?.page_size && { page_size: String(params.page_size) }),
  };
  return fetchPaginatedData<T.Transaction>(transactionsEndpoint, queryParams);
}

// --- Additional utility function if needed ---
export async function getCustomerSummary(customerId: number) {
  const [customer, paymentDetails, invoices, transactions] = await Promise.all([
    getCustomer(customerId),
    getAllCustomerPaymentDetails(customerId).catch(() => []),
    getCustomerInvoices(customerId, { page_size: 5 }).catch(() => ({ results: [], count: 0 })),
    getCustomerFinancialTransactions(customerId, { page_size: 5 }).catch(() => ({ results: [], count: 0 })),
  ]);

  return {
    customer,
    paymentDetails,
    recentInvoices: invoices.results,
    recentTransactions: transactions.results,
  };
}