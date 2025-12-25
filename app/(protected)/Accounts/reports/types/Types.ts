// app/reports/types/Types.ts

export interface MonthlyTaxableIncome {
    monthly_tax: number; // The calculated monthly tax
    annual_taxable_income: number; // The input annual income
}
// ------------------------------

export interface ReportDashboardData extends DashboardSummary {
    inventoryValuation: any;
    lowStockItems: any;
    pendingRequisitions: any;
    cashFlow: any;
    mtdComparison: any;
    salesSummary: any;
    accountsPayable: any;
    accountsReceivable: any;
    productPerformance: any[];
    salesTrend: SalesTrendDataPoint[];
    latestPayrollSummary: PayrollSummaryReport | null; 
    absentEmployeesToday: number;
    latestEmployeeTax: MonthlyTaxableIncome | null;
}

// =================================================================
// === COMMON TYPES ================================================
// =================================================================

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiSuccess {
  success: boolean;
  message: string;
  data?: any;
}

export interface ApiError {
  error: string;
  details?: string;
  available_reports?: string[];
}

export interface ReportDateRangeParams {
  start_date?: string | null;
  end_date?: string | null;
  branch_id?: number | null;
  supplier_id?: number | null;
  warehouse_id?: number | null;
  employee_id?: number | null;
  project_id?: number | null;
  period_id?: number | null;
  product_id?: number | null;
  customer_id?: number | null;
  report_type?: string;
}

// =================================================================
// === SALES & PRODUCT TYPES ======================================
// =================================================================

export interface ProductPerformanceReportItem {
  product_name: string;
  product_sku: string;
  units_sold: number;
  total_revenue: number;
  product_id?: number | string;
  average_unit_price?: number;
}

export type ProductPerformanceReport = ProductPerformanceReportItem[];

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

export interface SalesTrendDataPoint {
  date: string;
  sales: number;
}

// =================================================================
// === PURCHASE & INVENTORY TYPES =================================
// =================================================================

export interface PurchaseSummaryReport {
  start_date: string;
  end_date: string;
  supplier_id: number | null;
  warehouse_id: number | null;
  total_purchases: number;
  total_returns_to_supplier: number;
  net_purchases: number;
}

export interface InventoryValuationReport {
  warehouse_id: number | null;
  generated_at: string;
  total_value: number;
  total_units: number;
}

export interface DamagedProductSummary {
  start_date: string;
  end_date: string;
  warehouse_id: number | null;
  total_quantity_damaged: number;
  distinct_products_damaged: number;
}

// =================================================================
// === LEDGER TYPES (UPDATED) =====================================
// =================================================================

