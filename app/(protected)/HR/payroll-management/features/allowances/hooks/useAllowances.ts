// payroll-management/features/allowances/hooks/useAllowances.ts
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import {
  apiFetch,
  apiMutate,
} from "@/app/(protected)/HR/payroll-management/actions/server-fetch";
import {
  Allowance,
  AllowanceCreatePayload,
  AllowanceUpdatePayload,
} from "../types";

interface UseAllowancesOptions {
  initialPage?: number;
  initialPageSize?: number;
}

export function useAllowances({
  initialPage = 1,
  initialPageSize = 10,
}: UseAllowancesOptions = {}) {
  const [allowances, setAllowances] = useState<Allowance[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAllowances = useCallback(async () => {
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
        `payroll/allowances/?${params.toString()}`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch allowances");
      }

      const data = await response.json();
      setAllowances(data.results || data);
      setTotalCount(data.count || data.length);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch allowances",
      );
      toast.error("Failed to load allowances");
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchQuery]);

  useEffect(() => {
    fetchAllowances();
  }, [fetchAllowances]);

  const createAllowance = useCallback(
    async (payload: AllowanceCreatePayload) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate("payroll/allowances/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to create allowance",
          );
        }

        toast.success("Allowance created successfully");
        await fetchAllowances();
        return await response.json();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to create allowance",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchAllowances],
  );

  const updateAllowance = useCallback(
    async (id: number, payload: AllowanceUpdatePayload) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate(`payroll/allowances/${id}/`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to update allowance",
          );
        }

        toast.success("Allowance updated successfully");
        await fetchAllowances();
        return await response.json();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to update allowance",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchAllowances],
  );

  const deleteAllowance = useCallback(
    async (id: number) => {
      setIsSubmitting(true);
      try {
        const response = await apiMutate(`payroll/allowances/${id}/`, {
          method: "DELETE",
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.detail || errorData.error || "Failed to delete allowance",
          );
        }

        toast.success("Allowance deleted successfully");
        await fetchAllowances();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to delete allowance",
        );
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchAllowances],
  );

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  return {
    allowances,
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
    createAllowance,
    updateAllowance,
    deleteAllowance,
    refresh: fetchAllowances,
    resetPage,
  };
}
