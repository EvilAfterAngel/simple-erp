// app/reports/actions/actions.ts
'use server';

import { API_BASE_URL } from '@/config/defaults';
import { revalidatePath } from 'next/cache';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '@/app/(protected)/Accounts/reports/types/Types';

// =================================================================
// === 1. GENERIC API UTILITIES ====================================
// =================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      // Handle validation errors from Django
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else if (errorData?.error) {
      // Handle custom error format from your ReportAPIView
      errorMessage = errorData.error;
      if (errorData.details) {
        errorMessage += ` (${errorData.details})`;
      }
      if (errorData.available_reports) {
        errorMessage += ` Available reports: ${errorData.available_reports.join(', ')}`;
      }
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    /* Fallback if the error response is not JSON */
  }
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error('Authentication failed: No access token.');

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

// =================================================================
// === 2. REPORT ACTIONS ===========================================
// =================================================================

// IMPORTANT: Use the correct endpoint - your Django view is at 'reports/' not 'reports/live/'
const reportsEndpoint = 'reports/';
const reportsLiveEndpoint = 'reports/live/'; 
const stockSnapshotsEndpoint = 'reports/snapshots/';

// Type for report parameters
export interface LiveReportParams {
  [key: string]: string | string[] | undefined;
}
export const getEmployeeTaxSummary = async (employee_id: number): Promise<T.MonthlyTaxableIncome | T.ApiError> => {
  return generateLiveReport<T.MonthlyTaxableIncome>({
    report_type: 'employee_tax_summary', 
    employee_id
  });
};
export const getLowStockCount = async (): Promise<T.LowStockCountReport | T.ApiError> => {
  return generateLiveReport<T.LowStockCountReport>({
    report_type: 'low_stock_count'
  });
};
// Base function for fetching reports (updated to use correct endpoint)
export const generateLiveReport = async <T = any>(params: {
  report_type: string;
  [key: string]: any;
}): Promise<T | T.ApiError> => {
  try {
    const reportType = params.report_type;
    const searchParams = new URLSearchParams();
    searchParams.append('report_type', reportType);
    
    Object.entries(params).forEach(([key, value]) => {
      // Skip report_type here as it was added above
      if (value !== undefined && value !== null && key !== 'report_type') {
        searchParams.append(key, String(value));
      }
    });

    const response = await apiFetch(`${reportsLiveEndpoint}?${searchParams.toString()}`);
    const data = await response.json();
    
    // Check for error response
    if (data && typeof data === 'object' && 'error' in data) {
      return data as T.ApiError;
    }
    
    return data as T;
  } catch (error) {
    console.error(`Error generating ${params.report_type} report:`, error);
    return {
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    } as T.ApiError;
  }
};

// =================================================================
// === SPECIFIC REPORT TYPE FUNCTIONS ==============================
// =================================================================

// ========== SALES & POS REPORTS ==========
export const getSalesSummary = async (params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}): Promise<T.SalesSummaryReport | T.ApiError> => {
  return generateLiveReport<T.SalesSummaryReport>({ 
    report_type: 'sales_summary', 
    ...params 
  });
};

export const getProductPerformance = async (params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}): Promise<T.ProductPerformanceReport | T.ApiError> => {
  return generateLiveReport<T.ProductPerformanceReport>({
    report_type: 'product_performance',
    ...params
  });
};

export const getSalesTrend = async (params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}): Promise<T.SalesTrendDataPoint[] | T.ApiError> => {
  return generateLiveReport<T.SalesTrendDataPoint[]>({
    report_type: 'sales_trend',
    ...params
  });
};

// ========== INVENTORY & PURCHASE REPORTS ==========
export const getPurchaseSummary = async (params: {
  start_date: string;
  end_date: string;
  supplier_id?: number;
  warehouse_id?: number;
}): Promise<T.PurchaseSummaryReport | T.ApiError> => {
  return generateLiveReport<T.PurchaseSummaryReport>({
    report_type: 'purchase_summary',
    ...params
  });
};

export const getInventoryValuation = async (params?: {
  warehouse_id?: number;
}): Promise<T.InventoryValuationReport | T.ApiError> => {
  return generateLiveReport<T.InventoryValuationReport>({
    report_type: 'inventory_valuation',
    ...(params || {})
  });
};

