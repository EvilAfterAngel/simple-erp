// app/Sale/invoice/actions/invoiceActions.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { numberToWords } from '@/lib/utils/formatters';
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/invoiceType';
import { getCustomer } from '../../customers/actions/customers';
import { Customer } from '../../customers/types/CustomerTypes';
import { MinimalInvoiceSchema, MinimalInvoice } from '../../CustomerFollowUp/types/types';


const paginatedInvoiceSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(z.object({
        id: z.number(),
        invoice_number: z.string(),
        invoice_date: z.string(),
        status: z.enum(['pending', 'processing', 'completed']),
        customer: z.object({
            id: z.number(),
            customer_name: z.string(),
            phone_number1: z.string(),
            address: z.string(),
        }),
        branch: z.object({
            id: z.number(),
            name: z.string(),
            address: z.string(),
            phone_number: z.string(),
        }),
        created_by: z.object({
            id: z.number(),
            emp_id: z.string(),
            email: z.string(),
            full_name: z.string(),
        }),
        total_amount: z.string(),
        paid_amount: z.string(),
        due_amount: z.string(),
        created_at: z.string(),
        updated_at: z.string(),
        description: z.string(),
        notes: z.string().optional(),
    })),
});
const createInvoiceItemSubSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional(),
});
export interface InvoicePrintData {
  company: {
    name: string;
    address?: string;
    phone?: string;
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
    const [invoiceData, itemsData, logoData] = await Promise.all([ // Changed orgData to logoData
      getInvoiceById(invoiceId),
      getInvoiceItemsByInvoice(invoiceId),
      fetchCompanyLogoData(),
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

    // Handle null logoData - provide default values
    const companyData = logoData ? {
      name: logoData.companyName,
      address: '', // This is no longer available in fetchCompanyLogoData
      phone: '',   // This is no longer available in fetchCompanyLogoData
      logo: logoData.logoUrl,
    } : {
      name: 'Company Name',
      address: 'Company Address',
      phone: 'Phone Number',
      logo: null,
    };

    const printData: InvoicePrintData = {
      company: companyData,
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
    } catch (e) {
    }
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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

export const fetchAllPaginatedData = async (
    baseUrl: string,
    initialParams?: URLSearchParams
): Promise<T.Invoice[]> => {
    let allResults: T.Invoice[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);
            const jsonData = await response.json();
            const data = paginatedInvoiceSchema.parse(jsonData);

            if (!Array.isArray(data.results)) {
                console.warn("Unexpected API response format: 'results' is not an array. Full response:", data);
                throw new Error("Unexpected API response format: 'results' is not an array.");
            }
            allResults = allResults.concat(data.results as unknown as T.Invoice[]);
            nextUrl = data.next;
        } catch (error) {
            console.error("Error fetching paginated data:", error);
            throw error;
        }
    }

    return allResults;
};

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

const createInvoiceSchema = z.object({
  customer_id: z.number().int().positive(),
  branch_id: z.number().int().positive(),
  notes: z.string().optional(),
  items: z.array(createInvoiceItemSubSchema).min(1, 'At least one item is required.'),
});

const invoiceItemSchema = z.object({
  invoice: z.number().int().positive(),
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional()
});

const invoiceItemUpdateSchema = z.object({
  quantity: z.number().int().positive().optional(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

const invoicesEndpoint = 'pos/invoices/';
const invoiceItemsEndpoint = 'pos/invoice-items/';
const invoicePaymentsEndpoint = 'pos/invoice-payments/';

export const getAllInvoices = async (): Promise<T.Invoice[]> => {
  return fetchAllPaginatedData(invoicesEndpoint);
};

export const getInvoices = async (queryParams?: { [key: string]: string | number }): Promise<PaginatedResponse<T.Invoice>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });
  }
  
  console.log("getInvoices - queryParams:", queryParams);
  const response = await apiFetch(`${invoicesEndpoint}?${params.toString()}`);
  const data = await response.json();
  console.log("getInvoices - response:", data);
  return data;
};

export const getInvoiceById = async (id: number): Promise<T.Invoice> => {
    try {
        const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
        console.log(`Fetching invoice with ID: ${id} from endpoint: ${formattedEndpoint}${id}/`);
        const response = await apiFetch(`${formattedEndpoint}${id}/`);
        const data = await response.json();
        console.log(`Invoice data for ID ${id}:`, data);
        return data;
    } catch (error) {
        console.error(`Error fetching invoice with ID ${id}:`, error);
        throw error;
    }
};

export const createInvoice = async (data: T.CreateInvoiceWithItemsPayload): Promise<T.Invoice> => {
  // The schema now validates the entire payload, including items.
  const validatedData = createInvoiceSchema.parse(data);
  const response = await apiFetch(invoicesEndpoint, {
    method: 'POST',
    body: JSON.stringify(validatedData)
  });
  revalidatePath('/pos/invoices');
  return response.json();
};

export const deleteInvoice = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath('/pos/invoices');
};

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
  revalidatePath(`/pos/invoices/${itemToUpdate.invoice.id}`);
  revalidatePath(`/pos/invoice-items/${id}`);
  return response.json();
};

