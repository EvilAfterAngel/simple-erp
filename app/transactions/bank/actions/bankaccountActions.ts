// app/transactions/bank-accounts/actions/bankaccountActions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Bank, BankAccount , PaginatedResponse, MFSAccount, CashAccount, PettyCashAccount, PaymentType, CentralCash } from '../types/bankaccountTypes';

// CORRECTED IMPORTS: We need all the schemas and payloads we're going to use
import { bankSchema,bankAccountSchema,bankAccountCreateSchema,bankAccountUpdateSchema,mfsAccountSchema,cashAccountSchema,pettyCashAccountSchema,paymentTypeSchema} from './schemas';
import type { BankPayload,BankAccountPayload,BankAccountCreatePayload,BankAccountUpdatePayload,MFSAccountPayload,CashAccountPayload,PettyCashAccountPayload,PaymentTypePayload} from './schemas';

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
    } catch (e) { /* Fallback if the error response is not JSON */ }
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
    // Use the helper to guarantee the base endpoint has a slash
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
    // Use the helper here as well
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    // And here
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
    const schema = z.object({ 
        name: z.string().min(1, "Bank name is required") 
    });
    
    try {
        const validatedData = schema.parse(data);
        const response = await apiFetch(`transactions/banks/${id}/`, { 
            method: 'PATCH', 
            body: JSON.stringify(validatedData) ,
        });
        
        if (!response.ok) {
            // Log the error response body
            try {
                const errorBody = await response.json();
                console.error("Error response body:", errorBody);
                throw new Error(`HTTP error! status: ${response.status}, details: ${JSON.stringify(errorBody)}`);
            } catch (jsonError) {
                // If JSON parsing fails, fall back to the original error message
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        }
        
        return await response.json();
    } catch (error) {
        console.error("Error in updateBank:", error);
        throw error;
    } finally {
      revalidatePath('/transactions/banks'); // Moved revalidatePath here
    }
};

export const deleteBank = async (id: number): Promise<void> => deleteItem('transactions/banks/', id, '/transactions/banks');

// BankAccount
export const getBankAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<BankAccount>> => fetchPaginatedData<BankAccount>('transactions/bankaccounts/', p);
export const getBankAccountsForBank = async (bankId: number): Promise<BankAccount[]> => {
    const response = await apiFetch(`transactions/bankaccounts/?bank=${bankId}`);
    return response.json();
};
export const getAllBankAccounts = async (): Promise<BankAccountPayload[]> => {
    const response = await apiFetch('transactions/bankaccounts/');
    const data = await response.json();
    if (data && typeof data === 'object' && 'results' in data) {
        const PaginatedSchema = z.object({ results: z.array(bankAccountSchema) });
        return PaginatedSchema.parse(data).results;
    }
    const DirectArraySchema = z.array(bankAccountSchema);
    return DirectArraySchema.parse(data);
};
export const getBankAccount = async (id: number): Promise<BankAccountPayload> => fetchItemById<BankAccountPayload>('transactions/bankaccounts/', id);
export const createBankAccount = async (data: BankAccountCreatePayload): Promise<BankAccountPayload> => {
    return createItem<BankAccountCreatePayload, BankAccountPayload>(
        'transactions/bankaccounts/',
        data,
        bankAccountCreateSchema,
        '/transactions/bankaccounts'
    );
};
export const updateBankAccount = async (id: number, data: BankAccountUpdatePayload): Promise<BankAccountPayload> => {
    return updateItem<BankAccountUpdatePayload, BankAccountPayload>(
        'transactions/bankaccounts/',
        id,
        data,
        bankAccountUpdateSchema,
        '/transactions/bankaccounts'
    );
};
export const deleteBankAccount = async (id: number): Promise<void> => deleteItem('transactions/bankaccounts/', id, '/transactions/bankaccounts');

