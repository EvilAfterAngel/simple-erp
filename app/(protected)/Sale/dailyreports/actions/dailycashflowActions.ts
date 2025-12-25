'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { PaginatedResponse } from './dailysalereportActions';
import { dailyCashflowQuerySchema, DailyCashflowReport, dailyCashflowReportSchema } from '../types/DailyCashflowTypes';

;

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

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) await handleApiError(response);
  return response;
}

// API Endpoints
const DAILY_CASHFLOW_REPORT_API_ENDPOINT = 'pos/invoices/daily-cashflow-report/';

// Type definitions - MOVED TO SEPARATE FILE
// These interfaces are exported from types/DailyCashflowTypes.ts
export interface CashflowTotals {
  totalCollections: number;
  totalCashInHand: number;
  totalDailySales: number;
  totalCashBalance: number;
  totalPettyCashBalance: number;
  totalChequeInHand: number;
  totalCardPayments: number;
  totalMFSPayments: number;
  totalBankDeposits: number;
  totalReportCount: number;
}

// Daily Cashflow Report Functions
export const getDailyCashflowReport = async (branchId: number, date: string): Promise<DailyCashflowReport> => {
  try {
    // Validate input parameters
    dailyCashflowQuerySchema.parse({ branch_id: branchId, date });
    
    const params = new URLSearchParams({
      branch_id: branchId.toString(),
      date: date
    });
    
    const response = await apiFetch(`${DAILY_CASHFLOW_REPORT_API_ENDPOINT}?${params.toString()}`);
    const data = await response.json();
    
    // Validate response with Zod schema
    return dailyCashflowReportSchema.parse(data); 
  } catch (error) {
    console.error('Error fetching daily cashflow report:', error);
    throw error;
  }
};

export const getDailyCashflowReports = async (
  params?: URLSearchParams
): Promise<PaginatedResponse<DailyCashflowReport>> => {
  try {
    const response = await apiFetch(`${DAILY_CASHFLOW_REPORT_API_ENDPOINT}${params ? `?${params.toString()}` : ''}`);
    const data = await response.json();
    
    // If it's already a paginated response, parse each item
    if (data.results && Array.isArray(data.results)) {
      const parsedResults = data.results.map((item: any) => 
        dailyCashflowReportSchema.parse(item)
      );
      return {
        ...data,
        results: parsedResults
      };
    }
    
    // If it's a single report, wrap it in a paginated response
    const parsedReport = dailyCashflowReportSchema.parse(data);
    return {
      count: 1,
      next: null,
      previous: null,
      results: [parsedReport]
    };
  } catch (error) {
    console.error('Error fetching paginated daily cashflow reports:', error);
    throw error;
  }
};

