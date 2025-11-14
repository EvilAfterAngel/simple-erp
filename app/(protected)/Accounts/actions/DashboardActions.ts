// app/Accounts/dashboard/actions/DashboardActions.ts

'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { AccountBalanceData, CashInHandData, RecentTransfer, UserData } from '../types/DashboardTypes';

// ... (your apiFetch and handleApiError helpers remain the same) ...
async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        errorMessage = errorData?.detail || JSON.stringify(errorData);
    } catch (e) { /* Ignore parsing error */ }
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

    if (!response.ok) await handleApiError(response);
    return response;
}
// --- END OF HELPERS ---


// --- FIXED FUNCTION ---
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

    // --- FIX START ---
    // 1. Define a simple type for the account objects
    interface AccountWithBalance {
      balance?: string | number; // API might send balance as string
    }

    // Helper to safely sum balances
    const sumBalances = (response: any): number => {
      const accounts: AccountWithBalance[] = Array.isArray(response.results) 
        ? response.results 
        : (Array.isArray(response) ? response : []);
      
      // 2. Add types to the reduce function's parameters
      return accounts.reduce(
        (acc: number, account: AccountWithBalance) => acc + parseFloat(String(account.balance || '0')),
        0
      );
    };
    // --- FIX END ---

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
    return {
      centralCash: 0,
      bankAccounts: 0,
      mfsAccounts: 0,
      branchCash: 0,
      total: 0,
    };
  }
}
// --- END OF FIXED FUNCTION ---


// --- OTHER FUNCTIONS (UNCHANGED) ---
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

export async function fetchCashInHandReport(date: string): Promise<CashInHandData[]> {
  try {
    const response = await apiFetch(`transactions/reports/cash-in-hand/${date}/`);
    const data = await response.json();
    
    if (!Array.isArray(data)) {
        console.error("Cash in Hand API did not return an array:", data);
        return [];
    }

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

export async function fetchCurrentUser(): Promise<UserData | null> {
  try {
    const response = await apiFetch('auth/me/');
    const data = await response.json();
    return data as UserData;
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    return null;
  }
}