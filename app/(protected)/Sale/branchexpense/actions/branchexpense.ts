// app\(protected)\Sale\branchexpense\actions\branchexpense.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/branchexpenseTypes";

// --- Constants ---
const pettyCashExpensesEndpoint = "branch/petty-cash-expenses/";
const pettyCashAccountsEndpoint = "transactions/petty-cash-accounts/";
const pettyCashExpensesPath = "/Sale/branchexpense";

// --- Helper Functions (exactly like Accounts.ts) ---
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
      errorMessage = Object.entries(errorData)
        .map(
          ([key, value]) =>
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
        )
        .join("; ");
    } else if (errorData?.error) {
      errorMessage = errorData.error;
      if (errorData.details) errorMessage += ` (${errorData.details})`;
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {}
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

  if (!response.ok) await handleApiError(response);
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams | Record<string, string>,
): Promise<T.PaginatedResponse<T>> {
  let queryString = "";

  if (params instanceof URLSearchParams) {
    queryString = params.toString();
  } else if (typeof params === "object") {
    queryString = new URLSearchParams(params).toString();
  }

  const fullEndpoint = queryString ? `${endpoint}?${queryString}` : endpoint;

  const response = await apiFetch(fullEndpoint);
  return response.json();
}

async function fetchListData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T[]> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

async function createItem<Payload, Response>(
  endpoint: string,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const response = await apiFetch(endpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });
  revalidatePath(path);
  return response.json();
}

async function updateItem<Payload, Response>(
  endpoint: string,
  id: number,
  data: Payload,
  schema: z.ZodType<Payload>,
  path: string,
): Promise<Response> {
  const validatedData = schema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(validatedData),
  });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json();
}

// SOFT DELETE - using DELETE endpoint (backend handles soft delete)
async function softDeleteItem(
  endpoint: string,
  id: number,
  path: string,
): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath(path);
}

// RESTORE action for soft-deleted items
async function restoreItem(
  endpoint: string,
  id: number,
  path: string,
): Promise<any> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/restore/`, {
    method: "POST",
  });
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  return response.json();
}

// --- Zod Schemas ---
const pettyCashExpenseSchema = z.object({
  name: z.string().min(1, "Expense name is required"),
  petty_cash_account: z
    .number()
    .int()
    .positive("Petty cash account is required"),
  notes: z.string().nullable().optional(),
  date: z.string(),
  amount: z.string().min(1, "Amount is required"),
});

export type PettyCashExpensePayload = z.infer<typeof pettyCashExpenseSchema>;

// --- Petty Cash Expense Actions ---

export async function getPettyCashExpenses(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  start_date?: string;
  end_date?: string;
}) {
  const cleanParams: Record<string, string> = {};
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        cleanParams[key] = String(value);
      }
    });
  }
  return fetchPaginatedData<T.PettyCashExpense>(
    pettyCashExpensesEndpoint,
    cleanParams,
  );
}

export async function getAllPettyCashExpenses() {
  const params = new URLSearchParams({ limit: "1000" });
  return fetchListData<T.PettyCashExpense>(pettyCashExpensesEndpoint, params);
}

export async function getPettyCashExpense(id: number) {
  return fetchItemById<T.PettyCashExpense>(pettyCashExpensesEndpoint, id);
}

export async function createPettyCashExpense(data: PettyCashExpensePayload) {
  return createItem<PettyCashExpensePayload, T.PettyCashExpense>(
    pettyCashExpensesEndpoint,
    data,
    pettyCashExpenseSchema,
    pettyCashExpensesPath,
  );
}

export async function updatePettyCashExpense(
  id: number,
  data: Partial<PettyCashExpensePayload>,
) {
  return updateItem<Partial<PettyCashExpensePayload>, T.PettyCashExpense>(
    pettyCashExpensesEndpoint,
    id,
    data,
    pettyCashExpenseSchema.partial(),
    pettyCashExpensesPath,
  );
}

// SOFT DELETE for expense
export async function deletePettyCashExpense(id: number) {
  return softDeleteItem(pettyCashExpensesEndpoint, id, pettyCashExpensesPath);
}

// RESTORE for expense
export async function restorePettyCashExpense(id: number) {
  return restoreItem(pettyCashExpensesEndpoint, id, pettyCashExpensesPath);
}

// --- Petty Cash Account Actions ---

export async function getPettyCashAccounts(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  branch?: number;
}) {
  const cleanParams: Record<string, string> = {};
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        cleanParams[key] = String(value);
      }
    });
  }
  return fetchPaginatedData<T.PettyCash>(
    pettyCashAccountsEndpoint,
    cleanParams,
  );
}

export async function getAllPettyCashAccounts() {
  const params = new URLSearchParams({ limit: "1000" });
  return fetchListData<T.PettyCash>(pettyCashAccountsEndpoint, params);
}

export async function getPettyCashAccount(id: number) {
  return fetchItemById<T.PettyCash>(pettyCashAccountsEndpoint, id);
}

export async function getPettyCashAccountWithExpenses(id: number) {
  const params = new URLSearchParams({ with_expenses: "true" });
  const formattedEndpoint = ensureTrailingSlash(pettyCashAccountsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/?${params}`);
  return response.json() as Promise<T.PettyCashAccountWithExpenses>;
}

// Alias for backward compatibility
export const getPettyCashAccountWithExpensesById =
  getPettyCashAccountWithExpenses;

// RESTORE action for soft-deleted accounts
export async function restorePettyCashAccount(id: number) {
  return restoreItem(pettyCashAccountsEndpoint, id, pettyCashExpensesPath);
}

export async function updatePettyCashAccount(
  id: number,
  data: { is_active?: boolean },
) {
  return updateItem<{ is_active?: boolean }, T.PettyCash>(
    pettyCashAccountsEndpoint,
    id,
    data,
    z.object({ is_active: z.boolean().optional() }),
    pettyCashExpensesPath,
  );
}

export async function deletePettyCashAccount(id: number) {
  return softDeleteItem(pettyCashAccountsEndpoint, id, pettyCashExpensesPath);
}