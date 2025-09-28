// app/transactions/bank-accounts/actions/bankaccountActions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Bank, BankAccount , PaginatedResponse, MFSAccount, CashAccount, PettyCashAccount, PaymentType, CentralCash, Transaction } from '../types/bankaccountTypes';

// CORRECTED IMPORTS: We need all the schemas and payloads we're going to use
import { bankSchema,bankAccountSchema,bankAccountCreateSchema,bankAccountUpdateSchema,mfsAccountSchema,cashAccountSchema,pettyCashAccountSchema,paymentTypeSchema, centralCashSchema, centralCashUpdateSchema, bankAdjustmentSchema} from './schemas';
import type { BankPayload,BankAccountPayload,BankAccountCreatePayload,BankAccountUpdatePayload,MFSAccountPayload,CashAccountPayload,PettyCashAccountPayload,PaymentTypePayload, BankAdjustmentPayload, CentralCashPayload, CentralCashUpdatePayload} from './schemas';

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url.endsWith('/') ? '' : '/'}`;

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
    } catch (e) {}
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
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

// Bank
export const getBanks = async (): Promise<{ count: number; next: string | null; previous: string | null; results: BankPayload[] }> => {
  const response = await apiFetch('transactions/banks/');
  const data = await response.json();
  const ApiResponseSchema = z.object({
      count: z.number(),
      next: z.string().nullable(),
      previous: z.string().nullable(),
      results: z.array(bankSchema),
  });
  return ApiResponseSchema.parse(data);
};

export const getBank = async (id: number): Promise<Bank> => fetchItemById<Bank>('transactions/banks/', id);

export const createBank = async (data: { name: string }): Promise<Bank> => {
    const schema = z.object({ name: z.string().min(1) });
    return createItem<{ name: string }, Bank>('transactions/banks/', data, schema, '/transactions/banks');
};

export const updateBank = async (id: number, data: { name: string }): Promise<Bank> => {
    const schema = z.object({ name: z.string().min(1, "Bank name is required") });
    try {
        const validatedData = schema.parse(data);
        const response = await apiFetch(`transactions/banks/${id}/`, { 
            method: 'PATCH', 
            body: JSON.stringify(validatedData) ,
        });
        if (!response.ok) {
            try {
                const errorBody = await response.json();
                console.error("Error response body:", errorBody);
                throw new Error(`HTTP error! status: ${response.status}, details: ${JSON.stringify(errorBody)}`);
            } catch (jsonError) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        }
        return await response.json();
    } catch (error) {
        console.error("Error in updateBank:", error);
        throw error;
    } finally {
      revalidatePath('/transactions/banks');
    }
};

export const deleteBank = async (id: number): Promise<void> => deleteItem('transactions/banks/', id, '/transactions/banks');

// BankAccount
export const getBankAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<BankAccount>> => fetchPaginatedData<BankAccount>('transactions/bank-accounts/', p);
export const getBankAccountsForBank = async (bankId: number): Promise<BankAccount[]> => {
    const response = await apiFetch(`transactions/bank-accounts/?bank=${bankId}`);
    return response.json();
};
export const getAllBankAccounts = async (): Promise<BankAccountPayload[]> => {
    const response = await apiFetch('transactions/bank-accounts/');
    const data = await response.json();
    if (data && typeof data === 'object' && 'results' in data) {
        const PaginatedSchema = z.object({ results: z.array(bankAccountSchema) });
        return PaginatedSchema.parse(data).results;
    }
    const DirectArraySchema = z.array(bankAccountSchema);
    return DirectArraySchema.parse(data);
};
export const getBankAccount = async (id: number): Promise<BankAccountPayload> => fetchItemById<BankAccountPayload>('transactions/bank-accounts/', id);
export const createBankAccount = async (data: BankAccountCreatePayload): Promise<BankAccountPayload> => {
    return createItem<BankAccountCreatePayload, BankAccountPayload>(
        'transactions/bank-accounts/',
        data,
        bankAccountCreateSchema,
        '/transactions/bank-accounts'
    );
};
export const updateBankAccount = async (id: number, data: BankAccountUpdatePayload): Promise<BankAccountPayload> => {
    return updateItem<BankAccountUpdatePayload, BankAccountPayload>(
        'transactions/bank-accounts/',
        id,
        data,
        bankAccountUpdateSchema,
        '/transactions/bank-accounts'
    );
};
export const deleteBankAccount = async (id: number): Promise<void> => deleteItem('transactions/bank-accounts/', id, '/transactions/bank-accounts');

// MFSAccount
export const getMFSAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<MFSAccount>> => fetchPaginatedData<MFSAccount>('transactions/mfs-accounts/', p);
export const getAllMFSAccounts = async (p?: URLSearchParams): Promise<MFSAccount[]> => fetchAllData<MFSAccount>('transactions/mfs-accounts/', p);
export const getMFSAccount = async (id: number): Promise<MFSAccount> => fetchItemById<MFSAccount>('transactions/mfs-accounts/', id);
export const createMFSAccount = async (data: MFSAccountPayload): Promise<MFSAccount> => createItem<MFSAccountPayload, MFSAccount>('transactions/mfs-accounts/', data, mfsAccountSchema, '/transactions/mfs-accounts');
export const updateMFSAccount = async (id: number, data: Partial<MFSAccount>): Promise<MFSAccount> => {
  try {
    const schema = z.object({
      provider_name: z.string().min(1).optional(),
      account_number: z.string().min(1).optional(),
      balance: z.number().optional(),
    });
    const validatedData = schema.partial().parse(data);
    const response = await apiFetch(`transactions/mfs-accounts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorBody = await response.json();
        errorMessage += `, details: ${JSON.stringify(errorBody)}`;
      } catch (jsonError) {
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating MFS Account:", error);
    throw error;
  }
};
export const deleteMFSAccount = async (id: number): Promise<void> => deleteItem('transactions/mfs-accounts/', id, '/transactions/mfs-accounts');

