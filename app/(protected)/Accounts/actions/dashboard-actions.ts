// app/(protected)/Accounts/actions/dashboard-actions.ts
"use server";

import { fetchListData, fetchPaginatedData, apiFetch } from "./server-fetch";
import { generateLiveReport } from "./account-actions";
import {
  AccountBalanceData,
  CashInHandEntry,
  AccountTransfer,
  DashboardData,
  SalesSummaryReport,
  InventoryValuationReport,
  AccountsReceivableSummary,
  AccountsPayableSummary,
  ProductPerformanceReportItem,
  CashFlowReport,
  DashboardSummary,
  SalesTrendDataPoint,
} from "../types/account-types";

const accountTransferEndpoint = "transactions/account-transfers/";

// ============================================
// Account Balances
// ============================================

export async function getAccountBalances(): Promise<AccountBalanceData> {
  try {
    const endpoints = [
      "transactions/central-cash/",
      "transactions/bank-accounts/",
      "transactions/mfs-accounts/",
      "transactions/cash-accounts/",
      "transactions/petty-cash-accounts/",
    ];

    const responses = await Promise.all(
      endpoints.map((endpoint) => fetchListData(endpoint)),
    );

    const [centralCash, bankAccounts, mfsAccounts, cashAccounts, pettyCash] =
      responses;

    const sumBalances = (accounts: any[]): number => {
      return accounts.reduce(
        (acc, account) => acc + parseFloat(account.balance || "0"),
        0,
      );
    };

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
    console.error("Failed to fetch account balances:", error);
    return {
      centralCash: 0,
      bankAccounts: 0,
      mfsAccounts: 0,
      branchCash: 0,
      total: 0,
    };
  }
}

// ============================================
// Recent Transfers
// ============================================

export async function getRecentTransfers(
  limit: number = 5,
): Promise<AccountTransfer[]> {
  try {
    const params = new URLSearchParams({
      ordering: "-date",
      limit: limit.toString(),
    });
    const data = await fetchPaginatedData<AccountTransfer>(
      accountTransferEndpoint,
      params,
    );
    return data.results;
  } catch (error) {
    console.error("Failed to fetch recent transfers:", error);
    return [];
  }
}

// ============================================
// Cash In Hand Report
// ============================================

export async function getCashInHand(date: string): Promise<CashInHandEntry[]> {
  try {
    const response = await apiFetch(
      `transactions/reports/cash-in-hand/${date}/`,
    );
    const data = await response.json();
    const list = Array.isArray(data) ? data : data.results || [];
    return list.map((item: any) => ({
      ...item,
      opening_balance: parseFloat(item.opening_balance || "0"),
      received_amount: parseFloat(item.received_amount || "0"),
      deposit_amount: parseFloat(item.deposit_amount || "0"),
      closing_balance: parseFloat(item.closing_balance || "0"),
    }));
  } catch (error) {
    console.error("Failed to fetch cash in hand:", error);
    return [];
  }
}

// ============================================
// Dashboard Summary (Core Metrics)
// ============================================

export async function getDashboardSummary(
  targetDate: string,
): Promise<DashboardSummary> {
  try {
    // Fetch all required data in parallel
    const [
      salesSummary,
      inventoryValuation,
      accountsReceivable,
      accountsPayable,
    ] = await Promise.all([
      generateLiveReport<SalesSummaryReport>({
        report_type: "sales_summary",
        start_date: targetDate,
        end_date: targetDate,
      }),
      generateLiveReport<InventoryValuationReport>({
        report_type: "inventory_valuation",
      }),
      generateLiveReport<AccountsReceivableSummary>({
        report_type: "accounts_receivable_summary",
      }),
      generateLiveReport<AccountsPayableSummary>({
        report_type: "accounts_payable_summary",
      }),
    ]);

    // Get low stock count
    const lowStockResult = await generateLiveReport<{
      low_stock_item_count: number;
    }>({
      report_type: "low_stock_count",
    });
    const lowStockItems =
      "error" in lowStockResult ? 0 : lowStockResult.low_stock_item_count || 0;

    return {
      salesSummary: "error" in salesSummary ? null : salesSummary,
      inventoryValuation:
        "error" in inventoryValuation ? null : inventoryValuation,
      accountsReceivable:
        "error" in accountsReceivable ? null : accountsReceivable,
      accountsPayable: "error" in accountsPayable ? null : accountsPayable,
      lowStockItems,
    };
  } catch (error) {
    console.error("Failed to fetch dashboard summary:", error);
    return {
      salesSummary: null,
      inventoryValuation: null,
      accountsReceivable: null,
      accountsPayable: null,
      lowStockItems: 0,
    };
  }
}

// ============================================
// Complete Dashboard Data (for Reports Dashboard)
// ============================================

