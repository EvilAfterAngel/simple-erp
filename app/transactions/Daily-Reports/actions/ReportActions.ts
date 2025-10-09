'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/ReportTypes';

// --- Helper Functions (No Changes Needed) ---

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    let errorData;
    try {
        errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
    }
    console.error("API Error:", errorMessage, errorData);
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        await handleApiError(response);
    }
    return response;
}

const TRANSACTION_BASE_ENDPOINT = 'transactions/';

export const getFinancialSummary = async (
    branchId: number,
    startDate: string,
    endDate: string
): Promise<T.FinancialSummary> => {
    try {
        const url = `${TRANSACTION_BASE_ENDPOINT}financial-summary/${branchId}/${startDate}/${endDate}/`;
        const response = await apiFetch(url);
        const jsonData = await response.json();
        return T.financialSummarySchema.parse(jsonData);
    } catch (error) {
        console.error(`Error fetching financial summary for branch ${branchId}:`, error);
        throw new Error(`Failed to fetch financial summary: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getCentralCashLedger = async (
    centralCashAccountId: number
): Promise<T.LedgerEntry[]> => {
    try {
        const url = `${TRANSACTION_BASE_ENDPOINT}central-cash/${centralCashAccountId}/ledger/`;
        const response = await apiFetch(url);
        const jsonData = await response.json();
        // Use the updated summary schema
        return z.array(T.ledgerEntrySchema).parse(jsonData);
    } catch (error) {
        console.error(`Error fetching ledger for Central Cash account ${centralCashAccountId}:`, error);
        throw new Error(`Failed to fetch Central Cash ledger: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getCentralCashLedgerDetail = async (
    centralCashAccountId: number,
    transactionId: string // e.g., "transfer-7"
): Promise<T.LedgerDetail> => {
    try {
        const url = `${TRANSACTION_BASE_ENDPOINT}central-cash/${centralCashAccountId}/ledger/${transactionId}/`;
        const response = await apiFetch(url);
        const jsonData = await response.json();
        // Use the new detail union schema
        return T.ledgerDetailSchema.parse(jsonData);
    } catch (error) {
        console.error(`Error fetching ledger detail for transaction ${transactionId}:`, error);
        throw new Error(`Failed to fetch ledger detail: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getDailySalesReport = async (
    startDate: string,
    endDate: string
): Promise<T.DailySalesReport> => {
    try {
        const url = `${TRANSACTION_BASE_ENDPOINT}reports/daily-sales/${startDate}/${endDate}/`;
        const response = await apiFetch(url);
        const jsonData = await response.json();
        return T.dailySalesReportSchema.parse(jsonData);
    } catch (error) {
        console.error('Error fetching daily sales report:', error);
        throw new Error(`Failed to fetch daily sales report: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getCashInHandReport = async (
    reportDate: string
): Promise<T.CashInHandEntry[]> => {
    try {
        const url = `${TRANSACTION_BASE_ENDPOINT}reports/cash-in-hand/${reportDate}/`;
        const response = await apiFetch(url);
        const jsonData = await response.json();
        return z.array(T.cashInHandEntrySchema).parse(jsonData);
    } catch (error) {
        console.error('Error fetching cash in hand report:', error);
        throw new Error(`Failed to fetch cash in hand report: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};