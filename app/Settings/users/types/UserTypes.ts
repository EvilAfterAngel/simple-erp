// app/users/types/UserTypes.ts

import { z } from 'zod';

// ... (PaginatedResponse interface is fine) ...
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// =========================================================================
// ========================== START OF CORRECTION ==========================
// =========================================================================

// Schema for the nested branch object as returned by the API
export const userBranchSchema = z.object({
    id: z.number(),
    name: z.string(), // Assuming name is always present
    // Add other fields if the API sends them and you need them
});
export type UserBranch = z.infer<typeof userBranchSchema>;

// Schema for the nested department object as returned by the API
export const userDepartmentSchema = z.object({
    id: z.number(),
    department_name: z.string(), // Assuming department_name is always present
    // Add other fields if the API sends them and you need them
});
export type UserDepartment = z.infer<typeof userDepartmentSchema>;

// ... (Group interfaces and schemas are fine) ...
export interface Group {
    id: number;
    name: string;
}
export const groupSchema = z.object({
    id: z.number(),
    name: z.string(),
});

/**
 * Zod schema for validating a User object received from the API.
 * This is the SOURCE OF TRUTH for our User type.
 */
export const userApiSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    first_name: z.string(),
    last_name: z.string(),
    full_name: z.string(),
    emp_id: z.string(),
    
    // --- CORRECTED: Expecting a nested object or null ---
    branch: userBranchSchema.nullable(),
    department: userDepartmentSchema.nullable(),
    
    date_of_birth: z.string().nullable(),
    gender: z.string().nullable(),
    phone_number: z.string().nullable(),
    address: z.string().nullable(),
    hire_date: z.string().nullable(),
    nationality: z.string().nullable(),
    emergency_contact_name: z.string().nullable(),
    emergency_contact_relation: z.string().nullable(),
    emergency_contact_phone: z.string().nullable(),
    employment_type: z.string().nullable(),
    education: z.string().nullable(),
    work_experience: z.string().nullable(),
    skills: z.string().nullable(),
    national_id_number: z.string().nullable(),
    father_name: z.string().nullable(),
    mother_name: z.string().nullable(),
    basic_salary: z.coerce.number(),
    is_active: z.boolean(),
    is_staff: z.boolean(),
    is_superuser: z.boolean(),
    groups: z.array(groupSchema),
    last_login: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
});

/**
 * BEST PRACTICE: Derive the User type directly from the Zod schema.
 * This ensures your TypeScript type and your runtime validation are ALWAYS in sync.
 * You can now delete your old manual `User` interface.
 */
export type User = z.infer<typeof userApiSchema>;

// =========================================================================
// =========================== END OF CORRECTION ===========================
// =========================================================================

// ... (The rest of your file is fine, no changes needed below this line) ...

// Your SimpleUser type for the frontend component
export interface SimpleUser {
  id: string;
  fullName: string;
  email: string;
  branch: string; // This will hold the branch name or 'N/A'
  status: 'active' | 'inactive';
}


function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedUserSchema = createPaginatedResponseSchema(userApiSchema);

export const userCreatePayloadSchema = z.object({
    email: z.string().email(),
    first_name: z.string().min(1, "First name is required"),
    last_name: z.string().min(1, "Last name is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    branch: z.number().optional().nullable(),
    department: z.number().optional().nullable(),
    groups: z.array(z.number()).optional(),
});

export const userUpdatePayloadSchema = z.object({
    first_name: z.string().min(1, "First name is required").optional(),
    last_name: z.string().min(1, "Last name is required").optional(),
    branch: z.number().nullable().optional(),
    department: z.number().nullable().optional(),
    groups: z.array(z.number()).optional(),
    is_active: z.boolean().optional(),
    is_staff: z.boolean().optional(),
    is_superuser: z.boolean().optional(),
    date_of_birth: z.string().nullable().optional(),
    gender: z.string().nullable().optional(),
    phone_number: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    nationality: z.string().nullable().optional(),
    national_id_number: z.string().nullable().optional(),
    hire_date: z.string().nullable().optional(),
    employment_type: z.string().nullable().optional(),
    basic_salary: z.coerce.number().min(0, "Salary cannot be negative").optional(),
    emergency_contact_name: z.string().nullable().optional(),
    emergency_contact_relation: z.string().nullable().optional(),
    emergency_contact_phone: z.string().nullable().optional(),
    education: z.string().nullable().optional(),
    work_experience: z.string().nullable().optional(),
    skills: z.string().nullable().optional(),
    father_name: z.string().nullable().optional(),
    mother_name: z.string().nullable().optional(),
    password: z.string().min(8, "Password must be at least 8 characters").optional(),
});

export const userChangePasswordPayloadSchema = z.object({
    old_password: z.string().min(1, "Old password is required"),
    new_password: z.string().min(8, "New password must be at least 8 characters"),
});

export type UserCreatePayload = z.infer<typeof userCreatePayloadSchema>;
export type UserUpdatePayload = z.infer<typeof userUpdatePayloadSchema>;
export type UserChangePasswordPayload = z.infer<typeof userChangePasswordPayloadSchema>;