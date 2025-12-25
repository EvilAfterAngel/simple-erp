// app\(protected)\Sale\dailyreports\types\DailyReportsTypes.ts
import { z } from 'zod';
import { pettyCashDailyOverviewSchema } from './pettycashreportTypes';

// Zod Schemas for validation
export const paymentTypeBreakdownSchema = z.object({
  payment_type__name: z.string(),
  total_amount: z.number(),
});

export const paymentReceivedSchema = z.object({
  invoice_number: z.string(),
  customer_name: z.string(),
  customer_phone: z.string(),
  amount_received: z.number(),
  payment_type: z.string(),
  delivery_status: z.string(), // Added new field
});

export const reportSummarySchema = z.object({
  net_sales_revenue: z.number(),
  gross_sales_payments: z.number(),
  total_refund_payments: z.number(),
  total_cash_sale: z.number(),
  total_other_payment_sale: z.number(),
});

// Update these when you have actual data structure
export const processedReturnSchema = z.object({
  // Example structure - update based on your API
  return_id: z.string().optional(),
  invoice_number: z.string().optional(),
  return_amount: z.number().optional(),
  return_date: z.string().optional(),
});

export const processedExchangeSchema = z.object({
  // Example structure - update based on your API
  exchange_id: z.string().optional(),
  original_invoice: z.string().optional(),
  new_invoice: z.string().optional(),
  exchange_date: z.string().optional(),
});

export const dailySalesReportSchema = z.object({
  report_date: z.string(),
  branch: z.string(),
  summary: reportSummarySchema,
  sales_breakdown_by_payment_type: z.array(paymentTypeBreakdownSchema),
  payments_received_today: z.array(paymentReceivedSchema),
  processed_returns: z.array(processedReturnSchema),
  processed_exchanges: z.array(processedExchangeSchema),
  petty_cash_overview: pettyCashDailyOverviewSchema.optional(), // Add petty cash overview
});

export const paginatedDailySalesReportsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(dailySalesReportSchema),
});

// TypeScript Types (inferred from Zod schemas - no duplication!)
export type PaymentTypeBreakdown = z.infer<typeof paymentTypeBreakdownSchema>;
export type PaymentReceived = z.infer<typeof paymentReceivedSchema>;
export type ReportSummary = z.infer<typeof reportSummarySchema>;
export type ProcessedReturn = z.infer<typeof processedReturnSchema>;
export type ProcessedExchange = z.infer<typeof processedExchangeSchema>;
export type DailySalesReport = z.infer<typeof dailySalesReportSchema>;
export type PaginatedDailySalesReports = z.infer<typeof paginatedDailySalesReportsSchema>;

// Query Parameters (not part of response, so separate interface)
export interface DailySalesReportQueryParams {
  branch_id: number;
  date: string; // Format: YYYY-MM-DD
  page?: number;
  page_size?: number;
  include_petty_cash?: boolean; // Whether to include petty cash data
}

// API Response Type (for consistency in your API calls)
export interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

// For the specific API response
export type DailySalesReportResponse = ApiResponse<DailySalesReport>;
export type PaginatedDailySalesReportResponse = ApiResponse<PaginatedDailySalesReports>;

// Optional: If you want to create more specific types for delivery status
export type DeliveryStatus = 'Delivered' | 'Pending' | 'Cancelled' | 'In Transit' | string;

// Optional: You can create a stricter schema for payment received with delivery status enum
export const paymentReceivedWithDeliveryStatusSchema = paymentReceivedSchema.extend({
  delivery_status: z.enum(['Delivered', 'Pending', 'Cancelled', 'In Transit']).or(z.string()),
});

export type PaymentReceivedWithDeliveryStatus = z.infer<typeof paymentReceivedWithDeliveryStatusSchema>;