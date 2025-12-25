// app\(protected)\Sale\dailyreports\actions\DailyReportsActions.ts
'use server';

import { z } from 'zod';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { dailySalesReportSchema } from '../types/dailysalereportsTypes';

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
  const queryString = params ? `?${params.toString()}` : '';
  const response = await apiFetch(`${endpoint}${queryString}`);
  return response.json();
}

// API Endpoints
const DAILY_SALES_REPORT_API_ENDPOINT = 'pos/invoices/daily-sales-report/';
const DAILY_REPORTS_PAGE_PATH = '/sale/dailyreports';

// Type definitions
export type DailySalesReportFormData = z.infer<typeof dailySalesReportSchema>;

// Daily Sales Report Functions - TEMPORARY FIX: Use any or create proper type
export const getDailySalesReport = async (branchId: number, date: string): Promise<any> => {
  try {
    const params = new URLSearchParams({
      branch_id: branchId.toString(),
      date: date
    });
    
    const response = await apiFetch(`${DAILY_SALES_REPORT_API_ENDPOINT}?${params.toString()}`);
    const data = await response.json();
    
    return dailySalesReportSchema.parse(data);
  } catch (error) {
    console.error('Error fetching daily sales report:', error);
    throw error;
  }
};

export const getDailySalesReports = async (params?: URLSearchParams): Promise<PaginatedResponse<any>> => {
  return fetchPaginatedData<any>(DAILY_SALES_REPORT_API_ENDPOINT, params);
};

export const getAllDailySalesReports = async (): Promise<any[]> => {
  try {
    const params = new URLSearchParams({ limit: '1000' });
    const response = await apiFetch(`${DAILY_SALES_REPORT_API_ENDPOINT}?${params.toString()}`);
    const jsonData = await response.json();
    
    if (Array.isArray(jsonData)) {
      return jsonData.map(item => dailySalesReportSchema.parse(item));
    } else if (jsonData.results && Array.isArray(jsonData.results)) {
      return jsonData.results.map((item: any) => dailySalesReportSchema.parse(item));
    } else if (Object.keys(jsonData).length > 0) {
      // If it's a single report, wrap it in array and parse
      return [dailySalesReportSchema.parse(jsonData)];
    } else {
      console.warn('Unexpected daily reports response format:', jsonData);
      return [];
    }
  } catch (error) {
    console.error('Error fetching all daily sales reports:', error);
    return [];
  }
};

// This function is redundant with getDailySalesReport - consider removing or renaming
export const getDailyReportByParams = async (queryParams: any): Promise<any> => {
  const params = new URLSearchParams({
    branch_id: queryParams.branch_id.toString(),
    date: queryParams.date
  });
  
  if (queryParams.page) params.set('page', queryParams.page.toString());
  if (queryParams.page_size) params.set('page_size', queryParams.page_size.toString());
  
  const response = await apiFetch(`${DAILY_SALES_REPORT_API_ENDPOINT}?${params.toString()}`);
  const data = await response.json();
  
  return dailySalesReportSchema.parse(data);
};

export const getDailySalesReportsByDateRange = async (
  branchId: number, 
  startDate: string, 
  endDate: string,
  params?: URLSearchParams
): Promise<any[]> => {
  try {
    const queryParams = new URLSearchParams(params);
    queryParams.set('branch_id', branchId.toString());
    queryParams.set('start_date', startDate);
    queryParams.set('end_date', endDate);
    
    const response = await apiFetch(`${DAILY_SALES_REPORT_API_ENDPOINT}?${queryParams.toString()}`);
    const jsonData = await response.json();
    
    let reports: any[] = [];
    if (Array.isArray(jsonData)) {
      reports = jsonData;
    } else if (jsonData.results && Array.isArray(jsonData.results)) {
      reports = jsonData.results;
    } else if (Object.keys(jsonData).length > 0) {
      reports = [jsonData];
    }
    
    return reports.map(item => dailySalesReportSchema.parse(item));
  } catch (error) {
    console.error('Error fetching daily sales reports by date range:', error);
    return [];
  }
};
