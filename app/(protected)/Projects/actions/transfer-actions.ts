// Projects/actions/transfer-actions.ts
"use server";

import { fetchPaginatedData } from "./server-fetch";

export interface AccountTransfer {
  id: number;
  amount: string;
  date: string;
  notes: string;
  from_account_display: string;
  to_account_display: string;
  from_account_type: string;
  to_account_type: string;
  user: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ============================================
// Project Transfers
// ============================================

export async function getProjectTransfers(
  projectId: number,
  params?: URLSearchParams,
): Promise<PaginatedResponse<AccountTransfer>> {
  const searchParams = new URLSearchParams(params?.toString() || "");
  searchParams.append("project", projectId.toString());

  return fetchPaginatedData<AccountTransfer>(
    "transactions/account-transfers/",
    searchParams,
  );
}

export async function getRecentTransfers(
  limit: number = 5,
): Promise<AccountTransfer[]> {
  const params = new URLSearchParams({
    ordering: "-date",
    limit: limit.toString(),
  });
  const response = await fetchPaginatedData<AccountTransfer>(
    "transactions/account-transfers/",
    params,
  );
  return response.results || [];
}
