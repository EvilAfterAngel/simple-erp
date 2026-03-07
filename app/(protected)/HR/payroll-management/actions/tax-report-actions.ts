'use server';

import * as T from '../types/payroll-types';
import { apiFetch } from "./server-fetch";

export interface TaxReportFilters {
  page?: number;
  page_size?: number;
  search?: string;
  period?: number;
  status?: string;
}

export interface GenerateTaxReportPayload {
  period_id: number;
  notes?: string;
}

export interface TaxReportResponse extends T.PaginatedResponse<any> {
  // You'll need to define the exact response structure based on your backend
}

export async function getTaxReports(params?: TaxReportFilters | URLSearchParams): Promise<TaxReportResponse> {
  try {
    const queryString = createQueryString(params);
    const response = await apiFetch(`/payroll/tax-reports/${queryString}`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching tax reports:', error);
    throw error;
  }
}

export async function generateTaxReport(payload: GenerateTaxReportPayload): Promise<any> {
  try {
    const response = await apiFetch('/payroll/tax-reports/generate/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error generating tax report:', error);
    throw error;
  }
}

export async function getTaxReportById(id: number): Promise<any> {
  try {
    const response = await apiFetch(`/payroll/tax-reports/${id}/`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching tax report:', error);
    throw error;
  }
}

export async function downloadTaxReport(id: number, format: 'pdf' | 'excel' | 'csv'): Promise<void> {
  try {
    const response = await apiFetch(`/payroll/tax-reports/${id}/download/?format=${format}`);
    // Handle file download based on response
  } catch (error) {
    console.error('Error downloading tax report:', error);
    throw error;
  }
}

export async function deleteTaxReport(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/tax-reports/${id}/`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error('Error deleting tax report:', error);
    throw error;
  }
}

// Helper function
const createQueryString = (params?: TaxReportFilters | URLSearchParams): string => {
  let searchParams: URLSearchParams;
  
  if (params instanceof URLSearchParams) {
    searchParams = params;
  } else {
    searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, value.toString());
        }
      });
    }
  }
  
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
};