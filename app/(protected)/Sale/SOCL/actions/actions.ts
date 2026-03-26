// app/(protected)/Sale/SOCL/actions/actions.ts

"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import type {
  Return,
  ReturnStatus,
  RefundMethod,
  CreateReturnPayload,
  ReturnListResponse,
  RefundReceipt,
  ProcessRefundResponse,
  ManageApprovalPayload,
  ManageApprovalResponse,
  Invoice,
  InvoiceForReturn,
} from "../types/types";
import { BankAccount, CashAccount, MFSAccount, PaymentType } from "@/app/(protected)/Accounts/types/AccountsTypes";

// ============= SCHEMAS =============

const manageApprovalSchema = z
  .object({
    action: z.enum(["approve", "reject"]),
    notes: z.string().optional(),
    rejection_reason: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.action === "reject" &&
      (!data.rejection_reason || data.rejection_reason.trim() === "")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Rejection reason is required when rejecting a return.",
        path: ["rejection_reason"],
      });
    }
  });

const saleReturnCreateItemSchema = z.object({
  invoice_item_id: z.number().int().positive(),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  return_reason: z.string().min(1, "Return reason is required"),
  refund_method: z.enum(["original", "cash", "adjust_due"]).default("original"),
  notes: z.string().optional(),
});

const saleReturnCreateSchema = z.array(saleReturnCreateItemSchema);
export type BulkSaleReturnCreatePayload = z.infer<
  typeof saleReturnCreateSchema
>;

const processRefundSchema = z
  .object({
    refund_method: z.enum(["original", "cash", "adjust_due"]),
    payment_type: z.number().int().positive().optional(),
    notes: z.string().optional(),
    bank_account_id: z.number().int().positive().optional().nullable(),
    mfs_account_id: z.number().int().positive().optional().nullable(),
    cash_account_id: z.number().int().positive().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.refund_method === "adjust_due") {
      if (
        data.payment_type ||
        data.bank_account_id ||
        data.mfs_account_id ||
        data.cash_account_id
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Payment accounts should not be provided for 'adjust_due' refund method",
          path: ["payment_type"],
        });
      }
    } else {
      if (!data.payment_type) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Payment type is required for original and cash refund methods",
          path: ["payment_type"],
        });
      }
      const accounts = [
        data.bank_account_id,
        data.mfs_account_id,
        data.cash_account_id,
      ];
      const providedAccounts = accounts.filter(
        (acc) => acc !== undefined && acc !== null,
      );
      if (providedAccounts.length !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "You must provide exactly one source account (bank, mfs, or cash)",
          path: ["bank_account_id"],
        });
      }
    }
  });

export type ProcessRefundPayload = z.infer<typeof processRefundSchema>;

// ============= CONSTANTS =============

const SALE_RETURNS_API_PATH = "pos/returns/";
const REVALIDATE_BASE_PATH = "/Sale/SOCL";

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
): Promise<ReturnListResponse> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

// ============= RETURN ACTIONS =============

export const getSaleReturns = async (
  page: number = 1,
  pageSize: number = 10,
  searchTerm: string = "",
  statusFilter: ReturnStatus | "all" = "all",
  refundMethodFilter: RefundMethod | "all" = "all",
): Promise<ReturnListResponse> => {
  const params = new URLSearchParams();
  params.append("page", String(page));
  params.append("page_size", String(pageSize));
  if (searchTerm) params.append("search", searchTerm);
  if (statusFilter !== "all") params.append("status", statusFilter);
  if (refundMethodFilter !== "all")
    params.append("refund_method", refundMethodFilter);

  return fetchPaginatedData(SALE_RETURNS_API_PATH, params);
};

export const getSaleReturn = async (id: number): Promise<Return> =>
  fetchItemById<Return>(SALE_RETURNS_API_PATH, id);

