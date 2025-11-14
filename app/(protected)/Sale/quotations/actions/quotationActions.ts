'use server';

import { revalidatePath } from 'next/cache';

import * as T from '../types/quotationType';
import { PaginatedResponse, Invoice } from '@/app/(protected)/Sale/invoice/types/invoiceType';
import { getValidAccessToken } from '@/lib/auth';
import { API_BASE_URL } from '@/config/defaults';

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url.endsWith('/') ? "" : "/"}`;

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
    return response;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

const quotationsEndpoint = 'pos/quotations/';
const quotationItemsEndpoint = 'pos/quotation-items/';


export const getQuotations = async (queryParams?: { [key: string]: string | number }): Promise<PaginatedResponse<T.Quotation>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });
  }
  const response = await apiFetch(`${quotationsEndpoint}?${params.toString()}`);
  return await response.json(); 
};

export const getQuotationById = async (id: number): Promise<T.Quotation> => {
  const response = await apiFetch(`${quotationsEndpoint}${id}/`);
  return await response.json(); 
};

export const createQuotation = async (data: T.CreateQuotationWithItemsPayload): Promise<T.Quotation> => {
  const response = await apiFetch(quotationsEndpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  revalidatePath('/Sale/quotations');
  return await response.json(); 
};

export const deleteQuotation = async (id: number): Promise<void> => {
  await apiFetch(`${quotationsEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath('/Sale/quotations');
};


export const getQuotationItemsByQuotation = async (quotationId: number): Promise<T.QuotationItem[]> => {
    const params = new URLSearchParams({ quotation: quotationId.toString() });
    const response = await apiFetch(`${quotationItemsEndpoint}?${params.toString()}`);
    const data = await response.json(); 
    return data.results || [];
};


export const approveQuotation = async (quotationId: number): Promise<T.Quotation> => {
  const url = `${quotationsEndpoint}${quotationId}/approve/`;
  const response = await apiFetch(url, { method: 'POST' });
  revalidatePath('/Sale/quotations');
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return await response.json(); 
};

export const rejectQuotation = async (quotationId: number, reason: string): Promise<T.Quotation> => {
  const url = `${quotationsEndpoint}${quotationId}/reject/`;
  const response = await apiFetch(url, {
    method: 'POST',
    body: JSON.stringify({ rejection_reason: reason }),
  });
  revalidatePath('/Sale/quotations');
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return await response.json(); 
};


export const convertQuotationToInvoice = async (quotationId: number): Promise<Invoice> => {
  const url = `${quotationsEndpoint}${quotationId}/convert-to-invoice/`;
  const response = await apiFetch(url, {
    method: 'POST',
  });
  revalidatePath('/Sale/quotations');
  revalidatePath('/Sale/invoice');
  return await response.json(); 
};

const ORG_ADMIN_ENDPOINT = 'organization/organizations/admin/';

interface PaginatedAdminResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// Define the Organization type structure as expected from the Admin endpoint
interface AdminOrganization {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo: string | null;
}

export const getOrganizationLogoUrl = async (): Promise<string | null> => {
    try {
        const response = await apiFetch(ORG_ADMIN_ENDPOINT);
        const data: PaginatedAdminResponse<AdminOrganization> = await response.json();
        
        // Check if results exist and if the first item has a logo
        if (data.results && data.results.length > 0) {
            return data.results[0].logo;
        }

        // If no results, return null
        return null;

    } catch (error) {
        // Log the error and return null if the API call fails
        console.error("Error fetching organization logo:", error);
        return null;
    }
};

const ORG_PUBLIC_ENDPOINT = 'organization/organizations/';

interface Organization {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo: string | null;
}

export const getcompanyData = async (): Promise<Organization[]> => {
    const response = await apiFetch(ORG_PUBLIC_ENDPOINT);
    const data = await response.json();
    return data.results; // Ensure you are returning the results array from pagination
};

