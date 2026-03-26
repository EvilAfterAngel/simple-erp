// app/(protected)/Sale/dailyreports/types/dailysalereportsTypes.ts
import { z } from "zod";

// Payment received schema
export const PaymentReceivedSchema = z.object({
  invoice_number: z.string(),
  customer_name: z.string(),
  customer_phone: z.string(),
  payment_type: z.string(),
  amount_received: z.number(),
  delivery_status: z.string(),
});

// Summary schema
export const DailySalesSummarySchema = z.object({
  total_cash_sale: z.number(),
  total_other_payment_sale: z.number(),
  gross_sales_payments: z.number(),
  net_sales_revenue: z.number(),
});

// Main daily sales report schema
export const DailySalesReportSchema = z.object({
  branch: z.string(),
  report_date: z.string(),
  summary: DailySalesSummarySchema,
  payments_received_today: z.array(PaymentReceivedSchema),
});

// Paginated response schema
export const PaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(itemSchema),
  });

// Types
export type PaymentReceived = z.infer<typeof PaymentReceivedSchema>;
export type DailySalesSummary = z.infer<typeof DailySalesSummarySchema>;
export type DailySalesReport = z.infer<typeof DailySalesReportSchema>;
export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};
