// app/attendance/types/kioskTypes.ts
import { z } from 'zod';

import { attendanceApiSchema } from './attendanceTypes';

export const KioskActionEnum = z.enum([
    'clock_in',
    'clock_out',
    'start_break',
    'end_break',
]);
export type KioskAction = z.infer<typeof KioskActionEnum>;

// === REQUEST PAYLOADS ===
export interface KioskStatusRequest {
    uid: string;
}

export interface KioskActionRequest {
    uid: string;
    action: KioskAction;
}

// === RESPONSE PAYLOADS & ZOD SCHEMAS ===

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

export const kioskDeviceFormSchema = z.object({
    name: z.string().min(3, 'Device name must be at least 3 characters long.'),
    branch: z.number({
        required_error: 'Please select a branch.',
        invalid_type_error: "That's not a valid branch ID."
    }),
    
    is_active: z.boolean().default(true),
});

export type KioskDeviceCreatePayload = z.infer<typeof kioskDeviceFormSchema>;