// FILE: app/inventory/reports/actions/reports.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '@/app/inventory/reports/types/ReportTypes';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// New API Response Format to include data.
export interface APIResponse<T> {
    success: boolean;
    message?: string;
    data?: T;  // Optional: If you want to include the newly generated report in the response.
    errors?: any; // Optional: For including backend errors
}

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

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
    } catch (e) { /* Fallback if the error response is not JSON */ }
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

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response; // Handle no content for DELETE
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

// ==============================================================================
// Report Actions (Fetch Only - No Update/Delete)
// ==============================================================================

export const getInventoryReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.InventoryReport>('reports/inventory/', p);

export const generateInventoryReport = async () => {
    try {
        const response = await apiFetch('reports/inventory/generate/', { method: 'POST' });
        if (response.ok) {
            revalidatePath('/inventory/reports');
            return { success: true, message: 'Inventory report generated successfully.' };
        } else {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate inventory report.' };
        }
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate inventory report.' };
    }
};

export const getSupplierReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.SupplierReport>('reports/supplier/', p);

export const generateSupplierReport = async () => {
    try {
        const response = await apiFetch('reports/supplier/generate/', { method: 'POST' });
        if (response.ok) {
            revalidatePath('/inventory/reports');
            return { success: true, message: 'Supplier report generated successfully.' };
        } else {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate supplier report.' };
        }
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate supplier report.' };
    }
};

export const getCustomerReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.CustomerReport>('reports/customers/', p);

export const generateCustomerReport = async () => {
    try {
        const response = await apiFetch('reports/customers/generate/', { method: 'POST' });
        if (response.ok) {
            revalidatePath('/inventory/reports');
            return { success: true, message: 'Customer report generated successfully.' };
        } else {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate customer report.' };
        }
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate customer report.' };
    }
};

export const getInventoryValuationReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.InventoryValuationReport>('reports/inventory-valuation/', p);

export const generateInventoryValuationReport = async (): Promise<APIResponse<T.InventoryValuationReport>> => {
    try {
        const response = await apiFetch('reports/inventory-valuation/generate/', { method: 'POST' });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate inventory valuation report.', errors: errorData };
        }

        const responseData: APIResponse<T.InventoryValuationReport> = await response.json();
        revalidatePath('/inventory/reports');

        return {
            success: true,
            message: 'Inventory valuation report generated successfully.',
            data: responseData.data ,
        };
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate inventory valuation report.' };
    }
};


export const getPaymentReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.PaymentReport>('reports/payment/', p);

export const generatePaymentReport = async () => {
    try {
        const response = await apiFetch('reports/payment/generate/', { method: 'POST' });
        if (response.ok) {
            revalidatePath('/inventory/reports');
            return { success: true, message: 'Payment report generated successfully.' };
        } else {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate payment report.' };
        }
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate payment report.' };
    }
};

export const getStockReports = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.StockReport>('reports/stock/', p);

export const getStockReport = async (id: number) =>
    fetchItemById<T.StockReport>('reports/stock/', id);

// Updated function with correct parameter and response structure
export const generateStockReport = async (reportDate: string): Promise<APIResponse<T.StockReport>> => {
    try {
        const response = await apiFetch('stock/generate/', {
            method: 'POST',
            body: JSON.stringify({ report_date: reportDate }), // Use 'report_date'
        });

        if (!response.ok) {
            const errorData = await response.json();
            return {
                success: false,
                message: errorData.detail || 'Failed to generate stock report.',
                errors: errorData
            };
        }

        const data = await response.json();
        revalidatePath('/inventory/reports');
        return {
            success: true,
            message: 'Stock report generated successfully.',
            data: data as T.StockReport // Include the data in the response
        };
    } catch (error: any) {
        return {
            success: false,
            message: error.message || 'Failed to generate stock report.',
        };
    }
};

export const getInventoryAudits = async (p?: URLSearchParams) =>
    fetchPaginatedData<T.InventoryAuditsResponse>('inventory/inventory-audits/', p);

export const generateInventoryAudits = async (): Promise<APIResponse<T.InventoryAuditsResponse>> => {
    try {
        const response = await apiFetch('inventory/inventory-audits/generate/', { method: 'POST' });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate inventory audit report.', errors: errorData };
        }

        const responseData = await response.json();

        revalidatePath('/inventory/reports');

        return {
            success: true,
            message: 'Inventory audit report generated successfully.',
            data: responseData,
        };
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate inventory audit report.' };
    }
};

export const getSaleReports = async (p?: URLSearchParams): Promise<T.SaleReportsResponse> => {
    return fetchPaginatedData<T.SaleReport>('reports/sales/', p);
};

export const generateSaleReport = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; }> => {
    try {
        const response = await apiFetch('reports/sales/generate/', {
            method: 'POST',
            body: JSON.stringify({ start_date: startDate, end_date: endDate }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate sale report.' };
        }

        revalidatePath('/inventory/reports');
        return { success: true, message: 'Sale report generated successfully.' };

    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate sale report.' };
    }
};

export const generateSaleReportWithData = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; data?: T.SaleReport; errors?: any; }> => {
    try {
        const response = await apiFetch('reports/sales/generate/', {
            method: 'POST',
            body: JSON.stringify({ start_date: startDate, end_date: endDate }), 
        });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate sale report.', errors: errorData };
        }

        const responseData = await response.json();
        revalidatePath('/inventory/reports');
        return { success: true, message: 'Sale report generated successfully.', data: responseData as T.SaleReport };

    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate sale report.' };
    }
};

