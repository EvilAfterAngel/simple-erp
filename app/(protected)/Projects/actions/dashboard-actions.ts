// Projects/actions/dashboard-actions.ts
"use server";

import { fetchListData, fetchPaginatedData } from "./server-fetch";
import { getProjects } from "./project-actions";
import { getEntries } from "./entry-actions";
import { getRequisitions } from "./requisition-actions";
import {
  ProjectDashboardStats,
  ProjectMonthlyData,
  RecentProjectActivity,
  BudgetRequisitionSummary,
  TopProject,
  defaultProjectStats,
} from "../types/dashboard-types";
import { ProjectEntry } from "../types/entry-types";
import { formatCurrency } from "@/lib/utils/utils";

// Helper function to safely parse amount to number
const parseAmount = (amount: any): number => {
  if (typeof amount === "number") return amount;
  if (typeof amount === "string") return parseFloat(amount) || 0;
  return 0;
};

// ============================================
// Dashboard Stats
// ============================================

export async function getDashboardStats(
  startDate?: string,
  endDate?: string,
): Promise<ProjectDashboardStats> {
  try {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);

    // Fetch all projects
    const projectsResponse = await getProjects();
    const projects = Array.isArray(projectsResponse)
      ? projectsResponse
      : projectsResponse.results || [];

    // Fetch all requisitions
    const requisitionsResponse = await getRequisitions(
      new URLSearchParams({ page_size: "1000" }),
    );
    const requisitions = Array.isArray(requisitionsResponse)
      ? requisitionsResponse
      : requisitionsResponse.results || [];

    // Calculate stats
    const stats: ProjectDashboardStats = {
      total_projects: projects.length,
      active_projects: projects.filter(
        (p) => p.status === "APPROVED" && p.is_active,
      ).length,
      pending_approval: projects.filter((p) => p.status === "PENDING").length,
      completed_projects: projects.filter((p) => p.status === "COMPLETED")
        .length,
      deleted_projects: projects.filter((p) => p.status === "DELETED").length,
      total_budget: 0,
      total_expenses: 0,
      total_income: 0,
      net_balance: 0,
    };

    // Calculate income/expenses from entries
    const entriesPromises = projects.map((p) =>
      getEntries(new URLSearchParams({ project: p.id.toString() })),
    );

    const entriesResults = await Promise.allSettled(entriesPromises);

    let totalIncome = 0;
    let totalExpenses = 0;

    entriesResults.forEach((result) => {
      if (result.status === "fulfilled") {
        const entriesData = result.value;
        const entries = Array.isArray(entriesData)
          ? entriesData
          : entriesData.results || [];

        entries.forEach((entry: ProjectEntry) => {
          const amount = parseAmount(entry.amount);
          if (entry.entry_type === "INCOME") {
            totalIncome += amount;
          } else {
            totalExpenses += amount;
          }
        });
      }
    });

    stats.total_income = totalIncome;
    stats.total_expenses = totalExpenses;
    stats.net_balance = totalIncome - totalExpenses;
    stats.total_budget = projects.reduce((sum, p) => {
      const balance = p.account?.balance ? parseAmount(p.account.balance) : 0;
      return sum + balance;
    }, 0);

    return stats;
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error);
    return defaultProjectStats;
  }
}

// ============================================
// Monthly Financial Data
// ============================================

export async function getMonthlyData(
  startDate?: string,
  endDate?: string,
): Promise<ProjectMonthlyData[]> {
  try {
    const projectsResponse = await getProjects();
    const projects = Array.isArray(projectsResponse)
      ? projectsResponse
      : projectsResponse.results || [];

    const year = startDate
      ? new Date(startDate).getFullYear()
      : new Date().getFullYear();

    const monthlyData: ProjectMonthlyData[] = [];
    for (let month = 0; month < 12; month++) {
      monthlyData.push({
        month: new Date(year, month, 1).toLocaleString("default", {
          month: "short",
        }),
        year,
        Income: 0,
        Expenses: 0,
        Net: 0,
      });
    }

    const entriesPromises = projects.map((p) =>
      getEntries(
        new URLSearchParams({
          project: p.id.toString(),
          ...(startDate && { start_date: startDate }),
          ...(endDate && { end_date: endDate }),
        }),
      ),
    );

    const entriesResults = await Promise.allSettled(entriesPromises);

    entriesResults.forEach((result) => {
      if (result.status === "fulfilled") {
        const entriesData = result.value;
        const entries = Array.isArray(entriesData)
          ? entriesData
          : entriesData.results || [];

        entries.forEach((entry: ProjectEntry) => {
          const entryDate = new Date(entry.created_at);
          const entryMonth = entryDate.getMonth();
          const amount = parseAmount(entry.amount);

          if (entryDate.getFullYear() === year) {
            if (entry.entry_type === "INCOME") {
              monthlyData[entryMonth].Income += amount;
            } else {
              monthlyData[entryMonth].Expenses += amount;
            }
          }
        });
      }
    });

    monthlyData.forEach((month) => {
      month.Net = month.Income - month.Expenses;
    });

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      return monthlyData.filter((m) => {
        const monthDate = new Date(
          year,
          new Date(Date.parse(m.month + " 1, " + year)).getMonth(),
        );
        return monthDate >= start && monthDate <= end;
      });
    }

    return monthlyData;
  } catch (error) {
    console.error("Failed to fetch monthly data:", error);
    return [];
  }
}