export const createBulkSaleReturn = async (
  data: BulkSaleReturnCreatePayload,
): Promise<Return[]> => {
  const validatedData = saleReturnCreateSchema.parse(data);
  const response = await apiFetch(SALE_RETURNS_API_PATH, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  return response.json();
};

// ============= RETURN WORKFLOW ACTIONS =============

export const approveReturn = async (
  returnId: number,
  notes?: string,
): Promise<Return> => {
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}${returnId}/approve/`, {
    method: "POST",
    body: JSON.stringify({ notes }),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  return response.json();
};

export const rejectReturn = async (
  returnId: number,
  reason: string,
  notes?: string,
): Promise<Return> => {
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}${returnId}/reject/`, {
    method: "POST",
    body: JSON.stringify({ reason, notes }),
  });

  revalidatePath(REVALIDATE_BASE_PATH);
  return response.json();
};

export const processRefund = async (
  returnId: number,
  data: ProcessRefundPayload,
): Promise<RefundReceipt> => {
  const validatedData = processRefundSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(
    `${formattedEndpoint}${returnId}/process-refund/`,
    {
      method: "POST",
      body: JSON.stringify(validatedData),
    },
  );

  revalidatePath(REVALIDATE_BASE_PATH);
  revalidatePath(`${REVALIDATE_BASE_PATH}/${returnId}`);
  return response.json();
};

// ============= LEGACY SUPPORT (Keep for backward compatibility) =============

// These are kept for backward compatibility but delegate to new functions
export const manageSaleReturnApproval = async (
  id: number,
  data: ManageApprovalPayload,
): Promise<ManageApprovalResponse> => {
  if (data.action === "approve") {
    const result = await approveReturn(id, data.notes);
    return {
      status: "success",
      message: "Return approved successfully",
      data: result,
    };
  } else {
    const result = await rejectReturn(
      id,
      data.rejection_reason || "",
      data.notes,
    );
    return {
      status: "success",
      message: "Return rejected successfully",
      data: result,
    };
  }
};

export const processSaleRefund = async (
  id: number,
  data: ProcessRefundPayload,
): Promise<ProcessRefundResponse> => {
  const receipt = await processRefund(id, data);
  return {
    success: true,
    message: "Refund processed successfully",
    refund_method: data.refund_method,
    transaction_id: null, // Update if your receipt has transaction_id
    status: "processed",
  };
};

// ============= INVOICE SEARCH =============

export const getInvoiceForReturn = async (id: number): Promise<Invoice> => {
  const response = await apiFetch(`pos/invoices/${id}/`);
  return response.json();
};

export const searchInvoicesForReturn = async (
  searchTerm: string,
): Promise<InvoiceForReturn[]> => {
  try {
    const params = new URLSearchParams();
    params.append("search", searchTerm.trim());
    params.append("status", "completed");
    params.append("page_size", "20");

    const response = await apiFetch(`pos/invoices/?${params.toString()}`);
    const data = await response.json();

    return data.results || [];
  } catch (error) {
    console.error("Error searching invoices for return:", error);
    return [];
  }
};

// ============= PAYMENT TYPES & ACCOUNTS =============

export const getPaymentTypes = async (): Promise<PaymentType[]> => {
  const response = await apiFetch("transactions/payment-types/");
  const data = await response.json();
  return data.results || [];
};

export const getBankAccounts = async (): Promise<BankAccount[]> => {
  const response = await apiFetch("transactions/bank-accounts/");
  const data = await response.json();
  return data.results || [];
};

export const getMFSAccounts = async (): Promise<MFSAccount[]> => {
  const response = await apiFetch("transactions/mfs-accounts/");
  const data = await response.json();
  return data.results || [];
};

export const getCashAccounts = async (
  branchId?: number,
): Promise<CashAccount[]> => {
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

// ============= FILTERED RETURN LISTS =============

export const getPendingApprovalReturns = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ReturnListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(
    `${SALE_RETURNS_API_PATH}pending-approval/`,
    params,
  );
};

export const getApprovedReturns = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ReturnListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(`${SALE_RETURNS_API_PATH}approved/`, params);
};

export const getProcessedReturns = async (
  page: number = 1,
  pageSize: number = 10,
): Promise<ReturnListResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  return fetchPaginatedData(`${SALE_RETURNS_API_PATH}processed/`, params);
};

export const getReturnReceipt = async (id: number): Promise<RefundReceipt> => {
  const formattedEndpoint = ensureTrailingSlash(SALE_RETURNS_API_PATH);
  const response = await apiFetch(`${formattedEndpoint}${id}/receipt/`);
  return response.json();
};
