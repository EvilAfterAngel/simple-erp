// app/(protected)/Sale/CustomerFollowUp/types.ts

import { z } from 'zod';

// --- Zod Schemas for Validation ---

// Helper schemas for date/time strings
// Fixed: Use more flexible date string parsing
const isoDateTimeString = z.string()
  .refine(val => !isNaN(Date.parse(val.replace(' ', 'T'))), {
    message: "Invalid date string"
  })
  .transform(val => {
    // Convert space-separated date to ISO format
    if (val.includes(' ')) {
      return new Date(val.replace(' ', 'T')).toISOString();
    }
    return val;
  })
  .optional();

// Fixed: Make date string more flexible and handle "N/A"
const dateString = z.string()
  .refine(val => val === 'N/A' || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Must be 'N/A' or in format YYYY-MM-DD"
  });

const dateStringOptional = dateString.optional();
const nullableDateString = dateString.nullable().optional();

// Alternative approach: Transform "N/A" to null
const completedDateSchema = z.string()
  .refine(val => val === 'N/A' || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Must be 'N/A' or in format YYYY-MM-DD"
  })
  .transform(val => val === 'N/A' ? null : val)
  .nullable()
  .optional();

// Schema for a single CustomerFollowUp item (read-only)
export const CustomerFollowUpSchema = z.object({
  id: z.number(),
  customer: z.number(),
  customer_name: z.string(),
  invoice: z.number().nullable(),
  invoice_number: z.string().nullable(),
  status: z.enum(['PENDING', 'COMPLETED', 'RESCHEDULED', 'CANCELLED']),
  followup_date: dateString.nullable(),
  completed_date: completedDateSchema, // Use the transformed schema
  notes: z.string().nullable(),
  satisfaction_level: z.enum(['VERY_HAPPY', 'HAPPY', 'NEUTRAL', 'UNHAPPY', 'VERY_UNHAPPY', 'N/A']),
  request_recontact: z.boolean(),
  return_likelihood: z.enum(['HIGH', 'MEDIUM', 'LOW', 'UNLIKELY', 'UNKNOWN']),
  created_by: z.number(),
  created_by_email: z.string(),
  created_at: isoDateTimeString,
  updated_at: isoDateTimeString,
});

// Schema for creating a new CustomerFollowUp (write-only) - unchanged
export const CreateCustomerFollowUpSchema = z.object({
  customer: z.number(),
  invoice: z.number().nullable().optional(),
  followup_date: dateStringOptional,
  notes: z.string().optional().nullable().default(''),
  satisfaction_level: z.enum(['N/A', 'VERY_HAPPY', 'HAPPY', 'NEUTRAL', 'UNHAPPY', 'VERY_UNHAPPY']).default('N/A'),
  request_recontact: z.boolean().default(false),
  return_likelihood: z.enum(['UNKNOWN', 'HIGH', 'MEDIUM', 'LOW', 'UNLIKELY']).default('UNKNOWN'),
  status: z.enum(['PENDING', 'COMPLETED', 'RESCHEDULED', 'CANCELLED']).optional(),
});

// Rest of the file remains the same...
export const PaginatedCustomerFollowUpSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(CustomerFollowUpSchema),
});

export const UpdateCustomerFollowUpSchema = CreateCustomerFollowUpSchema.partial();
export const RescheduleFollowUpSchema = z.object({
  new_followup_date: dateString,
});

export const MinimalInvoiceSchema = z.object({
  id: z.number(),
  invoice_number: z.string(),
});

// --- Types derived from Schemas ---
export type MinimalInvoice = z.infer<typeof MinimalInvoiceSchema>;
export type CustomerFollowUp = z.infer<typeof CustomerFollowUpSchema>;
export type PaginatedCustomerFollowUp = z.infer<typeof PaginatedCustomerFollowUpSchema>;
export type CreateCustomerFollowUpPayload = z.infer<typeof CreateCustomerFollowUpSchema>;
export type UpdateCustomerFollowUpPayload = z.infer<typeof UpdateCustomerFollowUpSchema>;
export type RescheduleFollowUpPayload = z.infer<typeof RescheduleFollowUpSchema>;

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}