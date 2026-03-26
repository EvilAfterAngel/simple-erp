// Projects/types/entry-types.ts

import { z } from "zod";
import { ENTRY_TYPE } from "../core/constants";
import { MinimalUser } from "./project-types";

// Project Log Note
export interface ProjectLogNote {
  title: string;
  content: string;
}
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Project Entry
export interface ProjectEntry {
  id: number;
  project: number | { id: number; name: string };
  project_name?: string;
  project_id?: number;
  entry_type: (typeof ENTRY_TYPE)[keyof typeof ENTRY_TYPE];
  title: string;
  amount: number | string;
  transaction?: number;
  created_at: string;
  updated_at?: string;
  created_by: MinimalUser;
  created_by_email?: string;
  notes?: ProjectLogNote[];
}

// Create Payload
export interface ProjectEntryCreatePayload {
  project_id: number;
  entry_type: (typeof ENTRY_TYPE)[keyof typeof ENTRY_TYPE];
  title: string;
  amount: number;
  notes?: ProjectLogNote[];
}

// Update Payload
export interface ProjectEntryUpdatePayload {
  title?: string;
  amount?: number;
  notes?: ProjectLogNote[];
}

// Validation Schema
export const entrySchema = z.object({
  project_id: z.number().min(1, "Project is required"),
  entry_type: z.enum(["INCOME", "EXPENSE"]),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(255, "Title is too long"),
  amount: z
    .number()
    .positive("Amount must be greater than 0")
    .max(999999999.99, "Amount is too large"),
  notes: z
    .array(
      z.object({
        title: z.string().min(1, "Note title is required"),
        content: z.string().min(1, "Note content is required"),
      }),
    )
    .optional(),
});

export type EntryFormData = z.infer<typeof entrySchema>;

// Paginated response for entries
export interface EntryPaginatedResponse extends PaginatedResponse<ProjectEntry> {}

// Helper function to parse entry from API
export const parseEntry = (entry: any): ProjectEntry => {
  return {
    id: entry.id,
    project: entry.project,
    project_name:
      typeof entry.project === "object"
        ? entry.project.name
        : `Project #${entry.project}`,
    project_id:
      typeof entry.project === "object" ? entry.project.id : entry.project,
    entry_type: entry.entry_type,
    title: entry.title,
    amount: entry.amount,
    transaction: entry.transaction,
    created_at: entry.created_at,
    updated_at: entry.updated_at,
    created_by: entry.created_by,
    created_by_email: entry.created_by_email,
    notes: entry.notes || [],
  };
};
