'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/customerTypes';
// --- FIX: Import Invoice types as well, since they are related to transactions ---
import * as T_Invoice from '../../invoice/types/invoiceType';

// =================================================================
// === 1. GENERIC API UTILITIES ========================
// =================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      // Handle Django REST Framework's validation error format
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    // Fallback if the error response is not JSON or parsing fails
  }
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);

  // Don't set Content-Type for FormData, as the browser does it with the boundary
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Ensure the endpoint starts from the base URL correctly
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store', // Ensure fresh data for actions
  });

  if (!response.ok) {
    return handleApiError(response);
  }
  // No Content response
  if (response.status === 204) {
    return response;
  }
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T_Invoice.PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
  return response.json() as Promise<T_Invoice.PaginatedResponse<T>>;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T>;
}

async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
  revalidatePath(path);
  return response.json() as Promise<Response>;
}

async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
  revalidatePath(path); // Revalidate the list page
  revalidatePath(`${path}/${id}`); // Revalidate the detail page
  return response.json() as Promise<Response>;
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath(path);
}

// =================================================================
// === 2. CUSTOMER ACTIONS =====================================
// =================================================================

// Endpoint paths for customers, matching your Django URL structure
const customersEndpoint = 'pos/customers/';
const customerTransactionsEndpoint = 'pos/customer-payment-details/'; // The ledger endpoint

// --- Schemas ---
// This schema is for creating and updating customers.
// Read-only fields from the backend are excluded.
const customerSchema = z.object({
  title: z.string().nullable().optional(),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable().optional(),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  house_or_flat_no: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});

// --- NEW: Schema for a single customer transaction ---
// This defines the shape of the data we expect back from the API for one ledger entry.
const customerTransactionSchema = z.object({
    id: z.number(),
    invoice: z.number(), // The ID of the related invoice
    customer: z.number(),
    transaction_type: z.enum(['purchased', 'exchanged', 'returned', 'payment']),
    amount_paid: z.string(),
    amount_due: z.string(),
    return_amount: z.string().nullable(),
    return_reason: z.string().nullable(),
    payment_date: z.string().datetime(), // ISO datetime string
});


// --- API Functions ---

/**
 * Fetches a paginated list of customers.
 * @param params - Optional URLSearchParams for filtering, searching, and pagination.
 */
export const getCustomers = async (params?: URLSearchParams): Promise<T.PaginatedResponse<T.Customer>> => {
  return fetchPaginatedData<T.Customer>(customersEndpoint, params);
};

/**
 * Fetches a single customer by their ID.
 * @param id - The ID of the customer to retrieve.
 */
export const getCustomer = async (id: number): Promise<T.Customer> => {
  return fetchItemById<T.Customer>(customersEndpoint, id);
};

/**
 * Creates a new customer.
 * @param data - The data for the new customer.
 */
export const createCustomer = async (data: T.CreateCustomerPayload): Promise<T.Customer> => {
  // Assumes your main customer list is at a path like '/dashboard/customers'
  const revalidationPath = '/dashboard/customers';
  return createItem(customersEndpoint, data, customerSchema, revalidationPath);
};

/**
 * Updates an existing customer.
 * @param id - The ID of the customer to update.
 * @param data - The data to update. Only fields that need changing are required.
 */
export const updateCustomer = async (id: number, data: T.UpdateCustomerPayload): Promise<T.Customer> => {
  const revalidationPath = '/dashboard/customers';
  // Use .partial() to allow updating only some fields
  return updateItem(customersEndpoint, id, data, customerSchema.partial(), revalidationPath);
};

/**
 * Deletes a customer.
 * @param id - The ID of the customer to delete.
 */
export const deleteCustomer = async (id: number): Promise<void> => {
  const revalidationPath = '/dashboard/customers';
  return deleteItem(customersEndpoint, id, revalidationPath);
};

/**
 * Fetches all customers, intended for use in dropdowns or selects.
 * This function requests a large page size to get all items in one go.
 * @returns An array of all customer objects.
 */
export const getAllCustomers = async (): Promise<T.Customer[]> => {
  // Request a large page size to fetch all customers at once.
  // Adjust the page_size if you have more than 200 customers.
  const params = new URLSearchParams({ page_size: '200' });
  const paginatedResponse = await getCustomers(params);
  return paginatedResponse.results;
};

// --- NEW API ACTION ---

/**
 * Fetches the complete transaction history for a single customer.
 * @param customerId - The ID of the customer whose transactions you want to retrieve.
 * @param params - Optional URLSearchParams for pagination (e.g., page number).
 * @returns A paginated response of the customer's transaction details.
 */
export const getCustomerTransactions = async (
    customerId: number,
    params?: URLSearchParams
): Promise<T_Invoice.PaginatedResponse<z.infer<typeof customerTransactionSchema>>> => {
    if (!customerId) {
        throw new Error('Customer ID is required to fetch transactions.');
    }

    // Create a new URLSearchParams object or use the one provided
    const queryParams = new URLSearchParams(params);

    // This is the crucial part: add the filter for the specific customer
    queryParams.set('customer', customerId.toString());

    // Call the generic paginated fetch utility with the correct endpoint and parameters
    const response = await fetchPaginatedData<z.infer<typeof customerTransactionSchema>>(
        customerTransactionsEndpoint,
        queryParams
    );
    
    // You could optionally validate the response here with Zod if you wanted to be extra safe
    // For example: z.array(customerTransactionSchema).parse(response.results);

    return response;
};