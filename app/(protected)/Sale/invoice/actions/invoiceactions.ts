"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { numberToWords } from "@/lib/utils/formatters";
import { fetchCompanyLogoData } from "@/app/(protected)/PrintData/actions";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/invoiceType";
import { getCustomer } from "../../customers/actions/customers";
import { Customer } from "../../customers/types/CustomerTypes";
import {
  MinimalInvoiceSchema,
  MinimalInvoice,
} from "../../CustomerFollowUp/types/types";

// ============= SCHEMAS =============

const paginatedInvoiceSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(
    z.object({
      id: z.number(),
      invoice_number: z.string(),
      invoice_date: z.string(),
      status: z.enum(["pending", "processing", "completed", "cancelled"]),
      customer: z.object({
        id: z.number(),
        customer_name: z.string(),
        phone_number1: z.string(),
        address: z.string(),
      }),
      branch: z.object({
        id: z.number(),
        name: z.string(),
        address: z.string(),
        phone_number: z.string(),
      }),
      created_by: z.object({
        id: z.number(),
        emp_id: z.string(),
        email: z.string(),
        full_name: z.string(),
      }),
      total_amount: z.string(),
      paid_amount: z.string(),
      due_amount: z.string(),
      grand_total: z.string().optional(),
      delivery_status: z
        .enum(["NONE", "PAID_BY_CUSTOMER", "PAID_BY_BRANCH", "FREE"])
        .optional(),
      delivery_charge: z.string().optional(),
      delivery_charge_paid: z.string().optional(),
      adjusted_total_amount: z.string().optional(),
      original_total_amount: z.string().optional(),
      returned_amount: z.string().optional(),
      created_at: z.string(),
      updated_at: z.string(),
      description: z.string(),
      notes: z.string().optional(),
      is_active: z.boolean().optional(),
    }),
  ),
});

const createInvoiceItemSubSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional(),
});

const createInvoiceSchema = z.object({
  customer_id: z.number().int().positive(),
  branch_id: z.number().int().positive(),
  notes: z.string().optional(),
  delivery_status: z
    .enum(["NONE", "PAID_BY_CUSTOMER", "PAID_BY_BRANCH", "FREE"])
    .optional(),
  delivery_charge: z.string().optional(),
  items: z
    .array(createInvoiceItemSubSchema)
    .min(1, "At least one item is required."),
});

const invoiceItemSchema = z.object({
  invoice: z.number().int().positive(),
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  discount: z.string().optional(),
  tax: z.string().optional(),
  vat: z.string().optional(),
});

const invoiceItemUpdateSchema = z
  .object({
    quantity: z.number().int().positive().optional(),
    discount: z.string().optional(),
    tax: z.string().optional(),
    vat: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const createInvoicePaymentSchema = z.object({
  invoice: z.number(),
  amount: z.string().min(1, "Amount is required."),
  payment_type: z.number(),
  bank_account: z.number().optional().nullable(),
  mfs_account: z.number().optional().nullable(),
  cash_account: z.number().optional().nullable(),
});

const amendInvoiceSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().optional(),
      product_id: z.number().int().positive(),
      quantity: z.number().int().positive(),
      discount: z.string().optional(),
      tax: z.string().optional(),
      vat: z.string().optional(),
    }),
  ),
  items_to_delete_ids: z.array(z.number()),
});

const updateDeliverySchema = z.object({
  delivery_charge: z.string(),
  delivery_status: z.enum([
    "NONE",
    "PAID_BY_CUSTOMER",
    "PAID_BY_BRANCH",
    "FREE",
  ]),
});

// ============= CONSTANTS =============

const invoicesEndpoint = "pos/invoices/";
const invoiceItemsEndpoint = "pos/invoice-items/";
const invoicePaymentsEndpoint = "pos/invoice-payments/";
const returnsEndpoint = "pos/returns/";
const exchangesEndpoint = "pos/exchanges/";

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
      // Handle array-based errors for bulk operations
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

  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T.PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

export async function fetchAllPaginatedResults<T>(
  baseUrl: string,
  initialParams?: URLSearchParams,
): Promise<T[]> {
  let allResults: T[] = [];
  let nextUrl: string | null =
    baseUrl + (initialParams ? `?${initialParams.toString()}` : "");

  while (nextUrl) {
    try {
      const urlToFetch = nextUrl.startsWith(API_BASE_URL)
        ? nextUrl.replace(API_BASE_URL, "")
        : nextUrl;

      const response = await apiFetch(urlToFetch);
      const data = await response.json();

      if (data && Array.isArray(data.results)) {
        allResults = allResults.concat(data.results as T[]);
      } else {
        console.warn("Unexpected API response format for pagination:", data);
        break;
      }
      nextUrl = data.next;
    } catch (error) {
      console.error(`Error fetching paginated data from ${nextUrl}:`, error);
      throw error;
    }
  }

  return allResults;
}

