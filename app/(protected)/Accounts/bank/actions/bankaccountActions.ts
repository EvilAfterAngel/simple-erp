'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { 
    Bank, BankAccount, PaginatedResponse, MFSAccount, CashAccount, 
    PettyCashAccount, PaymentType, CentralCash, Transaction 
} from '../types/bankaccountTypes';
import { 
    bankAccountCreateSchema, bankAccountUpdateSchema, 
    mfsAccountSchema, paymentTypeSchema, centralCashSchema, 
    centralCashUpdateSchema, bankAdjustmentSchema 
} from './schemas';
import type { 
    BankAccountPayload, BankAccountCreatePayload, BankAccountUpdatePayload, 
    MFSAccountPayload, PaymentTypePayload, 
    BankAdjustmentPayload, CentralCashPayload, CentralCashUpdatePayload 
} from './schemas';

/**
 * CORE UTILS
 */
const formatUrl = (endpoint: string) => {
    const clean = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    return `${API_BASE_URL}${clean}${clean.endsWith('/') ? '' : '/'}`;
};

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `Error: ${response.status}`;
    try {
        const errorData = await response.json();
        if (typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
                .join(' | ');
        } else {
            errorMessage = errorData?.detail || response.statusText;
        }
    } catch {
        errorMessage = response.statusText;
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Session expired. Please log in again.");

    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(formatUrl(endpoint), {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) await handleApiError(response);
    return response;
}

/**
 * GENERIC CRUD HELPERS (INTERNAL)
 */
async function fetchPaginated<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const url = params ? `${endpoint}?${params.toString()}` : endpoint;
    const res = await apiFetch(url);
    return await res.json();
}

async function fetchAll<T>(endpoint: string): Promise<T[]> {
    const res = await apiFetch(endpoint);
    const data = await res.json();
    return data.results || data;
}

async function createItem<P, R>(endpoint: string, data: P, schema: z.ZodType<P>, path: string): Promise<R> {
    const validated = schema.parse(data);
    const res = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validated) });
    revalidatePath(path);
    return await res.json();
}

async function updateItem<P, R>(endpoint: string, id: number, data: P, schema: z.ZodType<P>, path: string): Promise<R> {
    const validated = schema.parse(data);
    const res = await apiFetch(`${endpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validated) });
    revalidatePath(path);
    return await res.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    await apiFetch(`${endpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

/**
 * EXPORTED ACTIONS
 */
const ENDPOINTS = {
    BANKS: 'transactions/banks/',
    BANK_ACCOUNTS: 'transactions/bank-accounts/',
    MFS: 'transactions/mfs-accounts/',
    CASH: 'transactions/cash-accounts/',
    PETTY_CASH: 'transactions/petty-cash-accounts/',
    PAYMENT_TYPES: 'transactions/payment-types/',
    CENTRAL_CASH: 'transactions/central-cash/',
    ADJUSTMENT: 'transactions/bank-adjustments/'
};

// --- Banks ---
export const getBanks = async (p?: URLSearchParams) => await fetchPaginated<Bank>(ENDPOINTS.BANKS, p);
export const getAllBanks = async () => await fetchAll<Bank>(ENDPOINTS.BANKS);
export const createBank = async (data: { name: string }) => 
    await createItem(ENDPOINTS.BANKS, data, z.object({ name: z.string().min(1) }), '/transactions/banks');
export const updateBank = async (id: number, data: { name: string }) => 
    await updateItem(ENDPOINTS.BANKS, id, data, z.object({ name: z.string().min(1) }), '/transactions/banks');
export const deleteBank = async (id: number) => await deleteItem(ENDPOINTS.BANKS, id, '/transactions/banks');

// --- Bank Accounts ---
export const getBankAccounts = async (p?: URLSearchParams) => await fetchPaginated<BankAccount>(ENDPOINTS.BANK_ACCOUNTS, p);
export const createBankAccount = async (data: BankAccountCreatePayload) => 
    await createItem(ENDPOINTS.BANK_ACCOUNTS, data, bankAccountCreateSchema, '/transactions/bank-accounts');
export const updateBankAccount = async (id: number, data: BankAccountUpdatePayload) => 
    await updateItem(ENDPOINTS.BANK_ACCOUNTS, id, data, bankAccountUpdateSchema, '/transactions/bank-accounts');
export const deleteBankAccount = async (id: number) => await deleteItem(ENDPOINTS.BANK_ACCOUNTS, id, '/transactions/bank-accounts');

// --- MFS Accounts ---
export const getMFSAccounts = async (p?: URLSearchParams) => await fetchPaginated<MFSAccount>(ENDPOINTS.MFS, p);
export const createMFSAccount = async (data: MFSAccountPayload) => 
    await createItem(ENDPOINTS.MFS, data, mfsAccountSchema, '/transactions/mfs-accounts');
export const updateMFSAccount = async (id: number, data: Partial<MFSAccountPayload>) => 
    await updateItem(ENDPOINTS.MFS, id, data, mfsAccountSchema.partial(), '/transactions/mfs-accounts');
export const deleteMFSAccount = async (id: number) => await deleteItem(ENDPOINTS.MFS, id, '/transactions/mfs-accounts');

// --- Cash & Petty Cash ---
export const getCashAccounts = async (p?: URLSearchParams) => await fetchPaginated<CashAccount>(ENDPOINTS.CASH, p);
export const getPettyCashAccounts = async (p?: URLSearchParams) => await fetchPaginated<PettyCashAccount>(ENDPOINTS.PETTY_CASH, p);

// --- Payment Types ---
export const getPaymentTypes = async (p?: URLSearchParams) => await fetchPaginated<PaymentType>(ENDPOINTS.PAYMENT_TYPES, p);
export const getAllPaymentTypes = async () => await fetchAll<PaymentType>(ENDPOINTS.PAYMENT_TYPES);
export const createPaymentType = async (data: PaymentTypePayload) => 
    await createItem(ENDPOINTS.PAYMENT_TYPES, data, paymentTypeSchema, '/transactions/payment-types');
export const updatePaymentType = async (id: number, data: Partial<PaymentTypePayload>) => 
    await updateItem(ENDPOINTS.PAYMENT_TYPES, id, data, paymentTypeSchema.partial(), '/transactions/payment-types');
export const deletePaymentType = async (id: number) => await deleteItem(ENDPOINTS.PAYMENT_TYPES, id, '/transactions/payment-types');

// --- Central Cash ---
export const getCentralCashes = async (p?: URLSearchParams) => await fetchPaginated<CentralCash>(ENDPOINTS.CENTRAL_CASH, p);
export const createCentralCash = async (data: CentralCashPayload) => 
    await createItem(ENDPOINTS.CENTRAL_CASH, data, centralCashSchema, '/transactions/central-cash');
export const updateCentralCash = async (id: number, data: CentralCashUpdatePayload) => 
    await updateItem(ENDPOINTS.CENTRAL_CASH, id, data, centralCashUpdateSchema, '/transactions/central-cash');
export const deleteCentralCash = async (id: number) => await deleteItem(ENDPOINTS.CENTRAL_CASH, id, '/transactions/central-cash');

// --- Adjustments ---
export const createBankAdjustment = async (data: BankAdjustmentPayload): Promise<Transaction> => {
    const validated = bankAdjustmentSchema.parse(data);
    const res = await apiFetch(ENDPOINTS.ADJUSTMENT, { method: 'POST', body: JSON.stringify(validated) });
    revalidatePath('/transactions/bank-accounts');
    return await res.json();
};