// app/pos/invoice/actions/invoiceActions.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { numberToWords } from '@/lib/utils/formatters';
import { getCustomer } from '@/app/pos/customers/actions/customersaction';
import { Customer } from '@/app/pos/customers/types/customerTypes';
import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/invoiceType';

export interface InvoicePrintData {
  company: {
    name: string;
    address: string;
    phone: string;
    logo?: string | null;
  };
  invoice: T.Invoice;
  items: T.InvoiceItem[];
  customer: Customer;
  financials: {
    amountInWords: string;
    paymentMethod: 'Full' | 'Partial' | 'Due';
    payType: string;
    grandTotal: number;
    previousDues: number;
    todaysDue: number;
    totalPayable: number;
  };
}

export const prepareInvoicePrintData = async (invoiceId: number): Promise<InvoicePrintData> => {
  try {
    const [invoiceData, itemsData, orgData] = await Promise.all([
      getInvoiceById(invoiceId),
      getInvoiceItemsByInvoice(invoiceId),
      getActiveOrganization(),
    ]);

    const customerData = await getCustomer(invoiceData.customer.id);

    const grandTotal = parseFloat(invoiceData.total_amount);
    const paidAmountOnThisInvoice = parseFloat(invoiceData.paid_amount);
    const customerFinalBalance = parseFloat(customerData.customer_balance);
    const previousDues = customerFinalBalance + paidAmountOnThisInvoice - grandTotal;

    let paymentMethod: 'Full' | 'Partial' | 'Due' = 'Due';
    if (paidAmountOnThisInvoice >= grandTotal) {
      paymentMethod = 'Full';
    } else if (paidAmountOnThisInvoice > 0) {
      paymentMethod = 'Partial';
    }

    const printData: InvoicePrintData = {
      company: {
        name: orgData.name,
        address: orgData.address,
        phone: orgData.phone,
        logo: orgData.logo !== undefined ? orgData.logo : null,
      },
      invoice: invoiceData,
      items: itemsData,
      customer: customerData,
      financials: {
        amountInWords: numberToWords(grandTotal),
        paymentMethod: paymentMethod,
        payType: itemsData[0]?.payment_type || 'N/A',
        grandTotal: grandTotal,
        previousDues: previousDues,
        todaysDue: parseFloat(invoiceData.due_amount),
        totalPayable: customerFinalBalance,
      },
    };

    return printData;
  } catch (error: any) {
    console.error("Error preparing invoice print data:", error);
    throw new Error(`Failed to prepare print data for invoice ${invoiceId}: ${error.message}`);
  }
};





// --- HELPER FUNCTIONS (These are excellent, no changes needed) ---

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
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
        cache: 'no-store',
    });

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response; // Handle No Content
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    // Handle both paginated and non-paginated responses gracefully
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}
async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

// --- CORRECTED ZOD SCHEMAS ---

// CORRECTED: Schema now matches the backend serializer's write-only fields (`customer_id`, `branch_id`).
const createInvoiceSchema = z.object({
  customer_id: z.number().int().positive(),
  branch_id: z.number().int().positive(),
});

// This schema is correct for creating a single invoice item.
const invoiceItemSchema = z.object({
  invoice: z.number().int().positive(),
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional()
});

// This schema is correct for updating a single invoice item.
const invoiceItemUpdateSchema = z.object({
  quantity: z.number().int().positive().optional(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

// --- API Endpoints (No changes needed) ---
const invoicesEndpoint = 'pos/invoices/';
const invoiceItemsEndpoint = 'pos/invoice-items/';
const invoicePaymentsEndpoint = 'pos/invoice-payments/';

// --- CORRECTED INVOICE ACTIONS ---

// GET actions are correct.
export const getInvoices = async (params?: URLSearchParams): Promise<PaginatedResponse<T.Invoice>> => {
  return fetchPaginatedData<T.Invoice>(invoicesEndpoint, params);
};

export const getInvoiceById = async (id: number): Promise<T.Invoice> => {
    try {
        const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
        console.log(`Fetching invoice with ID: ${id} from endpoint: ${formattedEndpoint}${id}/`);  // Log the URL
        const response = await apiFetch(`${formattedEndpoint}${id}/`);
        const data = await response.json();
        console.log(`Invoice data for ID ${id}:`, data);  // Log the response data
        return data;
    } catch (error) {
        console.error(`Error fetching invoice with ID ${id}:`, error);
        throw error; // Re-throw the error to propagate it.
    }
};

/**
 * Creates the main invoice record. Items must be added in subsequent calls.
 * @param data - The payload containing `customer_id` and `branch_id`.
 * @returns The newly created invoice object.
 */
export const createInvoice = async (data: T.CreateInvoicePayload): Promise<T.Invoice> => {
  // CORRECTED: Use the updated schema that matches the backend's expectation.
  const validatedData = createInvoiceSchema.parse(data);
  const response = await apiFetch(invoicesEndpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData)
  });
  revalidatePath('/pos/invoices');
  return response.json();
};

// This action is correct.
export const deleteInvoice = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath('/pos/invoices');
};


