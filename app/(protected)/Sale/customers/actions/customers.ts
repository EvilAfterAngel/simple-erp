// app\(protected)\Sale\customers\actions\customers.ts
'use server';

import { z, ZodSchema } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { 
    Customer, 
    Transaction, 
    InvoiceHistoryItem, 
    CreateCustomerPayload, 
    UpdateCustomerPayload,
    PaginatedInvoices,       
    PaginatedTransactions,
    PaginatedResponse,
    CustomerPaymentDetailType
} from '../types/CustomerTypes';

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
    } catch (e) {}
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response;
}

/**
 * Fetches all pages of data from a paginated API endpoint.
 * @param endpoint The initial API endpoint to fetch from.
 * @returns A promise that resolves to an array of all items.
 */
async function fetchAllPaginatedData<T>(endpoint: string): Promise<T[]> {
  let allResults: T[] = [];
  let nextUrl: string | null = endpoint;

  while (nextUrl) {
    try {
      const response = await apiFetch(nextUrl);
      const data: PaginatedResponse<T> = await response.json();
      allResults = allResults.concat(data.results);
      nextUrl = data.next;
    } catch (error) {
      console.error(`Error fetching paginated data from ${nextUrl}:`, error);
      throw error; // Stop and re-throw on error
    }
  }
  return allResults;
}

/**
 * Fetches a single item by its ID from an API endpoint.
 * @param endpoint The base endpoint for the resource (e.g., 'pos/customers/').
 * @param id The ID of the item to fetch.
 * @returns A promise that resolves to the fetched item.
 */
async function fetchItemById<T>(endpoint: string, id: number | string): Promise<T> {
  const response = await apiFetch(`${endpoint}${id}/`);
  return response.json();
}

/**
 * Creates a new item via a POST request.
 * @param endpoint The API endpoint for creation.
 * @param data The payload for the new item.
 * @param schema A Zod schema to validate the payload.
 * @param revalidationPaths An array of Next.js paths to revalidate after success.
 * @returns A promise that resolves to the newly created item.
 */
async function createItem<T, P>(endpoint: string, data: P, schema: ZodSchema<P>, revalidationPaths: string[]): Promise<T> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  const newItem = await response.json();
  revalidationPaths.forEach(path => revalidatePath(path));
  return newItem;
}

/**
 * Updates an existing item via a PATCH request.
 * @param endpoint The base endpoint for the resource.
 * @param id The ID of the item to update.
 * @param data The partial payload for the update.
 * @param schema A Zod schema to validate the payload.
 * @param revalidationPaths An array of Next.js paths to revalidate after success.
 * @returns A promise that resolves to the updated item.
 */
async function updateItem<T, P>(endpoint: string, id: number, data: P, schema: ZodSchema<P>, revalidationPaths: string[]): Promise<T> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(`${endpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData),
  });
  const updatedItem = await response.json();
  revalidationPaths.forEach(path => revalidatePath(path));
  return updatedItem;
}

/**
 * Deletes an item by its ID.
 * @param endpoint The base endpoint for the resource.
 * @param id The ID of the item to delete.
 * @param revalidationPaths An array of Next.js paths to revalidate after success.
 */
async function deleteItem(endpoint: string, id: number, revalidationPaths: string[]): Promise<void> {
  await apiFetch(`${endpoint}${id}/`, {
    method: 'DELETE',
  });
  revalidationPaths.forEach(path => revalidatePath(path));
}


const CUSTOMERS_ENDPOINT = 'pos/customers/';
const CUSTOMER_PAYMENT_DETAILS_ENDPOINT = 'pos/customer-payment-details/'; // Renamed
const TRANSACTIONS_API_ENDPOINT = 'transactions/transactions/'; // New constant
const INVOICES_ENDPOINT = 'pos/invoices/';
const CUSTOMER_REVALIDATION_PATHS = ['/pos/customers', '/dashboard'];

const customerPayloadSchema = z.object({
  title: z.string().nullable().default(null),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable().default(null),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable().default(null),
  city: z.string().nullable().default(null),
  house_or_flat_no: z.string().nullable().default(null),
  is_active: z.boolean().default(true),
});

export interface CustomerFilters {
  page?: number;
  page_size?: number;
  search?: string;
}

export const getCustomerById = async (id: number): Promise<Customer> => {
  return fetchItemById<Customer>(CUSTOMERS_ENDPOINT, id);
};

export const getCustomers = async (filters: CustomerFilters = {}): Promise<PaginatedResponse<Customer>> => {
  try {
    const queryParams = new URLSearchParams();
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.page_size) queryParams.append('page_size', filters.page_size.toString());
    if (filters.search) queryParams.append('search', filters.search);

    const url = `${CUSTOMERS_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return response.json();
  } catch (error) {
    console.error('Error fetching customers:', error);
    throw error;
  }
};

