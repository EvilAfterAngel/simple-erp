// app/(protected)/Sale/Exchange/actions/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import type {
  Exchange,
  ExchangeStatus,
  ExchangeListResponse,
  CreateExchangePayload,
  RejectExchangePayload,
  ProcessExchangePayload,
  ExchangeActionResponse,
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount,
  InvoiceItem,
  SimpleProduct,
  Invoice,
  Product,
  InvoiceForExchange,
  AmendPayload,
} from "../types/types";
import {
  BankAccount as BankAccountType,
  MFSAccount as MFSAccountType,
  CashAccount as CashAccountType,
} from "@/app/(protected)/Accounts/types/AccountsTypes";

// ============= SCHEMAS =============

const createExchangeSchema = z.object({
  invoice_id: z.number().int().positive("Invoice ID is required."),
  returned_item_id: z.number().int().positive("Returned Item ID is required."),
  returned_quantity: z
    .number()
    .int()
    .min(1, "Returned quantity must be at least 1."),
  new_product_id: z.number().int().positive("New Product ID is required."),
  new_quantity: z.number().int().min(1, "New quantity must be at least 1."),
  notes: z.string().optional(),
});

const rejectExchangeSchema = z.object({
  rejection_reason: z.string().min(1, "Rejection reason is required."),
  notes: z.string().optional(),
});

const processExchangeSchema = z.object({
  refund_payment_type_id: z.number().int().positive().optional().nullable(),
  refund_bank_account_id: z.number().int().positive().optional().nullable(),
  refund_mfs_account_id: z.number().int().positive().optional().nullable(),
  refund_cash_account_id: z.number().int().positive().optional().nullable(),
});

// ============= UTILITIES =============

