// Projects/types/project-types.ts

import { z } from "zod";
import { PROJECT_STATUS } from "../core/constants";

// User type (minimal)
export interface MinimalUser {
  id: number;
  email: string;
  full_name: string;
  first_name?: string;
  last_name?: string;
}

// Project Account
export interface ProjectAccount {
  id: number;
  name: string;
  balance: string;
}

// Project
export interface Project {
  id: number;
  name: string;
  description: string;
  status: (typeof PROJECT_STATUS)[keyof typeof PROJECT_STATUS];
  is_active: boolean;
  creator: MinimalUser;
  members: MinimalUser[];
  account: ProjectAccount | null;
  funding_source?: number;
  created_at: string;
  updated_at: string;
  creator_email?: string;
}

// Project Create Payload
export interface ProjectCreatePayload {
  name: string;
  description: string;
  funding_source?: number;
  member_ids?: number[];
}

// Project Update Payload
export interface ProjectUpdatePayload extends Partial<ProjectCreatePayload> {
  is_active?: boolean;
}

// Generic Paginated Response
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Project-specific paginated response
export interface ProjectPaginatedResponse extends PaginatedResponse<Project> {}

// Validation Schemas
export const projectSchema = z.object({
  name: z
    .string()
    .min(3, "Project name must be at least 3 characters")
    .max(200, "Project name is too long"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(5000, "Description is too long"),
  funding_source: z.number().optional().nullable(),
  member_ids: z
    .array(z.number())
    .max(50, "Too many members selected")
    .optional(),
});

export type ProjectFormData = z.infer<typeof projectSchema>;

// Helper function to parse project from API
export const parseProject = (project: any): Project => {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    is_active: project.is_active,
    creator: project.creator,
    members: project.members || [],
    account: project.account,
    funding_source: project.funding_source,
    created_at: project.created_at,
    updated_at: project.updated_at,
    creator_email: project.creator_email,
  };
};
