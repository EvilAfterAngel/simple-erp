// app/v1/returnorexchange/actions/sale-returns.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as PRT from '../types/PRtype';
import { SaleReturnUpdatePayload } from '../types/PRtype';
import { InvoiceForReturn, InvoiceItemForExchange } from '@/app/(protected)/v1/invoice/types/invoiceType';


const approveReturnSchema = z.object({
  notes: z.string().optional(),
});

const rejectReturnSchema = z.object({
  rejection_reason: z.string().min(1, "Rejection reason is required"),
});

export type ApproveReturnPayload = z.infer<typeof approveReturnSchema>;
export type RejectReturnPayload = z.infer<typeof rejectReturnSchema>;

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
    if (response.status === 204) return response;
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PRT.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

async function createOrUpdateItem<Payload, ResponseType>(
    endpoint: string,
    data: Payload,
    schema: z.ZodType<Payload>,
    method: 'POST' | 'PATCH',
    path: string,
    id?: number
): Promise<ResponseType> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const url = id ? `${formattedEndpoint}${id}/` : formattedEndpoint;

    const response = await apiFetch(url, {
        method: method,
        body: JSON.stringify(validatedData)
    });

    revalidatePath(path);
    if (id) {
        revalidatePath(`${path}/${id}`);
    }
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

const approveExchangeSchema = z.object({
  action: z.enum(['approve', 'reject']),
  notes: z.string().optional(),
  rejection_reason: z.string().optional(),
});

const processExchangeSchema = z.object({
  notes: z.string().optional(),
});

export type ApproveExchangePayload = z.infer<typeof approveExchangeSchema>;
export type ProcessExchangePayload = z.infer<typeof processExchangeSchema>;


// Updated schemas for new functionality
const saleReturnCreateItemSchema = z.object({
  invoice_item_id: z.number().int().positive(),
  return_reason: z.string().min(1, "Return reason is required"),
  refund_method: z.enum(["original", "cash", "credit", "adjust_due"]).optional().default("original"),
  notes: z.string().optional(),
});

const saleReturnCreateSchema = z.array(saleReturnCreateItemSchema);

export type SaleReturnCreatePayload = z.infer<typeof saleReturnCreateSchema>;

// Updated refund processing schema with flexible methods
const processRefundSchema = z.object({
  refund_method: z.enum(["original", "cash", "credit", "adjust_due"]),
  payment_type: z.number().int().positive().optional(),
  notes: z.string().optional(),
  bank_account_id: z.number().int().positive().optional(),
  mfs_account_id: z.number().int().positive().optional(),
  cash_account_id: z.number().int().positive().optional(),
}).refine((data) => {
  // For due adjustment and store credit, no payment details needed
  if (data.refund_method === 'adjust_due' || data.refund_method === 'credit') {
    return !data.payment_type && !data.bank_account_id && !data.mfs_account_id && !data.cash_account_id;
  }
  // For original and cash methods, payment type is required
  return !!data.payment_type;
}, {
  message: "Payment type is required for original and cash refund methods",
  path: ["payment_type"],
}).refine((data) => {
  // For original and cash methods, exactly one account must be provided
  if (data.refund_method === 'original' || data.refund_method === 'cash') {
    const accounts = [data.bank_account_id, data.mfs_account_id, data.cash_account_id];
    return accounts.filter(acc => acc !== undefined).length === 1;
  }
  return true;
}, {
  message: "You must provide exactly one source account (bank, mfs, or cash)",
  path: ["bank_account_id"],
});

export type ProcessRefundPayload = z.infer<typeof processRefundSchema>;

// Updated exchange schemas
const saleExchangeCreateSchema = z.object({
    returned_item_return: z.coerce.number().int().positive('A processed return is required.'),
    new_purchased_item: z.coerce.number().int().positive('A new purchased item is required.'),
    notes: z.string().optional(),
});

export type SaleExchangeCreatePayload = z.infer<typeof saleExchangeCreateSchema>;

const saleExchangeUpdateSchema = z.object({
    returned_item_return: z.number().int().positive().optional(),
    new_purchased_item: z.number().int().positive().optional(),
    notes: z.string().optional(),
});

export type SaleExchangeUpdatePayload = z.infer<typeof saleExchangeUpdateSchema>;

// Exchange payment schema
const exchangePaymentSchema = z.object({
    payment_type: z.number().int().positive('Payment type is required'),
    notes: z.string().optional(),
    bank_account_id: z.number().int().positive().optional(),
    mfs_account_id: z.number().int().positive().optional(),
    cash_account_id: z.number().int().positive().optional(),
}).refine(data => {
    const accountIds = [data.bank_account_id, data.mfs_account_id, data.cash_account_id];
    return accountIds.filter(id => id !== undefined).length === 1;
}, {
    message: "You must provide exactly one destination account (bank, mfs, or cash)",
    path: ["bank_account_id"],
});

export type ExchangePaymentPayload = z.infer<typeof exchangePaymentSchema>;

