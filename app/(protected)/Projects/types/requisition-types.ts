// Projects/types/requisition-types.ts

import { z } from "zod";
import { REQUISITION_STATUS } from "../core/constants";
import { MinimalUser } from "./project-types";

// Requisition Justification
export interface RequisitionJustification {
  title: string;
  content: string;
}

// Budget Requisition
export interface BudgetRequisition {
  id: number;
  project: number | { id: number; name: string };
  project_name?: string;
  project_id?: number;
  title: string;
  requested_amount: string;
  status: (typeof REQUISITION_STATUS)[keyof typeof REQUISITION_STATUS];
  requested_by: MinimalUser;
  approved_by: MinimalUser | null;
  approved_at?: string;
  created_at: string;
  updated_at?: string;
  justifications: RequisitionJustification[];
  rejection_reason?: string;
  notes?: string;
}

// Create Payload
export interface BudgetRequisitionCreatePayload {
  project_id: number;
  title: string;
  requested_amount: number | string;
  justifications: RequisitionJustification[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Update Payload
export interface BudgetRequisitionUpdatePayload {
  title?: string;
  requested_amount?: number | string;
  justifications?: RequisitionJustification[];
}

// Validation Schema
export const requisitionSchema = z.object({
  project_id: z.number().min(1, "Project is required"),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(255, "Title must be less than 255 characters"),
  requested_amount: z
    .number()
    .positive("Amount must be greater than 0")
    .max(999999999.99, "Amount is too large"),
  justifications: z
    .array(
      z.object({
        title: z.string().min(1, "Justification title is required"),
        content: z
          .string()
          .min(10, "Justification content must be at least 10 characters"),
      }),
    )
    .min(1, "At least one justification is required"),
});

export type RequisitionFormData = z.infer<typeof requisitionSchema>;

// Paginated response for requisitions
export interface RequisitionPaginatedResponse extends PaginatedResponse<BudgetRequisition> {}

// Helper function to parse requisition from API
export const parseRequisition = (req: any): BudgetRequisition => {
  return {
    id: req.id,
    project: req.project,
    project_name:
      typeof req.project === "object"
        ? req.project.name
        : `Project #${req.project}`,
    project_id: typeof req.project === "object" ? req.project.id : req.project,
    title: req.title,
    requested_amount: req.requested_amount,
    status: req.status,
    requested_by: req.requested_by,
    approved_by: req.approved_by,
    approved_at: req.approved_at,
    created_at: req.created_at,
    updated_at: req.updated_at,
    justifications: req.justifications || [],
    rejection_reason: req.rejection_reason,
    notes: req.notes,
  };
};
