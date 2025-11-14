// app/(protected)/Accounts/reports/actions/reportactions.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/reporttypes';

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
    } catch (e) {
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

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response;
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const data = await response.json();
    if (data && 'results' in data) return data.results as T[];
    return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

// Report Endpoints
const inventoryReportsEndpoint = 'reports/inventory/';
const saleReportsEndpoint = 'reports/sales/';
const stockReportsEndpoint = 'reports/stock/';
const purchaseReportsEndpoint = 'reports/purchase/';
const supplierReportsEndpoint = 'reports/supplier/';
const warehouseReportsEndpoint = 'reports/warehouse/';
const financialReportsEndpoint = 'reports/financial/';
const customerReportsEndpoint = 'reports/customers/';
const productPerformanceReportsEndpoint = 'reports/product-performance/';
const inventoryValuationReportsEndpoint = 'reports/inventory-valuation/';
const paymentReportsEndpoint = 'reports/payment/';
const transactionReportsEndpoint = 'reports/transactions/';

// Generate Report Schemas
const generateDateRangeReportSchema = z.object({
    start_date: z.string().min(1, "Start date is required."),
    end_date: z.string().min(1, "End date is required."),
});

const generateSingleDateReportSchema = z.object({
    report_date: z.string().optional(),
});

// Report Actions
export const getInventoryReports = async (queryParams?: T.ReportFilters): Promise<T.InventoryReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.InventoryReport>(inventoryReportsEndpoint, params);
};

export const getSaleReports = async (queryParams?: T.ReportFilters): Promise<T.SaleReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.SaleReport>(saleReportsEndpoint, params);
};

export const getStockReports = async (queryParams?: T.ReportFilters): Promise<T.StockReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.StockReport>(stockReportsEndpoint, params);
};

export const getPurchaseReports = async (queryParams?: T.ReportFilters): Promise<T.PurchaseReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.PurchaseReport>(purchaseReportsEndpoint, params);
};

export const getSupplierReports = async (queryParams?: T.ReportFilters): Promise<T.SupplierReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.SupplierReport>(supplierReportsEndpoint, params);
};

export const getWarehouseReports = async (queryParams?: T.ReportFilters): Promise<T.WarehouseReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.WarehouseReport>(warehouseReportsEndpoint, params);
};

export const getFinancialReports = async (queryParams?: T.ReportFilters): Promise<T.FinancialReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.FinancialReport>(financialReportsEndpoint, params);
};

export const getCustomerReports = async (queryParams?: T.ReportFilters): Promise<T.CustomerReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.CustomerReport>(customerReportsEndpoint, params);
};

export const getProductPerformanceReports = async (queryParams?: T.ReportFilters): Promise<T.ProductPerformanceReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.ProductPerformanceReport>(productPerformanceReportsEndpoint, params);
};

export const getInventoryValuationReports = async (queryParams?: T.ReportFilters): Promise<T.InventoryValuationReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.InventoryValuationReport>(inventoryValuationReportsEndpoint, params);
};

export const getPaymentReports = async (queryParams?: T.ReportFilters): Promise<T.PaymentReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.PaymentReport>(paymentReportsEndpoint, params);
};

export const getTransactionReports = async (queryParams?: T.ReportFilters): Promise<T.TransactionReportListResponse> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    return fetchPaginatedData<T.TransactionReport>(transactionReportsEndpoint, params);
};