// ============= INVOICE ACTIONS =============

export const getAllInvoices = async (): Promise<T.Invoice[]> => {
  return fetchAllPaginatedResults<T.Invoice>(invoicesEndpoint);
};

export const getInvoices = async (queryParams?: {
  [key: string]: string | number;
}): Promise<T.PaginatedResponse<T.Invoice>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });
  }

  const response = await apiFetch(`${invoicesEndpoint}?${params.toString()}`);
  const data = await response.json();
  return data;
};

export const getInvoiceById = async (id: number): Promise<T.Invoice> => {
  try {
    const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return await response.json();
  } catch (error) {
    console.error(`Error fetching invoice with ID ${id}:`, error);
    throw error;
  }
};

export const createInvoice = async (
  data: T.CreateInvoiceWithItemsPayload,
): Promise<T.Invoice> => {
  const validatedData = createInvoiceSchema.parse(data);
  const response = await apiFetch(invoicesEndpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });
  revalidatePath("/pos/invoices");
  return response.json();
};

// ============= SOFT DELETE & RESTORE ACTIONS =============

export const softDeleteInvoice = async (
  invoiceId: number,
): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const url = `${formattedEndpoint}${invoiceId}/soft_delete/`;

  const response = await apiFetch(url, {
    method: "POST",
  });

  revalidatePath("/pos/invoices");
  revalidatePath(`/pos/invoices/${invoiceId}`);

  return response.json();
};

export const restoreInvoice = async (
  invoiceId: number,
): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const url = `${formattedEndpoint}${invoiceId}/restore/`;

  const response = await apiFetch(url, {
    method: "POST",
  });

  revalidatePath("/pos/invoices");
  revalidatePath(`/pos/invoices/${invoiceId}`);

  return response.json();
};

export const cancelInvoice = async (
  invoiceId: number,
): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const url = `${formattedEndpoint}${invoiceId}/cancel/`;

  const response = await apiFetch(url, {
    method: "POST",
  });

  revalidatePath("/pos/invoices");
  revalidatePath(`/pos/invoices/${invoiceId}`);

  return response.json();
};

// ============= HARD DELETE (Superuser only) =============

export const hardDeleteInvoice = async (invoiceId: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  await apiFetch(`${formattedEndpoint}${invoiceId}/`, { method: "DELETE" });
  revalidatePath("/pos/invoices");
};

// ============= INVOICE ITEM ACTIONS =============

export const getInvoiceItems = async (
  params?: URLSearchParams,
): Promise<T.PaginatedResponse<T.InvoiceItem>> => {
  return fetchPaginatedData<T.InvoiceItem>(invoiceItemsEndpoint, params);
};

export const getInvoiceItemsByInvoice = async (
  invoiceId: number,
): Promise<T.InvoiceItem[]> => {
  const params = new URLSearchParams({ invoice: invoiceId.toString() });
  return fetchAllPaginatedResults<T.InvoiceItem>(invoiceItemsEndpoint, params);
};

export const createInvoiceItem = async (
  data: T.CreateInvoiceItemPayload,
): Promise<T.InvoiceItem> => {
  const validatedData = invoiceItemSchema.parse(data);
  const response = await apiFetch(invoiceItemsEndpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });
  revalidatePath(`/pos/invoices/${data.invoice}`);
  return response.json();
};

export const updateInvoiceItem = async (
  id: number,
  data: T.UpdateInvoiceItemPayload,
): Promise<T.InvoiceItem> => {
  const validatedData = invoiceItemUpdateSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(validatedData),
  });

  const updatedItem = await response.json();
  revalidatePath(`/pos/invoices/${updatedItem.invoice.id}`);
  revalidatePath(`/pos/invoice-items/${id}`);

  return updatedItem;
};

export const deleteInvoiceItem = async (id: number): Promise<void> => {
  const item = await getInvoiceItemById(id);
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath(`/pos/invoices/${item.invoice.id}`);
};

export const getInvoiceItemById = async (
  id: number,
): Promise<T.InvoiceItem> => {
  const formattedEndpoint = ensureTrailingSlash(invoiceItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
};

// ============= INVOICE PAYMENT ACTIONS =============

export const createInvoicePayment = async (
  data: T.CreateInvoicePaymentPayload,
): Promise<T.InvoicePayment> => {
  const validatedData = createInvoicePaymentSchema.parse(data);
  const response = await apiFetch(invoicePaymentsEndpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });
  revalidatePath(`/pos/invoices/${data.invoice}`);
  revalidatePath("/pos/invoices");
  return response.json();
};

