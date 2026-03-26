// payroll-management/core/hooks/usePagination.ts
import { useState, useCallback } from "react";

interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
  pageSizeOptions?: number[];
}

export function usePagination({
  initialPage = 1,
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
}: UsePaginationOptions = {}) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const getPaginationParams = useCallback(() => {
    return {
      page: currentPage,
      page_size: pageSize,
    };
  }, [currentPage, pageSize]);

  return {
    currentPage,
    pageSize,
    pageSizeOptions,
    setCurrentPage,
    setPageSize,
    resetPage,
    getPaginationParams,
  };
}
