// app\(protected)\Inventory\purchaseorder\actions\POactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/POtype';
import { createPOSchema, updatePOSchema, createPurchasePaymentSchema, directRefundSchema } from '../types/Schemas';

// FIX: Create a base schema without refinements for the omit operation
const basePurchasePaymentSchema = z.object({
    purchase_order: z.number(),
    amount: z.number().min(0.01, "Amount must be at least 0.01"),
    payment_type: z.number(),
    bank_account: z.number().nullable().optional(),
    mfs_account: z.number().nullable().optional(),
    central_cash_account: z.number().nullable().optional(),
});

const placeOrderAndPaySchema = basePurchasePaymentSchema.omit({ purchase_order: true });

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
    // If parsing JSON fails, use the default error message
  }
  throw new Error(errorMessage);
}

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

const purchaseOrderEndpoint = 'inventory/purchase-orders/';
const poDetailEndpoint = 'inventory/purchase-order-details/';
const purchasePaymentEndpoint = 'inventory/purchase-payments/';
const purchaseReturnEndpoint = 'inventory/purchase-returns/';
const mainPath = '/inventory/purchaseorder';
const returnPath = '/inventory/purchase-return';

export const getPurchaseOrders = async (params?: URLSearchParams): Promise<T.PaginatedPurchaseOrders> => {
  const response = await apiFetch(`${purchaseOrderEndpoint}?${params?.toString() || ''}`);
  return response.json();
};

export const getPurchaseOrder = async (id: number): Promise<T.PurchaseOrder> => {
  const response = await apiFetch(`${purchaseOrderEndpoint}${id}/`);
  return response.json();
};

export const getHydratedPurchaseOrderForPrint = async (
  id: number,
): Promise<T.HydratedPurchaseOrder> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseOrderEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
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

export const cancelPurchaseOrder = async (id: number): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseOrderEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/cancel-po/`, { method: 'POST' });
  revalidatePath(mainPath);
  revalidatePath(`${mainPath}/${id}`);
  return response.json();
};

export const restorePurchaseOrder = async (id: number): Promise<{ status: string }> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseOrderEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/restore-po/`, { method: 'POST' });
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

export const deletePurchaseOrderDetail = async (detailId: number, orderId: number): Promise<void> => {
    return deleteItem(poDetailEndpoint, detailId, [`${mainPath}/${orderId}`]);
};

export const getPurchaseOrderDetailsForSelect = async (): Promise<T.PurchaseOrderDetailForSelect[]> => {
    const params = new URLSearchParams({ page_size: '1000' });
    const response = await apiFetch(`${poDetailEndpoint}?${params.toString()}`);
    const data: T.PaginatedResponse<T.PurchaseOrderDetailForSelect> = await response.json();
    return data.results;
};

export const getPurchaseOrderDetails = async (): Promise<T.PurchaseOrderDetail[]> => {
  const params = new URLSearchParams({ 
    page_size: '1000',
  });
  const response = await apiFetch(`${poDetailEndpoint}?${params.toString()}`);
  const data: T.PaginatedResponse<T.PurchaseOrderDetail> = await response.json();
  return data.results;
};

export const getPurchaseOrderDetailById = async (id: number): Promise<T.PurchaseOrderDetail> => {
  const formattedEndpoint = ensureTrailingSlash(poDetailEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
};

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

export const processDirectRefundForReturn = async (
  purchaseReturnId: number,
  data: T.DirectRefundPayload
): Promise<{ status: string }> => {
  const validatedData = directRefundSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(purchaseReturnEndpoint);
  const response = await apiFetch(
    `${formattedEndpoint}${purchaseReturnId}/process-direct-refund/`,
    {
      method: 'POST',
      body: JSON.stringify(validatedData),
    }
  );
  revalidatePath(returnPath);
  revalidatePath(`${returnPath}/${purchaseReturnId}`);

  return response.json();
};