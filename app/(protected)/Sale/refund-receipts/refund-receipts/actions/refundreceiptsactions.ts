// app/(protected)/Sale/refund-receipts/refund-receipts/actions/refundreceiptsactions.ts

"use server";

import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/refundreceiptstypes";
import {
  getInvoiceById,
  getInvoiceItemsByInvoice,
} from "../../../invoice/actions/invoiceactions";
// IMPORT THE TYPES DIRECTLY to ensure consistency
import type {
  Invoice as OriginalInvoice,
  InvoiceItem as OriginalInvoiceItem,
} from "../../../invoice/types/invoiceType";

const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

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
const refundReceiptsEndpoint = "pos/refund-receipts/";

// --- Refund Receipt Actions ---

export const getRefundReceipts = async (
  params?: URLSearchParams,
): Promise<T.RefundReceiptListResponse> => {
  return fetchPaginatedData<T.RefundReceipt>(refundReceiptsEndpoint, params);
};

export const getRefundReceiptById = async (
  id: number,
): Promise<T.RefundReceipt> => {
  const formattedEndpoint = ensureTrailingSlash(refundReceiptsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
};

export interface HydratedRefundReceipt extends T.RefundReceipt {
  // FIX: Use the imported types directly instead of T.Invoice/T.InvoiceItem
  invoice_details: OriginalInvoice | null;
  invoice_items: OriginalInvoiceItem[];
}

export const getHydratedRefundReceiptForPrint = async (
  id: number,
): Promise<HydratedRefundReceipt> => {
  try {
    const refundReceipt = await getRefundReceiptById(id);
    if (!refundReceipt.invoice_id) {
      return {
        ...refundReceipt,
        invoice_details: null,
        invoice_items: [],
      };
    }
    const invoiceId = refundReceipt.invoice_id;
    const [invoiceDetails, invoiceItems] = await Promise.all([
      getInvoiceById(invoiceId),
      getInvoiceItemsByInvoice(invoiceId),
    ]);
    return {
      ...refundReceipt,
      invoice_details: invoiceDetails,
      invoice_items: invoiceItems,
    };
  } catch (error) {
    console.error(
      `Failed to fetch hydrated data for refund receipt ID ${id}:`,
      error,
    );
    throw new Error(
      `Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