export const getInvoicePayments = async (
  invoiceId: number,
): Promise<T.InvoicePayment[]> => {
  const params = new URLSearchParams({ invoice: invoiceId.toString() });
  return fetchAllPaginatedResults<T.InvoicePayment>(
    invoicePaymentsEndpoint,
    params,
  );
};

// ============= RETURN ACTIONS =============

export const createReturn = async (
  data: T.CreateReturnPayload,
): Promise<T.Return> => {
  const response = await apiFetch(returnsEndpoint, {
    method: "POST",
    body: JSON.stringify(data),
  });
  const returnData = await response.json();
  revalidatePath(`/pos/invoices/${returnData.invoice_number}`);
  return returnData;
};

export const approveReturn = async (
  returnId: number,
  notes?: string,
): Promise<T.Return> => {
  const formattedEndpoint = ensureTrailingSlash(returnsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${returnId}/approve/`, {
    method: "POST",
    body: JSON.stringify({ notes }),
  });
  revalidatePath("/pos/returns");
  return response.json();
};

export const rejectReturn = async (
  returnId: number,
  reason: string,
  notes?: string,
): Promise<T.Return> => {
  const formattedEndpoint = ensureTrailingSlash(returnsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${returnId}/reject/`, {
    method: "POST",
    body: JSON.stringify({ reason, notes }),
  });
  revalidatePath("/pos/returns");
  return response.json();
};

export const processRefund = async (
  returnId: number,
  data: T.ProcessRefundPayload,
): Promise<T.RefundReceipt> => {
  const formattedEndpoint = ensureTrailingSlash(returnsEndpoint);
  const response = await apiFetch(
    `${formattedEndpoint}${returnId}/process-refund/`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
  revalidatePath(`/pos/returns/${returnId}`);
  revalidatePath("/pos/returns");
  return response.json();
};

export const getReturnsByInvoice = async (
  invoiceId: number,
): Promise<T.Return[]> => {
  const params = new URLSearchParams({
    invoice_item__invoice: invoiceId.toString(),
  });
  return fetchAllPaginatedResults<T.Return>(returnsEndpoint, params);
};

// ============= EXCHANGE ACTIONS =============

export const createExchange = async (
  data: T.CreateExchangePayload,
): Promise<T.Exchange> => {
  const response = await apiFetch(exchangesEndpoint, {
    method: "POST",
    body: JSON.stringify(data),
  });
  const exchangeData = await response.json();
  revalidatePath(`/pos/invoices/${exchangeData.invoice}`);
  return exchangeData;
};

export const approveExchange = async (
  exchangeId: number,
): Promise<T.Exchange> => {
  const formattedEndpoint = ensureTrailingSlash(exchangesEndpoint);
  const response = await apiFetch(
    `${formattedEndpoint}${exchangeId}/approve/`,
    {
      method: "POST",
    },
  );
  revalidatePath("/pos/exchanges");
  return response.json();
};

export const rejectExchange = async (
  exchangeId: number,
  reason: string,
): Promise<T.Exchange> => {
  const formattedEndpoint = ensureTrailingSlash(exchangesEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${exchangeId}/reject/`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  revalidatePath("/pos/exchanges");
  return response.json();
};

export const processExchange = async (
  exchangeId: number,
  refundData?: Omit<T.ProcessRefundPayload, "forced_amount">,
): Promise<T.Exchange> => {
  const formattedEndpoint = ensureTrailingSlash(exchangesEndpoint);
  const response = await apiFetch(
    `${formattedEndpoint}${exchangeId}/process/`,
    {
      method: "POST",
      body: JSON.stringify(refundData || {}),
    },
  );
  revalidatePath("/pos/exchanges");
  return response.json();
};

export const getExchangesByInvoice = async (
  invoiceId: number,
): Promise<T.Exchange[]> => {
  const params = new URLSearchParams({
    invoice: invoiceId.toString(),
  });
  return fetchAllPaginatedResults<T.Exchange>(exchangesEndpoint, params);
};

// ============= AMEND INVOICE =============

export const amendInvoice = async (
  invoiceId: number,
  data: T.AmendInvoicePayload,
): Promise<T.Invoice> => {
  const validatedData = amendInvoiceSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${invoiceId}/amend/`, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });
  revalidatePath(`/pos/invoices/${invoiceId}`);
  return response.json();
};

// ============= DELIVERY UPDATE =============

