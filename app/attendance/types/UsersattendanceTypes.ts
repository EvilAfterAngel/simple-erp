//app\attendance\types\UsersattendanceTypes.ts
import { z } from 'zod';

import { LeaveTypeChoices } from './commonTypes';

export * from './commonTypes';

export const createLeaveRequestSchema = z.object({
  leave_type: z.enum(LeaveTypeChoices, {
    error: "Please select a valid leave type.",
  }),
  start_date: z.string().min(1, { message: "Start date is required." }),
  end_date: z.string().min(1, { message: "End date is required." }),
  reason: z.string().min(5, { message: "Reason must be at least 5 characters long." }),
  start_time: z.string().nullable().optional(),
  end_time: z.string().nullable().optional(),
  is_paid: z.boolean().optional().default(true),
}).refine(data => {
  if (!data.start_date || !data.end_date) return true;
  return new Date(data.end_date) >= new Date(data.start_date);
}, {
  message: "End date cannot be before the start date.",
  path: ["end_date"],
});

export type CreateLeaveRequestFormData = z.infer<typeof createLeaveRequestSchema>;

export const createHolidayRequestSchema = z.object({
    name: z.string().min(3, { message: "Holiday name must be at least 3 characters long." }),
    start_date: z.string().min(1, { message: "Start date is required." }),
    end_date: z.string().min(1, { message: "End date is required." }),
    description: z.string().optional(),
    is_paid: z.boolean().optional().default(true),
}).refine(data => {
    if (!data.start_date || !data.end_date) return true;
    return new Date(data.end_date) >= new Date(data.start_date);
}, {
    message: "End date cannot be before the start date.",
    path: ["end_date"],
});

export type CreateHolidayRequestFormData = z.infer<typeof createHolidayRequestSchema>;