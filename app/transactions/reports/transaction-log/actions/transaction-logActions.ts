'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { PaginatedTransactions, paginatedTransactionsSchema, PaymentType, paymentTypeApiSchema, Transaction, transactionSchema } from '../types/transaction-logTypes';

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");
    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    headers.set('Content-Type', 'application/json');
    const url = `${API_BASE_URL}${urlOrEndpoint}`;
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`API Error: ${response.status} ${err}`);
    }
    return response;
}

export const getTransactions = async (queryParams: { [key: string]: string | number }): Promise<PaginatedTransactions> => {
    const params = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });

    const response = await apiFetch(`transactions/transactions/?${params.toString()}`);
    const jsonData = await response.json();
    const parsedData = paginatedTransactionsSchema.parse(jsonData);
    return parsedData;
};

export const getTransactionById = async (id: string): Promise<Transaction> => {
    try {
        const response = await apiFetch(`transactions/transactions/${id}/`);
        const jsonData = await response.json();
        
        // You'll need to define and import a transactionSchema for validation
        const parsedData = transactionSchema.parse(jsonData);
        return parsedData;
    } catch (error) {
        console.error(`Error fetching transaction ${id}:`, error);
        throw new Error(`Failed to fetch transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getAllPaymentTypes = async (): Promise<PaymentType[]> => {
    try {
        const response = await apiFetch(`transactions/payment-types/`);
        const jsonData = await response.json();
        
        // Handle different possible response formats
        if (Array.isArray(jsonData)) {
            // If it's directly an array, parse each item
            return jsonData.map(item => paymentTypeApiSchema.parse(item));
        } else if (jsonData.results && Array.isArray(jsonData.results)) {
            // If it's a paginated response with results array
            return jsonData.results.map((item: any) => paymentTypeApiSchema.parse(item));
        } else {
            console.warn('Unexpected payment types response format:', jsonData);
            return [];
        }
    } catch (error) {
        console.error('Error fetching payment types:', error);
        return [];
    }
}