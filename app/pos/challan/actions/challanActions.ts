'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/challanTypes'; // Import the new challan types

// --- REUSABLE HELPER FUNCTIONS (Copied from invoiceActions.ts) ---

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
    } catch (e) { /* Fallback */ }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response;
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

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

// --- ZOD SCHEMAS FOR VALIDATION ---

const updateChallanSchema = z.object({
  status: z.enum(['in_progress', 'delivered', 'booking', 'returned', 'exchanged']).optional(),
  delivery_date: z.string().datetime({ message: "Invalid datetime string." }).optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field (status or delivery_date) must be provided for update."
});

const updateChallanItemSchema = z.object({
  status: z.enum(['BOOKED', 'PREPARED', 'IN_TRANSIT', 'DELIVERED', 'PENDING_TRANSFER', 'BACKORDERED']).optional(),
  notes: z.string().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field (status or notes) must be provided for update."
});

// --- API ENDPOINTS ---
const challansEndpoint = 'pos/challans/';
const challanItemsEndpoint = 'pos/challan-items/';


// --- CHALLAN ACTIONS ---

/**
 * Fetches a paginated list of all Challans.
 */
export const getChallans = async (params?: URLSearchParams): Promise<PaginatedResponse<T.Challan>> => {
  return fetchPaginatedData<T.Challan>(challansEndpoint, params);
};

/**
 * Fetches a single Challan by its ID.
 */
export const getChallanById = async (id: number): Promise<T.Challan> => {
    return fetchItemById<T.Challan>(challansEndpoint, id);
};

/**
 * Updates an existing Challan. Typically used to mark the entire delivery as 'delivered'.
 * @param id The ID of the Challan to update.
 * @param data The payload with the fields to update.
 */
export const updateChallan = async (id: number, data: T.UpdateChallanPayload): Promise<T.Challan> => {
  const validatedData = updateChallanSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(challansEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData)
  });

  revalidatePath(`/pos/challans/${id}`); // Revalidate the detail page
  revalidatePath('/pos/challans');       // Revalidate the list page
  
  return response.json();
};

/**
 * Deletes a Challan.
 * NOTE: This is operationally risky and should be used with caution.
 * It's often better to have a 'cancelled' status instead.
 */
export const deleteChallan = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(challansEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidatePath('/pos/challans');
};


// --- CHALLAN ITEM ACTIONS ---

/**
 * Updates a single ChallanItem. This is the primary action for warehouse staff.
 * @param id The ID of the ChallanItem to update.
 * @param data The payload containing the new status and/or notes.
 */
export const updateChallanItem = async (id: number, data: T.UpdateChallanItemPayload): Promise<T.ChallanItem> => {
  // First, fetch the item to get its parent challan ID for revalidation
  const itemToUpdate = await fetchItemById<T.ChallanItem>(challanItemsEndpoint, id);
  
  const validatedData = updateChallanItemSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(challanItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData)
  });

  // Revalidate the parent Challan's detail page
  revalidatePath(`/pos/challans/${itemToUpdate.challan}`);
  
  return response.json();
};


// --- UTILITY ACTIONS ---

/**
 * Fetches all ChallanItems associated with a single Challan.
 * Essential for building a Challan Detail page.
 * @param challanId The ID of the parent Challan.
 */
export const getChallanItemsByChallan = async (challanId: number): Promise<T.ChallanItem[]> => {
  const params = new URLSearchParams({ challan: challanId.toString() });
  return fetchAllData<T.ChallanItem>(challanItemsEndpoint, params);
};

///////////

// Add these imports at the top of challanActions.ts
import { getInvoiceById } from '@/app/pos/invoice/actions/invoiceactions';
import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';
import { Organization } from '@/app/Settings/organization/types/organization';
import { Invoice } from '@/app/pos/invoice/types/invoiceType';


// Define the shape of the data your print component needs
export interface ChallanPrintData {
  company: Organization; // Use your existing Organization type
  invoice: Invoice;
  challan: T.Challan;
  items: T.ChallanItem[];
}

/**
 * Gathers all necessary data for rendering a challan print view.
 * This is a server action that orchestrates calls to other actions.
 * @param challanId The ID of the challan to prepare for printing.
 */
export const prepareChallanPrintData = async (challanId: number): Promise<ChallanPrintData> => {
  try {
    // 1. Fetch the primary challan object first to get the invoice ID
    const challanData = await getChallanById(challanId);
    const invoiceId = challanData.invoice;

    // 2. Fetch all other required data in parallel for efficiency
    const [invoiceData, itemsData, orgData] = await Promise.all([
      getInvoiceById(invoiceId),
      getChallanItemsByChallan(challanId),
      getActiveOrganization(),
    ]);

    // 3. Assemble and return the complete data structure
    const printData: ChallanPrintData = {
      company: orgData,
      invoice: invoiceData,
      challan: challanData,
      items: itemsData,
    };

    return printData;

  } catch (error: any) {
    console.error(`Error preparing challan print data for ID ${challanId}:`, error);
    // Re-throw a more specific error to be caught by the client component
    throw new Error(`Failed to prepare print data for challan ${challanId}: ${error.message}`);
  }
};