export async function getCompleteDashboardData(
  targetDate: string,
): Promise<DashboardData> {
  try {
    // Get MTD data for comparison
    const currentDate = new Date(targetDate);
    const startOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1,
    );
    const startOfLastMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - 1,
      1,
    );
    const endOfLastMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      0,
    );

    const currentMTDStart = formatDate(startOfMonth);
    const lastMonthStart = formatDate(startOfLastMonth);
    const lastMonthEnd = formatDate(endOfLastMonth);

    // Fetch all required data in parallel
    const [
      salesSummary,
      inventoryValuation,
      accountsReceivable,
      accountsPayable,
      productPerformance,
      cashFlow,
      currentMTDSales,
      previousMTDSales,
      lowStockResult,
      salesTrend,
    ] = await Promise.all([
      generateLiveReport<SalesSummaryReport>({
        report_type: "sales_summary",
        start_date: targetDate,
        end_date: targetDate,
      }),
      generateLiveReport<InventoryValuationReport>({
        report_type: "inventory_valuation",
      }),
      generateLiveReport<AccountsReceivableSummary>({
        report_type: "accounts_receivable_summary",
      }),
      generateLiveReport<AccountsPayableSummary>({
        report_type: "accounts_payable_summary",
      }),
      generateLiveReport<ProductPerformanceReportItem[]>({
        report_type: "product_performance",
        start_date: targetDate,
        end_date: targetDate,
      }),
      generateLiveReport<CashFlowReport>({
        report_type: "cash_flow",
        start_date: targetDate,
        end_date: targetDate,
      }),
      generateLiveReport<SalesSummaryReport>({
        report_type: "sales_summary",
        start_date: currentMTDStart,
        end_date: targetDate,
      }),
      generateLiveReport<SalesSummaryReport>({
        report_type: "sales_summary",
        start_date: lastMonthStart,
        end_date: lastMonthEnd,
      }),
      generateLiveReport<{ low_stock_item_count: number }>({
        report_type: "low_stock_count",
      }),
      generateLiveReport<SalesTrendDataPoint[]>({
        report_type: "sales_trend",
        start_date: formatDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)),
        end_date: targetDate,
      }),
    ]);

    // Calculate MTD comparison growth
    const currentMTD =
      "error" in currentMTDSales ? 0 : currentMTDSales.net_sales;
    const previousMTD =
      "error" in previousMTDSales ? 0 : previousMTDSales.net_sales;
    const growth =
      previousMTD > 0 ? ((currentMTD - previousMTD) / previousMTD) * 100 : 0;

    // Get low stock items count
    const lowStockItems =
      "error" in lowStockResult ? 0 : lowStockResult.low_stock_item_count || 0;

    // Pending requisitions (simplified - fetch from actual API if needed)
    const pendingRequisitions = 0;

    return {
      salesSummary: "error" in salesSummary ? null : salesSummary,
      inventoryValuation:
        "error" in inventoryValuation ? null : inventoryValuation,
      accountsReceivable:
        "error" in accountsReceivable ? null : accountsReceivable,
      accountsPayable: "error" in accountsPayable ? null : accountsPayable,
      productPerformance:
        "error" in productPerformance ? [] : productPerformance,
      cashFlow:
        "error" in cashFlow
          ? {
              start_date: targetDate,
              end_date: targetDate,
              branch_id: null,
              total_inflow: 0,
              details_inflow: {
                customer_payments_received: 0,
                other_income: 0,
              },
              total_outflow: 0,
              details_outflow: {
                supplier_payments_made: 0,
                operating_expenses: 0,
                payroll_paid: 0,
                customer_refunds_paid: 0,
              },
              net_cash_flow: 0,
            }
          : cashFlow,
      pendingRequisitions,
      lowStockItems,
      mtdComparison: {
        currentMTD,
        previousMTD,
        growth,
      },
      salesTrend: "error" in salesTrend ? [] : salesTrend,
    };
  } catch (error) {
    console.error("Failed to fetch complete dashboard data:", error);
    // Return default values
    return {
      salesSummary: null,
      inventoryValuation: null,
      accountsReceivable: null,
      accountsPayable: null,
      productPerformance: [],
      cashFlow: {
        start_date: targetDate,
        end_date: targetDate,
        branch_id: null,
        total_inflow: 0,
        details_inflow: { customer_payments_received: 0, other_income: 0 },
        total_outflow: 0,
        details_outflow: {
          supplier_payments_made: 0,
          operating_expenses: 0,
          payroll_paid: 0,
          customer_refunds_paid: 0,
        },
        net_cash_flow: 0,
      },
      pendingRequisitions: 0,
      lowStockItems: 0,
      mtdComparison: { currentMTD: 0, previousMTD: 0, growth: 0 },
      salesTrend: [],
    };
  }
}

// Helper function to format date
function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}