// Generate Report Actions
export const generateInventoryReport = async (data: T.GenerateSingleDateReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateSingleDateReportSchema.parse(data);
    const response = await apiFetch(`${inventoryReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/inventory-reports');
    return response.json();
};

export const generateSaleReport = async (data: T.GenerateDateRangeReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateDateRangeReportSchema.parse(data);
    const response = await apiFetch(`${saleReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/sale-reports');
    return response.json();
};

export const generateStockReport = async (data: T.GenerateSingleDateReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateSingleDateReportSchema.parse(data);
    const response = await apiFetch(`${stockReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/stock-reports');
    return response.json();
};

export const generatePurchaseReport = async (data: T.GenerateDateRangeReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateDateRangeReportSchema.parse(data);
    const response = await apiFetch(`${purchaseReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/purchase-reports');
    return response.json();
};

export const generateSupplierReport = async (data: T.GenerateGenericReportPayload): Promise<T.GenerateReportResponse> => {
    const response = await apiFetch(`${supplierReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/reports/supplier-reports');
    return response.json();
};

export const generateWarehouseReport = async (data: T.GenerateSingleDateReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateSingleDateReportSchema.parse(data);
    const response = await apiFetch(`${warehouseReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/warehouse-reports');
    return response.json();
};

export const generateFinancialReport = async (data: T.GenerateDateRangeReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateDateRangeReportSchema.parse(data);
    const response = await apiFetch(`${financialReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/financial-reports');
    return response.json();
};

export const generateCustomerReport = async (data: T.GenerateGenericReportPayload): Promise<T.GenerateReportResponse> => {
    const response = await apiFetch(`${customerReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/reports/customer-reports');
    return response.json();
};

export const generateProductPerformanceReport = async (data: T.GenerateGenericReportPayload): Promise<T.GenerateReportResponse> => {
    const response = await apiFetch(`${productPerformanceReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/reports/product-performance-reports');
    return response.json();
};

export const generateInventoryValuationReport = async (data: T.GenerateGenericReportPayload): Promise<T.GenerateReportResponse> => {
    const response = await apiFetch(`${inventoryValuationReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/reports/inventory-valuation-reports');
    return response.json();
};

export const generatePaymentReport = async (data: T.GenerateGenericReportPayload): Promise<T.GenerateReportResponse> => {
    const response = await apiFetch(`${paymentReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/reports/payment-reports');
    return response.json();
};

export const generateTransactionReport = async (data: T.GenerateDateRangeReportPayload): Promise<T.GenerateReportResponse> => {
    const validatedData = generateDateRangeReportSchema.parse(data);
    const response = await apiFetch(`${transactionReportsEndpoint}generate/`, {
        method: 'POST',
        body: JSON.stringify(validatedData),
    });
    revalidatePath('/reports/transaction-reports');
    return response.json();
};

// Get Single Report by ID
export const getInventoryReportById = async (id: number): Promise<T.InventoryReport> => {
    return fetchItemById<T.InventoryReport>(inventoryReportsEndpoint, id);
};

export const getSaleReportById = async (id: number): Promise<T.SaleReport> => {
    return fetchItemById<T.SaleReport>(saleReportsEndpoint, id);
};

export const getStockReportById = async (id: number): Promise<T.StockReport> => {
    return fetchItemById<T.StockReport>(stockReportsEndpoint, id);
};

export const getPurchaseReportById = async (id: number): Promise<T.PurchaseReport> => {
    return fetchItemById<T.PurchaseReport>(purchaseReportsEndpoint, id);
};

export const getSupplierReportById = async (id: number): Promise<T.SupplierReport> => {
    return fetchItemById<T.SupplierReport>(supplierReportsEndpoint, id);
};

export const getWarehouseReportById = async (id: number): Promise<T.WarehouseReport> => {
    return fetchItemById<T.WarehouseReport>(warehouseReportsEndpoint, id);
};

export const getFinancialReportById = async (id: number): Promise<T.FinancialReport> => {
    return fetchItemById<T.FinancialReport>(financialReportsEndpoint, id);
};

export const getCustomerReportById = async (id: number): Promise<T.CustomerReport> => {
    return fetchItemById<T.CustomerReport>(customerReportsEndpoint, id);
};

export const getProductPerformanceReportById = async (id: number): Promise<T.ProductPerformanceReport> => {
    return fetchItemById<T.ProductPerformanceReport>(productPerformanceReportsEndpoint, id);
};

export const getInventoryValuationReportById = async (id: number): Promise<T.InventoryValuationReport> => {
    return fetchItemById<T.InventoryValuationReport>(inventoryValuationReportsEndpoint, id);
};

export const getPaymentReportById = async (id: number): Promise<T.PaymentReport> => {
    return fetchItemById<T.PaymentReport>(paymentReportsEndpoint, id);
};

export const getTransactionReportById = async (id: number): Promise<T.TransactionReport> => {
    return fetchItemById<T.TransactionReport>(transactionReportsEndpoint, id);
};