// app/userprofile/types/userProfile.ts

import { z } from 'zod';


/**
 * Represents a paginated response from the API.
 * @template T - The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

/**
 * Creates a Zod schema for validating a paginated response, given a schema for the individual items.
 * @param itemSchema - The Zod schema for an individual item in the 'results' array.
 * @returns A Zod schema for a paginated response.
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const simpleBrandSchema = z.object({
    id: z.number(),
    brand_name: z.string(),
});
export type SimpleBrand = z.infer<typeof simpleBrandSchema>;


export const simpleUserSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    first_name: z.string().nullable(),
    last_name: z.string().nullable(),
});
export type SimpleUser = z.infer<typeof simpleUserSchema>;


// --- UserProfile Schemas ---

export const profileImageApiSchema = z.object({
    image: z.string().url().nullable(),
});
export type ProfileImage = z.infer<typeof profileImageApiSchema>;

// Updated userProfileApiSchema: removed is_active and groups
export const userProfileApiSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    first_name: z.string().nullable(),
    last_name: z.string().nullable(),
    full_name: z.string(),
    emp_id: z.string(),
    branch: z.object({
        id: z.number(),
        name: z.string(),
        address: z.string().nullable(),
        phone_number: z.string().nullable(),
    }),
    department: z.object({
        id: z.number(),
        department_name: z.string(),
    }),
    profile: profileImageApiSchema,
});
export type UserProfile = z.infer<typeof userProfileApiSchema>;

export const userProfileUpdatePayloadSchema = z.object({
    first_name: z.string().min(1, "First name is required").nullable(),
    last_name: z.string().min(1, "Last name is required").nullable(),
});
export type UserProfileUpdatePayload = z.infer<typeof userProfileUpdatePayloadSchema>;

export const userProfileImageUpdatePayloadSchema = z.object({
    image: z.instanceof(File).optional(),
});
export type UserProfileImageUpdatePayload = z.infer<typeof userProfileImageUpdatePayloadSchema>;

const passwordValidation = z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
    .regex(/[0-9]/, "Password must contain at least one number.");

export const userPasswordChangeSchema = z.object({
    old_password: z.string().min(1, "Current password is required."),
    new_password: passwordValidation,
    confirm_password: z.string(),
}).refine(data => data.new_password === data.confirm_password, {
    message: "New passwords do not match.",
    path: ["confirm_password"],
});

export type UserPasswordChangePayload = z.infer<typeof userPasswordChangeSchema>;

export const paginatedUserProfileSchema = createPaginatedResponseSchema(userProfileApiSchema);

///User Attendance

export interface Attendance {
    timestamp: string;
    id: number;
    date: string;
    emp_id: string;
    email: string;
    branch: string;
    clock_in: string;
    clockOut: string;
    breakTime: string;
    status: AttendanceStatus; 
    totalHours: number;
}


export const AttendanceStatusChoices = [
    "Present", "Absent", "Holiday", "Unpaid Holiday", "Off Day", "Sick Leave",
    "Annual Leave", "Casual Leave", "Unpaid Leave", "Paid Holiday", "Paid Leave", "Global Holiday","Late", "Early Out"
] as const;

export type AttendanceStatus = typeof AttendanceStatusChoices[number];

const isoDatetime = () => z.string().refine(
    (val) => {
        try {
            const date = new Date(val);
            return !isNaN(date.getTime());
        } catch (e) {
            return false;
        }
    },
    {
        message: "Invalid ISO datetime format",
    }
);

const localClockInOutTimeSchema = z.object({
    clock_in: isoDatetime(),
    clock_out: isoDatetime().nullable(),
});

const localBreakStartEndTimesSchema = z.object({
    break_start: isoDatetime(),
    break_end: isoDatetime(),
});

export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string(),
    branch: z.string(),
    // REMOVED: clock_in_out_times: z.array(localClockInOutTimeSchema),
    clock_in: isoDatetime().nullable(), // Directly map clock_in
    clock_out: isoDatetime().nullable(), // Directly map clock_out
    break_start_end_times: z.array(localBreakStartEndTimesSchema),

    status: z.enum(AttendanceStatusChoices, {
        error: "Invalid attendance status received from API.",
    }),
    timestamp: isoDatetime(),
    last_modified: isoDatetime(),

    total_hours: z.number(),
    overtime_hours: z.number(),
});

export const paginatedAttendanceSchema = createPaginatedResponseSchema(attendanceApiSchema);