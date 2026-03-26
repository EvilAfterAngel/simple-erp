// app/(protected)/Sale/invoice-receipts/payment-receipts/actions/paymentreceiptsactions.ts

"use server";

import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/paymentreceiptstypes";
import { PaymentReceiptListQueryParams } from "../types/paymentreceiptstypes";
import {
  getInvoiceById,
  getInvoiceItemsByInvoice,
} from "@/app/(protected)/Sale/invoice/actions/invoiceactions";
// IMPORT THE TYPES DIRECTLY
import type {
  Invoice as OriginalInvoice,
  InvoiceItem as OriginalInvoiceItem,
} from "@/app/(protected)/Sale/invoice/types/invoiceType";

const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// FIX: Use the imported types directly
export interface HydratedReceipt extends T.PaymentReceipt {
  invoice_details: OriginalInvoice | null;
  invoice_items: OriginalInvoiceItem[];
}

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (
      response.status === 400 &&
      typeof errorData === "object" &&
      errorData !== null
    ) {
      errorMessage = Object.entries(errorData)
        .map(
          ([key, value]) =>
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
        )
        .join("; ");
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    /* Fallback if the error response is not JSON */
  }
  throw new Error(errorMessage);
}

async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed: No access token.");

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

// --- API Endpoints ---
const paymentReceiptsEndpoint = "pos/payment-receipts/"; // This is correct!

// --- Payment Receipt Actions ---

export const getPaymentReceipts = async (
  queryParams?: PaymentReceiptListQueryParams,
): Promise<T.PaymentReceiptListResponse> => {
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

export const getPaymentReceiptById = async (
  id: number,
): Promise<T.PaymentReceipt> => {
  const formattedEndpoint = ensureTrailingSlash(paymentReceiptsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
};

export const getHydratedPaymentReceiptForPrint = async (
  id: number,
): Promise<HydratedReceipt> => {
  try {
    const paymentReceipt = await getPaymentReceiptById(id);
    if (!paymentReceipt.invoice_id) {
      return {
        ...paymentReceipt,
        invoice_details: null,
        invoice_items: [],
      };
    }
    const invoiceId = paymentReceipt.invoice_id;
    const [invoiceDetails, invoiceItems] = await Promise.all([
      getInvoiceById(invoiceId),
      getInvoiceItemsByInvoice(invoiceId),
    ]);
    return {
      ...paymentReceipt,
      invoice_details: invoiceDetails,
      invoice_items: invoiceItems,
    };
  } catch (error) {
    console.error(`Failed to fetch hydrated data for receipt ID ${id}:`, error);
    throw new Error(
      `Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
