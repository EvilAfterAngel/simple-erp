// app/(protected)/Accounts/actions/transfer-actions.ts
"use server";

import { fetchPaginatedData, fetchItemById, createItem } from "./server-fetch";
import {
  AccountTransfer,
  CreateTransferPayload,
  PaginatedResponse,
} from "../types/account-types";

const accountTransferEndpoint = "transactions/account-transfers/";

// ============================================
// Account Transfers
// ============================================

export async function getAccountTransfers(
  params?: URLSearchParams,
): Promise<PaginatedResponse<AccountTransfer>> {
  return fetchPaginatedData<AccountTransfer>(accountTransferEndpoint, params);
}

export async function getAccountTransfer(id: number): Promise<AccountTransfer> {
  return fetchItemById<AccountTransfer>(accountTransferEndpoint, id);
}

export async function createAccountTransfer(
  data: CreateTransferPayload,
): Promise<AccountTransfer> {
  return createItem(accountTransferEndpoint, data, "/Accounts/transfers");
}

// ============================================
// Available Accounts for Transfer
// ============================================

export async function getAvailableAccounts(
  paymentTypeName: string,
  context: string = "expense",
): Promise<any[]> {
  const params = new URLSearchParams({
    payment_type: paymentTypeName,
    context,
  });
  const response = await fetch(
    `transactions/available-accounts/?${params.toString()}`,
  );
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}
