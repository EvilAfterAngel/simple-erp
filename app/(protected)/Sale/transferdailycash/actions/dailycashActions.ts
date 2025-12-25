// app\(protected)\Sale\transferdailycash\actions\dailycashActions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';


// Import all schemas and payloads from the new file
import * as S from './schemas';
import { AccountTransfer } from '@/app/(protected)/Accounts/account-transfers/types/AllAccounts.types';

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

  if (!(options.body instanceof FormData) && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) await handleApiError(response);
  return response;
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}


const accountTransferEndpoint = 'transactions/account-transfers/';


export async function createCashToCentralTransfer(data: S.CreateCashToCentralTransferPayload) {
  try {
    return await createItem<S.CreateCashToCentralTransferPayload, AccountTransfer>(
      accountTransferEndpoint, 
      data, 
      S.createCashToCentralTransferSchema, 
      '/transactions/account-transfers'
    );
  } catch (error) {
    console.error('Cash to Central transfer creation failed:', error);
    throw error;
  }
}

const cashAccountEndpoint = 'transactions/cash-accounts/';

export async function getCashAccounts(params: { branch?: string } = {}): Promise<any[]> {
  const response = await apiFetch(`${cashAccountEndpoint}?${new URLSearchParams(params).toString()}`);
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

export async function getCentralCashes(): Promise<any[]> {
  const response = await apiFetch('transactions/central-cash/');
  const data = await response.json();
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}