// app/(protected)/Accounts/types/account-types.ts

import z from "zod";
import {
  ACCOUNT_TYPES,
  PAYMENT_TYPES,
  TRANSACTION_TYPES,
  AUDIT_ACTIONS,
} from "../core/constants";

// Export the types from constants for use in this file
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export type PaymentType = (typeof PAYMENT_TYPES)[number];
export type TransactionType = (typeof TRANSACTION_TYPES)[number];
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// ============================================
// Account Types
// ============================================

export interface CentralCash {
  id: number;
  name: string;
  location: string;
  balance: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  updated_by?: number;
}

export interface Bank {
  id: number;
  name: string;
  is_active?: boolean;
}

export interface BankAccount {
  id: number;
  bank: number;
  bank_details: Bank;
  account_name: string;
  account_number: string;
  balance: string;
  is_default_clearing_account: boolean;
  is_active?: boolean;
}

export interface MFSAccount {
  id: number;
  provider_name: string;
  account_number: string;
  balance: string;
  is_active?: boolean;
}

export interface CashAccount {
  id: number;
  balance: string;
  branch: number;
  branch_name: string;
  branch_details: {
    id: number;
    name: string;
  };
  is_active?: boolean;
}

export interface PettyCashAccount {
  id: number;
  balance: string;
  branch: number;
  branch_name: string;
  branch_details?: {
    id: number;
    name: string;
  };
  is_active?: boolean;
}

export interface PaymentTypeModel {
  id: number;
  name: string;
  is_active?: boolean;
}

export interface AvailableAccount {
  id: number;
  balance: string;
  account_type: string;
  account_name: string;
  provider_name?: string;
  account_number?: string;
  branch_name?: string;
  branch?: number;
}

// ============================================
// Payload Types (for API requests)
// ============================================

export interface CreateBankAccountPayload {
  bank: number;
  account_name: string;
  account_number: string;
  is_default_clearing_account?: boolean;
}

export interface CreateMFSAccountPayload {
  provider_name: string;
  account_number: string;
}

export interface CreateCentralCashDepositPayload {
  central_cash: number;
  amount: number;
  notes?: string | null;
}

export interface CreateCentralCashWithdrawalPayload {
  central_cash: number;
  amount: number;
  notes?: string | null;
}

export interface CreateTransferPayload {
  branch_name: string;
  user: number;
  amount: number;
  from_account: TransferAccount;
  to_account: TransferAccount;
  notes?: string;
}

export interface CreateExpensePayload {
  branch: number;
  amount: number;
  notes?: string | null;
  payment_type_name: string;
  account_identifier: string;
}

export interface CreateIncomePayload {
  branch: number;
  amount: number;
  notes?: string | null;
  payment_type_name: string;
  account_identifier: string;
}

export interface BankAdjustmentPayload {
  account_type: "bank" | "mfs";
  account_id: number;
  branch: number;
  adjustment_type: "charge" | "credit";
  amount: number;
  notes: string;
  date?: string;
}

// ============================================
// Transfer Types
// ============================================

export interface AccountTransfer {
  id: number;
  branch: number;
  branch_name: string;
  user: string;
  date: string;
  amount: string;
  notes: string | null;
  from_account_id: number;
  from_account_type: string;
  from_account_display: string;
  to_account_id: number;
  to_account_type: string;
  to_account_display: string;
}

export type TransferAccount =
  | { account_type: "Cash" }
  | { account_type: "Petty Cash" }
  | { account_type: "Central Cash"; account_name: string }
  | {
      account_type: "Bank Transfer";
      account_name: string;
      account_number?: string;
    }
  | { account_type: "Card"; account_name: string }
  | { account_type: "Cheque"; account_name: string }
  | {
      account_type: "Mobile Payment";
      account_number: string;
      provider_name: string;
    }
  | { account_type: "Project Fund"; account_name: string };

// ============================================
// Transaction Types
// ============================================

export interface Transaction {
  id: string | number;
  branch: {
    id: number;
    name: string;
    phone_number?: string;
    address?: string;
  };
  user: {
    id: number;
    email: string;
    full_name: string | null;
    emp_id?: string | null;
  } | null;
  date: string;
  amount: string;
  transaction_type: TransactionType;
  payment_type: {
    id: number;
    name: string;
  };
  notes: string | null;
  has_balance_updated: boolean;
  supplier_details: string | null;
  bank_account?: BankAccount | null;
  mfs_account?: MFSAccount | null;
  cash_account?: CashAccount | null;
  petty_cash_account?: PettyCashAccount | null;
  project_account?: {
    id: number;
    name: string;
    balance: string;
    account_name?: string;
  } | null;
  project?: {
    id: number;
    name: string;
    code?: string;
  } | null;
  supplier?: { id: number; supplier_name: string } | null;
  content_type_model: string | null;
  source_object_id: string | number | null;
  source_object_display: any;
  cheque_number?: string | null;
  cheque_status?: "pending" | "cleared" | "rejected" | null;
  is_active?: boolean;
  deleted_at?: string | null;
  created_by?: string | number | null;
  updated_by?: string | number | null;
  created_at?: string;
  updated_at?: string;
}