export const updateInvoiceDelivery = async (
  invoiceId: number,
  deliveryData: { delivery_charge: string; delivery_status: T.DeliveryStatus },
): Promise<T.Invoice> => {
  const validatedData = updateDeliverySchema.parse(deliveryData);
  const formattedEndpoint = ensureTrailingSlash(invoicesEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${invoiceId}/`, {
    method: "PATCH",
    body: JSON.stringify(validatedData),
  });
  revalidatePath("/pos/invoices");
  revalidatePath(`/pos/invoices/${invoiceId}`);
  return response.json();
};

// ============= PAYMENT TYPES & ACCOUNTS =============

export const getPaymentTypes = async (): Promise<T.PaymentType[]> => {
  return fetchAllPaginatedResults<T.PaymentType>("transactions/payment-types/");
};

export const getBankAccounts = async (): Promise<T.BankAccount[]> => {
  return fetchAllPaginatedResults<T.BankAccount>("transactions/bank-accounts/");
};

export const getMFSAccounts = async (): Promise<T.MFSAccount[]> => {
  return fetchAllPaginatedResults<T.MFSAccount>("transactions/mfs-accounts/");
};

export const getCashAccounts = async (
  branchId?: number,
): Promise<T.CashAccount[]> => {
  const params = new URLSearchParams();
  if (branchId) {
    params.append("branch", branchId.toString());
  }
  return fetchAllPaginatedResults<T.CashAccount>(
    "transactions/cash-accounts/",
    params,
  );
};

// ============= PRINTING =============

export interface InvoicePrintData {
  company: {
    name: string;
    address?: string;
    phone?: string;
    logo?: string | null;
  };
  invoice: T.Invoice;
  items: T.InvoiceItem[];
  customer: Customer;
  financials: {
    amountInWords: string;
    paymentMethod: "Full" | "Partial" | "Due";
    payType: string;
    grandTotal: number;
    previousDues: number;
    todaysDue: number;
    totalPayable: number;
  };
}

export const prepareInvoicePrintData = async (
  invoiceId: number,
): Promise<InvoicePrintData> => {
  try {
    const [invoiceData, itemsData, logoData] = await Promise.all([
      getInvoiceById(invoiceId),
      getInvoiceItemsByInvoice(invoiceId),
      fetchCompanyLogoData(),
    ]);

    const customerData = await getCustomer(invoiceData.customer.id);

    const grandTotal = parseFloat(
      invoiceData.grand_total || invoiceData.total_amount || "0",
    );
    const paidAmountOnThisInvoice = parseFloat(invoiceData.paid_amount || "0");
    const customerFinalBalance = parseFloat(
      customerData.customer_balance || "0",
    );
    const previousDues =
      customerFinalBalance + paidAmountOnThisInvoice - grandTotal;

    let paymentMethod: "Full" | "Partial" | "Due" = "Due";
    if (paidAmountOnThisInvoice >= grandTotal) {
      paymentMethod = "Full";
    } else if (paidAmountOnThisInvoice > 0) {
      paymentMethod = "Partial";
    }

    const companyData = logoData
      ? {
          name: logoData.companyName,
          address: "",
          phone: "",
          logo: logoData.logoUrl,
        }
      : {
          name: "Company Name",
          address: "Company Address",
          phone: "Phone Number",
          logo: null,
        };

    return {
      company: companyData,
      invoice: invoiceData,
      items: itemsData,
      customer: customerData,
      financials: {
        amountInWords: numberToWords(grandTotal),
        paymentMethod,
        payType: itemsData[0]?.payment_type || "N/A",
        grandTotal,
        previousDues: previousDues > 0 ? previousDues : 0,
        todaysDue: parseFloat(invoiceData.due_amount || "0"),
        totalPayable: customerFinalBalance,
      },
    };
  } catch (error: any) {
    console.error("Error preparing invoice print data:", error);
    throw new Error(
      `Failed to prepare print data for invoice ${invoiceId}: ${error.message}`,
    );
  }
};

export interface HydratedInvoice extends T.Invoice {
  items: T.InvoiceItem[];
}

export const getHydratedInvoiceForPrint = async (
  id: number,
): Promise<HydratedInvoice> => {
  try {
    const [invoiceDetails, invoiceItems] = await Promise.all([
      getInvoiceById(id),
      getInvoiceItemsByInvoice(id),
    ]);

    return {
      ...invoiceDetails,
      items: invoiceItems,
    };
  } catch (error) {
    console.error(`Failed to fetch hydrated data for invoice ID ${id}:`, error);
    throw new Error(
      `Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

// ============= CUSTOMER INVOICES =============

export const getInvoicesByCustomer = async (
  customerId: number,
): Promise<MinimalInvoice[]> => {
  const params = new URLSearchParams();
  params.append("customer", customerId.toString());
  const data = await fetchPaginatedData<MinimalInvoice>(
    invoicesEndpoint,
    params,
  );
  return data.results.map((invoice) => MinimalInvoiceSchema.parse(invoice));
};
