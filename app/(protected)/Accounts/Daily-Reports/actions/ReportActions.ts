'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/ReportTypes';

const formatUrl = (endpoint: string) => {
    // 1. Remove leading slash if exists
    const clean = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    
    // 2. Separate the path from the query string (if any)
    const [path, query] = clean.split('?');
    
    // 3. Ensure the path part ends with a slash (required by Django)
    const pathWithSlash = path.endsWith('/') ? path : `${path}/`;
    
    // 4. Reconstruct: Base + Path/ + ?query
    return `${API_BASE_URL}${pathWithSlash}${query ? `?${query}` : ''}`;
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

export const getCentralCashLedger = async (
    accountId: number, 
    page: number = 1, 
    filters?: { start_date?: string, end_date?: string, print?: boolean }
) => {
    let url = `transactions/central-cash/${accountId}/ledger/?page=${page}`;
    
    if (filters?.start_date) url += `&start_date=${filters.start_date}`;
    if (filters?.end_date) url += `&end_date=${filters.end_date}`;
    if (filters?.print) url += `&print=true`;

    const res = await apiFetch(url);
    const data = await res.json();

    const paginatedLedgerSchema = z.object({
        count: z.number().optional(), // optional because print mode might not have it
        next: z.string().nullable().optional(),
        previous: z.string().nullable().optional(),
        results: z.array(T.ledgerEntrySchema)
    });

    return paginatedLedgerSchema.parse(data);
};

export const getCentralCashLedgerDetail = async (accountId: number, transactionId: string) => {
    const res = await apiFetch(`transactions/central-cash/${accountId}/ledger/${transactionId}/`);
    return T.ledgerDetailSchema.parse(await res.json());
};