const SALE_RETURNS_API_PATH = 'pos/returns/';
const SALE_EXCHANGES_API_PATH = 'pos/exchanges/';
const REVALIDATE_BASE_PATH = '/pos/returnorexchange/';

// Sale Returns API
export const getSaleReturns = async (
    page: number = 1,
    pageSize: number = 10,
    searchTerm: string = '',
    statusFilter: PRT.SaleReturnStatus | 'all' = 'all',
    refundMethodFilter: PRT.RefundMethod | 'all' = 'all'
): Promise<PRT.PaginatedResponse<PRT.SaleReturn>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));

    if (searchTerm) {
        params.append('search', searchTerm);
    }
    if (statusFilter !== 'all') {
        params.append('status', statusFilter);
    }
    if (refundMethodFilter !== 'all') {
        params.append('refund_method', refundMethodFilter);
    }
    return fetchPaginatedData<PRT.SaleReturn>(SALE_RETURNS_API_PATH, params);
};

export const getSaleReturn = async (id: number) =>
    fetchItemById<PRT.SaleReturn>(SALE_RETURNS_API_PATH, id);

export const createSaleReturn = async (data: SaleReturnCreatePayload) =>
    createOrUpdateItem<SaleReturnCreatePayload, PRT.SaleReturn[]>(
        SALE_RETURNS_API_PATH,
        data,
        saleReturnCreateSchema,
        'POST',
        REVALIDATE_BASE_PATH
    );

export const updateSaleReturn = async (id: number, data: SaleReturnUpdatePayload) =>
    createOrUpdateItem<SaleReturnUpdatePayload, PRT.SaleReturn>(
        SALE_RETURNS_API_PATH,
        data,
        z.object({
            return_reason: z.string().min(3, "A reason is required.").optional(),
            refund_method: z.enum(["original", "cash", "credit", "adjust_due"]).optional(),
            notes: z.string().optional(),
        }),
        'PATCH',
        REVALIDATE_BASE_PATH,
        id
    );

export const deleteSaleReturn = async (id: number) =>
    deleteItem(SALE_RETURNS_API_PATH, id, REVALIDATE_BASE_PATH);

// New return actions
export const getPendingReturns = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleReturn>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}pending/?${params.toString()}`);
    return response.json();
};

export const getProcessedReturns = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleReturn>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}processed/?${params.toString()}`);
    return response.json();
};

export const getReturnReceipt = async (id: number): Promise<PRT.RefundReceiptResponse> => {
    const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}${id}/receipt/`);
    return response.json();
};

export const processSaleRefund = async (id: number, data: ProcessRefundPayload): Promise<PRT.ProcessRefundResponse> => {
    const validatedData = processRefundSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
    const url = `${formattedEndpoint}${id}/process-refund/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/returns/${id}`);

    return response.json();
};

// Sale Exchanges API
export const getSaleExchanges = async (
    page: number = 1,
    pageSize: number = 10,
    searchTerm: string = '',
    exchangedFilter: boolean | 'all' = 'all',
    statusFilter: PRT.ExchangeStatus | 'all' = 'all',
    paymentStatusFilter: PRT.PaymentStatus | 'all' = 'all'
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));

    if (searchTerm) {
        params.append('search', searchTerm);
    }
    if (exchangedFilter !== 'all') {
        params.append('exchanged', String(exchangedFilter));
    }
    if (statusFilter !== 'all') {
        params.append('status', statusFilter);
    }
    if (paymentStatusFilter !== 'all') {
        params.append('payment_status', paymentStatusFilter);
    }
    return fetchPaginatedData<PRT.SaleExchange>(SALE_EXCHANGES_API_PATH, params);
};

export const getSaleExchange = async (id: number) =>
    fetchItemById<PRT.SaleExchange>(SALE_EXCHANGES_API_PATH, id);

export const createSaleExchange = async (data: SaleExchangeCreatePayload) => {
    console.log("Data received by createSaleExchange:", JSON.stringify(data, null, 2));
    return createOrUpdateItem<SaleExchangeCreatePayload, PRT.SaleExchange>(
        SALE_EXCHANGES_API_PATH,
        data,
        saleExchangeCreateSchema,
        'POST',
        REVALIDATE_BASE_PATH
    );
};

export const updateSaleExchange = async (id: number, data: SaleExchangeUpdatePayload) =>
    createOrUpdateItem<SaleExchangeUpdatePayload, PRT.SaleExchange>(
        SALE_EXCHANGES_API_PATH,
        data,
        saleExchangeUpdateSchema,
        'PATCH',
        REVALIDATE_BASE_PATH,
        id
    );

export const deleteSaleExchange = async (id: number) =>
    deleteItem(SALE_EXCHANGES_API_PATH, id, REVALIDATE_BASE_PATH);

export const approveSaleExchange = async (id: number, data: ApproveExchangePayload): Promise<PRT.ApproveExchangeResponse> => {
    const validatedData = approveExchangeSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const url = `${formattedEndpoint}${id}/approve/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/exchanges/${id}`);

    return response.json();
};

export const rejectSaleExchange = async (id: number, data: ApproveExchangePayload): Promise<PRT.ApproveExchangeResponse> => {
    const validatedData = approveExchangeSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const url = `${formattedEndpoint}${id}/reject/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/exchanges/${id}`);

    return response.json();
};

export const processSaleExchange = async (id: number, data: ProcessExchangePayload): Promise<PRT.ProcessExchangeResponse> => {
    const validatedData = processExchangeSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const url = `${formattedEndpoint}${id}/process-exchange/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/exchanges/${id}`);

    return response.json();
};

export const getPendingApprovalExchanges = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}pending-approval/?${params.toString()}`);
    return response.json();
};

