'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/ReportTypes';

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

// --- EXPORTED ACTIONS ---

export const getFinancialSummary = async (branchId: number, startDate: string, endDate: string) => {
    const res = await apiFetch(`transactions/financial-summary/${branchId}/${startDate}/${endDate}/`);
    return T.financialSummarySchema.parse(await res.json());
};

export const getDailySalesReport = async (startDate: string, endDate: string) => {
    const res = await apiFetch(`transactions/reports/daily-sales/${startDate}/${endDate}/`);
    return T.dailySalesReportSchema.parse(await res.json());
};

export const getCashInHandReport = async (reportDate: string) => {
    const res = await apiFetch(`transactions/reports/cash-in-hand/${reportDate}/`);
    return z.array(T.cashInHandEntrySchema).parse(await res.json());
};

export const getCentralCashLedger = async (accountId: number) => {
    const res = await apiFetch(`transactions/central-cash/${accountId}/ledger/`);
    return z.array(T.ledgerEntrySchema).parse(await res.json());
};

export const getCentralCashLedgerDetail = async (accountId: number, transactionId: string) => {
    const res = await apiFetch(`transactions/central-cash/${accountId}/ledger/${transactionId}/`);
    return T.ledgerDetailSchema.parse(await res.json());
};