export const getDamagedProducts = async (params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}): Promise<T.DamagedProductSummary | T.ApiError> => {
  return generateLiveReport<T.DamagedProductSummary>({
    report_type: 'damaged_products',
    ...params
  });
};

export const getStockAuditTrail = async (params: {
  product_id: number;
  warehouse_id?: number;
  start_date?: string;
  end_date?: string;
}): Promise<T.StockAuditTrailReport | T.ApiError> => {
  return generateLiveReport<T.StockAuditTrailReport>({
    report_type: 'stock_audit_trail',
    ...params
  });
};

// ========== ENHANCED PURCHASE REPORTS ==========
export const getPurchaseOrderDetailed = async (params: {
  start_date: string;
  end_date: string;
  supplier_id?: number;
  warehouse_id?: number;
  status?: string;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'purchase_order_detailed',
    ...params
  });
};

export const getSupplierPerformance = async (params: {
  start_date: string;
  end_date: string;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'supplier_performance',
    ...params
  });
};

export const getInventoryByCategory = async (): Promise<any> => {
  return generateLiveReport({
    report_type: 'inventory_by_category'
  });
};

export const getStockMovementSummary = async (params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'stock_movement_summary',
    ...params
  });
};

export const getInventoryTurnover = async (params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'inventory_turnover',
    ...params
  });
};

export const getLowStockDetailed = async (): Promise<any> => {
  return generateLiveReport({
    report_type: 'low_stock_detailed'
  });
};

export const getAgedInventory = async (): Promise<any> => {
  return generateLiveReport({
    report_type: 'aged_inventory'
  });
};

export const getPurchaseTrend = async (params: {
  start_date: string;
  end_date: string;
  period?: 'daily' | 'weekly' | 'monthly';
  supplier_id?: number;
  warehouse_id?: number;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'purchase_trend',
    ...params
  });
};

export const getWarehouseInventorySummary = async (params?: {
  warehouse_id?: number;
}): Promise<any> => {
  return generateLiveReport({
    report_type: 'warehouse_inventory_summary',
    ...(params || {})
  });
};

// ========== CUSTOMER & SUPPLIER LEDGER REPORTS ==========
export const getCustomerLedger = async (customer_id: number): Promise<T.CustomerLedgerReport | T.ApiError> => {
  return generateLiveReport<T.CustomerLedgerReport>({
    report_type: 'customer_ledger',
    customer_id
  });
};

export const getSupplierLedger = async (supplier_id: number): Promise<T.SupplierLedgerReport | T.ApiError> => {
  return generateLiveReport<T.SupplierLedgerReport>({
    report_type: 'supplier_ledger',
    supplier_id
  });
};

// ========== FINANCIAL & TRANSACTION REPORTS ==========
export const getCashFlowSummary = async (params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}): Promise<T.CashFlowReport | T.ApiError> => {
  return generateLiveReport<T.CashFlowReport>({
    report_type: 'cash_flow',
    ...params
  });
};

export const getAccountsReceivableSummary = async (): Promise<T.AccountsReceivableSummary | T.ApiError> => {
  return generateLiveReport<T.AccountsReceivableSummary>({
    report_type: 'accounts_receivable_summary',
  });
};

export const getAccountsPayableSummary = async (): Promise<T.AccountsPayableSummary | T.ApiError> => {
  return generateLiveReport<T.AccountsPayableSummary>({
    report_type: 'accounts_payable_summary',
  });
};

// ========== NEW HIGH-VALUE REPORTS ==========
export const getTaxLiabilityReport = async (params: {
  start_date: string;
  end_date: string;
}): Promise<T.TaxLiabilityReport | T.ApiError> => {
  return generateLiveReport<T.TaxLiabilityReport>({
    report_type: 'tax_liability_report',
    ...params
  });
};

export const getDailyPOSReconciliation = async (params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}): Promise<T.DailyPOSReconciliationReport | T.ApiError> => {
  return generateLiveReport<T.DailyPOSReconciliationReport>({
    report_type: 'daily_pos_reconciliation',
    ...params
  });
};