export const getAllDailyCashflowReports = async (
  branchId?: number,
  startDate?: string,
  endDate?: string
): Promise<DailyCashflowReport[]> => {
  try {
    const params = new URLSearchParams();
    if (branchId) params.set('branch_id', branchId.toString());
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    params.set('limit', '1000');
    
    const response = await apiFetch(`${DAILY_CASHFLOW_REPORT_API_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    
    let reports: any[] = [];
    if (Array.isArray(jsonData)) {
      reports = jsonData;
    } else if (jsonData.results && Array.isArray(jsonData.results)) {
      reports = jsonData.results;
    } else if (Object.keys(jsonData).length > 0) {
      reports = [jsonData];
    }
    
    return reports.map(item => dailyCashflowReportSchema.parse(item));
  } catch (error) {
    console.error('Error fetching all daily cashflow reports:', error);
    throw error;
  }
};

export const getDailyCashflowReportsByDateRange = async (
  branchId: number, 
  startDate: string, 
  endDate: string,
  params?: URLSearchParams
): Promise<DailyCashflowReport[]> => {
  try {
    const queryParams = new URLSearchParams(params);
    queryParams.set('branch_id', branchId.toString());
    queryParams.set('start_date', startDate);
    queryParams.set('end_date', endDate);
    
    const response = await apiFetch(`${DAILY_CASHFLOW_REPORT_API_ENDPOINT}?${queryParams.toString()}`);
    const jsonData = await response.json();
    
    let reports: any[] = [];
    if (Array.isArray(jsonData)) {
      reports = jsonData;
    } else if (jsonData.results && Array.isArray(jsonData.results)) {
      reports = jsonData.results;
    } else if (Object.keys(jsonData).length > 0) {
      reports = [jsonData];
    }
    
    return reports.map(item => dailyCashflowReportSchema.parse(item));
  } catch (error) {
    console.error('Error fetching daily cashflow reports by date range:', error);
    throw error;
  }
};

// Export function to get reports for a specific month
export const getMonthlyCashflowSummary = async (
  branchId: number,
  year: number,
  month: number
): Promise<DailyCashflowReport[]> => {
  try {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    // Calculate last day of month correctly
    const lastDay = new Date(year, month, 0).getDate(); // month is 1-indexed
    const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
    
    return getDailyCashflowReportsByDateRange(branchId, startDate, endDate);
  } catch (error) {
    console.error('Error fetching monthly cashflow summary:', error);
    throw error;
  }
};

// Export function to get reports for a specific year
export const getYearlyCashflowSummary = async (
  branchId: number,
  year: number
): Promise<DailyCashflowReport[]> => {
  try {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;
    
    return getDailyCashflowReportsByDateRange(branchId, startDate, endDate);
  } catch (error) {
    console.error('Error fetching yearly cashflow summary:', error);
    throw error;
  }
};

// Helper function to calculate totals from reports
export const calculateCashflowTotals = async (reports: DailyCashflowReport[]): Promise<CashflowTotals> => {
  const totals: CashflowTotals = {
    totalCollections: 0,
    totalCashInHand: 0,
    totalDailySales: 0,
    totalCashBalance: 0,
    totalPettyCashBalance: 0,
    totalChequeInHand: 0,
    totalCardPayments: 0,
    totalMFSPayments: 0,
    totalBankDeposits: 0,
    totalReportCount: reports.length,
  };
  
  reports.forEach(report => {
    totals.totalCollections += report.collections_summary.total_collections;
    totals.totalCashInHand += report.source_of_collection.cash_in_hand;
    totals.totalDailySales += report.collections_summary.daily_sales;
    totals.totalCashBalance += report.daily_cash.new_balance;
    totals.totalPettyCashBalance += report.petty_cash.new_balance;
    totals.totalChequeInHand += report.source_of_collection.cheque_in_hand;
    
    // Calculate payment method totals
    totals.totalCardPayments += report.source_of_collection.card
      .reduce((sum, card) => sum + card.total, 0);
    totals.totalMFSPayments += report.source_of_collection.mfs
      .reduce((sum, mfs) => sum + mfs.total, 0);
    totals.totalBankDeposits += report.source_of_collection.bank_deposit
      .reduce((sum, bank) => sum + bank.total, 0);
  });
  
  return totals;
};

// Optional: Function to get summarized data for charts/dashboards
export const getCashflowSummaryData = async (
  branchId: number,
  startDate: string,
  endDate: string
): Promise<{
  reports: DailyCashflowReport[];
  totals: CashflowTotals;
  averageDailyCollection: number;
}> => {
  try {
    const reports = await getDailyCashflowReportsByDateRange(branchId, startDate, endDate);
    const totals = await calculateCashflowTotals(reports);
    
    const dateRangeDays = Math.max(1, reports.length); // Avoid division by zero
    const averageDailyCollection = totals.totalCollections / dateRangeDays;
    
    return {
      reports,
      totals,
      averageDailyCollection
    };
  } catch (error) {
    console.error('Error getting cashflow summary data:', error);
    throw error;
  }
};

// Note: Type exports are removed from this file because they're already
// available from '../types/DailyCashflowTypes'. Import them directly in your components.