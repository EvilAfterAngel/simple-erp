// app\(protected)\HR\payroll-management\actions\tax-report-actions.ts
"use server";

import * as T from "@/app/(protected)/HR/payroll-management/types/payroll-types";
import { apiFetch, apiMutate } from "./server-fetch";

export interface TaxReportFilters {
  page?: number;
  page_size?: number;
  search?: string;
  period?: number;
  status?: string;
  is_active?: boolean;
  ordering?: string;
}

export interface GenerateTaxReportPayload {
  period_id: number;
  notes?: string;
}

export interface SubmitTaxReportPayload {
  notes?: string;
}

export interface ApproveTaxReportPayload {
  notes?: string;
  approval_comment?: string;
}

export interface TaxReportResponse extends T.PaginatedResponse<T.TaxReport> {
  // Fully typed response with pagination
}

// Helper function to create query string
const createQueryString = (
  params?: TaxReportFilters | URLSearchParams,
): string => {
  let searchParams: URLSearchParams;

  if (params instanceof URLSearchParams) {
    searchParams = params;
  } else {
    searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          searchParams.append(key, value.toString());
        }
      });
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
};

/**
 * Get paginated list of tax reports
 */
export async function getTaxReports(
  params?: TaxReportFilters | URLSearchParams,
): Promise<TaxReportResponse> {
  try {
    const queryString = createQueryString(params);
    const response = await apiFetch(`/payroll/tax-reports/${queryString}`);
    const data = await response.json();

    // Ensure audit fields are included in the response
    if (data.results) {
      data.results = data.results.map((report: any) => ({
        ...report,
        created_by: report.created_by,
        updated_by: report.updated_by,
        is_active: report.is_active,
      }));
    }

    return data;
  } catch (error) {
    console.error("Error fetching tax reports:", error);
    throw error;
  }
}

/**
 * Get tax report by ID
 */
export async function getTaxReportById(id: number): Promise<T.TaxReport> {
  try {
    const response = await apiFetch(`/payroll/tax-reports/${id}/`);
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error fetching tax report:", error);
    throw error;
  }
}

/**
 * Generate a new tax report for a period
 */
export async function generateTaxReport(
  payload: GenerateTaxReportPayload,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(
      `/payroll/tax-reports/${payload.period_id}/generate/`,
      {
        method: "POST",
        body: JSON.stringify({ notes: payload.notes }),
      },
    );
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error generating tax report:", error);
    throw error;
  }
}

/**
 * Create a tax report (draft)
 */
export async function createTaxReport(
  payload: GenerateTaxReportPayload,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate("/payroll/tax-reports/", {
      method: "POST",
      body: JSON.stringify({
        period: payload.period_id,
        notes: payload.notes,
        status: "DRAFT",
      }),
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error creating tax report:", error);
    throw error;
  }
}

/**
 * Update tax report (for draft status only)
 */
export async function updateTaxReport(
  id: number,
  payload: Partial<GenerateTaxReportPayload>,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(`/payroll/tax-reports/${id}/`, {
      method: "PATCH",
      body: JSON.stringify({
        notes: payload.notes,
      }),
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error updating tax report:", error);
    throw error;
  }
}

/**
 * Submit a tax report for approval
 */
export async function submitTaxReport(
  id: number,
  payload?: SubmitTaxReportPayload,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(`/payroll/tax-reports/${id}/submit/`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error submitting tax report:", error);
    throw error;
  }
}

/**
 * Approve a submitted tax report
 */
export async function approveTaxReport(
  id: number,
  payload?: ApproveTaxReportPayload,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(`/payroll/tax-reports/${id}/approve/`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error approving tax report:", error);
    throw error;
  }
}

/**
 * Reject a tax report
 */
export async function rejectTaxReport(
  id: number,
  reason: string,
): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(`/payroll/tax-reports/${id}/reject/`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error rejecting tax report:", error);
    throw error;
  }
}

/**
 * Download tax report in specified format
 */
export async function downloadTaxReport(
  id: number,
  format: "pdf" | "excel" | "csv" = "pdf",
): Promise<Blob> {
  try {
    const response = await apiFetch(
      `/payroll/tax-reports/${id}/download/?format=${format}`,
    );

    // Check if response is successful
    if (!response.ok) {
      throw new Error(`Download failed: ${response.statusText}`);
    }

    // Get the blob from response
    const blob = await response.blob();

    // Create download link and trigger download
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tax_report_${id}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    return blob;
  } catch (error) {
    console.error("Error downloading tax report:", error);
    throw error;
  }
}

/**
 * Soft delete a tax report
 */
export async function deleteTaxReport(id: number): Promise<void> {
  try {
    await apiMutate(`/payroll/tax-reports/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting tax report:", error);
    throw error;
  }
}

/**
 * Hard delete a tax report (superusers only)
 */
export async function hardDeleteTaxReport(id: number): Promise<void> {
  try {
    await apiMutate(`/payroll/tax-reports/${id}/hard_delete/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error hard deleting tax report:", error);
    throw error;
  }
}

/**
 * Restore a soft-deleted tax report
 */
export async function restoreTaxReport(id: number): Promise<T.TaxReport> {
  try {
    const response = await apiMutate(`/payroll/tax-reports/${id}/restore/`, {
      method: "POST",
    });
    const report = await response.json();

    return {
      ...report,
      created_by: report.created_by,
      updated_by: report.updated_by,
      is_active: report.is_active,
    };
  } catch (error) {
    console.error("Error restoring tax report:", error);
    throw error;
  }
}

/**
 * Get tax report statistics summary
 */
export async function getTaxReportStatistics(periodId?: number): Promise<{
  total_reports: number;
  status_breakdown: Record<string, number>;
  total_tax_collected: string;
  total_employees_covered: number;
  average_tax_per_employee: string;
}> {
  try {
    const url = periodId
      ? `/payroll/tax-reports/statistics/?period=${periodId}`
      : "/payroll/tax-reports/statistics/";
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error("Error fetching tax report statistics:", error);
    throw error;
  }
}

/**
 * Get tax report audit log
 */
export async function getTaxReportAuditLog(id: number): Promise<
  Array<{
    id: number;
    user: string;
    action: string;
    timestamp: string;
    changes?: any;
  }>
> {
  try {
    const response = await apiFetch(`/payroll/tax-reports/${id}/audit-log/`);
    return await response.json();
  } catch (error) {
    console.error("Error fetching tax report audit log:", error);
    throw error;
  }
}

/**
 * Validate tax report before submission
 */
export async function validateTaxReport(id: number): Promise<{
  valid: boolean;
  errors: string[];
  warnings: string[];
}> {
  try {
    const response = await apiFetch(`/payroll/tax-reports/${id}/validate/`);
    return await response.json();
  } catch (error) {
    console.error("Error validating tax report:", error);
    throw error;
  }
}

/**
 * Export tax report for external system
 */
export async function exportTaxReport(
  id: number,
  format: "json" | "xml" | "csv" = "json",
): Promise<any> {
  try {
    const response = await apiFetch(
      `/payroll/tax-reports/${id}/export/?format=${format}`,
    );
    return await response.json();
  } catch (error) {
    console.error("Error exporting tax report:", error);
    throw error;
  }
}