export const deleteInvoiceItem = async (id: number): Promise<void> => {
  const item = await fetchItemById<T.InvoiceItem>(invoiceItemsEndpoint, id);
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath(`/pos/invoices/${item.invoice.id}`);
};

const createInvoicePaymentSchema = z.object({
  invoice: z.number(),
  amount: z.string().min(1, "Amount is required."),
  payment_type: z.number(),
  bank_account: z.number().optional().nullable(),
  mfs_account: z.number().optional().nullable(),
  cash_account: z.number().optional().nullable(),
});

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

export const getInvoiceItemsByInvoice = async (invoiceId: number): Promise<T.InvoiceItem[]> => {
  const params = new URLSearchParams({ invoice: invoiceId.toString() });

  return fetchAllPaginatedResults<T.InvoiceItem>(invoiceItemsEndpoint, params);
};

export const getPaymentTypes = async (): Promise<T.PaymentType[]> => {
    return fetchAllData<T.PaymentType>('transactions/payment-types/');
}

export const getBankAccounts = async (): Promise<T.BankAccount[]> => {
    return fetchAllData<T.BankAccount>('transactions/bank-accounts/');
};

export const getMfsAccounts = async (): Promise<T.MFSAccount[]> => {
    return fetchAllData<T.MFSAccount>('transactions/mfs-accounts/');
}

export const getCashAccounts = async (branchId?: number): Promise<T.CashAccount[]> => {
    const params = new URLSearchParams();
    if (branchId) {
        params.append('branch', branchId.toString());
    }
    return fetchAllData<T.CashAccount>('transactions/cash-accounts/', params);
}

export const getInvoicesByCustomer = async (customerId: number): Promise<MinimalInvoice[]> => {
  const params = new URLSearchParams();
  params.append('customer', customerId.toString());
  // Assuming the backend endpoint for invoices is still 'pos/invoices/'
  const data = await fetchPaginatedData<MinimalInvoice>(invoicesEndpoint, params);
  // Filter out invoices that have null id or invoice_number, though Zod should catch this
  return data.results.map(invoice => MinimalInvoiceSchema.parse(invoice));
}

export async function fetchAllPaginatedResults<T>(
    baseUrl: string,
    initialParams?: URLSearchParams
): Promise<T[]> {
    let allResults: T[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const urlToFetch = nextUrl.startsWith(API_BASE_URL)
                ? nextUrl.replace(API_BASE_URL, '')
                : nextUrl;

            const response = await apiFetch(urlToFetch);
            const data = await response.json();

            if (data && Array.isArray(data.results)) {
                allResults = allResults.concat(data.results as T[]);
            } else {
                console.warn("Unexpected API response format for pagination:", data);
                break;
            }
            nextUrl = data.next;

        } catch (error) {
            console.error(`Error fetching paginated data from ${nextUrl}:`, error);
            throw error;
        }
    }

    return allResults;
}

export interface HydratedInvoice extends T.Invoice {
    items: T.InvoiceItem[];
}

export const getHydratedInvoiceForPrint = async (id: number): Promise<HydratedInvoice> => {
    try {
        const [invoiceDetails, invoiceItems] = await Promise.all([
            getInvoiceById(id),
            getInvoiceItemsByInvoice(id),
        ]);

        return {
            ...invoiceDetails,
            items: invoiceItems,
        };
    } catch (error) {
        console.error(`Failed to fetch hydrated data for invoice ID ${id}:`, error);
        throw new Error(`Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`);
    }
};

export const cancelInvoice = async (invoiceId: number): Promise<{ status: string; message: string; }> => {
    const formattedEndpoint = ensureTrailingSlash('pos/invoice/');
    const url = `${formattedEndpoint}${invoiceId}/cancel/`;

    const response = await apiFetch(url, {
        method: 'POST',
    });
    revalidatePath('/pos/invoice');
    revalidatePath(`/pos/invoice/${invoiceId}`);

    return response.json();
};

export const updateInvoiceDelivery = async (
  invoiceId: number,
  deliveryData: { delivery_charge: string; delivery_status: string }
): Promise<T.Invoice> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${invoiceId}/`, {
    method: 'PATCH',
    body: JSON.stringify(deliveryData),
  });
  revalidatePath('/pos/invoices'); // Revalidate the list page
  revalidatePath(`/pos/invoices/${invoiceId}`); // Revalidate the detail page
  return response.json();
};