export const getWarehouseReports = async (p?: URLSearchParams): Promise<T.WarehouseReportsResponse> => {
  return fetchPaginatedData<T.WarehouseReport>('reports/warehouse/', p);
};

export const generateWarehouseReport = async (reportDate: string): Promise<{ success: boolean; message: string; }> => {
  try {
    const response = await apiFetch('reports/warehouse/generate/', {
      method: 'POST',
      body: JSON.stringify({ report_date: reportDate }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { success: false, message: errorData.detail || 'Failed to generate warehouse report.' };
    }

    revalidatePath('/inventory/reports');
    return { success: true, message: 'Warehouse report generated successfully.' };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to generate warehouse report.' };
  }
};

export const generateWarehouseReportWithData = async (reportDate: string): Promise<{ success: boolean; message: string; data?: T.WarehouseReport; errors?: any; }> => {
  try {
    const response = await apiFetch('reports/warehouse/generate/', {
      method: 'POST',
      body: JSON.stringify({ report_date: reportDate }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { success: false, message: errorData.detail || 'Failed to generate warehouse report.', errors: errorData };
    }

    const responseData = await response.json();
    revalidatePath('/inventory/reports');
    return { success: true, message: 'Warehouse report generated successfully.', data: responseData as T.WarehouseReport };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to generate warehouse report.' };
  }
};

export const getPurchaseReports = async (p?: URLSearchParams): Promise<T.PurchaseReportsResponse> => {
  return fetchPaginatedData<T.PurchaseReport>('reports/purchase/', p);
};

export const generatePurchaseReport = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; }> => {
  try {
    const response = await apiFetch('reports/purchase/generate/', {
      method: 'POST',
      body: JSON.stringify({ start_date: startDate, end_date: endDate }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { success: false, message: errorData.error || errorData.detail || 'Failed to generate purchase report.' };
    }

    revalidatePath('/purchase/reports');
    return { success: true, message: 'Purchase report generated successfully.' };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to generate purchase report.' };
  }
};

export const generatePurchaseReportWithData = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; data?: T.PurchaseReport; errors?: any; }> => {
  try {
    const response = await apiFetch('reports/purchase/generate/', {
      method: 'POST',
      body: JSON.stringify({ start_date: startDate, end_date: endDate }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { success: false, message: errorData.error || errorData.detail || 'Failed to generate purchase report.', errors: errorData };
    }

    const responseData = await response.json();
    revalidatePath('/purchase/reports');
    return { success: true, message: 'Purchase report generated successfully.', data: responseData as T.PurchaseReport };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to generate purchase report.' };
  }
};

export const getFinancialReports = async (p?: URLSearchParams): Promise<T.FinancialReportsResponse> => {
    return fetchPaginatedData<T.FinancialReport>('reports/financial/', p);
};

export const generateFinancialReport = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; }> => {
    try {
        const response = await apiFetch('reports/financial/generate/', {
            method: 'POST',
            body: JSON.stringify({ start_date: startDate, end_date: endDate }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate financial report.' };
        }

        revalidatePath('/inventory/reports');
        return { success: true, message: 'Financial report generated successfully.' };

    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate financial report.' };
    }
};

export const generateFinancialReportWithData = async (startDate: string, endDate: string): Promise<{ success: boolean; message: string; data?: T.FinancialReport; errors?: any; }> => {
    try {
        const response = await apiFetch('reports/financial/generate/', {
            method: 'POST',
            body: JSON.stringify({ start_date: startDate, end_date: endDate }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate financial report.', errors: errorData };
        }

        const responseData = await response.json();
        revalidatePath('/inventory/reports');
        return { success: true, message: 'Financial report generated successfully.', data: responseData as T.FinancialReport };

    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate financial report.' };
    }
};

export const getFinancialReport = async (id: number): Promise<T.FinancialReport> => {
    return fetchItemById<T.FinancialReport>('reports/financial/', id);
};

export const getProductPerformanceReports = async (p?: URLSearchParams): Promise<PaginatedResponse<T.ProductPerformanceReport>> => {
  return fetchPaginatedData<T.ProductPerformanceReport>('reports/product-performance/', p);
};

export const generateProductPerformanceReport = async (): Promise<{ success: boolean; message: string; }> => {
    try {
        const response = await apiFetch('reports/product-performance/generate/', { method: 'POST' });
        if (response.ok) {
            revalidatePath('/inventory/reports');
            return { success: true, message: 'Product performance report generated successfully.' };
        } else {
            const errorData = await response.json();
            return { success: false, message: errorData.detail || 'Failed to generate product performance report.' };
        }
    } catch (error: any) {
        return { success: false, message: error.message || 'Failed to generate product performance report.' };
    }
};

export const getProductPerformanceReport = async (id: number): Promise<T.ProductPerformanceReport> => {
    return fetchItemById<T.ProductPerformanceReport>('reports/product-performance/', id);
};
