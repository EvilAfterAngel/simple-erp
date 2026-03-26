// app/(protected)/Accounts/actions/account-actions.ts
"use server";

import {
  apiFetch,
  fetchPaginatedData,
  fetchListData,
  fetchItemById,
  createItem,
  updateItem,
  deleteItem,
} from "./server-fetch";
import {
  CentralCash,
  CentralCashDeposit,
  CentralCashWithdrawal,
  CreateCentralCashDepositPayload,
  CreateCentralCashWithdrawalPayload,
  PaginatedResponse,
  Bank,
  BankAccount,
  CreateBankAccountPayload,
  MFSAccount,
  CreateMFSAccountPayload,
  Transaction,
  CreateExpensePayload,
  CreateIncomePayload,
  BankAdjustmentPayload,
  CashAccount,
  PettyCashAccount,
  PaymentTypeModel,
  AvailableAccount,
  DailySalesReport,
  SupplierPaymentAnalysisReport,
  AccountTransfer,
  financialSummarySchema,
} from "../types/account-types";
import { CreateTransferPayload } from "../types/account-types";

// Central Cash Endpoints
const centralCashEndpoint = "transactions/central-cash/";
const centralCashDepositEndpoint = "transactions/central-cash-deposits/";
const centralCashWithdrawalEndpoint = "transactions/central-cash-withdrawals/";

// Bank Endpoints
const bankEndpoint = "transactions/banks/";
const bankAccountEndpoint = "transactions/bank-accounts/";

// MFS Account Endpoint
const mfsAccountEndpoint = "transactions/mfs-accounts/";

// Cash & Petty Cash Endpoints
const cashAccountEndpoint = "transactions/cash-accounts/";
const pettyCashAccountEndpoint = "transactions/petty-cash-accounts/";

// Payment Type Endpoint
const paymentTypeEndpoint = "transactions/payment-types/";

// Transaction Endpoints
const transactionEndpoint = "transactions/transactions/";
const expensesEndpoint = "transactions/expenses/";
const incomesEndpoint = "transactions/incomes/";
const bankAdjustmentEndpoint = "transactions/bank-adjustments/";

// Available Accounts Endpoint
const availableAccountsEndpoint = "transactions/available-accounts/";
// Account Transfers Endpoint
const accountTransferEndpoint = "transactions/account-transfers/";

// Report Endpoint
const reportsLiveEndpoint = "reports/live/";

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

// ============================================
// Central Cash CRUD
// ============================================

export async function getCentralCashes(
  params?: URLSearchParams,
): Promise<PaginatedResponse<CentralCash>> {
  return fetchPaginatedData<CentralCash>(centralCashEndpoint, params);
}

export async function getAllCentralCashes(): Promise<CentralCash[]> {
  return fetchListData<CentralCash>(centralCashEndpoint);
}

export async function getCentralCash(id: number): Promise<CentralCash> {
  return fetchItemById<CentralCash>(centralCashEndpoint, id);
}

export async function createCentralCash(data: {
  name: string;
  location: string;
}): Promise<CentralCash> {
  return createItem(centralCashEndpoint, data, "/Accounts");
}

export async function updateCentralCash(
  id: number,
  data: { name?: string; location?: string; is_active?: boolean },
): Promise<CentralCash> {
  return updateItem(centralCashEndpoint, id, data, "/Accounts");
}

export async function deleteCentralCash(id: number): Promise<void> {
  return deleteItem(centralCashEndpoint, id, "/Accounts");
}

