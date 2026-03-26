// app/(protected)/Accounts/services/api.ts
"use client";

import { apiFetch } from "../actions/server-fetch";
import {
  CentralCash,
  Bank,
  BankAccount,
  MFSAccount,
  CashAccount,
  PettyCashAccount,
  PaymentTypeModel,
  AccountTransfer,
  Transaction,
  CreateExpensePayload,
  CreateIncomePayload,
  BankAdjustmentPayload,
  CreateTransferPayload,
  CreateCentralCashDepositPayload,
  CreateCentralCashWithdrawalPayload,
  CreateBankAccountPayload,
  CreateMFSAccountPayload,
  PaginatedResponse,
  SalesSummaryReport,
  CashFlowReport,
  TaxLiabilityReport,
  CustomerLedgerReport,
  SupplierLedgerReport,
  StockAuditTrailReport,
  AgedAccountsReceivableReport,
  DailyPOSReconciliationReport,
  BranchPerformanceReport,
  DamagedProductSummary,
  SupplierPaymentAnalysisReport,
  AccountAudit,
  DashboardData,
  CashInHandEntry,
  AccountBalanceData,
} from "../types/account-types";

/**
 * Unified API Service for Accounts Module
 * This provides a clean interface for all account-related API calls
 */
export class AccountsAPI {
  // ============================================
  // Central Cash
  // ============================================