// ============================================
// Central Cash Operations (Response Types)
// ============================================

export interface CentralCashDeposit {
  id: number;
  central_cash_name: string;
  user_email: string;
  date: string;
  amount: string;
  notes?: string | null;
}

export interface CentralCashWithdrawal {
  id: number;
  central_cash_name: string;
  user_email: string;
  date: string;
  amount: string;
  notes?: string | null;
}

// ============================================
// Report Types
// ============================================

export interface SalesSummaryReport {
  start_date: string;
  end_date: string;
  branch_id: number | null;
  total_gross_sales: number;
  total_returns_value: number;
  net_sales: number;
  cost_of_goods_sold: number;
  gross_profit: number;
  total_items_sold: number;
  total_items_returned: number;
}

export interface CashFlowReport {
  start_date: string;
  end_date: string;
  branch_id: number | null;
  total_inflow: number;
  details_inflow: {
    customer_payments_received: number;
    other_income: number;
  };
  total_outflow: number;
  details_outflow: {
    supplier_payments_made: number;
    operating_expenses: number;
    payroll_paid: number;
    customer_refunds_paid: number;
  };
  net_cash_flow: number;
}

export interface TaxLiabilityReport {
  start_date: string;
  end_date: string;
  tax_summary: {
    total_output_tax: number;
    total_input_tax: number;
    net_tax_liability: number;
    is_refundable: boolean;
  };
  sales_breakdown: {
    gross_sales: number;
    vat_collected: number;
    tax_collected: number;
  };
  purchase_breakdown: {
    gross_purchases: number;
    vat_paid: number;
    tax_paid: number;
  };
}

export interface CustomerLedgerReport {
  customer_id: number;
  customer_name: string;
  maintained_total_sales_amount: string;
  maintained_total_paid_by_customer: string;
  maintained_current_due_balance: string;
  calculated_final_balance_from_ledger: string;
  we_owe_customer: string;
  customer_owes_us: string;
  total_transactions_in_ledger: number;
  generated_at: string;
  ledger_details: LedgerDetailEntry[];
}

export interface SupplierLedgerReport {
  supplier_id: number;
  supplier_name: string;
  maintained_total_purchased: string;
  maintained_total_paid: string;
  maintained_total_due: string;
  calculated_final_balance_from_ledger: string;
  we_owe_supplier: string;
  supplier_owes_us: string;
  total_transactions_in_ledger: number;
  generated_at: string;
  ledger_details: LedgerDetailEntry[];
}

export interface LedgerDetailEntry {
  timestamp: string;
  reference_id: number;
  reference_type: string;
  transaction_type: string;
  description: string;
  debit: string;
  credit: string;
  payment_details: { amount: number; method: string } | null;
  running_balance: string;
  invoice_number: string;
  invoice_id: number;
  invoice_due_amount_at_time: string;
  total_invoice_amount: string | null;
  invoice_total_paid: string | null;
  po_number: string | null;
  po_id: number | null;
  po_due_amount_after_tx: string | null;
  linked_transaction_type: string | null;
}

export interface StockAuditTrailReport {
  product_name: string;
  product_sku: string;
  current_physical_stock: number;
  audit_start_date: string | null;
  audit_end_date: string | null;
  total_net_change_in_period: number;
  movements: StockMovementDetail[];
}

export interface StockMovementDetail {
  date_time: string;
  movement_type: string;
  warehouse: string;
  quantity_change: number;
  unit_value: number;
  total_value_impact: number;
  reference: string;
  user: string;
  running_period_quantity: number;
}

export interface AgedAccountsReceivableReport {
  generated_at: string;
  today: string;
  summary: {
    total_due: number;
    total_bucket_0_30: number;
    total_bucket_31_60: number;
    total_bucket_61_90: number;
    total_bucket_90_plus: number;
  };
  details: AgedAccountsReceivableDetail[];
}

export interface AgedAccountsReceivableDetail {
  customer_name: string;
  invoice_number: string;
  invoice_date: string;
  total_invoice_value: number;
  total_paid: number;
  current_due: number;
  days: number;
  bucket_0_30: number;
  bucket_31_60: number;
  bucket_61_90: number;
  bucket_90_plus: number;
}

export interface DailyPOSReconciliationReport {
  start_date: string;
  end_date: string;
  grand_total_received: number;
  daily_breakdown: DailyReconciliationDay[];
}

export interface DailyReconciliationDay {
  date: string;
  day_total_received: number;
  branches: ReconciliationBranchDetail[];
}

export interface ReconciliationBranchDetail {
  branch_name: string;
  total_received: number;
  methods: Record<string, ReconciliationMethodDetail>;
}

export interface ReconciliationMethodDetail {
  amount: number;
  count: number;
}

export interface BranchPerformanceReport {
  branch_id: number;
  start_date: string;
  end_date: string;
  net_sales: number;
  cost_of_goods_sold: number;
  gross_profit: number;
  operating_expenses: number;
  payroll_expenses: number;
  total_operating_profit: number;
}

