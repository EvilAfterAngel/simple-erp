// app\HR-Department\types\kioskTypes.ts
import { z } from 'zod';

import { attendanceApiSchema } from './AttendanceTypes';

// --- Enums and Action Types ---
export const KioskActionEnum = z.enum([
    'clock_in',
    'clock_out',
    'start_break',
    'end_break',
]);
export type KioskAction = z.infer<typeof KioskActionEnum>;

// --- Request Payloads ---
export interface KioskStatusRequest {
    uid: string;
}

export interface KioskActionRequest {
    uid: string;
    action: KioskAction;
}

export interface KioskPunchRequest {
    uid: string;
}

// --- Response Payloads & Zod Schemas ---

// Zod schema to validate the response from POST /kiosk/status/
export const kioskStatusResponseSchema = z.object({
    employee_name: z.string(),
    employee_emp_id: z.string(),
    is_clocked_in: z.boolean(),
    is_on_break: z.boolean(),
    todays_attendance: attendanceApiSchema.nullable(),
});
export type KioskStatusResponse = z.infer<typeof kioskStatusResponseSchema>;


// Zod schema to validate the response from POST /kiosk/action/
export const kioskActionResponseSchema = z.object({
    status: z.literal('success'),
    action: z.string(),
    employee_name: z.string(),
    attendance: attendanceApiSchema,
});
export type KioskActionResponse = z.infer<typeof kioskActionResponseSchema>;

// Zod schema for Kiosk Device representation (from admin/kiosks/ list)
export const kioskDeviceSchema = z.object({
    id: z.number(),
    branch: z.number().nullable(),
    branch_name: z.string().optional().nullable(),
    name: z.string().min(1, 'Name is required'),
    api_key: z.string(),
    is_active: z.boolean(),
    created_at: z.string(),
});
export type KioskDevice = z.infer<typeof kioskDeviceSchema>;

// Zod schema for Kiosk Device form creation/update
export const kioskDeviceFormSchema = z.object({
    name: z.string().min(3, { message: 'Device name must be at least 3 characters long.' }),
    branch: z.number({
        invalid_type_error: "That's not a valid branch ID.",
    })
    .refine((val) => val !== 0, { message: 'Please select a branch.', path: ['branch'] }),
    is_active: z.boolean().default(true),
})
.required({
    name: true,
    branch: true,
});

export type KioskDeviceCreatePayload = z.infer<typeof kioskDeviceFormSchema>;

// --- Type for Credentials ---
export interface KioskCredentials {
    apiKey: string;
    secretKey: string;
}

// --- Response Schema for getKioskDeviceByBranch ---
export const kioskCredentialsSchema = z.object({
    apiKey: z.string(),
    secretKey: z.string(),
});
export type KioskCredentialsResponse = z.infer<typeof kioskCredentialsSchema>;

// --- Response schema for performKioskPunch ---
export interface KioskPunchResponse {
    status: string;
    action: string;
    employee_name: string;
    timestamp: string;
    attendance: any;
}

// Add a more lenient schema for kiosk responses to handle backend inconsistencies
export const kioskActionResponseLenientSchema = z.object({
    status: z.string(),
    action: z.string(),
    employee_name: z.string(),
    attendance: z.any(), // Use any to avoid validation errors
});

export type KioskActionResponseLenient = z.infer<typeof kioskActionResponseLenientSchema>;