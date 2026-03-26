// app/(protected)/Settings/branch/types/branchtypes.ts

import { z } from 'zod';

export interface Branch {
  id: number;
  name: string;
  code: string;
  timezone: string;
  address: string;
  phone_number: string;
  primary_warehouse: number;  // Changed from 'warehouse'
  warehouse_name: string;
  created_by: number;
  created_by_email: string;
  updated_by: number;
  updated_by_email: string;
  created_at: string;
  updated_at: string;
  created_at_local?: string;
  updated_at_local?: string;
  is_active: boolean;
  deleted_at: string | null;
}

// This is the schema for form submissions
export const branchPayloadSchema = z.object({
    name: z.string().min(1, { message: "Branch name is required." }),
    code: z.string().min(1, { message: "Branch code is required." }),
    timezone: z.string().default('UTC'),
    address: z.string().min(1, { message: "Branch address is required." }),
    phone_number: z.string().min(1, { message: "Phone number is required." }),
    primary_warehouse: z.number().min(1, { message: "You must select a warehouse." }), // Changed
    is_active: z.boolean().optional()
});

export type BranchPayload = z.infer<typeof branchPayloadSchema>;

// For the component, use the same type
export type BranchFormData = BranchPayload;

export interface CustomUser {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}