export const getAgedAccountsReceivable = async (): Promise<T.AgedAccountsReceivableReport | T.ApiError> => {
  return generateLiveReport<T.AgedAccountsReceivableReport>({
    report_type: 'aged_accounts_receivable',
  });
};

export const getSupplierPaymentAnalysis = async (): Promise<T.SupplierPaymentAnalysisReport | T.ApiError> => {
  return generateLiveReport<T.SupplierPaymentAnalysisReport>({
    report_type: 'supplier_payment_analysis',
  });
};

// ========== HR, PAYROLL & ATTENDANCE REPORTS ==========
export const getPayrollSummary = async (period_id: number): Promise<T.PayrollSummaryReport | T.ApiError> => {
  return generateLiveReport<T.PayrollSummaryReport>({
    report_type: 'payroll_summary',
    period_id
  });
};

export const getAttendanceSummary = async (params: {
  start_date: string;
  end_date: string;
  employee_id?: number;
  branch_id?: number;
}): Promise<T.AttendanceSummaryReport | T.ApiError> => {
  return generateLiveReport<T.AttendanceSummaryReport>({
    report_type: 'attendance_summary',
    ...params
  });
};

export const getEmployeeCommissionSummary = async (params: {
  start_date: string;
  end_date: string;
  employee_id?: number;
}): Promise<T.EmployeeCommissionSummaryReport | T.ApiError> => {
  return generateLiveReport<T.EmployeeCommissionSummaryReport>({
    report_type: 'employee_commission_summary',
    ...params
  });
};

// ========== PROJECT MANAGEMENT REPORTS ==========
export const getProjectDetails = async (project_id?: number): Promise<T.ProjectDetailsReport[] | T.ApiError> => {
  return generateLiveReport<T.ProjectDetailsReport[]>({
    report_type: 'project_details',
    ...(project_id && { project_id })
  });
};

export const getProjectTransactions = async (params: {
  project_id: number;
  start_date?: string;
  end_date?: string;
}): Promise<T.ProjectTransaction[] | T.ApiError> => {
  return generateLiveReport<T.ProjectTransaction[]>({
    report_type: 'project_transactions',
    ...params
  });
};

export const getBudgetRequisitions = async (params?: {
  project_id?: number;
  status?: string;
  start_date?: string;
  end_date?: string;
}): Promise<T.BudgetRequisition[] | T.ApiError> => {
  return generateLiveReport<T.BudgetRequisition[]>({
    report_type: 'budget_requisitions',
    ...params
  });
};

export const getProjectFinancialSummary = async (project_id: number): Promise<T.ProjectFinancialSummary | T.ApiError> => {
  return generateLiveReport<T.ProjectFinancialSummary>({
    report_type: 'project_financial_summary',
    project_id
  });
};

// ========== BRANCH PERFORMANCE REPORTS ==========
export const getBranchPerformance = async (params: {
  branch_id: number;
  start_date: string;
  end_date: string;
}): Promise<T.BranchPerformanceReport | T.ApiError> => {
  return generateLiveReport<T.BranchPerformanceReport>({
    report_type: 'branch_performance',
    ...params
  });
};

// =================================================================
// === DASHBOARD SPECIFIC ACTION (UPDATED) =========================
// =================================================================

// Helper to wrap individual report calls so one failure doesn't stop the whole Dashboard
async function safeReportFetch<T>(reportName: string, promise: Promise<T | T.ApiError>): Promise<T | any> {
  try {
    const result = await promise;
    if (result && typeof result === 'object' && 'error' in result) {
      console.error(`❌ Report [${reportName}] failed on backend:`, (result as T.ApiError).error);
      return null; // Return null so the rest of the dashboard lives
    }
    return result;
  } catch (error) {
    console.error(`🔥 Report [${reportName}] crashed completely:`, error);
    return null;
  }
}

