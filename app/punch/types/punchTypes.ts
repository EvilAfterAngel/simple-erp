// app/kiosk/types/punchTypes.ts
import { z } from 'zod';

// =================================================================
// --- Core & Shared Types ---
// These types are used by multiple flows.
// =================================================================

export const KioskActionEnum = z.enum([
    'clock_in',
    'clock_out',
    'start_break',
    'end_break',
]);
export type KioskAction = z.infer<typeof KioskActionEnum>;

// =================================================================
// --- Types for UNIVERSAL Scanner Flow ---
// Used by the public kiosk page that scans employee QR codes.
// The browser sends simple data; the backend handles all security.
// =================================================================

// Schema for the data sent FROM the browser TO the server
export const universalKioskRequestSchema = z.object({
  uid: z.string(),
  branch_id: z.number().int().positive(),
  action: KioskActionEnum, // Re-using the enum for consistency
});
export type UniversalKioskRequest = z.infer<typeof universalKioskRequestSchema>;

// Schema for the simple success response FROM the server TO the browser
export const universalKioskResponseSchema = z.object({
  status: z.literal('success'),
  action: z.string(),
  employee_name: z.string(),
});
export type UniversalKioskResponse = z.infer<typeof universalKioskResponseSchema>;


// =================================================================
// --- Types for DEDICATED Kiosk Flow (with HMAC Signature) ---
// These are used if you have a device with its own saved API key.
// The browser/device itself is responsible for creating a secure signature.
// =================================================================

// --- Credentials for a dedicated kiosk ---
export const kioskCredentialsSchema = z.object({
    apiKey: z.string(),
    secretKey: z.string(),
});
export type KioskCredentials = z.infer<typeof kioskCredentialsSchema>;

// --- Request/Response for a dedicated kiosk ---
export interface KioskStatusRequest {
    uid: string;
}

export interface KioskActionRequest {
    uid: string;
    action: KioskAction;
}

// --- Schemas for validating complex responses from the backend ---
const clockInOutPairSchema = z.object({
    clock_in: z.string().datetime().nullable(),
    clock_out: z.string().datetime().nullable(),
});

const breakPairSchema = z.object({
    break_start: z.string().datetime(),
    break_end: z.string().datetime().nullable(),
});

const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    branch: z.string(),
    clock_in_out_times: z.array(clockInOutPairSchema),
    break_start_end_times: z.array(breakPairSchema),
    status: z.string(), // Using z.string() is safer if backend statuses change
    timestamp: z.string().datetime(),
    last_modified: z.string().datetime(),
    total_hours: z.number(),
    overtime_hours: z.number(),
});

export const kioskActionResponseSchema = z.object({
    status: z.literal('success'),
    action: z.string(),
    employee_name: z.string(),
    attendance: attendanceApiSchema,
});
export type KioskActionResponse = z.infer<typeof kioskActionResponseSchema>;

export const kioskStatusResponseSchema = z.object({
    employee_name: z.string(),
    employee_emp_id: z.string(),
    is_clocked_in: z.boolean(),
    is_on_break: z.boolean(),
    todays_attendance: attendanceApiSchema.nullable(),
});
export type KioskStatusResponse = z.infer<typeof kioskStatusResponseSchema>;