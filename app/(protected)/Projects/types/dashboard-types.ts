// Projects/types/dashboard-types.ts

import { z } from "zod";
import { Project } from "./project-types";
import { BudgetRequisition } from "./requisition-types";
import { ProjectEntry } from "./entry-types";

export interface ProjectDashboardStats {
  total_projects: number;
  active_projects: number;
  pending_approval: number;
  completed_projects: number;
  deleted_projects: number;
  total_budget: number;
  total_expenses: number;
  total_income: number;
  net_balance: number;
}

export interface ProjectMonthlyData {
  month: string;
  year: number;
  Income: number;
  Expenses: number;
  Net: number;
}

export interface RecentProjectActivity {
  id: number;
  project_name: string;
  project_id: number;
  activity_type: string;
  description: string;
  amount?: number;
  user: string;
  timestamp: string;
  status?: string;
}

export interface BudgetRequisitionSummary {
  id: number;
  title: string;
  project_name: string;
  project_id: number;
  requested_amount: number;
  status: string;
  requested_by: string;
  created_at: string;
}

export interface TopProject {
  id: number;
  name: string;
  balance: number;
  members_count: number;
  status: string;
  total_entries: number;
  performance: number;
}

export interface MemberContribution {
  user_id: number;
  user_name: string;
  email: string;
  projects_count: number;
  total_entries: number;
  avatar?: string;
}

export const defaultProjectStats: ProjectDashboardStats = {
  total_projects: 0,
  active_projects: 0,
  pending_approval: 0,
  completed_projects: 0,
  deleted_projects: 0,
  total_budget: 0,
  total_expenses: 0,
  total_income: 0,
  net_balance: 0,
};