export interface LedgerDetailEntry {
  timestamp: string;
  reference_id: number;
  reference_type: string;
  transaction_type: string;
  description: string;
  debit: string;
  credit: string;
  payment_details: {
    amount: number;
    method: string;
  } | null;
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

export interface CustomerLedgerReport {
  customer_id: number;
  customer_name: string;
  maintained_total_sales_amount: string; // API returns string
  maintained_total_paid_by_customer: string; // API returns string
  maintained_current_due_balance: string; // API returns string
  calculated_final_balance_from_ledger: string; // API returns string
  we_owe_customer: string; // API returns string
  customer_owes_us: string; // API returns string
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

// =================================================================
// === FINANCIAL TYPES ============================================
// =================================================================

export interface CashFlowInflowDetails {
  customer_payments_received: number;
  other_income: number;
}

export interface CashFlowOutflowDetails {
  supplier_payments_made: number;
  operating_expenses: number;
  payroll_paid: number;
  customer_refunds_paid: number;
}

export interface CashFlowReport {
  start_date: string;
  end_date: string;
  branch_id: number | null;
  total_inflow: number;
  details_inflow: CashFlowInflowDetails;
  total_outflow: number;
  details_outflow: CashFlowOutflowDetails;
  net_cash_flow: number;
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

// =================================================================
// === TAX TYPES ==================================================
// =================================================================

export interface TaxLiabilityBreakdown {
  gross_sales: number;
  vat_collected: number;
  tax_collected: number;
}

export interface PurchaseTaxBreakdown {
  gross_purchases: number;
  vat_paid: number;
  tax_paid: number;
}

export interface TaxLiabilitySummary {
  total_output_tax: number;
  total_input_tax: number;
  net_tax_liability: number;
  is_refundable: boolean;
}

export interface TaxLiabilityReport {
  start_date: string;
  end_date: string;
  tax_summary: TaxLiabilitySummary;
  sales_breakdown: TaxLiabilityBreakdown;
  purchase_breakdown: PurchaseTaxBreakdown;
}

// =================================================================
// === RECONCILIATION TYPES =======================================
// =================================================================

export interface ReconciliationMethodDetail {
  amount: number;
  count: number;
}

export interface ReconciliationBranchDetail {
  branch_name: string;
  total_received: number;
  methods: Record<string, ReconciliationMethodDetail> | ReconciliationMethodDetail[];
}

export interface DailyReconciliationDay {
  date: string;
  day_total_received: number;
  branches: ReconciliationBranchDetail[];
}

export interface DailyPOSReconciliationReport {
  start_date: string;
  end_date: string;
  grand_total_received: number;
  daily_breakdown: DailyReconciliationDay[];
}

// =================================================================
// === STOCK & INVENTORY AUDIT TYPES ==============================
// =================================================================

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

export interface StockAuditTrailReport {
  product_name: string;
  product_sku: string;
  current_physical_stock: number;
  audit_start_date: string | null;
  audit_end_date: string | null;
  total_net_change_in_period: number;
  movements: StockMovementDetail[];
}

// =================================================================
// === AGING & PAYMENT ANALYSIS TYPES =============================
// =================================================================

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

export interface AgedAccountsReceivableSummary {
  total_due: number;
  total_bucket_0_30: number;
  total_bucket_31_60: number;
  total_bucket_61_90: number;
  total_bucket_90_plus: number;
}

export interface AgedAccountsReceivableReport {
  generated_at: string;
  today: string;
  summary: AgedAccountsReceivableSummary;
  details: AgedAccountsReceivableDetail[];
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

export interface SupplierPaymentAnalysisReport {
  generated_at: string;
  average_time_to_pay_days: number;
  total_completed_pos_analyzed: number;
  details: SupplierPaymentDetail[];
}

// =================================================================
// === HR & PAYROLL TYPES =========================================
// =================================================================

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

// =================================================================
// === PROJECT MANAGEMENT TYPES ===================================
// =================================================================

export interface RequisitionJustification {
  title: string;
  content: string;
}

export interface RequisitionSummary {
  status: string;
  count: number;
  total_requested: number;
}

export interface RequisitionDetails {
  id: number;
  title: string;
  requested_amount: number;
  status: string;
  requested_by: string;
  approved_by: string | null;
  created_at: string;
  justifications: RequisitionJustification[];
}

export interface ProjectDetailsReport {
  id: number;
  name: string;
  description: string;
  status: string;
  creator: string;
  members: string[];
  funding_source: string | null;
  project_account_balance: number;
  total_income: number;
  total_expense: number;
  net_profit_loss: number;
  created_at: string;
  requisitions_summary: RequisitionSummary[];
  requisitions_details: RequisitionDetails[];
}

export interface ProjectTransaction {
  entry_id: number;
  entry_type: string;
  title: string;
  amount: number;
  created_at: string;
  created_by: string;
  transaction_id: number;
  transaction_type: string;
  payment_type: string;
  transaction_notes?: string | null;
  cheque_number?: string | null;
  cheque_status?: string | null;
  account_details: string;
  transaction_user?: string | null;
  transaction_branch?: string | null;
}

export interface BudgetRequisition {
  id: number;
  project_name: string;
  title: string;
  requested_amount: number;
  status: string;
  requested_by: string;
  approved_by: string | null;
  created_at: string;
  justifications: RequisitionJustification[];
}

export interface ProjectFinancialSummary {
  project_id: number;
  project_name: string;
  project_status: string;
  current_fund_balance: number;
  total_income: number;
  total_expense: number;
  net_profit_loss: number;
  generated_at: string;
}

// =================================================================
// === BRANCH PERFORMANCE =========================================
// =================================================================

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

// =================================================================
// === STOCK SNAPSHOT TYPES =======================================
// =================================================================

export interface StockReportItem {
  product_name: string;
  product_sku: string;
  warehouse_name: string;
  quantity: number;
}

export interface StockSnapshot {
  id: number;
  report_date: string;
  created_at: string;
  created_by_email: string | null;
  items: StockReportItem[];
}

export type PaginatedStockSnapshotResponse = PaginatedResponse<StockSnapshot>;

// =================================================================
// === LOW STOCK & DASHBOARD TYPES ================================
// =================================================================

export interface LowStockCountReport {
  low_stock_item_count: number;
}

export interface DashboardSummary {
  salesSummary: SalesSummaryReport;
  inventoryValuation: InventoryValuationReport;
  productPerformance: ProductPerformanceReportItem[];
  cashFlow: CashFlowReport;
  accountsReceivable: AccountsReceivableSummary; 
  accountsPayable: AccountsPayableSummary;  
  pendingRequisitions: number;
  lowStockItems: number;
  mtdComparison: {
    currentMTD: number;
    previousMTD: number;
    growth: number;
  };
  netAccountsReceivable: number;
  netAccountsPayable: number;
  latestPayrollSummary: PayrollSummaryReport | null;
  absentEmployeesToday: number;
  mtdGrossProfit: number;
  latestEmployeeTax: MonthlyTaxableIncome | null;
  projectDetails?: ProjectDetailsReport[];
}

// =================================================================
// === REPORT RESPONSE UNION TYPE =================================
// =================================================================

export type ReportResponse = 
  | SalesSummaryReport
  | ProductPerformanceReport
  | PurchaseSummaryReport
  | InventoryValuationReport
  | CustomerLedgerReport
  | SupplierLedgerReport
  | CashFlowReport
  | PayrollSummaryReport
  | AttendanceSummaryReport
  | ProjectDetailsReport[]
  | ProjectTransaction[]
  | BudgetRequisition[]
  | BranchPerformanceReport
  | ProjectFinancialSummary
  | DamagedProductSummary
  | SalesTrendDataPoint[]
  | AccountsReceivableSummary
  | AccountsPayableSummary
  | DailyPOSReconciliationReport
  | StockAuditTrailReport
  | TaxLiabilityReport
  | AgedAccountsReceivableReport
  | SupplierPaymentAnalysisReport
  | EmployeeCommissionSummaryReport;

// =================================================================
// === API HOOK TYPES =============================================
// =================================================================

export interface ReportHookConfig {
  report_type: string;
  params?: Partial<ReportDateRangeParams>;
  enabled?: boolean;
}