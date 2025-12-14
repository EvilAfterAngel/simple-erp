// payroll/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
  PaginatedResponse,
  Allowance,
  AllowanceFormData,
  Deduction,
  DeductionFormData,
  SalaryStructure,
  SalaryStructureFormData,
  PayrollPeriod,
  PayrollPeriodFormData,
  Payslip,
  BaseFilter,
  PayslipFilter,
  GeneratePayrollRequest,
  GeneratePayrollResponse,
  PayslipPaymentRequest,
} from '../types/prtypes';

// ==================== API UTILITIES ====================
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
    } catch (e) {}
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response;
}


// ==================== ENDPOINT CONSTANTS ====================
const ALLOWANCES_ENDPOINT = 'payroll/allowances/';
const DEDUCTIONS_ENDPOINT = 'payroll/deductions/';
const SALARY_STRUCTURES_ENDPOINT = 'payroll/salary-structures/';
const PAYROLL_PERIODS_ENDPOINT = 'payroll/periods/';
const PAYSLIPS_ENDPOINT = 'payroll/payslips/';

// ==================== ALLOWANCES ACTIONS (CRUD) ====================

export const getAllowances = async (filters: BaseFilter = {}): Promise<PaginatedResponse<Allowance>> => {
  try {
    const queryParams = new URLSearchParams(filters as Record<string, string>);
    const url = `${ALLOWANCES_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error('Error fetching allowances:', error);
    throw error;
  }
};

export const createAllowance = async (payload: AllowanceFormData): Promise<Allowance> => {
  try {
    const response = await apiFetch(ALLOWANCES_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error creating allowance:', error);
    throw error;
  }
};

export const updateAllowance = async (id: number, payload: Partial<AllowanceFormData>): Promise<Allowance> => {
  try {
    const response = await apiFetch(`${ALLOWANCES_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error(`Error updating allowance ${id}:`, error);
    throw error;
  }
};

export const deleteAllowance = async (id: number): Promise<void> => {
  try {
    await apiFetch(`${ALLOWANCES_ENDPOINT}${id}/`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error(`Error deleting allowance ${id}:`, error);
    throw error;
  }
};

// ==================== DEDUCTIONS ACTIONS (CRUD) ====================

export const getDeductions = async (filters: BaseFilter = {}): Promise<PaginatedResponse<Deduction>> => {
  try {
    const queryParams = new URLSearchParams(filters as Record<string, string>);
    const url = `${DEDUCTIONS_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error('Error fetching deductions:', error);
    throw error;
  }
};

export const createDeduction = async (payload: DeductionFormData): Promise<Deduction> => {
  try {
    const response = await apiFetch(DEDUCTIONS_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error creating deduction:', error);
    throw error;
  }
};

export const updateDeduction = async (id: number, payload: Partial<DeductionFormData>): Promise<Deduction> => {
  try {
    const response = await apiFetch(`${DEDUCTIONS_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error(`Error updating deduction ${id}:`, error);
    throw error;
  }
};

export const deleteDeduction = async (id: number): Promise<void> => {
  try {
    await apiFetch(`${DEDUCTIONS_ENDPOINT}${id}/`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error(`Error deleting deduction ${id}:`, error);
    throw error;
  }
};

// ==================== SALARY STRUCTURES ACTIONS (CRUD) ====================

export const getSalaryStructures = async (filters: BaseFilter = {}): Promise<PaginatedResponse<SalaryStructure>> => {
  try {
    const queryParams = new URLSearchParams(filters as Record<string, string>);
    const url = `${SALARY_STRUCTURES_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error('Error fetching salary structures:', error);
    throw error;
  }
};

export const getSalaryStructure = async (id: number): Promise<SalaryStructure> => {
  try {
    const response = await apiFetch(`${SALARY_STRUCTURES_ENDPOINT}${id}/`);
    return await response.json();
  } catch (error) {
    console.error(`Error fetching salary structure ${id}:`, error);
    throw error;
  }
};

export const createSalaryStructure = async (payload: SalaryStructureFormData): Promise<SalaryStructure> => {
  try {
    const response = await apiFetch(SALARY_STRUCTURES_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error creating salary structure:', error);
    throw error;
  }
};

export const updateSalaryStructure = async (id: number, payload: Partial<SalaryStructureFormData>): Promise<SalaryStructure> => {
  try {
    const response = await apiFetch(`${SALARY_STRUCTURES_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error(`Error updating salary structure ${id}:`, error);
    throw error;
  }
};

// ==================== PAYROLL PERIODS ACTIONS (CRUD) ====================

export const getPayrollPeriods = async (filters: BaseFilter = {}): Promise<PaginatedResponse<PayrollPeriod>> => {
  try {
    const queryParams = new URLSearchParams(filters as Record<string, string>);
    const url = `${PAYROLL_PERIODS_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error('Error fetching payroll periods:', error);
    throw error;
  }
};

export const updatePayrollPeriod = async (id: number, payload: Partial<PayrollPeriodFormData>): Promise<PayrollPeriod> => {
  try {
    const response = await apiFetch(`${PAYROLL_PERIODS_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error(`Error updating payroll period ${id}:`, error);
    throw error;
  }
};

// ==================== PAYSLIPS ACTIONS ====================

export const getPayslips = async (filters: PayslipFilter = {}): Promise<PaginatedResponse<Payslip>> => {
  try {
    const queryParams = new URLSearchParams(filters as Record<string, string>);
    const url = `${PAYSLIPS_ENDPOINT}?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error('Error fetching payslips:', error);
    throw error;
  }
};

export const getPayslip = async (id: number): Promise<Payslip> => {
  try {
    const response = await apiFetch(`${PAYSLIPS_ENDPOINT}${id}/`);
    return await response.json();
  } catch (error) {
    console.error(`Error fetching payslip ${id}:`, error);
    throw error;
  }
};

export const generatePayroll = async (payload: GeneratePayrollRequest): Promise<GeneratePayrollResponse> => {
  try {
    const response = await apiFetch(`${PAYSLIPS_ENDPOINT}generate-payroll/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error generating payroll:', error);
    throw error;
  }
};

export const markPayslipAsPaid = async (id: number, payload: PayslipPaymentRequest): Promise<Payslip> => {
  try {
    const response = await apiFetch(`${PAYSLIPS_ENDPOINT}${id}/mark-as-paid/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error(`Error marking payslip ${id} as paid:`, error);
    throw error;
  }
};

// ==================== REVALIDATION ====================

export const revalidatePayrollData = async (): Promise<void> => {
  // Add all relevant paths that might need revalidating after a payroll operation
  revalidatePath('/HR/Payroll/Payslips');
  revalidatePath('/HR/Payroll/Setup/Allowances');
  revalidatePath('/HR/Payroll/Setup/Deductions');
  revalidatePath('/HR/Payroll/Setup/Salary-Structures');
};