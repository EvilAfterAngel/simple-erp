//app\HR-Department\types\UsersattendanceTypes.ts
import { z } from 'zod';

// Import the specific types from commonTypes.ts that are needed here
import {
    LeaveTypeChoices,
    AttendanceStatusChoices, // Import the choices array
    AttendanceStatus,        // Import the union type
    createPaginatedResponseSchema, // Import schema factory
    PaginatedResponse,       // Import interface
    // Ensure other common types needed for schemas are imported if they are defined in commonTypes
    clockInOutPairSchema as commonClockInOutPairSchema,
    breakPairSchema as commonBreakPairSchema,
} from './commonTypes';


export * from './commonTypes'; // This will also export the AttendanceStatus union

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

// Helper function to validate and parse ISO datetime strings with timezone offsets
const isoDatetime = () => z.string().refine(
    (val) => {
        try {
            // Attempt to parse using the native Date constructor.
            // This constructor is quite lenient with ISO 8601.
            const date = new Date(val);
            // Check if the parsed date is valid (not NaN for time value)
            return !isNaN(date.getTime());
        } catch (e) {
            // If parsing fails, it's not a valid date.
            return false;
        }
    },
    {
        message: "Invalid ISO datetime format",
        // The path will be automatically set by Zod during validation.
    }
);

const localClockInOutTimeSchema = z.object({
    clock_in: isoDatetime(), // Use custom validator
    clock_out: isoDatetime().nullable(), // Use custom validator, allow null
});

const localBreakStartEndTimesSchema = z.object({
    break_start: isoDatetime(), // Use custom validator
    break_end: isoDatetime(), // Use custom validator
});

// Define the main attendance API schema
export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string(),
    branch: z.string(),
    clock_in_out_times: z.array(localClockInOutTimeSchema),
    break_start_end_times: z.array(localBreakStartEndTimesSchema),
    
    status: z.enum(AttendanceStatusChoices, {
        error: "Invalid attendance status received from API.",
    }),
    
    // Use custom validator for timestamp and last_modified
    timestamp: isoDatetime(),
    last_modified: isoDatetime(),
    
    total_hours: z.number(),
    overtime_hours: z.number(),
    
    // If API *does not* return a 'date' field, ensure it's not here.
    // If it does, add it back as z.string().optional() or similar.
    // date: z.string().optional(), 
});

// Use the createPaginatedResponseSchema from commonTypes.ts
// Assuming it correctly uses the itemSchema provided.
export const paginatedAttendanceSchema = createPaginatedResponseSchema(attendanceApiSchema);

export interface Attendance {
    id: number;
    date: string; // Derived from timestamp/clock_in
    emp_id: string;
    email: string;
    branch: string;
    clock_in: string; // Formatted time string
    clockOut: string; // Formatted time string
    breakTime: string; // Formatted time string
    status: AttendanceStatus; 
    totalHours: number;
}

export type { PaginatedResponse };