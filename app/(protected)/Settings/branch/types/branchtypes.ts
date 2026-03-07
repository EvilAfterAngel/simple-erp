// app/pos/branch/types/branchTypes.ts
import { z } from 'zod';

export interface Branch {
  code: string;
  id: number;
  name: string;
  address: string;
  phone_number: string;
  warehouse: number;
  warehouse_name: string;
  created_by: number;
  created_by_email: string;
  branch_created_at: string;
  branch_updated_at: string;
  is_active: boolean;
}

export const branchPayloadSchema = z.object({
    name: z.string().min(1, { message: "Branch name is required." }),
    code: z.string().min(1, { message: "Branch code is required." }),
    address: z.string().min(1, { message: "Branch address is required." }),
    phone_number: z.string().min(1, { message: "Phone number is required." }),
    warehouse: z.number().min(1, { message: "You must select a warehouse." }),
    is_active: z.boolean().optional()
});

export type BranchPayload = z.infer<typeof branchPayloadSchema>;

export const branchSchema = z.object({
    name: z.string().min(1, { message: "Branch name is required." }),
    code: z.string().min(1, { message: "Branch code is required." }),
    address: z.string().min(1, { message: "Branch address is required." }),
    phone_number: z.string().min(1, { message: "Phone number is required." }),
    warehouse: z.number().min(1, { message: "You must select a warehouse." }),
    is_active: z.boolean().optional()
});

export type BranchFormData = z.infer<typeof branchSchema>;

export interface CustomUser {
  id: number;
  email: string;
  first_name?:string;
  last_name?: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}