export async function getDashboardSummary(date?: string): Promise<T.DashboardSummary | T.ApiError> {
  try {
    const DASHBOARD_EMPLOYEE_ID = 1; 
    const today = new Date();
    const targetDate = date || today.toISOString().split('T')[0];
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const firstDayPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0];
    const sameDayPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate()).toISOString().split('T')[0];
    
    // We fetch everything, but we don't let a single failure kill the promise
    const [
      salesSummary,
      inventoryValuation,
      productPerformance,
      cashFlow,
      budgetRequisitions,
      accountsReceivable,
      accountsPayable,
      latestPayrollResult,
      attendanceResult,
      mtdSalesResult,
      prevMtdSalesResult,
      employeeTaxResult,
      lowStockCountResult,
      projectDetailsResult
    ] = await Promise.all([
      safeReportFetch('salesSummary', getSalesSummary({ start_date: targetDate, end_date: targetDate })),
      safeReportFetch('inventoryValuation', getInventoryValuation()),
      safeReportFetch('productPerformance', getProductPerformance({ start_date: targetDate, end_date: targetDate })),
      safeReportFetch('cashFlow', getCashFlowSummary({ start_date: targetDate, end_date: targetDate })),
      safeReportFetch('budgetRequisitions', getBudgetRequisitions({ status: 'PENDING' })),
      safeReportFetch('accountsReceivable', getAccountsReceivableSummary()),
      safeReportFetch('accountsPayable', getAccountsPayableSummary()),
      safeReportFetch('payroll', getPayrollSummary(1)),
      safeReportFetch('attendance', getAttendanceSummary({ start_date: targetDate, end_date: targetDate })),
      safeReportFetch('mtdSales', getSalesSummary({ start_date: firstDayOfMonth, end_date: targetDate })),
      safeReportFetch('prevMtdSales', getSalesSummary({ start_date: firstDayPrevMonth, end_date: sameDayPrevMonth })),
      safeReportFetch('employeeTax', getEmployeeTaxSummary(DASHBOARD_EMPLOYEE_ID)), 
      safeReportFetch('lowStock', getLowStockCount()),
      safeReportFetch('projectDetails', getProjectDetails())
    ]);

    // Fallback values so the UI doesn't break when a report returns null
    const validSalesSummary = salesSummary || { total_sales: 0, net_sales: 0, gross_profit: 0 };
    const validMtdSales = mtdSalesResult || { net_sales: 0, gross_profit: 0 };
    const validPrevMtdSales = prevMtdSalesResult || { net_sales: 0 };
    const validAR = accountsReceivable || { net_accounts_receivable: 0 };
    const validAP = accountsPayable || { net_accounts_payable: 0 };
    const validAttendance = attendanceResult || { absent_days: 0 };

    // Calculate MTD comparison safely
    const previousMTDSales = validPrevMtdSales.net_sales || 0;
    const currentMTDSales = validMtdSales.net_sales || 0;
    const growth = previousMTDSales > 0 
      ? ((currentMTDSales - previousMTDSales) / previousMTDSales) * 100 
      : (currentMTDSales > 0 ? 100 : 0);

    return {
      salesSummary: validSalesSummary,
      inventoryValuation: inventoryValuation || { total_value: 0, item_count: 0 },
      productPerformance: productPerformance || { top_selling_products: [] },
      cashFlow: cashFlow || { net_cash_flow: 0 },
      accountsReceivable: validAR,
      accountsPayable: validAP,
      pendingRequisitions: Array.isArray(budgetRequisitions) ? budgetRequisitions.length : 0,
      lowStockItems: lowStockCountResult?.low_stock_item_count || 0,
      mtdComparison: {
        currentMTD: currentMTDSales,
        previousMTD: previousMTDSales,
        growth
      },
      netAccountsReceivable: validAR.net_accounts_receivable || 0,
      netAccountsPayable: validAP.net_accounts_payable || 0,
      latestPayrollSummary: latestPayrollResult || null,
      absentEmployeesToday: validAttendance.absent_days || 0,
      mtdGrossProfit: validMtdSales.gross_profit || 0,
      latestEmployeeTax: employeeTaxResult || {}, 
      projectDetails: Array.isArray(projectDetailsResult) ? projectDetailsResult : []
    };
  } catch (error) {
    console.error("Critical Dashboard Logic Failure:", error);
    return { 
      error: 'Dashboard calculation error', 
      details: error instanceof Error ? error.message : 'Unknown' 
    } as T.ApiError;
  }
}

// =================================================================
// === STOCK SNAPSHOTS ACTIONS ====================================
// =================================================================

