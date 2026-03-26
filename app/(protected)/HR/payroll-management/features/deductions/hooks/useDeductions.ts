// payroll-management/features/deductions/hooks/useDeductions.ts
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import {
  apiFetch,
  apiMutate,
} from "@/app/(protected)/HR/payroll-management/actions/server-fetch";
import {
  Deduction,
  DeductionCreatePayload,
  DeductionUpdatePayload,
} from "../types";

interface UseDeductionsOptions {
  initialPage?: number;
  initialPageSize?: number;
}

export function useDeductions({
  initialPage = 1,
  initialPageSize = 10,
}: UseDeductionsOptions = {}) {
  const [deductions, setDeductions] = useState<Deduction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDeductions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append("page", currentPage.toString());
      params.append("page_size", pageSize.toString());

      if (searchQuery) {
        params.append("search", searchQuery);
      }

      const response = await apiFetch(
        `payroll/deductions/?${params.toString()}`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch deductions");
      }

      const data = await response.json();
      setDeductions(data.results || data);
      setTotalCount(data.count || data.length);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch deductions",
      );
      toast.error("Failed to load deductions");
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchQuery]);

  useEffect(() => {
    fetchDeductions();
  }, [fetchDeductions]);

  const createDeduction = useCallback(
    async (payload: DeductionCreatePayload) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate("payroll/deductions/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to create deduction",
          );
        }

        toast.success("Deduction created successfully");
        await fetchDeductions();
        return await response.json();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to create deduction",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchDeductions],
  );

  const updateDeduction = useCallback(
    async (id: number, payload: DeductionUpdatePayload) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate(`payroll/deductions/${id}/`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to update deduction",
          );
        }

        toast.success("Deduction updated successfully");
        await fetchDeductions();
        return await response.json();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to update deduction",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchDeductions],
  );

  const deleteDeduction = useCallback(
    async (id: number) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate(`payroll/deductions/${id}/`, {
          method: "DELETE",
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to delete deduction",
          );
        }

        toast.success("Deduction deleted successfully");
        await fetchDeductions();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to delete deduction",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchDeductions],
  );

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  return {
    deductions,
    totalCount,
    currentPage,
    pageSize,
    loading,
    error,
    searchQuery,
    isSubmitting,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    createDeduction,
    updateDeduction,
    deleteDeduction,
    refresh: fetchDeductions,
    resetPage,
  };
}