  static async getCentralCashes(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<CentralCash>> {
    const response = await apiFetch(
      `transactions/central-cash/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getAllCentralCashes(): Promise<CentralCash[]> {
    const response = await apiFetch("transactions/central-cash/");
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  static async getCentralCash(id: number): Promise<CentralCash> {
    const response = await apiFetch(`transactions/central-cash/${id}/`);
    return response.json();
  }

  static async createCentralCash(data: {
    name: string;
    location: string;
  }): Promise<CentralCash> {
    const response = await apiFetch("transactions/central-cash/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async updateCentralCash(
    id: number,
    data: { name?: string; location?: string },
  ): Promise<CentralCash> {
    const response = await apiFetch(`transactions/central-cash/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async deleteCentralCash(id: number): Promise<void> {
    await apiFetch(`transactions/central-cash/${id}/`, { method: "DELETE" });
  }

  // ============================================
  // Banks
  // ============================================

  static async getBanks(
    params?: Record<string, string>,
  ): Promise<PaginatedResponse<Bank>> {
    const query = new URLSearchParams(params).toString();
    const response = await apiFetch(`transactions/banks/?${query}`);
    return response.json();
  }

  static async getAllBanks(): Promise<Bank[]> {
    const response = await apiFetch("transactions/banks/");
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  static async createBank(data: { name: string }): Promise<Bank> {
    const response = await apiFetch("transactions/banks/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ============================================
  // Bank Accounts
  // ============================================

  static async getBankAccounts(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<BankAccount>> {
    const response = await apiFetch(
      `transactions/bank-accounts/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getAllBankAccounts(): Promise<BankAccount[]> {
    const response = await apiFetch("transactions/bank-accounts/");
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  static async createBankAccount(
    data: CreateBankAccountPayload,
  ): Promise<BankAccount> {
    const response = await apiFetch("transactions/bank-accounts/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async updateBankAccount(
    id: number,
    data: Partial<CreateBankAccountPayload>,
  ): Promise<BankAccount> {
    const response = await apiFetch(`transactions/bank-accounts/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async deleteBankAccount(id: number): Promise<void> {
    await apiFetch(`transactions/bank-accounts/${id}/`, { method: "DELETE" });
  }

  // ============================================
  // MFS Accounts
  // ============================================

  static async getMFSAccounts(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<MFSAccount>> {
    const response = await apiFetch(
      `transactions/mfs-accounts/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getAllMFSAccounts(): Promise<MFSAccount[]> {
    const response = await apiFetch("transactions/mfs-accounts/");
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  static async createMFSAccount(
    data: CreateMFSAccountPayload,
  ): Promise<MFSAccount> {
    const response = await apiFetch("transactions/mfs-accounts/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ============================================
  // Cash Accounts
  // ============================================

  static async getCashAccounts(params?: {
    branch?: string;
  }): Promise<CashAccount[]> {
    const query = new URLSearchParams(params).toString();
    const response = await apiFetch(`transactions/cash-accounts/?${query}`);
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  // ============================================
  // Petty Cash Accounts
  // ============================================

  static async getPettyCashAccounts(params?: {
    branch?: string;
  }): Promise<PettyCashAccount[]> {
    const query = new URLSearchParams(params).toString();
    const response = await apiFetch(
      `transactions/petty-cash-accounts/?${query}`,
    );
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  // ============================================
  // Payment Types
  // ============================================

  static async getPaymentTypes(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<PaymentTypeModel>> {
    const response = await apiFetch(
      `transactions/payment-types/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getAllPaymentTypes(): Promise<PaymentTypeModel[]> {
    const response = await apiFetch("transactions/payment-types/");
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  // ============================================
  // Account Transfers
  // ============================================

  static async getTransfers(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<AccountTransfer>> {
    const response = await apiFetch(
      `transactions/account-transfers/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getTransfer(id: number): Promise<AccountTransfer> {
    const response = await apiFetch(`transactions/account-transfers/${id}/`);
    return response.json();
  }

  static async createTransfer(
    data: CreateTransferPayload,
  ): Promise<AccountTransfer> {
    const response = await apiFetch("transactions/account-transfers/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ============================================
  // Transactions
  // ============================================

  static async getTransactions(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<Transaction>> {
    const response = await apiFetch(
      `transactions/transactions/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getTransaction(id: string | number): Promise<Transaction> {
    const response = await apiFetch(`transactions/transactions/${id}/`);
    return response.json();
  }

  static async createExpense(data: CreateExpensePayload): Promise<Transaction> {
    const response = await apiFetch("transactions/expenses/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async createIncome(data: CreateIncomePayload): Promise<Transaction> {
    const response = await apiFetch("transactions/incomes/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async createBankAdjustment(
    data: BankAdjustmentPayload,
  ): Promise<Transaction> {
    const response = await apiFetch("transactions/bank-adjustments/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ============================================
  // Central Cash Operations
  // ============================================

  static async createDeposit(
    data: CreateCentralCashDepositPayload,
  ): Promise<any> {
    const response = await apiFetch("transactions/central-cash-deposits/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  static async createWithdrawal(
    data: CreateCentralCashWithdrawalPayload,
  ): Promise<any> {
    const response = await apiFetch("transactions/central-cash-withdrawals/", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  }

  // ============================================
  // Reports
  // ============================================

  static async generateLiveReport<T = any>(params: {
    report_type: string;
    [key: string]: any;
  }): Promise<T | { error: string }> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null)
        searchParams.append(key, String(value));
    });
    const response = await apiFetch(`reports/live/?${searchParams.toString()}`);
    return response.json();
  }

  static async getSalesSummary(params: {
    start_date: string;
    end_date: string;
    branch_id?: number;
  }): Promise<SalesSummaryReport> {
    return this.generateLiveReport({
      report_type: "sales_summary",
      ...params,
    }) as Promise<SalesSummaryReport>;
  }

  static async getCashFlow(params: {
    start_date: string;
    end_date: string;
    branch_id?: number;
  }): Promise<CashFlowReport> {
    return this.generateLiveReport({
      report_type: "cash_flow",
      ...params,
    }) as Promise<CashFlowReport>;
  }

  static async getTaxLiability(params: {
    start_date: string;
    end_date: string;
  }): Promise<TaxLiabilityReport> {
    return this.generateLiveReport({
      report_type: "tax_liability_report",
      ...params,
    }) as Promise<TaxLiabilityReport>;
  }

  static async getCustomerLedger(
    customer_id: number,
  ): Promise<CustomerLedgerReport> {
    return this.generateLiveReport({
      report_type: "customer_ledger",
      customer_id,
    }) as Promise<CustomerLedgerReport>;
  }

  static async getSupplierLedger(
    supplier_id: number,
  ): Promise<SupplierLedgerReport> {
    return this.generateLiveReport({
      report_type: "supplier_ledger",
      supplier_id,
    }) as Promise<SupplierLedgerReport>;
  }

  static async getStockAuditTrail(params: {
    product_id: number;
    warehouse_id?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<StockAuditTrailReport> {
    return this.generateLiveReport({
      report_type: "stock_audit_trail",
      ...params,
    }) as Promise<StockAuditTrailReport>;
  }

  static async getAgedReceivables(): Promise<AgedAccountsReceivableReport> {
    return this.generateLiveReport({
      report_type: "aged_accounts_receivable",
    }) as Promise<AgedAccountsReceivableReport>;
  }

  static async getPOSReconciliation(params: {
    start_date: string;
    end_date: string;
    branch_id?: number;
  }): Promise<DailyPOSReconciliationReport> {
    return this.generateLiveReport({
      report_type: "daily_pos_reconciliation",
      ...params,
    }) as Promise<DailyPOSReconciliationReport>;
  }

  static async getBranchPerformance(params: {
    branch_id: number;
    start_date: string;
    end_date: string;
  }): Promise<BranchPerformanceReport> {
    return this.generateLiveReport({
      report_type: "branch_performance",
      ...params,
    }) as Promise<BranchPerformanceReport>;
  }

  static async getDamagedProducts(params: {
    start_date: string;
    end_date: string;
    warehouse_id?: number;
  }): Promise<DamagedProductSummary> {
    return this.generateLiveReport({
      report_type: "damaged_products",
      ...params,
    }) as Promise<DamagedProductSummary>;
  }

  static async getSupplierPaymentAnalysis(): Promise<SupplierPaymentAnalysisReport> {
    return this.generateLiveReport({
      report_type: "supplier_payment_analysis",
    }) as Promise<SupplierPaymentAnalysisReport>;
  }

  // ============================================
  // Audit Trail
  // ============================================

  static async getAudits(
    params?: URLSearchParams,
  ): Promise<PaginatedResponse<AccountAudit>> {
    const response = await apiFetch(
      `transactions/account-audits/?${params?.toString() || ""}`,
    );
    return response.json();
  }

  static async getAudit(id: number): Promise<AccountAudit> {
    const response = await apiFetch(`transactions/account-audits/${id}/`);
    return response.json();
  }

  // ============================================
  // Dashboard
  // ============================================

  static async getDashboardData(): Promise<DashboardData> {
    const [balances, recentTransfers, cashInHand] = await Promise.all([
      this.getAccountBalances(),
      this.getRecentTransfers(),
      this.getCashInHand(new Date().toISOString().split("T")[0]),
    ]);
    return { balances, recentTransfers, cashInHand, summary: null as any };
  }

  static async getAccountBalances(): Promise<AccountBalanceData> {
    const endpoints = [
      "transactions/central-cash/",
      "transactions/bank-accounts/",
      "transactions/mfs-accounts/",
      "transactions/cash-accounts/",
      "transactions/petty-cash-accounts/",
    ];

    const responses = await Promise.all(
      endpoints.map((endpoint) => apiFetch(endpoint).then((r) => r.json())),
    );

    const sumBalances = (data: any): number => {
      const items = Array.isArray(data) ? data : data.results || [];
      return items.reduce(
        (acc: number, item: any) => acc + parseFloat(item.balance || "0"),
        0,
      );
    };

    return {
      centralCash: sumBalances(responses[0]),
      bankAccounts: sumBalances(responses[1]),
      mfsAccounts: sumBalances(responses[2]),
      branchCash: sumBalances(responses[3]) + sumBalances(responses[4]),
      total: 0,
    };
  }

  static async getRecentTransfers(
    limit: number = 5,
  ): Promise<AccountTransfer[]> {
    const params = new URLSearchParams({
      ordering: "-date",
      limit: limit.toString(),
    });
    const response = await apiFetch(
      `transactions/account-transfers/?${params.toString()}`,
    );
    const data = await response.json();
    return data.results || [];
  }

  static async getCashInHand(date: string): Promise<CashInHandEntry[]> {
    const response = await apiFetch(
      `transactions/reports/cash-in-hand/${date}/`,
    );
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }
}

export default AccountsAPI;
