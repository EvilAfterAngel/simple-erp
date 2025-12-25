// app\(protected)\Sale\dailyreports\actions\PettyCashActions.ts
'use server';

import { 
  PettyCashReport,
  PettyCashAccountDetail,
  Expense,
  PettyCashReportSummary,
} from '../types/pettycashreportTypes';
import { getValidAccessToken } from '@/lib/auth';
import { API_BASE_URL } from '@/config/defaults';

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
    // Keep the default error message if JSON parsing fails
  }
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

  console.log('🔍 API Request URL:', url);
  console.log('🔍 Full Endpoint:', endpoint);

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) await handleApiError(response);
  return response;
}

const PETTY_CASH_EXPENSES_API_ENDPOINT = 'branch/petty-cash-expenses/';
const PETTY_CASH_ACCOUNT_API_ENDPOINT = 'branch/petty-cash-accounts/';
const BRANCHES_API_ENDPOINT = 'branch/branches/';

// Helper function to get branches
async function getAllBranches(): Promise<Array<{id: number, name: string}>> {
  try {
    const response = await apiFetch(BRANCHES_API_ENDPOINT);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error fetching branches:', error);
    return [];
  }
}

// Get daily summary from the API
async function getDailySummary(date: string, pettyCashAccountId?: number) {
  try {
    const params = new URLSearchParams({ date: date });
    if (pettyCashAccountId) {
      params.append('petty_cash_account', pettyCashAccountId.toString());
    }
    
    const response = await apiFetch(`${PETTY_CASH_EXPENSES_API_ENDPOINT}daily-summary/?${params.toString()}`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching daily summary:', error);
    return null;
  }
}

// Get petty cash account details
async function getPettyCashAccountDetail(accountId: number): Promise<any> {
  try {
    const response = await apiFetch(`${PETTY_CASH_ACCOUNT_API_ENDPOINT}${accountId}/`);
    return await response.json();
  } catch (error) {
    console.error(`Error fetching petty cash account ${accountId}:`, error);
    return null;
  }
}

// Get petty cash accounts for a branch
async function getPettyCashAccountsForBranch(branchId: number): Promise<any[]> {
  try {
    const params = new URLSearchParams({ branch: branchId.toString() });
    const response = await apiFetch(`${PETTY_CASH_ACCOUNT_API_ENDPOINT}?${params.toString()}`);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error(`Error fetching petty cash accounts for branch ${branchId}:`, error);
    return [];
  }
}

// Get expenses for a specific date and account
async function getExpensesForDate(date: string, pettyCashAccountId?: number): Promise<Expense[]> {
  try {
    const params = new URLSearchParams({ date: date });
    if (pettyCashAccountId) {
      params.append('petty_cash_account', pettyCashAccountId.toString());
    }
    params.append('page_size', '1000');
    
    const response = await apiFetch(`${PETTY_CASH_EXPENSES_API_ENDPOINT}?${params.toString()}`);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return [];
  }
}

export const getPettyCashReportByDate = async (branchId: number, date: string): Promise<PettyCashReport> => {
  try {
    // Get all branches if branchId is 0 (All Branches)
    const branchesToFetch = branchId === 0 
      ? (await getAllBranches()).map(b => b.id)
      : [branchId];

    const accounts: PettyCashAccountDetail[] = [];
    let totalBalance = 0;
    let totalExpensesToday = 0;
    let allExpenses: Expense[] = [];

    // Fetch data for each branch
    for (const currentBranchId of branchesToFetch) {
      // Get petty cash accounts for this branch
      const pettyCashAccounts = await getPettyCashAccountsForBranch(currentBranchId);
      
      if (pettyCashAccounts.length === 0) {
        console.log(`No petty cash accounts found for branch ${currentBranchId}`);
        continue;
      }

      // Process each petty cash account in the branch
      for (const pettyCashAccount of pettyCashAccounts) {
        // Get expenses for this account and date
        const branchExpenses = await getExpensesForDate(date, pettyCashAccount.id);
        
        // Get daily summary for this account
        const dailySummary = await getDailySummary(date, pettyCashAccount.id);
        
        // Convert expenses to proper Expense type
        const expenses: Expense[] = branchExpenses.map((expense: any) => ({
          id: expense.id,
          name: expense.name,
          amount: parseFloat(expense.amount) || 0,
          date: expense.date,
          notes: expense.notes || '',
          petty_cash_account: expense.petty_cash_account,
          petty_cash_account_name: expense.petty_cash_account_name || 
            pettyCashAccount.account_name || 
            `Petty Cash Account ${pettyCashAccount.id}`,
          invoice: expense.invoice,
          invoice_number: expense.invoice_number || '',
          branch_name: expense.branch_name || 
            pettyCashAccount.branch_name || 
            `Branch ${currentBranchId}`,
          created_by_email: expense.created_by_email || null,
          pettycash_created_at: expense.created_at || expense.pettycash_created_at || new Date().toISOString(),
          pettycash_updated_at: expense.updated_at || expense.pettycash_updated_at || new Date().toISOString(),
        }));
        
        const branchExpensesTotal = expenses.reduce((sum: number, expense: Expense) => 
          sum + expense.amount, 0
        );
        
        const accountBalance = parseFloat(pettyCashAccount.current_balance || '0');
        const openingBalance = pettyCashAccount.opening_balance 
          ? parseFloat(pettyCashAccount.opening_balance)
          : (accountBalance + branchExpensesTotal); // Calculate if not available
        
        accounts.push({
          id: pettyCashAccount.id,
          branch_name: pettyCashAccount.branch_name || `Branch ${currentBranchId}`,
          branch_id: currentBranchId,
          balance: accountBalance.toString(),
          expenses: expenses, // Now this matches the Expense type
          opening_balance: openingBalance,
          closing_balance: accountBalance,
          account_name: pettyCashAccount.account_name || `Petty Cash Account ${pettyCashAccount.id}`,
        });
        
        totalBalance += accountBalance;
        totalExpensesToday += branchExpensesTotal;
        allExpenses = [...allExpenses, ...expenses];
      }
    }

    // If no accounts found, return empty structure
    if (accounts.length === 0) {
      const branchName = branchId === 0 ? "All Branches" : `Branch ${branchId}`;
      
      return {
        branch: branchName,
        report_date: date,
        accounts: [],
        summary: {
          total_accounts: 0,
          total_balance: 0,
          total_expenses: 0,
          total_expenses_today: 0,
          average_expense_amount: 0,
        },
      };
    }

    // Calculate summary
    const summary: PettyCashReportSummary = {
      total_accounts: accounts.length,
      total_balance: totalBalance,
      total_expenses: allExpenses.length,
      total_expenses_today: totalExpensesToday,
      average_expense_amount: allExpenses.length > 0 
        ? totalExpensesToday / allExpenses.length 
        : 0,
    };

    return {
      branch: branchId === 0 ? "All Branches" : accounts[0].branch_name,
      report_date: date,
      accounts,
      summary,
    };
    
  } catch (error) {
    console.error('Error generating petty cash report:', error);
    
    // Return empty report with proper structure
    const branchName = branchId === 0 ? "All Branches" : `Branch ${branchId}`;
    
    return {
      branch: branchName,
      report_date: date,
      accounts: [],
      summary: {
        total_accounts: 0,
        total_balance: 0,
        total_expenses: 0,
        total_expenses_today: 0,
        average_expense_amount: 0,
      },
    };
  }
};

// Additional helper functions for the UI
export const getExpensesDailySummary = async (date: string, pettyCashAccountId?: number) => {
  return getDailySummary(date, pettyCashAccountId);
};

export const getPettyCashExpenses = async (
  startDate?: string,
  endDate?: string,
  pettyCashAccountId?: number,
  page: number = 1,
  pageSize: number = 50
) => {
  try {
    const params = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString(),
    });
    
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (pettyCashAccountId) params.append('petty_cash_account', pettyCashAccountId.toString());
    
    const response = await apiFetch(`${PETTY_CASH_EXPENSES_API_ENDPOINT}?${params.toString()}`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching petty cash expenses:', error);
    return { results: [], count: 0 };
  }
};