const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (
      response.status === 400 &&
      typeof errorData === "object" &&
      errorData !== null
    ) {
      if (Array.isArray(errorData)) {
        errorMessage = errorData
          .map((errorObj, index) => {
            if (typeof errorObj !== "object" || errorObj === null) {
              return `Item ${index + 1}: Invalid error format.`;
            }
            const itemErrors = Object.entries(errorObj)
              .map(
                ([key, value]) =>
                  `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
              )
              .join(", ");
            return `Item ${index + 1}: ${itemErrors}`;
          })
          .join("; ");
      } else {
        errorMessage = Object.entries(errorData)
          .map(
            ([key, value]) =>
              `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
          )
          .join("; ");
      }
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    // Ignore parsing errors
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

  console.log(`API Fetch: ${options.method || "GET"} ${url}`);

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) await handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

// ============= CONSTANTS =============

const EXCHANGES_API_PATH = "pos/exchanges/";
const REVALIDATE_BASE_PATH = "/Sale/Exchange";

// ============= EXCHANGE ACTIONS =============

export const getExchanges = async (
  page: number = 1,
  pageSize: number = 10,
  searchTerm: string = "",
  statusFilter: ExchangeStatus | "all" = "all",
): Promise<ExchangeListResponse> => {
  const params = new URLSearchParams();
  params.append("page", String(page));
  params.append("page_size", String(pageSize));
  if (searchTerm) params.append("search", searchTerm);
  if (statusFilter !== "all") params.append("status", statusFilter);

  const response = await apiFetch(`${EXCHANGES_API_PATH}?${params.toString()}`);
  return response.json();
};

export const getExchange = async (id: number): Promise<Exchange> => {
  return fetchItemById<Exchange>(EXCHANGES_API_PATH, id);
};

export const createExchange = async (
  data: CreateExchangePayload,
): Promise<Exchange> => {
  const validatedData = createExchangeSchema.parse(data);
  const response = await apiFetch(EXCHANGES_API_PATH, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  return response.json();
};

export const approveExchange = async (id: number): Promise<Exchange> => {
  const formattedEndpoint = ensureTrailingSlash(EXCHANGES_API_PATH);
  const url = `${formattedEndpoint}${id}/approve/`;
  const response = await apiFetch(url, { method: "POST" });

  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/${id}`);
  return response.json();
};

export const rejectExchange = async (
  id: number,
  data: RejectExchangePayload,
): Promise<Exchange> => {
  const validatedData = rejectExchangeSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(EXCHANGES_API_PATH);
  const url = `${formattedEndpoint}${id}/reject/`;
  const response = await apiFetch(url, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/${id}`);
  return response.json();
};

export const processExchange = async (
  id: number,
  data: ProcessExchangePayload = {},
): Promise<Exchange> => {
  const validatedData = processExchangeSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(EXCHANGES_API_PATH);
  const url = `${formattedEndpoint}${id}/process/`;
  const response = await apiFetch(url, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/${id}`);
  return response.json();
};

// ============= FILTERED EXCHANGE LISTS =============

export const getPendingApprovalExchanges = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ExchangeListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(`${EXCHANGES_API_PATH}pending-approval/`, params);
};

export const getApprovedExchanges = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ExchangeListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(`${EXCHANGES_API_PATH}approved/`, params);
};

export const getProcessedExchanges = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ExchangeListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(`${EXCHANGES_API_PATH}processed/`, params);
};

// ============= INVOICE SEARCH =============

export const searchInvoicesForExchange = async (
  searchTerm: string,
): Promise<InvoiceForExchange[]> => {
  try {
    const params = new URLSearchParams();
    params.append("search", searchTerm.trim());
    params.append("status", "completed");
    params.append("page_size", "20");

    const response = await apiFetch(`pos/invoices/?${params.toString()}`);
    const data = await response.json();

    return data.results || [];
  } catch (error) {
    console.error("Error searching invoices for exchange:", error);
    return [];
  }
};

export const getInvoiceForExchange = async (id: number): Promise<Invoice> => {
  const response = await apiFetch(`pos/invoices/${id}/`);
  return response.json();
};

// ============= PRODUCT SEARCH =============

export const searchProducts = async (
  searchTerm: string,
): Promise<SimpleProduct[]> => {
  try {
    const params = new URLSearchParams();
    params.append("search", searchTerm.trim());
    params.append("page_size", "20");

    const response = await apiFetch(`inventory/products/?${params.toString()}`);
    const data = await response.json();
    return data.results.map((p: any) => ({
      id: p.id,
      product_name: p.product_name,
      product_sku: p.product_sku,
      current_selling_price: p.current_selling_price || 0,
    }));
  } catch (error) {
    console.error("Error searching products:", error);
    return [];
  }
};

export const searchProductsForExchange = async (
  searchTerm: string,
): Promise<Product[]> => {
  try {
    const params = new URLSearchParams();
    if (searchTerm) params.append("search", searchTerm.trim());
    params.append("page_size", "20");

    const response = await apiFetch(`inventory/products/?${params.toString()}`);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error("Error searching products:", error);
    return [];
  }
};

// ============= PAYMENT TYPES & ACCOUNTS =============

export const getPaymentTypes = async (): Promise<PaymentType[]> => {
  const response = await apiFetch("transactions/payment-types/");
  const data = await response.json();
  return data.results || [];
};

export const getBankAccounts = async (
  branchId?: number,
): Promise<BankAccountType[]> => {
  const params = new URLSearchParams();
  if (branchId) {
    params.append("branch", branchId.toString());
  }
  const response = await apiFetch(
    `transactions/bank-accounts/?${params.toString()}`,
  );
  const data = await response.json();
  return data.results || [];
};

export const getMFSAccounts = async (
  branchId?: number,
): Promise<MFSAccountType[]> => {
  const params = new URLSearchParams();
  if (branchId) {
    params.append("branch", branchId.toString());
  }
  const response = await apiFetch(
    `transactions/mfs-accounts/?${params.toString()}`,
  );
  const data = await response.json();
  return data.results || [];
};

export const getCashAccounts = async (
  branchId?: number,
): Promise<CashAccountType[]> => {
  const params = new URLSearchParams();
  if (branchId) {
    params.append("branch", branchId.toString());
  }
  const response = await apiFetch(
    `transactions/cash-accounts/?${params.toString()}`,
  );
  const data = await response.json();
  return data.results || [];
};

// ============= AMEND INVOICE =============

export const amendInvoice = async (
  id: number,
  data: AmendPayload,
): Promise<Invoice> => {
  const response = await apiFetch(`pos/invoices/${id}/amend/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  revalidatePath(REVALIDATE_BASE_PATH);
  return response.json();
};