// --- INVOICE ITEM ACTIONS (These are correct and well-implemented) ---

export const getInvoiceItems = async (params?: URLSearchParams): Promise<PaginatedResponse<T.InvoiceItem>> => {
  return fetchPaginatedData<T.InvoiceItem>(invoiceItemsEndpoint, params);
};

export const createInvoiceItem = async (data: T.CreateInvoiceItemPayload): Promise<T.InvoiceItem> => {
  const validatedData = invoiceItemSchema.parse(data);
  const response = await apiFetch(invoiceItemsEndpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData)
  });
  revalidatePath(`/pos/invoices/${data.invoice}`);
  return response.json();
};

export const updateInvoiceItem = async (id: number, data: T.UpdateInvoiceItemPayload): Promise<T.InvoiceItem> => {
  const itemToUpdate = await fetchItemById<T.InvoiceItem>(invoiceItemsEndpoint, id);
  const validatedData = invoiceItemUpdateSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData)
  });
  revalidatePath(`/pos/invoices/${itemToUpdate.invoice}`);
  revalidatePath(`/pos/invoice-items/${id}`);
  return response.json();
};

export const deleteInvoiceItem = async (id: number): Promise<void> => {
  const item = await fetchItemById<T.InvoiceItem>(invoiceItemsEndpoint, id);
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath(`/pos/invoices/${item.invoice}`);
};

// --- PAYMENT ACTIONS (These are excellent and ready to use) ---

// Schema for the new action
const createInvoicePaymentSchema = z.object({
  invoice: z.number(),
  amount: z.string().min(1, "Amount is required."),
  payment_type: z.number(),
  bank_account: z.number().optional().nullable(),
  mfs_account: z.number().optional().nullable(),
  cash_account: z.number().optional().nullable(),
});

/**
 * Creates a payment against a specific invoice. This is the only way to change an invoice's status from 'pending' to 'processing' or 'completed'.
 * @param data - The payment details.
 * @returns The created payment object.
 */
export const createInvoicePayment = async (data: T.CreateInvoicePaymentPayload) => {
  const validatedData = createInvoicePaymentSchema.parse(data);
  const response = await apiFetch(invoicePaymentsEndpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  revalidatePath(`/pos/invoices/${data.invoice}`);
  revalidatePath('/pos/invoices');
  return response.json();
};

// --- UTILITY & DATA FETCHING ACTIONS (Excellent, no changes needed) ---

export const getInvoiceItemsByInvoice = async (invoiceId: number): Promise<T.InvoiceItem[]> => {
  const params = new URLSearchParams({ invoice: invoiceId.toString() });
  return fetchAllData<T.InvoiceItem>(invoiceItemsEndpoint, params);
};

export const getPaymentTypes = async (): Promise<T.PaymentType[]> => {
    return fetchAllData<T.PaymentType>('transactions/paymenttypes/');
}

export const getBankAccounts = async (): Promise<T.BankAccount[]> => {
    return fetchAllData<T.BankAccount>('transactions/bankaccounts/');
}

export const getMfsAccounts = async (): Promise<T.MFSAccount[]> => {
    return fetchAllData<T.MFSAccount>('transactions/mfsaccounts/');
}

export const getCashAccounts = async (branchId?: number): Promise<T.CashAccount[]> => {
    const params = new URLSearchParams();
    if (branchId) {
        params.append('branch', branchId.toString());
    }
    return fetchAllData<T.CashAccount>('transactions/cashaccounts/', params);
}