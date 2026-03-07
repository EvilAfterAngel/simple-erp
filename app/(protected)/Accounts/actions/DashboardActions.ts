// app/Accounts/dashboard/actions/DashboardActions.ts

'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken, getUser } from '@/lib/auth'; // Import getUser from your lib
import { User } from '@/types/user'; // Use your global User type
import { AccountBalanceData, CashInHandData, RecentTransfer } from '../types/DashboardTypes';

/**
 * Generic API Error Handler
 */
async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        errorMessage = errorData?.detail || JSON.stringify(errorData);
    } catch (e) { /* Ignore parsing error */ }
    throw new Error(errorMessage);
}

/**
 * Server-side Fetch Helper
 * Handles authentication headers and token refreshing automatically.
 */
async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    // Ensure endpoint starts with a slash for the URL constructor logic
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${API_BASE_URL}${path.slice(1)}`; // Removes double slash if API_BASE_URL ends with one

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store', // Server Actions should usually skip cache
    });

    if (!response.ok) await handleApiError(response);
    return response;
}

/**
 * Fetches balances from multiple accounting endpoints
 */
export async function fetchAccountBalances(): Promise<AccountBalanceData> {
  const endpoints = [
    'transactions/central-cash/',
    'transactions/bank-accounts/',
    'transactions/mfs-accounts/',
    'transactions/cash-accounts/',
    'transactions/petty-cash-accounts/',
  ];

  try {
    const responses = await Promise.all(
      endpoints.map((endpoint) => apiFetch(endpoint))
    );
    const data = await Promise.all(responses.map((res) => res.json()));

    const [centralCash, bankAccounts, mfsAccounts, cashAccounts, pettyCash] = data;

    interface AccountWithBalance {
      balance?: string | number;
    }

    const sumBalances = (response: any): number => {
      const accounts: AccountWithBalance[] = Array.isArray(response.results) 
        ? response.results 
        : (Array.isArray(response) ? response : []);
      
      return accounts.reduce(
        (acc: number, account: AccountWithBalance) => acc + parseFloat(String(account.balance || '0')),
        0
      );
    };

    const centralCashTotal = sumBalances(centralCash);
    const bankTotal = sumBalances(bankAccounts);
    const mfsTotal = sumBalances(mfsAccounts);
    const branchCashTotal = sumBalances(cashAccounts) + sumBalances(pettyCash);

    return {
      centralCash: centralCashTotal,
      bankAccounts: bankTotal,
      mfsAccounts: mfsTotal,
      branchCash: branchCashTotal,
      total: centralCashTotal + bankTotal + mfsTotal + branchCashTotal,
    };
  } catch (error) {
    console.error('Failed to fetch account balances:', error);
    return { centralCash: 0, bankAccounts: 0, mfsAccounts: 0, branchCash: 0, total: 0 };
  }
}

/**
 * Fetches the 5 most recent transfers
 */
export async function fetchRecentTransfers(): Promise<RecentTransfer[]> {
  try {
    const response = await apiFetch('transactions/account-transfers/?ordering=-date&limit=5');
    const data = await response.json();
    return data.results as RecentTransfer[];
  } catch (error) {
    console.error('Failed to fetch recent transfers:', error);
    return [];
  }
}

/**
 * Fetches Cash in Hand report for a specific date
 */
export async function fetchCashInHandReport(date: string): Promise<CashInHandData[]> {
  try {
    const response = await apiFetch(`transactions/reports/cash-in-hand/${date}/`);
    const data = await response.json();
    
    if (!Array.isArray(data)) return [];

    return data.map((item: any) => ({
      ...item,
      opening_balance: parseFloat(item.opening_balance || '0'),
      received_amount: parseFloat(item.received_amount || '0'),
      deposit_amount: parseFloat(item.deposit_amount || '0'),
      closing_balance: parseFloat(item.closing_balance || '0'),
    }));
  } catch (error) {
    console.error('Failed to fetch cash in hand report:', error);
    return [];
  }
}

/**
 * Fetches the current user profile from the server session
 */
export async function fetchCurrentUser(): Promise<User | null> {
  // Directly use the utility from lib/auth.ts to avoid duplicating logic
  return await getUser();
}