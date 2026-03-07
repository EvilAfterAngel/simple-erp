// app/transactions/account-transfers/actions/AllAccounts.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/AllAccounts.types';

// Import all schemas and payloads from the new file
import * as S from './schemas';
import { getProjects } from '@/app/(protected)/project-management/actions/projectactions';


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
    /* Fallback if the error response is not JSON */
  }
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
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
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchListData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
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

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

// --- REFACTORED ENDPOINT CONSTANTS ---
// One constant per resource, matching the Django router.
const availableAccountsEndpoint = 'transactions/available-accounts/';
const expensesEndpoint = 'transactions/expenses/';
const incomesEndpoint = 'transactions/incomes/';
const transactionEndpoint = 'transactions/transactions/';
const centralCashEndpoint = 'transactions/central-cash/';
const centralCashDepositEndpoint = 'transactions/central-cash-deposits/';
const centralCashWithdrawalEndpoint = 'transactions/central-cash-withdrawals/';
const bankEndpoint = 'transactions/banks/';
const bankAccountEndpoint = 'transactions/bank-accounts/';
const mfsAccountEndpoint = 'transactions/mfs-accounts/';
const cashAccountEndpoint = 'transactions/cash-accounts/';
const pettyCashAccountEndpoint = 'transactions/petty-cash-accounts/';
const paymentTypeEndpoint = 'transactions/payment-types/';
const accountAuditEndpoint = 'transactions/account-audits/';
const accountTransferEndpoint = 'transactions/account-transfers/';


export async function getAvailableAccounts(paymentTypeName: string, context: T.TAccountContext = 'expense'): Promise<T.AvailableAccount[]> {
  const params = new URLSearchParams({ payment_type: paymentTypeName, context });
  return fetchListData<T.AvailableAccount>(availableAccountsEndpoint, params);
}

export async function createExpense(data: S.CreateExpensePayload) {
  return createItem<S.CreateExpensePayload, T.Transaction>(expensesEndpoint, data, S.createExpenseSchema, '/transactions');
}
export async function createIncome(data: S.CreateIncomePayload) {
  return createItem<S.CreateIncomePayload, T.Transaction>(incomesEndpoint, data, S.createIncomeSchema, '/transactions');
}

export async function getTransactions(params?: URLSearchParams) {
  return fetchPaginatedData<T.Transaction>(transactionEndpoint, params);
}
export async function getTransaction(id: number) {
  return fetchItemById<T.Transaction>(transactionEndpoint, id);
}
export async function createTransaction(data: S.CreateTransactionPayload) {
  return createItem<S.CreateTransactionPayload, T.Transaction>(transactionEndpoint, data, S.createTransactionSchema, '/transactions');
}
export async function updateTransaction(id: number, data: S.UpdateTransactionPayload) {
  return updateItem<S.UpdateTransactionPayload, T.Transaction>(transactionEndpoint, id, data, S.updateTransactionSchema, '/transactions');
}
export async function deleteTransaction(id: number) {
  return deleteItem(transactionEndpoint, id, '/transactions');
}

export async function getCentralCashes(): Promise<T.CentralCash[]> {
  return fetchListData<T.CentralCash>(centralCashEndpoint);
}
export async function getCentralCash(id: number) {
  return fetchItemById<T.CentralCash>(centralCashEndpoint, id);
}
export async function createCentralCashDeposit(data: S.CreateCentralCashDepositPayload) {
  return createItem<S.CreateCentralCashDepositPayload, T.CentralCashDeposit>(centralCashDepositEndpoint, data, S.createCentralCashDepositSchema, '/transactions/central-cash');
}
export async function createCentralCashWithdrawal(data: S.CreateCentralCashWithdrawalPayload) {
  return createItem<S.CreateCentralCashWithdrawalPayload, T.CentralCashWithdrawal>(centralCashWithdrawalEndpoint, data, S.createCentralCashWithdrawalSchema, '/transactions/central-cash');
}

export async function getBanks(params?: URLSearchParams) {
  return fetchPaginatedData<T.Bank>(bankEndpoint, params);
}
export async function getBank(id: number) {
  return fetchItemById<T.Bank>(bankEndpoint, id);
}
export async function getBankAccounts(): Promise<T.BankAccount[]> {
  return fetchListData<T.BankAccount>(bankAccountEndpoint);
}
export async function getBankAccount(id: number) {
  return fetchItemById<T.BankAccount>(bankAccountEndpoint, id);
}
export async function createBankAccount(data: S.CreateBankAccountPayload) {
  return createItem<S.CreateBankAccountPayload, T.BankAccount>(bankAccountEndpoint, data, S.createBankAccountSchema, '/transactions/bank-accounts');
}