export async function restoreCentralCash(id: number): Promise<CentralCash> {
  const formattedEndpoint = ensureTrailingSlash(centralCashEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/restore/`, {
    method: "POST",
  });
  return response.json();
}

// ============================================
// Central Cash Deposits
// ============================================

export async function getCentralCashDeposits(
  params?: URLSearchParams,
): Promise<PaginatedResponse<CentralCashDeposit>> {
  return fetchPaginatedData<CentralCashDeposit>(
    centralCashDepositEndpoint,
    params,
  );
}

export async function createCentralCashDeposit(
  data: CreateCentralCashDepositPayload,
): Promise<CentralCashDeposit> {
  return createItem(centralCashDepositEndpoint, data, "/Accounts/central-cash");
}

// ============================================
// Central Cash Withdrawals
// ============================================

export async function getCentralCashWithdrawals(
  params?: URLSearchParams,
): Promise<PaginatedResponse<CentralCashWithdrawal>> {
  return fetchPaginatedData<CentralCashWithdrawal>(
    centralCashWithdrawalEndpoint,
    params,
  );
}

export async function createCentralCashWithdrawal(
  data: CreateCentralCashWithdrawalPayload,
): Promise<CentralCashWithdrawal> {
  return createItem(
    centralCashWithdrawalEndpoint,
    data,
    "/Accounts/central-cash",
  );
}

// ============================================
// Central Cash Ledger
// ============================================

export async function getCentralCashLedger(
  accountId: number,
  page: number = 1,
  filters?: { start_date?: string; end_date?: string; print?: boolean },
): Promise<{
  count: number;
  next: string | null;
  previous: string | null;
  results: any[];
}> {
  const params = new URLSearchParams({ page: page.toString() });

  if (filters?.start_date) params.append("start_date", filters.start_date);
  if (filters?.end_date) params.append("end_date", filters.end_date);
  if (filters?.print) params.append("print", "true");

  const endpoint = `transactions/central-cash/${accountId}/ledger/?${params.toString()}`;
  const response = await apiFetch(endpoint);
  return response.json();
}

export async function getCentralCashLedgerDetail(
  accountId: number,
  transactionId: string | number,
): Promise<any> {
  const endpoint = `transactions/central-cash/${accountId}/ledger/${transactionId}/`;
  const response = await apiFetch(endpoint);
  return response.json();
}

// ============================================
// Bank Management
// ============================================

export async function getBanks(
  params?: Record<string, string>,
): Promise<PaginatedResponse<Bank>> {
  return fetchPaginatedData<Bank>(bankEndpoint, params);
}

export async function getAllBanks(): Promise<Bank[]> {
  return fetchListData<Bank>(bankEndpoint);
}

export async function createBank(data: { name: string }): Promise<Bank> {
  return createItem(bankEndpoint, data, "/Accounts/bank");
}

export async function updateBank(
  id: number,
  data: { name: string },
): Promise<Bank> {
  return updateItem(bankEndpoint, id, data, "/Accounts/bank");
}

export async function deleteBank(id: number): Promise<void> {
  return deleteItem(bankEndpoint, id, "/Accounts/bank");
}

// ============================================
// Bank Accounts
// ============================================

export async function getBankAccounts(
  params?: URLSearchParams,
): Promise<PaginatedResponse<BankAccount>> {
  return fetchPaginatedData<BankAccount>(bankAccountEndpoint, params);
}

export async function getAllBankAccounts(): Promise<BankAccount[]> {
  return fetchListData<BankAccount>(bankAccountEndpoint);
}

export async function createBankAccount(
  data: CreateBankAccountPayload,
): Promise<BankAccount> {
  return createItem(bankAccountEndpoint, data, "/Accounts/bank");
}

export async function updateBankAccount(
  id: number,
  data: Partial<CreateBankAccountPayload>,
): Promise<BankAccount> {
  return updateItem(bankAccountEndpoint, id, data, "/Accounts/bank");
}

export async function deleteBankAccount(id: number): Promise<void> {
  return deleteItem(bankAccountEndpoint, id, "/Accounts/bank");
}

// ============================================
// MFS Account Management
// ============================================

export async function getMFSAccounts(
  params?: URLSearchParams,
): Promise<PaginatedResponse<MFSAccount>> {
  return fetchPaginatedData<MFSAccount>(mfsAccountEndpoint, params);
}

export async function getAllMFSAccounts(): Promise<MFSAccount[]> {
  return fetchListData<MFSAccount>(mfsAccountEndpoint);
}

export async function createMFSAccount(
  data: CreateMFSAccountPayload,
): Promise<MFSAccount> {
  return createItem(mfsAccountEndpoint, data, "/Accounts/bank");
}

export async function updateMFSAccount(
  id: number,
  data: Partial<CreateMFSAccountPayload>,
): Promise<MFSAccount> {
  return updateItem(mfsAccountEndpoint, id, data, "/Accounts/bank");
}

export async function deleteMFSAccount(id: number): Promise<void> {
  return deleteItem(mfsAccountEndpoint, id, "/Accounts/bank");
}

// ============================================
// Cash Account Management
// ============================================

export async function getCashAccounts(params?: {
  branch?: string;
}): Promise<CashAccount[]> {
  const searchParams = new URLSearchParams();
  if (params?.branch) searchParams.append("branch", params.branch);
  return fetchListData<CashAccount>(cashAccountEndpoint, searchParams);
}

export async function getAllCashAccounts(): Promise<CashAccount[]> {
  return fetchListData<CashAccount>(cashAccountEndpoint);
}

// ============================================
// Petty Cash Account Management
// ============================================

export async function getPettyCashAccounts(params?: {
  branch?: string;
}): Promise<PettyCashAccount[]> {
  const searchParams = new URLSearchParams();
  if (params?.branch) searchParams.append("branch", params.branch);
  return fetchListData<PettyCashAccount>(
    pettyCashAccountEndpoint,
    searchParams,
  );
}

export async function getAllPettyCashAccounts(): Promise<PettyCashAccount[]> {
  return fetchListData<PettyCashAccount>(pettyCashAccountEndpoint);
}

// ============================================
// Payment Type Management
// ============================================

export async function getPaymentTypes(
  params?: URLSearchParams,
): Promise<PaginatedResponse<PaymentTypeModel>> {
  return fetchPaginatedData<PaymentTypeModel>(paymentTypeEndpoint, params);
}

export async function getAllPaymentTypes(): Promise<PaymentTypeModel[]> {
  return fetchListData<PaymentTypeModel>(paymentTypeEndpoint);
}

export async function createPaymentType(data: {
  name: string;
}): Promise<PaymentTypeModel> {
  return createItem(paymentTypeEndpoint, data, "/Accounts/bank");
}

export async function updatePaymentType(
  id: number,
  data: { name: string },
): Promise<PaymentTypeModel> {
  return updateItem(paymentTypeEndpoint, id, data, "/Accounts/bank");
}

export async function deletePaymentType(id: number): Promise<void> {
  return deleteItem(paymentTypeEndpoint, id, "/Accounts/bank");
}

// ============================================
// Available Accounts for Transactions
// ============================================

export async function getAvailableAccounts(
  paymentTypeName: string,
  context: string = "expense",
): Promise<AvailableAccount[]> {
  const params = new URLSearchParams({
    payment_type: paymentTypeName,
    context: context,
  });
  return fetchListData<AvailableAccount>(availableAccountsEndpoint, params);
}

// ============================================
// Project Accounts
// ============================================

export async function getProjectAccounts(): Promise<AvailableAccount[]> {
  try {
    const response = await apiFetch("projects/projects/");
    const data = await response.json();
    const projects = data.results || [];
    const filteredProjects = projects.filter((p: any) => p.account);

    return filteredProjects.map((p: any) => ({
      id: p.account.id,
      balance: p.account.balance,
      account_type: "Project Fund",
      account_name: p.account.name,
    }));
  } catch (error) {
    console.error("Failed to fetch project accounts:", error);
    return [];
  }
}

// ============================================
// Transaction Management
// ============================================

export async function getTransactions(
  params?: URLSearchParams,
): Promise<PaginatedResponse<Transaction>> {
  return fetchPaginatedData<Transaction>(transactionEndpoint, params);
}

export async function getTransaction(
  id: string | number,
): Promise<Transaction> {
  return fetchItemById<Transaction>(transactionEndpoint, id);
}

export async function createExpense(
  data: CreateExpensePayload,
): Promise<Transaction> {
  return createItem(expensesEndpoint, data, "/Accounts/transactions");
}

export async function createIncome(
  data: CreateIncomePayload,
): Promise<Transaction> {
  return createItem(incomesEndpoint, data, "/Accounts/transactions");
}

export async function createBankAdjustment(
  data: BankAdjustmentPayload,
): Promise<Transaction> {
  return createItem(bankAdjustmentEndpoint, data, "/Accounts/transactions");
}

// ============================================
// Report Actions
// ============================================

export async function generateLiveReport<T = any>(params: {
  report_type: string;
  [key: string]: any;
}): Promise<T | { error: string; details?: string }> {
  try {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null)
        searchParams.append(key, String(value));
    });

    const response = await apiFetch(
      `${reportsLiveEndpoint}?${searchParams.toString()}`,
    );
    return await response.json();
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Report generation failed",
    };
  }
}

// Sales Reports
export async function getSalesSummary(params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}) {
  return generateLiveReport({ report_type: "sales_summary", ...params });
}

export async function getProductPerformance(params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}) {
  return generateLiveReport({ report_type: "product_performance", ...params });
}

export async function getSalesTrend(params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}) {
  return generateLiveReport({ report_type: "sales_trend", ...params });
}

// Financial Reports
export async function getCashFlowSummary(params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}) {
  return generateLiveReport({ report_type: "cash_flow", ...params });
}

export async function getTaxLiabilityReport(params: {
  start_date: string;
  end_date: string;
}) {
  return generateLiveReport({ report_type: "tax_liability_report", ...params });
}

export async function getAccountsReceivableSummary() {
  return generateLiveReport({ report_type: "accounts_receivable_summary" });
}

export async function getAccountsPayableSummary() {
  return generateLiveReport({ report_type: "accounts_payable_summary" });
}

export async function getAgedAccountsReceivable() {
  return generateLiveReport({ report_type: "aged_accounts_receivable" });
}

// Ledger Reports
export async function getCustomerLedger(customer_id: number) {
  return generateLiveReport({ report_type: "customer_ledger", customer_id });
}

export async function getSupplierLedger(supplier_id: number) {
  return generateLiveReport({ report_type: "supplier_ledger", supplier_id });
}

// Inventory Reports
export async function getInventoryValuation(warehouse_id?: number) {
  return generateLiveReport({
    report_type: "inventory_valuation",
    warehouse_id,
  });
}

export async function getStockAuditTrail(params: {
  product_id: number;
  warehouse_id?: number;
  start_date?: string;
  end_date?: string;
}) {
  return generateLiveReport({ report_type: "stock_audit_trail", ...params });
}

export async function getDamagedProducts(params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}) {
  return generateLiveReport({ report_type: "damaged_products", ...params });
}

export async function getLowStockDetailed() {
  return generateLiveReport({ report_type: "low_stock_detailed" });
}

export async function getInventoryTurnover(params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}) {
  return generateLiveReport({ report_type: "inventory_turnover", ...params });
}

export async function getAgedInventory() {
  return generateLiveReport({ report_type: "aged_inventory" });
}

// HR & Payroll Reports
export async function getPayrollSummary(period_id: number) {
  return generateLiveReport({ report_type: "payroll_summary", period_id });
}

export async function getAttendanceSummary(params: {
  start_date: string;
  end_date: string;
  employee_id?: number;
  branch_id?: number;
}) {
  return generateLiveReport({ report_type: "attendance_summary", ...params });
}

export async function getEmployeeCommissionSummary(params: {
  start_date: string;
  end_date: string;
  employee_id?: number;
}) {
  return generateLiveReport({
    report_type: "employee_commission_summary",
    ...params,
  });
}

// Branch & POS Reports
export async function getBranchPerformance(params: {
  branch_id: number;
  start_date: string;
  end_date: string;
}) {
  return generateLiveReport({ report_type: "branch_performance", ...params });
}

export async function getDailyPOSReconciliation(params: {
  start_date: string;
  end_date: string;
  branch_id?: number;
}) {
  return generateLiveReport({
    report_type: "daily_pos_reconciliation",
    ...params,
  });
}

// Project Reports
export async function getProjectDetails(project_id?: number) {
  return generateLiveReport({ report_type: "project_details", project_id });
}

export async function getProjectTransactions(params: {
  project_id: number;
  start_date?: string;
  end_date?: string;
}) {
  return generateLiveReport({ report_type: "project_transactions", ...params });
}

// Purchase Reports
export async function getPurchaseOrderDetailed(params: {
  start_date: string;
  end_date: string;
  supplier_id?: number;
  warehouse_id?: number;
  status?: string;
}) {
  return generateLiveReport({
    report_type: "purchase_order_detailed",
    ...params,
  });
}

export async function getSupplierPerformance(params: {
  start_date: string;
  end_date: string;
}) {
  return generateLiveReport({ report_type: "supplier_performance", ...params });
}

export async function getStockMovementSummary(params: {
  start_date: string;
  end_date: string;
  warehouse_id?: number;
}) {
  return generateLiveReport({
    report_type: "stock_movement_summary",
    ...params,
  });
}

// ============================================
// Audit Trail Actions
// ============================================

const accountAuditEndpoint = "transactions/account-audits/";

export interface AccountAudit {
  id: number;
  user: string | null;
  content_type: number;
  content_type_model: string;
  object_id: string;
  action: string;
  timestamp: string;
  changes: Record<string, any> | null;
  content_object_details: any;
}

export async function getAccountAudits(
  params?: URLSearchParams,
): Promise<PaginatedResponse<any>> {
  return fetchPaginatedData(accountAuditEndpoint, params);
}

export async function getAccountAudit(id: number): Promise<any> {
  return fetchItemById(accountAuditEndpoint, id);
}

export async function getAuditsForObject(
  contentTypeId: number,
  objectId: number,
): Promise<PaginatedResponse<any>> {
  const params = new URLSearchParams({
    content_type: String(contentTypeId),
    object_id: String(objectId),
  });
  return getAccountAudits(params);
}

export async function getDailySalesReport(
  start_date: string,
  end_date: string,
): Promise<DailySalesReport> {
  const response = await apiFetch(
    `transactions/reports/daily-sales/${start_date}/${end_date}/`,
  );
  return response.json();
}

export async function getSupplierPaymentAnalysis(): Promise<SupplierPaymentAnalysisReport> {
  const result = await generateLiveReport({
    report_type: "supplier_payment_analysis",
  });

  // Check if the result has an error property (meaning it's an error response)
  if (result && typeof result === "object" && "error" in result) {
    throw new Error(result.error);
  }

  return result as SupplierPaymentAnalysisReport;
}
// ============================================
// Account Transfers
// ============================================

export async function getAccountTransfers(
  params?: URLSearchParams,
): Promise<PaginatedResponse<AccountTransfer>> {
  return fetchPaginatedData<AccountTransfer>(accountTransferEndpoint, params);
}

export async function getAccountTransfer(id: number): Promise<AccountTransfer> {
  return fetchItemById<AccountTransfer>(accountTransferEndpoint, id);
}

export async function createAccountTransfer(
  data: CreateTransferPayload,
): Promise<AccountTransfer> {
  return createItem(accountTransferEndpoint, data, "/Accounts/transfers");
}

export const getFinancialSummary = async (
  branchId: number,
  startDate: string,
  endDate: string,
) => {
  const res = await apiFetch(
    `transactions/financial-summary/${branchId}/${startDate}/${endDate}/`,
  );
  const data = await res.json();
  return financialSummarySchema.parse(data);
};