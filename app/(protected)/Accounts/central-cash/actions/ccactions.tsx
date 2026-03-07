'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/cctypes';

/**
 * STANDARDIZED API HELPERS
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
    if (!accessToken) throw new Error("Authentication failed.");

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
 * EXPORTED ACTIONS
 */

const ENDPOINTS = {
    CENTRAL_CASH: 'transactions/central-cash/',
    DEPOSITS: 'transactions/central-cash-deposits/',
    WITHDRAWALS: 'transactions/central-cash-withdrawals/',
};

// Accounts
export const getCentralCashes = async (p?: URLSearchParams) => {
    const res = await apiFetch(`${ENDPOINTS.CENTRAL_CASH}?${p?.toString() || ''}`);
    return await res.json();
};

export const getCentralCash = async (id: number) => {
    const res = await apiFetch(`${ENDPOINTS.CENTRAL_CASH}${id}/`);
    return await res.json();
};

export const getAllCentralCashes = async () => {
    const res = await apiFetch(`${ENDPOINTS.CENTRAL_CASH}?page_size=100`);
    const data = await res.json();
    return data.results;
};

// Deposits
export const getCentralCashDeposits = async (p?: URLSearchParams) => {
    const res = await apiFetch(`${ENDPOINTS.DEPOSITS}?${p?.toString() || ''}`);
    return await res.json();
};

export const createCentralCashDeposit = async (data: any) => {
    const res = await apiFetch(ENDPOINTS.DEPOSITS, {
        method: 'POST',
        body: JSON.stringify(data)
    });
    revalidatePath('/Accounts/central-cash');
    return await res.json();
};

// Withdrawals
export const getCentralCashWithdrawals = async (p?: URLSearchParams) => {
    const res = await apiFetch(`${ENDPOINTS.WITHDRAWALS}?${p?.toString() || ''}`);
    return await res.json();
};

export const createCentralCashWithdrawal = async (data: any) => {
    const res = await apiFetch(ENDPOINTS.WITHDRAWALS, {
        method: 'POST',
        body: JSON.stringify(data)
    });
    revalidatePath('/Accounts/central-cash');
    return await res.json();
};

// Ledger (Logic remains the same, just calling async helpers)
export const getCentralCashLedger = async (accountId: number) => {
  const params = new URLSearchParams({ central_cash: String(accountId) });
  const [dep, wit] = await Promise.all([
    getCentralCashDeposits(params),
    getCentralCashWithdrawals(params)
  ]);

  const all = [
    ...dep.results.map((d: any) => ({ ...d, type: 'deposit' })),
    ...wit.results.map((w: any) => ({ ...w, type: 'withdrawal' }))
  ];
  return all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};