export const getAllCustomers = async (): Promise<Customer[]> => {
  return fetchAllPaginatedData<Customer>(CUSTOMERS_ENDPOINT);
};

export const getCustomer = async (id: number): Promise<Customer> => {
  return fetchItemById<Customer>(CUSTOMERS_ENDPOINT, id);
};

export const createCustomer = async (data: CreateCustomerPayload): Promise<Customer> => {
  return createItem(CUSTOMERS_ENDPOINT, data, customerPayloadSchema, CUSTOMER_REVALIDATION_PATHS);
};

export const updateCustomer = async (id: number, data: UpdateCustomerPayload): Promise<Customer> => {
  // Use .partial() to allow updating only some fields
  return updateItem(CUSTOMERS_ENDPOINT, id, data, customerPayloadSchema.partial(), CUSTOMER_REVALIDATION_PATHS);
};

export const deleteCustomer = async (id: number): Promise<void> => {
  return deleteItem(CUSTOMERS_ENDPOINT, id, CUSTOMER_REVALIDATION_PATHS);
};

/**
 * Fetches all CustomerPaymentDetail records for a specific customer across all pages.
 * @param customerId The ID of the customer whose payment details are to be fetched.
 * @returns A promise that resolves to an array of all customer payment details.
 */
export async function getAllCustomerPaymentDetails(customerId: number): Promise<CustomerPaymentDetailType[]> {
  if (!customerId) {
    throw new Error('Customer ID is required to fetch payment details.');
  }

  // Set the initial filter for the customer
  const queryParams = new URLSearchParams({ customer: customerId.toString() });
  const initialEndpoint = `${CUSTOMER_PAYMENT_DETAILS_ENDPOINT}?${queryParams.toString()}`;
  
  // Use the generic helper to handle all pagination logic
  return fetchAllPaginatedData<CustomerPaymentDetailType>(initialEndpoint);
}

/**
 * Fetches paginated CustomerPaymentDetail records for a specific customer.
 * @param customerId The ID of the customer whose payment details are to be fetched.
 * @param filters Pagination and filtering options.
 * @returns A promise that resolves to a paginated response of customer payment details.
 */
export const getCustomerPaymentDetailsPaginated = async (
    customerId: number,
    filters: { page?: number; page_size?: number } = {}
): Promise<PaginatedResponse<CustomerPaymentDetailType>> => {
  if (!customerId) {
    throw new Error('Customer ID is required to fetch payment details.');
  }

  const queryParams = new URLSearchParams({ customer: customerId.toString() });
  if (filters.page) queryParams.append('page', filters.page.toString());
  if (filters.page_size) queryParams.append('page_size', filters.page_size.toString());

  const url = `${CUSTOMER_PAYMENT_DETAILS_ENDPOINT}?${queryParams.toString()}`;
  const response = await apiFetch(url);
  return response.json();
};

/**
 * Fetches paginated financial Transaction records for a specific customer.
 * @param customerId The ID of the customer whose financial transactions are to be fetched.
 * @param filters Pagination and filtering options.
 * @returns A promise that resolves to a paginated response of Transaction records.
 */
export const getCustomerFinancialTransactions = async (
  customerId: number,
  params: { page: number; page_size: number }
): Promise<PaginatedTransactions> => {
    const accessToken = await getValidAccessToken();
    const query = new URLSearchParams({
        // THIS IS THE KEY FIX: We need to filter by the customer on the backend.
        // This assumes your backend TransactionFilter supports 'source_object__invoice__customer'
        'source_object__invoice__customer': customerId.toString(), 
        page: params.page.toString(),
        page_size: params.page_size.toString(),
    });

    const response = await fetch(`${API_BASE_URL}transactions/transactions/?${query.toString()}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
        cache: 'no-store'
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch customer transactions');
    }
    return response.json();
};

export const getCustomerInvoices = async (
  customerId: number,
  params: { page: number; page_size: number }
): Promise<PaginatedInvoices> => {
  const accessToken = await getValidAccessToken();
  const query = new URLSearchParams({
    customer: customerId.toString(),
    page: params.page.toString(),
    page_size: params.page_size.toString(),
  });

  const response = await fetch(`${API_BASE_URL}pos/invoices/?${query.toString()}`, {
    headers: { 'Authorization': `Bearer ${accessToken}` },
    cache: 'no-store'
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || 'Failed to fetch customer invoices');
  }
  // The backend InvoiceHistorySerializer should already be providing the correct fields.
  // We just need to make sure our frontend type matches.
  return response.json();
};