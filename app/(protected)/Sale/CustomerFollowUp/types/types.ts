// app/(protected)/Sale/CustomerFollowUp/types/types.ts
import { z } from "zod";

// Helper for date strings (YYYY-MM-DD)
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: "Date must be in YYYY-MM-DD format",
  })
  .nullable();

// Helper for datetime strings (ISO format)
const dateTimeString = z.string().datetime().optional();

// Schema for a single CustomerFollowUp item (read-only)
export const CustomerFollowUpSchema = z.object({
  id: z.number(),
  customer: z.number(),
  customer_name: z.string(),
  invoice: z.number().nullable(),
  invoice_number: z.string().nullable(),
  status: z.enum(["PENDING", "COMPLETED", "RESCHEDULED", "CANCELLED"]),
  followup_date: dateString,
  completed_date: dateString,
  notes: z.string().nullable(),
  satisfaction_level: z.enum([
    "VERY_HAPPY",
    "HAPPY",
    "NEUTRAL",
    "UNHAPPY",
    "VERY_UNHAPPY",
    "N/A",
  ]),
  request_recontact: z.boolean(),
  return_likelihood: z.enum(["HIGH", "MEDIUM", "LOW", "UNLIKELY", "UNKNOWN"]),
  created_by: z.number(),
  created_by_email: z.string().email().optional(),
  created_at: dateTimeString,
  updated_at: dateTimeString.optional(),
});

// Schema for creating a new CustomerFollowUp
export const CreateCustomerFollowUpSchema = z.object({
  // FIXED: Removed invalid options, just use z.number()
  customer: z.number(),
  invoice: z.number().nullable().optional(),
  followup_date: dateString.optional(),
  notes: z.string().optional().default(""),
  satisfaction_level: z
    .enum(["VERY_HAPPY", "HAPPY", "NEUTRAL", "UNHAPPY", "VERY_UNHAPPY", "N/A"])
    .default("N/A"),
  request_recontact: z.boolean().default(false),
  return_likelihood: z
    .enum(["HIGH", "MEDIUM", "LOW", "UNLIKELY", "UNKNOWN"])
    .default("UNKNOWN"),
});

// Schema for paginated response
export const PaginatedCustomerFollowUpSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(CustomerFollowUpSchema),
});

// Schema for updates
export const UpdateCustomerFollowUpSchema =
  CreateCustomerFollowUpSchema.partial();

// Schema for rescheduling
export const RescheduleFollowUpSchema = z.object({
  new_followup_date: dateString,
});

// Schema for minimal invoice (for dropdowns)
export const MinimalInvoiceSchema = z.object({
  id: z.number(),
  invoice_number: z.string(),
});

// --- Type Exports ---
export type MinimalInvoice = z.infer<typeof MinimalInvoiceSchema>;
export type CustomerFollowUp = z.infer<typeof CustomerFollowUpSchema>;
export type PaginatedCustomerFollowUp = z.infer<
  typeof PaginatedCustomerFollowUpSchema
>;
export type CreateCustomerFollowUpPayload = z.infer<typeof CreateCustomerFollowUpSchema>;
export type UpdateCustomerFollowUpPayload = z.infer<
  typeof UpdateCustomerFollowUpSchema
>;
export type RescheduleFollowUpPayload = z.infer<
  typeof RescheduleFollowUpSchema
>;

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