export const getApprovedExchanges = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}approved/?${params.toString()}`);
    return response.json();
};

export const getPendingExchanges = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}pending/?${params.toString()}`);
    return response.json();
};

export const getProcessedExchanges = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}processed/?${params.toString()}`);
    return response.json();
};

export const getExchangesByPaymentStatus = async (
    status: PRT.PaymentStatus,
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}payment-status/${status}/?${params.toString()}`);
    return response.json();
};

// New exchange actions
export const getExchangesPendingPayment = async (
    page: number = 1,
    pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleExchange>> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('page_size', String(pageSize));
    
    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const response = await apiFetch(`${formattedEndpoint}pending-payment/?${params.toString()}`);
    return response.json();
};

export const processExchangePayment = async (id: number, data: ExchangePaymentPayload): Promise<PRT.ProcessExchangePaymentResponse> => {
    const validatedData = exchangePaymentSchema.parse(data);

    const formattedEndpoint = ensureTrailingSlash(SALE_EXCHANGES_API_PATH);
    const url = `${formattedEndpoint}${id}/process-payment/`;

    const response = await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });

    revalidatePath(REVALIDATE_BASE_PATH);
    revalidatePath(`${REVALIDATE_BASE_PATH}/exchanges/${id}`);

    return response.json();
};

// Additional utility actions
export const getPaymentTypes = async (): Promise<PRT.PaymentType[]> => {
    const response = await apiFetch('transactions/payment-types/');
    return response.json();
};

export const getBankAccounts = async (): Promise<PRT.BankAccount[]> => {
    const response = await apiFetch('transactions/bank-accounts/');
    return response.json();
};

export const getMFSAccounts = async (): Promise<PRT.MFSAccount[]> => {
    const response = await apiFetch('transactions/mfs-accounts/');
    return response.json();
};

export const getCashAccounts = async (): Promise<PRT.CashAccount[]> => {
    const response = await apiFetch('transactions/cash-accounts/');
    return response.json();
};

// Invoice search for returns
export const searchInvoicesForReturn = async (searchTerm: string): Promise<InvoiceForReturn[]> => {
  try {
    const params = new URLSearchParams();
    params.append('search', searchTerm);
    params.append('status', 'completed');
    params.append('page_size', '20');
    
    const response = await apiFetch(`pos/invoices/?${params.toString()}`);
    const data = await response.json();
    
    // Add debug logging
    console.log("API Response for invoices:", data);
    if (data.results && data.results.length > 0) {
      console.log("First invoice structure:", data.results[0]);
      console.log("Branch data in first invoice:", data.results[0].branch);
    }
    
    return data.results || [];
  } catch (error) {
    console.error('Error searching invoices for return:', error);
    return [];
  }
};

// Invoice items search for exchanges
export const searchInvoiceItemsForExchange = async (searchTerm: string): Promise<InvoiceItemForExchange[]> => {
  try {
    const params = new URLSearchParams();
    params.append('search', searchTerm);
    params.append('payment_status', 'Paid');
    params.append('page_size', '20');
    
    const response = await apiFetch(`pos/invoice-items/?${params.toString()}`);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error searching invoice items for exchange:', error);
    return [];
  }
};

export const approveSaleReturn = async (id: number, data?: PRT.ApproveReturnPayload): Promise<PRT.ApproveReturnResponse> => {
  const validatedData = PRT.approveReturnSchema.parse(data || {});
  
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}${id}/approve/`, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  
  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/returns/${id}`);
  return response.json();
};

export const rejectSaleReturn = async (id: number, data: PRT.RejectReturnPayload): Promise<PRT.RejectReturnResponse> => {
  const validatedData = PRT.rejectReturnSchema.parse(data);
  
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}${id}/reject/`, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  
  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/returns/${id}`);
  return response.json();
};

export const getPendingApprovalReturns = async (
  page: number = 1,
  pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleReturn>> => {
  const params = new URLSearchParams();
  params.append('page', String(page));
  params.append('page_size', String(pageSize));
  
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  // Use the dedicated pending-approval endpoint
  const response = await apiFetch(`${formattedEndpoint}pending-approval/?${params.toString()}`);
  return response.json();
};

export const getApprovedReturns = async (
  page: number = 1,
  pageSize: number = 10
): Promise<PRT.PaginatedResponse<PRT.SaleReturn>> => {
  const params = new URLSearchParams();
  params.append('page', String(page));
  params.append('page_size', String(pageSize));
  
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}approved/?${params.toString()}`);
  return response.json();
};