// ============================================
// Recent Activity
// ============================================

export async function getRecentActivity(
  limit: number = 10,
): Promise<RecentProjectActivity[]> {
  try {
    const requisitionsResponse = await getRequisitions(
      new URLSearchParams({ page_size: "5" }),
    );
    const requisitions = Array.isArray(requisitionsResponse)
      ? requisitionsResponse
      : requisitionsResponse.results || [];

    const activities: RecentProjectActivity[] = [];

    for (const req of requisitions) {
      // Use the new fields from the updated serializer
      const projectId = req.project_id; // ✅ Now using project_id from API
      const projectName = req.project_name; // ✅ Now using project_name from API

      activities.push({
        id: req.id,
        project_name: projectName,
        project_id: projectId, // ✅ This is now a number
        activity_type: "REQUISITION_CREATED",
        description: `Budget requisition "${req.title}" for ${formatCurrency(parseAmount(req.requested_amount))}`,
        amount: parseAmount(req.requested_amount),
        user:
          typeof req.requested_by === "object"
            ? (req.requested_by as any).full_name || "Unknown"
            : "Unknown",
        timestamp: req.created_at,
        status: req.status,
      });
    }

    return activities
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .slice(0, limit);
  } catch (error) {
    console.error("Failed to fetch recent activity:", error);
    return [];
  }
}

// ============================================
// Pending Requisitions Summary
// ============================================

export async function getPendingRequisitions(): Promise<
  BudgetRequisitionSummary[]
> {
  try {
    const requisitionsResponse = await getRequisitions(
      new URLSearchParams({ status: "PENDING", page_size: "100" }),
    );
    const requisitions = Array.isArray(requisitionsResponse)
      ? requisitionsResponse
      : requisitionsResponse.results || [];

    return requisitions.map((req) => ({
      id: req.id,
      title: req.title,
      project_name: req.project_name, // ✅ Use project_name from API
      project_id: req.project_id, // ✅ Use project_id from API
      requested_amount: parseAmount(req.requested_amount),
      status: req.status,
      requested_by:
        typeof req.requested_by === "object"
          ? (req.requested_by as any).full_name ||
            (req.requested_by as any).email
          : "Unknown",
      created_at: req.created_at,
    }));
  } catch (error) {
    console.error("Failed to fetch pending requisitions:", error);
    return [];
  }
}

// ============================================
// Top Projects
// ============================================

export async function getTopProjects(limit: number = 5): Promise<TopProject[]> {
  try {
    const projectsResponse = await getProjects();
    const projects = Array.isArray(projectsResponse)
      ? projectsResponse
      : projectsResponse.results || [];

    const projectsWithMetrics = await Promise.all(
      projects
        .filter((p) => p.status === "APPROVED" && p.is_active)
        .map(async (p) => {
          const entriesResponse = await getEntries(
            new URLSearchParams({ project: p.id.toString() }),
          );
          const entries = Array.isArray(entriesResponse)
            ? entriesResponse
            : entriesResponse.results || [];

          const totalEntries = entries.length;
          const income = entries
            .filter((e) => e.entry_type === "INCOME")
            .reduce((sum, e) => sum + parseAmount(e.amount), 0);
          const expenses = entries
            .filter((e) => e.entry_type === "EXPENSE")
            .reduce((sum, e) => sum + parseAmount(e.amount), 0);

          const performance =
            expenses > 0 ? (income / expenses) * 100 : income > 0 ? 100 : 0;

          return {
            id: p.id,
            name: p.name,
            balance: parseAmount(p.account?.balance || "0"),
            members_count: p.members?.length || 0,
            status: p.status,
            total_entries: totalEntries,
            performance: Math.min(performance, 100),
          };
        }),
    );

    return projectsWithMetrics
      .sort((a, b) => b.balance - a.balance)
      .slice(0, limit);
  } catch (error) {
    console.error("Failed to fetch top projects:", error);
    return [];
  }
}