// CashAccount
export const getCashAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<CashAccount>> => fetchPaginatedData<CashAccount>('transactions/cash-accounts/', p);

export const getAllCashAccounts = async (): Promise<{ count: number; next: string | null; previous: string | null; results: CashAccountPayload[] }> => {
  try {
    const response = await apiFetch('transactions/cash-accounts/');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    const schema = z.object({
      count: z.number(),
      next: z.string().nullable(),
      previous: z.string().nullable(),
      results: z.array(cashAccountSchema),
    });
    const validatedData = schema.parse(data);

    return validatedData;

  } catch (error) {
    console.error("Error fetching cash accounts:", error);
    throw error;
  }
};

export const getCashAccount = async (id: number): Promise<CashAccount> => fetchItemById<CashAccount>('transactions/cash-accounts/', id);


// PettyCashAccount
export const getPettyCashAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<PettyCashAccount>> => fetchPaginatedData<PettyCashAccount>('transactions/petty-cash-accounts/', p);
export const getAllPettyCashAccounts = async (p?: URLSearchParams): Promise<PettyCashAccount[]> => fetchAllData<PettyCashAccount>('transactions/petty-cash-accounts/', p);
export const getPettyCashAccount = async (id: number): Promise<PettyCashAccount> => fetchItemById<PettyCashAccount>('transactions/petty-cash-accounts/', id);


// PaymentType
export const getPaymentTypes = async (p?: URLSearchParams): Promise<PaginatedResponse<PaymentType>> => fetchPaginatedData<PaymentType>('transactions/payment-types/', p);
export const getAllPaymentTypes = async (p?: URLSearchParams): Promise<PaymentType[]> => fetchAllData<PaymentType>('transactions/payment-types/', p);
export const getPaymentType = async (id: number): Promise<PaymentType> => fetchItemById<PaymentType>('transactions/payment-types/', id);
export const createPaymentType = async (data: PaymentTypePayload): Promise<PaymentType> => createItem<PaymentTypePayload, PaymentType>('transactions/payment-types/', data, paymentTypeSchema, '/transactions/payment-types')
export const updatePaymentType = async (id: number, data: Partial<PaymentType>): Promise<PaymentType> => {
  try {
    const schema = z.object({
      name: z.string().min(1).optional(),
    });
    const validatedData = schema.partial().parse(data);
    const response = await apiFetch(`transactions/payment-types/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorBody = await response.json();
        errorMessage += `, details: ${JSON.stringify(errorBody)}`;
      } catch (jsonError) {
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating Payment Type:", error);
    throw error;
  }
};
export const deletePaymentType = async (id: number): Promise<void> => deleteItem('transactions/payment-types/', id, '/transactions/payment-types');

// CentralCash
export const getCentralCashes = async (p?: URLSearchParams): Promise<PaginatedResponse<CentralCash>> => fetchPaginatedData<CentralCash>('transactions/central-cash/', p);
export const getAllCentralCashes = async (p?: URLSearchParams): Promise<CentralCash[]> => fetchAllData<CentralCash>('transactions/central-cash/', p);
export const getCentralCash = async (id: number): Promise<CentralCash> => fetchItemById<CentralCash>('transactions/central-cash/', id);;

export const createCentralCash = async (data: CentralCashPayload): Promise<CentralCash> => {
  return createItem<CentralCashPayload, CentralCash>(
    'transactions/central-cash/',
    data,
    centralCashSchema,
    '/transactions/central-cash'
  );
};

export const updateCentralCash = async (id: number, data: CentralCashUpdatePayload): Promise<CentralCash> => {
  return updateItem<CentralCashUpdatePayload, CentralCash>(
    'transactions/central-cash/',
    id,
    data,
    centralCashUpdateSchema,
    '/transactions/central-cash'
  );
};

export const deleteCentralCash = async (id: number): Promise<void> => {
  return deleteItem(
    'transactions/central-cash/',
    id,
    '/transactions/central-cash'
  );
};

export const createBankAdjustment = async (data: BankAdjustmentPayload): Promise<Transaction> => {
    try {
        // Validate the input data against our Zod schema
        const validatedData = bankAdjustmentSchema.parse(data);

        // Use the generic apiFetch helper to make the POST request
        const response = await apiFetch('transactions/bank-adjustments/', {
            method: 'POST',
            body: JSON.stringify(validatedData),
        });

        // After a successful adjustment, the balance of an account has changed.
        // We must revalidate the paths for both bank accounts and MFS accounts
        // to ensure the UI updates with the new balance.
        revalidatePath('/transactions/bank-accounts');
        revalidatePath('/transactions/mfs-accounts');

        return response.json();
    } catch (error) {
        console.error("Error creating bank adjustment:", error);
        // The error will be re-thrown by handleApiError, but we log it here for server-side visibility.
        // If it's a Zod validation error, it will be thrown from the .parse() line.
        throw error;
    }
};
