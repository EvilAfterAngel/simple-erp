// File: app/inventory/purchase-order/actions/POactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';

// Import all types from the consolidated types file
import * as T from '../types/POtype';

// Import all schemas from the dedicated schemas file
import {
  createPOSchema,
  updatePOSchema,
  createPurchasePaymentSchema,
} from '../types/Schemas';

// A new schema is needed for the custom 'place-order-and-pay' action.
const placeOrderAndPaySchema = createPurchasePaymentSchema.omit({ purchase_order: true });

// ============================================================================
// GENERIC API HELPERS (UNCHANGED)
// ============================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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
    // Ignore JSON parsing errors if the response is not JSON
  }
  throw new Error(errorMessage);
}

// NOTE: This helper is so useful, it could be moved to a central /lib/api.ts file
// to be shared between POactions.ts and PRactions.ts
export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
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

  if (!response.ok) return handleApiError(response);
  return response;
}

async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  schema: z.ZodType<Payload>,
  revalidationPaths: string[],
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
  revalidationPaths.forEach(path => revalidatePath(path));
  return response.json() as Promise<Response>;
}

async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  schema: z.ZodType<Payload>,
  revalidationPaths: string[],
): Promise<Response> {
  const validatedData = schema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
  revalidationPaths.forEach(path => revalidatePath(path));
  return response.json() as Promise<Response>;
}

async function deleteItem(endpoint: string, id: number, revalidationPaths: string[]): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
  revalidationPaths.forEach(path => revalidatePath(path));
}

// ============================================================================
// ENDPOINTS
// ============================================================================

const purchaseOrderEndpoint = 'inventory/purchase-orders/';
const poDetailEndpoint = 'inventory/purchase-order-details/';
const purchasePaymentEndpoint = 'inventory/purchase-payments/';
const mainPath = '/inventory/purchase-order';

// ============================================================================
// PURCHASE ORDER ACTIONS
// ============================================================================

export const getPurchaseOrders = async (params?: URLSearchParams): Promise<T.PaginatedPurchaseOrders> => {
  const response = await apiFetch(`${purchaseOrderEndpoint}?${params?.toString() || ''}`);
  return response.json();
};

export const getPurchaseOrder = async (id: number): Promise<T.PurchaseOrder> => {
  const response = await apiFetch(`${purchaseOrderEndpoint}${id}/`);
  return response.json();
};

export const createPurchaseOrder = async (data: T.CreatePurchaseOrderPayload): Promise<T.PurchaseOrder> => {
  return createItem(purchaseOrderEndpoint, data, createPOSchema, [mainPath]);
};

export const updatePurchaseOrder = async (id: number, data: T.UpdatePurchaseOrderPayload): Promise<T.PurchaseOrder> => {
  return updateItem(purchaseOrderEndpoint, id, data, updatePOSchema, [mainPath, `${mainPath}/${id}`]);
};

export const deletePurchaseOrder = async (id: number): Promise<void> => {
  return deleteItem(purchaseOrderEndpoint, id, [mainPath]);
};

export const cancelPurchaseOrder = async (id: number): Promise<{ status: string }> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseOrderEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/cancel/`, { method: 'POST' });
  revalidatePath(mainPath);
  revalidatePath(`${mainPath}/${id}`);
  return response.json();
};

export const placeOrderAndPay = async (
  id: number,
  paymentData: Omit<T.CreatePurchasePaymentPayload, 'purchase_order'>
): Promise<T.PurchaseOrder> => {
    const validatedData = placeOrderAndPaySchema.parse(paymentData);
    const formattedEndpoint = ensureTrailingSlash(purchaseOrderEndpoint);
    const response = await apiFetch(
        `${formattedEndpoint}${id}/place-order-and-pay/`,
        { method: 'POST', body: JSON.stringify(validatedData) }
    );
    revalidatePath(mainPath);
    revalidatePath(`${mainPath}/${id}`);
    return response.json();
};


// ============================================================================
// PURCHASE ORDER DETAIL ACTIONS
// ============================================================================

export const deletePurchaseOrderDetail = async (detailId: number, orderId: number): Promise<void> => {
    return deleteItem(poDetailEndpoint, detailId, [`${mainPath}/${orderId}`]);
};

export const getPurchaseOrderDetailsForSelect = async (): Promise<T.PurchaseOrderDetailForSelect[]> => {
    const params = new URLSearchParams({ page_size: '1000' });
    const response = await apiFetch(`${poDetailEndpoint}?${params.toString()}`);
    const data: T.PaginatedResponse<T.PurchaseOrderDetailForSelect> = await response.json();
    return data.results;
};

// --- THIS IS THE NEW, CORRECT FUNCTION ---
/**
 * Fetches a single Purchase Order Detail by its ID.
 * This is required for the Purchase Exchange detail page.
 * @param id The ID of the PurchaseOrderDetail to fetch.
 * @returns A promise that resolves to the full PurchaseOrderDetail object.
 */
export const getPurchaseOrderDetailById = async (id: number): Promise<T.PurchaseOrderDetail> => {
  const formattedEndpoint = ensureTrailingSlash(poDetailEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
};
// -----------------------------------------


// ============================================================================
// PURCHASE PAYMENT ACTIONS
// ============================================================================

export const getPurchasePayments = async (params?: URLSearchParams): Promise<T.PaginatedPurchasePayments> => {
  const response = await apiFetch(`${purchasePaymentEndpoint}?${params?.toString() || ''}`);
  return response.json();
};

export const getPurchasePayment = async (id: number): Promise<T.PurchasePayment> => {
    const response = await apiFetch(`${purchasePaymentEndpoint}${id}/`);
    return response.json();
};

export const createPurchasePayment = async (data: T.CreatePurchasePaymentPayload): Promise<T.PurchasePayment> => {
    const orderPath = `${mainPath}/${data.purchase_order}`;
    return createItem(purchasePaymentEndpoint, data, createPurchasePaymentSchema, [mainPath, orderPath]);
};

export const deletePurchasePayment = async (paymentId: number, purchaseOrderId: number): Promise<void> => {
  const orderPath = `${mainPath}/${purchaseOrderId}`;
  return deleteItem(purchasePaymentEndpoint, paymentId, [mainPath, orderPath]);
};