export async function getMFSAccounts(): Promise<T.MFSAccount[]> {
  return fetchListData<T.MFSAccount>(mfsAccountEndpoint);
}
export async function getMFSAccount(id: number) {
  return fetchItemById<T.MFSAccount>(mfsAccountEndpoint, id);
}
export async function createMFSAccount(data: S.CreateMFSAccountPayload) {
  return createItem<S.CreateMFSAccountPayload, T.MFSAccount>(mfsAccountEndpoint, data, S.createMFSAccountSchema, '/transactions/mfs-accounts');
}

export async function getCashAccounts(params: { branch?: string } = {}): Promise<T.CashAccount[]> {
  return fetchListData<T.CashAccount>(cashAccountEndpoint, new URLSearchParams(params));
}
export async function getCashAccount(id: number) {
  return fetchItemById<T.CashAccount>(cashAccountEndpoint, id);
}
export async function createCashAccount(data: S.CreateCashAccountPayload) {
     return createItem<S.CreateCashAccountPayload, T.CashAccount>(cashAccountEndpoint, data, S.createCashAccountSchema, '/transactions/cash-accounts');
}
export async function getPettyCashAccounts(params: { branch?: string } = {}): Promise<T.PettyCashAccount[]> {
  return fetchListData<T.PettyCashAccount>(pettyCashAccountEndpoint, new URLSearchParams(params));
}
export async function getPettyCashAccount(id: number) {
  return fetchItemById<T.PettyCashAccount>(pettyCashAccountEndpoint, id);
}
export async function createPettyCashAccount(data: S.CreatePettyCashAccountPayload) {
       return createItem<S.CreatePettyCashAccountPayload, T.PettyCashAccount>(pettyCashAccountEndpoint, data, S.createPettyCashAccountSchema, '/transactions/petty-cash-accounts');
}

export async function getPaymentTypes(): Promise<T.PaymentType[]> {
  return fetchListData<T.PaymentType>(paymentTypeEndpoint);
}
export async function getPaymentType(id: number) {
  return fetchItemById<T.PaymentType>(paymentTypeEndpoint, id);
}

export async function getAccountAudits(params?: URLSearchParams) {
  return fetchPaginatedData<T.AccountAudit>(accountAuditEndpoint, params);
}
export async function getAccountAudit(id: number) {
  return fetchItemById<T.AccountAudit>(accountAuditEndpoint, id);
}
/**
 * Fetches the paginated history of account transfers.
 * @param params - Supports ?page=X, ?branch=ID, ?start_date=YYYY-MM-DD, etc.
 */
export async function getAccountTransfers(params?: URLSearchParams): Promise<T.PaginatedResponse<T.AccountTransfer>> {
  return fetchPaginatedData<T.AccountTransfer>(accountTransferEndpoint, params);
}
export async function getAccountTransfer(id: number) {
  return fetchItemById<T.AccountTransfer>(accountTransferEndpoint, id);
}
export async function createAccountTransfer(data: S.CreateAccountTransferPayload) {
  try {
    return await createItem<S.CreateAccountTransferPayload, T.AccountTransfer>(
      accountTransferEndpoint, 
      data, 
      S.createAccountTransferSchema, 
      '/transactions/account-transfers'
    );
  } catch (error) {
    console.error('Account transfer creation failed:', error);
    throw error;
  }
}

export async function getProjectAccounts(): Promise<T.AvailableAccount[]> {
  try {
    // Pass an empty URLSearchParams to getProjects
    const params = new URLSearchParams();
    const projectsData = await getProjects(params);
    
    // projectsData has { results: Project[], count: number } structure
    const projects = projectsData.results;
    
    // Filter projects that have an account (i.e., they are approved)
    const filteredProjects = projects.filter((p: any) => p.account);
    
    // Map to AvailableAccount format
    return filteredProjects.map((p: any) => ({
      id: p.account.id,
      balance: p.account.balance,
      account_type: 'Project Fund',
      account_name: p.account.name,
    }));
  } catch (error) {
    console.error('Error fetching project accounts:', error);
    return []; // Return empty array on error
  }
}