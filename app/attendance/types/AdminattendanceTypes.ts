// app/attendance/types/AdminattendanceTypes.ts

import { z } from 'zod';
import { AttendanceStatus, AttendanceStatusChoices, createPaginatedResponseSchema } from './commonTypes';

// Re-export all types from the manager level. This is the foundation.
export * from './ManagerattendanceTypes';

// ===================================================================
// API REQUEST & PAYLOAD TYPES (What the frontend sends to the backend)
// ===================================================================

export interface CreateAttendanceRecordRequest {
    employee: number;
    timestamp: string;
    status?: AttendanceStatus;
    total_hours?: number;
    overtime_hours?: number;
    clock_in_out_times?: { clock_in: string | null; clock_out: string | null; }[];
    break_start_end_times?: { break_start: string; break_end: string; }[];
}

export type UpdateAttendanceRecordRequest = Partial<CreateAttendanceRecordRequest>;

export interface CreatePaidLeaveRequest {
    employee: number;
    year: number;
    max_sick_leave?: number;
    max_annual_leave?: number;
    max_casual_leave?: number;
    max_holiday_pay?: number;
}

export type UpdatePaidLeaveRequest = Omit<Partial<CreatePaidLeaveRequest>, 'employee' | 'year'>;

export interface CreateGlobalHolidayRequest {
    name: string;
    start_date: string;
    end_date: string;
    description?: string | null;
    is_paid?: boolean;
}

export type UpdateGlobalHolidayRequest = Partial<CreateGlobalHolidayRequest>;

export interface CreateEmployeeScheduleRequest {
    employee: number;
    day_of_week: number; // CORRECTED: API expects a number (0-6)
    start_time: string;
    end_time: string;
    effective_start_date?: string | null;
    effective_end_date?: string | null;
}

export type UpdateEmployeeScheduleRequest = Partial<Omit<CreateEmployeeScheduleRequest, 'employee'>>;

export interface CreateKioskDeviceRequest {
    name: string;
    branch?: number | null;
    is_active?: boolean;
}

export type UpdateKioskDeviceRequest = Partial<CreateKioskDeviceRequest>;

export interface BulkUpdateKioskStatusRequest {
    kiosk_ids: number[];
    is_active: boolean;
}

export interface BackfillReportsRequest {
    start_date: string;
    end_date: string;
}

// ===================================================================
// API RESPONSE TYPES (Specific shapes the backend returns)
// ===================================================================

export interface KioskDevice {
    id: number;
    branch: number | null;
    branch_name: string;
    name: string;
    api_key: string;
    is_active: boolean;
    created_at: string;
}

export interface KioskDeviceOnCreateResponse extends KioskDevice {
    secret_key: string; // The secret key is only returned on creation
}

export interface KioskKeyRegenerationResponse {
    api_key: string;
    secret_key: string;
    message: string;
}

// ===================================================================
// ZOD SCHEMAS FOR API VALIDATION (To parse incoming backend data)
// ===================================================================

export const kioskDeviceApiSchema = z.object({
    id: z.number(),
    branch: z.number().nullable(),
    branch_name: z.string(),
    name: z.string(),
    api_key: z.string(),
    is_active: z.boolean(),
    created_at: z.string().datetime(),
});

export const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceApiSchema);

export const kioskDeviceOnCreateSchema = kioskDeviceApiSchema.extend({
    secret_key: z.string(),
});


// ===================================================================
// ZOD SCHEMAS FOR FORM VALIDATION (For use in frontend forms)
// ===================================================================

export const attendanceRecordFormSchema = z.object({
    // CORRECTED: Coerce to a number first, then validate with min(1) for required positive ID
    employee: z.coerce.number().min(1, { message: "An employee must be selected." }),
    timestamp: z.string().datetime({ message: "A valid date and time for the record is required." }),
    status: z.enum(AttendanceStatusChoices),
});

export const paidLeaveFormSchema = z.object({
    // CORRECTED: Apply the same pattern here
    employee: z.coerce.number().min(1, { message: "An employee must be selected." }),
    year: z.coerce.number().int().min(2020, "Year must be valid.").max(2100, "Year must be valid."),
    max_sick_leave: z.coerce.number().min(0, "Cannot be negative.").optional().default(0),
    max_annual_leave: z.coerce.number().min(0, "Cannot be negative.").optional().default(0),
    max_casual_leave: z.coerce.number().min(0, "Cannot be negative.").optional().default(0),
    max_holiday_pay: z.coerce.number().min(0, "Cannot be negative.").optional().default(0),
});

export type PaidLeaveFormData = z.infer<typeof paidLeaveFormSchema>;

export const globalHolidayFormSchema = z.object({
    name: z.string().min(3, "Holiday name must be at least 3 characters."),
    start_date: z.string().min(1, "Start date is required."),
    end_date: z.string().min(1, "End date is required."),
    description: z.string().optional(),
    is_paid: z.boolean().optional().default(true),
}).refine(data => new Date(data.end_date) >= new Date(data.start_date), {
    message: "End date cannot be before the start date.",
    path: ["end_date"],
});

export type GlobalHolidayFormData = z.infer<typeof globalHolidayFormSchema>;

export const employeeScheduleFormSchema = z.object({
  // CORRECTED: Apply the same pattern here
  employee: z.coerce.number().min(1, { message: "An employee must be selected." }),
  day_of_week: z.coerce.number().int().min(0).max(6),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  end_time: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  effective_start_date: z.string().nullable().optional(),
  effective_end_date: z.string().nullable().optional(),
}).refine(d => d.end_time > d.start_time, {
  message: "End time must be after start time.",
  path: ["end_time"],
}).refine(d => {
  if (d.effective_start_date && d.effective_end_date) {
    return new Date(d.effective_end_date) >= new Date(d.effective_start_date);
  }
  return true;
}, {
  message: "Effective end date cannot be before the start date.",
  path: ["effective_end_date"],
});

export type EmployeeScheduleFormData = z.infer<typeof employeeScheduleFormSchema>;

export const kioskDeviceFormSchema = z.object({
    name: z.string().min(3, "Device name must be at least 3 characters."),
    branch: z.coerce.number().optional().nullable(),
    is_active: z.boolean().optional().default(true),
});

export type KioskDeviceFormData = z.infer<typeof kioskDeviceFormSchema>;

export const backfillReportsFormSchema = z.object({
    start_date: z.string().min(1, "Start date is required."),
    end_date: z.string().min(1, "End date is required."),
}).refine(data => new Date(data.end_date) >= new Date(data.start_date), {
    message: "End date cannot be before the start date.",
    path: ["end_date"],
});

export type BackfillReportsFormData = z.infer<typeof backfillReportsFormSchema>;