export interface InventoryValuationReport {
  warehouse_id: number | null;
  generated_at: string;
  total_value: number;
  total_units: number;
}

export interface AccountsReceivableSummary {
  total_sales_outstanding: number;
  total_paid_received: number;
  net_accounts_receivable: number;
}

export interface AccountsPayableSummary {
  total_purchases_liability: number;
  total_paid_made: number;
  net_accounts_payable: number;
}

export interface DamagedProductSummary {
  start_date: string;
  end_date: string;
  warehouse_id: number | null;
  total_quantity_damaged: number;
  distinct_products_damaged: number;
}

export interface SupplierPaymentAnalysisReport {
  generated_at: string;
  average_time_to_pay_days: number;
  total_completed_pos_analyzed: number;
  details: SupplierPaymentDetail[];
}

export interface SupplierPaymentDetail {
  po_number: string;
  supplier_name: string;
  order_date: string;
  po_total: number;
  total_paid: number;
  remaining_due: number;
  status: string;
  last_payment_date: string | null;
  time_to_pay_days: number | null;
  first_payment_method: string;
}

export interface SalesTrendDataPoint {
  date: string;
  sales: number;
}

export interface ProductPerformanceReportItem {
  product_name: string;
  product_sku: string;
  units_sold: number;
  total_revenue: number;
  product_id?: number | string;
  average_unit_price?: number;
}

export interface DailySalesReport {
  branches: string[];
  daily_sales: {
    [date: string]: {
      [branch: string]: number;
    };
  };
}

// ============================================
// Audit Types
// ============================================

export interface AccountAudit {
  id: number;
  user: string | null;
  content_type: number;
  content_type_model: string;
  object_id: string;
  action: AuditAction;
  timestamp: string;
  changes: Record<string, any> | null;
  content_object_details: any;
}

// ============================================
// Dashboard Types
// ============================================

export interface AccountBalanceData {
  centralCash: number;
  bankAccounts: number;
  mfsAccounts: number;
  branchCash: number;
  total: number;
}

export interface CashInHandEntry {
  branch: string;
  opening_balance: number;
  received_amount: number;
  deposit_amount: number;
  closing_balance: number;
}

export interface DashboardSummary {
  salesSummary: SalesSummaryReport | null;
  inventoryValuation: InventoryValuationReport | null;
  accountsReceivable: AccountsReceivableSummary | null;
  accountsPayable: AccountsPayableSummary | null;
  lowStockItems: number;
}

export interface DashboardData {
  salesSummary: SalesSummaryReport | null;
  inventoryValuation: InventoryValuationReport | null;
  accountsReceivable: AccountsReceivableSummary | null;
  accountsPayable: AccountsPayableSummary | null;
  productPerformance: ProductPerformanceReportItem[];
  cashFlow: CashFlowReport;
  pendingRequisitions: number;
  lowStockItems: number;
  mtdComparison: { currentMTD: number; previousMTD: number; growth: number };
  salesTrend: SalesTrendDataPoint[];
}

// ============================================
// Common Types
// ============================================

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiError {
  error: string;
  details?: string;
  available_reports?: string[];
}

export interface ReportDateRangeParams {
  start_date?: string;
  end_date?: string;
  branch_id?: number | null;
  supplier_id?: number | null;
  warehouse_id?: number | null;
  employee_id?: number | null;
  project_id?: number | null;
  period_id?: number | null;
  product_id?: number | null;
  customer_id?: number | null;
}

// ============================================
// Type Guards
// ============================================

export function isTransaction(obj: any): obj is Transaction {
  return (
    obj &&
    typeof obj === "object" &&
    "transaction_type" in obj &&
    "branch" in obj
  );
}

export function isAccountTransfer(obj: any): obj is AccountTransfer {
  return obj && typeof obj === "object" && "from_account_display" in obj;
}

export const financialSummarySchema = z.object({
  total_sales: z.number(),
  total_supplier_payments: z.number(),
  total_expenses: z.number(),
  total_other_income: z.number(),
});

export type FinancialSummary = z.infer<typeof financialSummarySchema>;

export interface PayrollSummaryReport {
  period_id: number;
  total_gross_earnings: number;
  total_deductions: number;
  total_net_pay: number;
  total_bonus_paid: number;
  total_overtime_paid: number;
  employee_count: number;
}

export interface AttendanceSummaryReport {
  start_date: string;
  end_date: string;
  employee_id: number | null;
  branch_id: number | null;
  total_hours_worked: number;
  total_overtime_hours: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
}

export interface EmployeeCommissionDetail {
  employee_id: number;
  employee_name: string;
  total_sales_generated: number;
  total_cogs: number;
  gross_profit_generated: number;
  calculated_commission: number;
}

export interface EmployeeCommissionSummaryReport {
  start_date: string;
  end_date: string;
  commission_rate_applied: number;
  details: EmployeeCommissionDetail[];
}