export interface StockSnapshotParams {
  page?: number;
  page_size?: number;
  ordering?: string;
  search?: string;
  report_date?: string;
  [key: string]: any;
}

export const getStockSnapshots = async (
  params?: URLSearchParams | StockSnapshotParams,
): Promise<T.PaginatedStockSnapshotResponse | T.ApiError> => {
  let queryString = '';
  
  if (params) {
    if (params instanceof URLSearchParams) {
      queryString = `?${params.toString()}`;
    } else {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      queryString = `?${searchParams.toString()}`;
    }
  }

  try {
    const response = await apiFetch(`${stockSnapshotsEndpoint}${queryString}`);
    return response.json() as Promise<T.PaginatedStockSnapshotResponse>;
  } catch (error) {
    return { 
      error: 'Failed to fetch snapshots list', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    } as T.ApiError;
  }
};

export const fetchStockSnapshotById = async (id: number): Promise<T.StockSnapshot | T.ApiError> => {
  try {
    const response = await apiFetch(`${stockSnapshotsEndpoint}${id}/`);
    return response.json() as Promise<T.StockSnapshot>;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error fetching snapshot';
    return { 
      error: `Failed to fetch snapshot ${id}`, 
      details: msg 
    } as T.ApiError;
  }
};

export const generateStockSnapshot = async (report_date: string): Promise<T.StockSnapshot | T.ApiError> => {
  const formattedEndpoint = ensureTrailingSlash(stockSnapshotsEndpoint);
  try {
    const response = await apiFetch(`${formattedEndpoint}generate-snapshot/`, {
      method: 'POST',
      body: JSON.stringify({ report_date }),
    });
    return response.json() as Promise<T.StockSnapshot>;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error during generation';
    return { 
      error: 'Snapshot generation failed', 
      details: msg 
    } as T.ApiError;
  }
};

// =================================================================
// === UTILITY FUNCTIONS ===========================================
// =================================================================

// Cache for available reports
let availableReportsCache: Array<{value: string, label: string}> = [];

export const getAvailableReportTypes = async (): Promise<Array<{value: string, label: string}>> => {
  if (availableReportsCache.length > 0) {
    return availableReportsCache;
  }
  
  try {
    const response = await apiFetch(`${reportsEndpoint}`);
    const data = await response.json();
    
    if (data && typeof data === 'object' && 'available_reports' in data) {
      const reports = (data as any).available_reports || [];
      availableReportsCache = reports.map((reportType: string) => ({
        value: reportType,
        label: reportType.split('_').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ')
      }));
      return availableReportsCache;
    }
  } catch (error) {
    console.warn('Could not fetch available reports from API, using fallback');
  }
  
  // Fallback list matching your Django REPORT_MAPPING
  const fallbackReports = [
    { value: 'sales_summary', label: 'Sales Summary' },
    { value: 'product_performance', label: 'Product Performance' },
    { value: 'purchase_summary', label: 'Purchase Summary' },
    { value: 'inventory_valuation', label: 'Inventory Valuation' },
    { value: 'customer_ledger', label: 'Customer Ledger' },
    { value: 'supplier_ledger', label: 'Supplier Ledger' },
    { value: 'cash_flow', label: 'Cash Flow Summary' },
    { value: 'payroll_summary', label: 'Payroll Summary' },
    { value: 'attendance_summary', label: 'Attendance Summary' },
    { value: 'project_details', label: 'Project Details' },
    { value: 'project_transactions', label: 'Project Transactions' },
    { value: 'budget_requisitions', label: 'Budget Requisitions' },
    { value: 'branch_performance', label: 'Branch Performance' },
    { value: 'damaged_products', label: 'Damaged Products' },
    { value: 'project_financial_summary', label: 'Project Financial Summary' },
    { value: 'sales_trend', label: 'Sales Trend' },
    { value: 'accounts_receivable_summary', label: 'Accounts Receivable Summary' },
    { value: 'accounts_payable_summary', label: 'Accounts Payable Summary' },
    { value: 'tax_liability_report', label: 'Tax Liability Report' },
    { value: 'daily_pos_reconciliation', label: 'Daily POS Reconciliation' },
    { value: 'stock_audit_trail', label: 'Stock Audit Trail' },
    { value: 'aged_accounts_receivable', label: 'Aged Accounts Receivable' },
    { value: 'supplier_payment_analysis', label: 'Supplier Payment Analysis' },
    { value: 'employee_commission_summary', label: 'Employee Commission Summary' },
  ];
  
  availableReportsCache = fallbackReports;
  return fallbackReports;
};

