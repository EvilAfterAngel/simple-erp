// app\(protected)\project-management\actions\fundingActions.ts
'use server';

import { apiFetch } from '../../HR/payroll-management/actions/server-fetch';

export interface CentralCash {
  id: number;
  name: string;
  balance: string;
  // Add other fields from your CentralCash model
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export async function getFundingSources(): Promise<CentralCash[]> {
  try {
    const response = await apiFetch('transactions/central-cash/');
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || 'Failed to fetch funding sources');
    }
    
    const data = await response.json();
    
    // Handle both paginated and non-paginated responses
    if (Array.isArray(data)) {
      return data;
    } else if (data.results && Array.isArray(data.results)) {
      return data.results;
    }
    
    console.warn('Unexpected response format from funding sources API:', data);
    return [];
  } catch (error) {
    console.error('Error fetching funding sources:', error);
    throw error;
  }
}