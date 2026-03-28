// app\(protected)\Settings\users\types\UserTypes.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
export interface MinimalUser {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  emp_id?: string;
  is_active: boolean; // Required field
}

export const userBranchSchema = z.object({
  id: z.number(),
  name: z.string(),
  code: z.string(),
  timezone: z.string(),
  address: z.string(),
  phone_number: z.string().nullable(),
  primary_warehouse: z.number(),
  warehouse_name: z.string(),
  is_active: z.boolean(),
  created_by: z.number().nullable(),
  created_by_email: z.string().nullable(),
  updated_by: z.number().nullable(),
  updated_by_email: z.string().nullable(),
  created_at: z.string(),
  created_at_local: z.string(),
  updated_at: z.string(),
  updated_at_local: z.string(),
  deleted_at: z.string().nullable(),
});
export type UserBranch = z.infer<typeof userBranchSchema>;

export const userDepartmentSchema = z.object({
  id: z.number(),
  department_name: z.string(),
  created_by: z.number().nullable(),
  department_created_at: z.string(),
  department_updated_at: z.string(),
  created_by_email: z.string().nullable(),
  is_active: z.boolean(),
  is_core_department: z.boolean(),
  warnings: z.string(),
  department_created_at_local: z.string(), // Add this - it's in the API response
});
export type UserDepartment = z.infer<typeof userDepartmentSchema>;

export const groupPermissionSchema = z.object({
    id: z.number(),
    name: z.string(),
    codename: z.string(),
});

export const groupSchema = z.object({
    id: z.number(),
    name: z.string(),
    permissions: z.array(groupPermissionSchema),
});
export interface Group extends z.infer<typeof groupSchema> {}

export const userProfileSchema = z.object({
    image: z.string().nullable().optional(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export const userApiSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    first_name: z.string(),
    last_name: z.string(),
    emp_id: z.string(),
    full_name: z.string().optional(),
    basic_salary: z.coerce.number(), // Use z.coerce.number() if it might be a string "0.00"
    is_active: z.boolean(),
    is_staff: z.boolean(),
    is_superuser: z.boolean(),
    created_at: z.string(),
    updated_at: z.string(),
    uid: z.string().uuid().optional(),
    last_login: z.coerce.date().nullable().optional(),

    branch: z.union([userBranchSchema, z.number()]).nullable(),
    department: z.union([userDepartmentSchema, z.number()]).nullable(),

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
    groups: z.union([z.array(groupSchema), z.array(z.number())]),
    profile: userProfileSchema.optional().nullable(),
});

export type User = z.infer<typeof userApiSchema>;

export interface SimpleUser {
  id: string;
  fullName: string;
  email: string;
  branch: string;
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
    password: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal('')),
});

export const userChangePasswordPayloadSchema = z.object({
    old_password: z.string().min(1, "Old password is required"),
    new_password: z.string().min(8, "New password must be at least 8 characters"),
});

export type UserCreatePayload = z.infer<typeof userCreatePayloadSchema>;
export type UserUpdatePayload = z.infer<typeof userUpdatePayloadSchema>;
export type UserChangePasswordPayload = z.infer<typeof userChangePasswordPayloadSchema>;

export const extractBranchId = (branch: User['branch']): number | undefined => {
  if (!branch) return undefined;
  return typeof branch === 'number' ? branch : branch.id;
};

export const extractDepartmentId = (department: User['department']): number | undefined => {
  if (!department) return undefined;
  return typeof department === 'number' ? department : department.id;
};

export const extractGroupIds = (groups: User['groups']): number[] => {
  if (!groups || groups.length === 0) return [];
  return groups.map(group => {
    if (typeof group === 'number') {
      return group;
    } else {
      return group.id;
    }
  });
};