// MFSAccount
export const getMFSAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<MFSAccount>> => fetchPaginatedData<MFSAccount>('transactions/mfsaccounts/', p);
export const getAllMFSAccounts = async (p?: URLSearchParams): Promise<MFSAccount[]> => fetchAllData<MFSAccount>('transactions/mfsaccounts/', p);
export const getMFSAccount = async (id: number): Promise<MFSAccount> => fetchItemById<MFSAccount>('transactions/mfsaccounts/', id);
export const createMFSAccount = async (data: MFSAccountPayload): Promise<MFSAccount> => createItem<MFSAccountPayload, MFSAccount>('transactions/mfsaccounts/', data, mfsAccountSchema, '/transactions/mfsaccounts');
export const updateMFSAccount = async (id: number, data: Partial<MFSAccount>): Promise<MFSAccount> => {
  try {
    const schema = z.object({
      provider_name: z.string().min(1).optional(),
      account_number: z.string().min(1).optional(),
      balance: z.number().optional(),
    });
    const validatedData = schema.partial().parse(data);
    const response = await apiFetch(`transactions/mfsaccounts/${id}/`, {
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
export const deleteMFSAccount = async (id: number): Promise<void> => deleteItem('transactions/mfsaccounts/', id, '/transactions/mfsaccounts');

// CashAccount
export const getCashAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<CashAccount>> => fetchPaginatedData<CashAccount>('transactions/cashaccounts/', p);

export const getAllCashAccounts = async (): Promise<{ count: number; next: string | null; previous: string | null; results: CashAccountPayload[] }> => {
  try {
    const response = await apiFetch('transactions/cashaccounts/');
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

export const getCashAccount = async (id: number): Promise<CashAccount> => fetchItemById<CashAccount>('transactions/cashaccounts/', id);


// PettyCashAccount
export const getPettyCashAccounts = async (p?: URLSearchParams): Promise<PaginatedResponse<PettyCashAccount>> => fetchPaginatedData<PettyCashAccount>('transactions/pettycashaccounts/', p);
export const getAllPettyCashAccounts = async (p?: URLSearchParams): Promise<PettyCashAccount[]> => fetchAllData<PettyCashAccount>('transactions/pettycashaccounts/', p);
export const getPettyCashAccount = async (id: number): Promise<PettyCashAccount> => fetchItemById<PettyCashAccount>('transactions/pettycashaccounts/', id);


// PaymentType
export const getPaymentTypes = async (p?: URLSearchParams): Promise<PaginatedResponse<PaymentType>> => fetchPaginatedData<PaymentType>('transactions/paymenttypes/', p);
export const getAllPaymentTypes = async (p?: URLSearchParams): Promise<PaymentType[]> => fetchAllData<PaymentType>('transactions/paymenttypes/', p);
export const getPaymentType = async (id: number): Promise<PaymentType> => fetchItemById<PaymentType>('transactions/paymenttypes/', id);
export const createPaymentType = async (data: PaymentTypePayload): Promise<PaymentType> => createItem<PaymentTypePayload, PaymentType>('transactions/paymenttypes/', data, paymentTypeSchema, '/transactions/paymenttypes')
export const updatePaymentType = async (id: number, data: Partial<PaymentType>): Promise<PaymentType> => {
  try {
    const schema = z.object({
      name: z.string().min(1).optional(),
    });
    const validatedData = schema.partial().parse(data);
    const response = await apiFetch(`transactions/paymenttypes/${id}/`, {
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
export const deletePaymentType = async (id: number): Promise<void> => deleteItem('transactions/paymenttypes/', id, '/transactions/paymenttypes');

// CentralCash
export const getCentralCashes = async (p?: URLSearchParams): Promise<PaginatedResponse<CentralCash>> => fetchPaginatedData<CentralCash>('transactions/centralcash/', p);
export const getAllCentralCashes = async (p?: URLSearchParams): Promise<CentralCash[]> => fetchAllData<CentralCash>('transactions/centralcash/', p);
export const getCentralCash = async (id: number): Promise<CentralCash> => fetchItemById<CentralCash>('transactions/centralcash/', id);;