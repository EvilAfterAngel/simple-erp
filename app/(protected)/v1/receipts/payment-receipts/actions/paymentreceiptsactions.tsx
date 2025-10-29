// app/v1/payment-receipts/actions/paymentreceiptsactions.tsx

'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/paymentreceiptstypes';
import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';
import { getInvoiceById } from '@/app/(protected)/v1/invoice/actions/invoiceactions';
import { PaymentReceiptListQueryParams } from '../types/paymentreceiptstypes';

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

//  Adapt these if they are not already globally available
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

// --- API Endpoints ---
const paymentReceiptsEndpoint = 'pos/payment-receipts/';
const refundReceiptsEndpoint = 'pos/refund-receipts/';
const organizationsEndpoint = 'organizations/';



// --- Payment Receipt Actions ---

export const getPaymentReceipts = async (queryParams?: PaymentReceiptListQueryParams): Promise<T.PaymentReceiptListResponse> => {
const params = new URLSearchParams();
if (queryParams) {
Object.entries(queryParams).forEach(([key, value]) => {
if (value !== undefined && value !== null) {
params.append(key, String(value));
}
});
}
return fetchPaginatedData<T.PaymentReceipt>(paymentReceiptsEndpoint, params);
};

export const getPaymentReceiptById = async (id: number): Promise<T.PaymentReceipt> => {
    const formattedEndpoint = ensureTrailingSlash(paymentReceiptsEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
};

export const preparePaymentReceiptPrintData = async (receiptId: number): Promise<T.PaymentReceiptPrintData> => {
    try {
        const [receiptData, orgData] = await Promise.all([
            getPaymentReceiptById(receiptId),
            getActiveOrganization(),
        ]);
        const invoiceData = await getInvoiceById(receiptData.invoice_id);
        const printData: T.PaymentReceiptPrintData = {
            receipt: receiptData,
            organization: orgData,
            invoice: invoiceData,
        };

        return printData;

    } catch (error: any) {
        console.error(`Error preparing print data for payment receipt ${receiptId}:`, error);
        throw new Error(`Failed to prepare print data: ${error.message}`);
    }
};

// --- Refund Receipt Actions ---

export const getRefundReceipts = async (params?: URLSearchParams): Promise<T.RefundReceiptListResponse> => {
    return fetchPaginatedData<T.RefundReceipt>(refundReceiptsEndpoint, params);
};

export const getRefundReceiptById = async (id: number): Promise<T.RefundReceipt> => {
    const formattedEndpoint = ensureTrailingSlash(refundReceiptsEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
};