export const getReportParameters = async (reportType: string): Promise<Array<{
  name: string;
  type: string;
  required: boolean;
  description: string;
}>> => {
  const parameters: Record<string, Array<any>> = {
    sales_summary: [
      { name: 'start_date', type: 'date', required: true, description: 'Start date' },
      { name: 'end_date', type: 'date', required: true, description: 'End date' },
      { name: 'branch_id', type: 'number', required: false, description: 'Branch ID' },
    ],
    customer_ledger: [
      { name: 'customer_id', type: 'number', required: true, description: 'Customer ID' },
    ],
    supplier_ledger: [
      { name: 'supplier_id', type: 'number', required: true, description: 'Supplier ID' },
    ],
    payroll_summary: [
      { name: 'period_id', type: 'number', required: true, description: 'Payroll Period ID' },
    ],
    branch_performance: [
      { name: 'branch_id', type: 'number', required: true, description: 'Branch ID' },
      { name: 'start_date', type: 'date', required: true, description: 'Start date' },
      { name: 'end_date', type: 'date', required: true, description: 'End date' },
    ],
    project_transactions: [
      { name: 'project_id', type: 'number', required: true, description: 'Project ID' },
      { name: 'start_date', type: 'date', required: false, description: 'Start date' },
      { name: 'end_date', type: 'date', required: false, description: 'End date' },
    ],
    stock_audit_trail: [
      { name: 'product_id', type: 'number', required: true, description: 'Product ID' },
      { name: 'warehouse_id', type: 'number', required: false, description: 'Warehouse ID' },
      { name: 'start_date', type: 'date', required: false, description: 'Start date' },
      { name: 'end_date', type: 'date', required: false, description: 'End date' },
    ],
    tax_liability_report: [
      { name: 'start_date', type: 'date', required: true, description: 'Start date' },
      { name: 'end_date', type: 'date', required: true, description: 'End date' },
    ],
    employee_commission_summary: [
      { name: 'start_date', type: 'date', required: true, description: 'Start date' },
      { name: 'end_date', type: 'date', required: true, description: 'End date' },
      { name: 'employee_id', type: 'number', required: false, description: 'Employee ID' },
    ],
    daily_pos_reconciliation: [
      { name: 'start_date', type: 'date', required: true, description: 'Start date' },
      { name: 'end_date', type: 'date', required: true, description: 'End date' },
      { name: 'branch_id', type: 'number', required: false, description: 'Branch ID' },
    ],
  };

  return parameters[reportType] || [
    { name: 'start_date', type: 'date', required: false, description: 'Start date' },
    { name: 'end_date', type: 'date', required: false, description: 'End date' },
  ];
};


/**
 * Clears the available reports cache
 */
export const clearReportsCache = async () => {
  availableReportsCache = [];
};

/**
 * Revalidates the reports cache
 */
export const revalidateReports = async () => {
  clearReportsCache();
  revalidatePath('/reports');
  revalidatePath('/reports/stock-snapshots');
  revalidatePath('/accounts/reports/dashboard');
  revalidatePath('/dashboard');
};

export async function getAllProjectsForReport(): Promise<{id: number; name: string}[] | T.ApiError> {
  try {
    // Call the existing endpoint from your 'projects' app
    const response = await apiFetch('projects/projects/'); 
    const data = await response.json();
    
    // The API returns a paginated response, e.g., { count: 5, next: null, results: [...] }
    // We only want the 'results' array.
    const projects: T.ProjectDetailsReport[] = data.results || [];
    
    // The dropdown only needs the ID and name, so we map the data to a simpler format.
    return projects.map(p => ({ id: p.id, name: p.name }));
    
  } catch (error) {
    console.error('Error fetching all projects for report:', error);
    // Return the standard ApiError object on failure
    return { 
      error: 'Failed to fetch project list.',
      details: error instanceof Error ? error.message : 'Unknown error'
    } as T.ApiError;
  }
}