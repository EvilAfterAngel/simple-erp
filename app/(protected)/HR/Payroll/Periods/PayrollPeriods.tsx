// app/(protected)/HR/Payroll/Periods/PayrollPeriods.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { format } from "date-fns";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { getPayrollPeriods, updatePayrollPeriod, revalidatePayrollData } from "../actions/practions";
import { PayrollPeriod } from "../types/prtypes";

// Pagination utility from your example
const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function PayrollPeriodsPage() {
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [paginationInfo, setPaginationInfo] = useState({ count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingPeriodId, setUpdatingPeriodId] = useState<number | null>(null);

  const pageSize = 15;

  const fetchPeriods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getPayrollPeriods({
        page: currentPage,
        page_size: pageSize,
      });
      setPeriods(response.results);
      setPaginationInfo({ count: response.count });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch payroll periods');
    } finally {
      setLoading(false);
    }
  }, [currentPage]);

  useEffect(() => {
    fetchPeriods();
  }, [fetchPeriods]);

  const handleLockToggle = async (period: PayrollPeriod, newLockedState: boolean) => {
    setUpdatingPeriodId(period.id);
    try {
      await updatePayrollPeriod(period.id, { is_locked: newLockedState });
      toast.success(`Period ${format(new Date(period.year, period.month - 1, 1), 'MMMM yyyy')} has been ${newLockedState ? 'locked' : 'unlocked'}.`);
      await revalidatePayrollData();
      // Optimistically update UI before refetching for a smoother experience
      setPeriods(prevPeriods =>
        prevPeriods.map(p =>
          p.id === period.id ? { ...p, is_locked: newLockedState } : p
        )
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update period status.");
    } finally {
      setUpdatingPeriodId(null);
    }
  };
  
  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5" />
            Payroll Periods
          </CardTitle>
          <CardDescription>
            View and manage payroll periods. Locking a period prevents any further changes or payslip generation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[120px] text-right">Lock Period</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading...</TableCell></TableRow>
                ) : periods.length > 0 ? (
                  periods.map((period) => (
                    <TableRow key={period.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">{period.year}</TableCell>
                      <TableCell>{format(new Date(period.year, period.month - 1, 1), 'MMMM')}</TableCell>
                      <TableCell>
                        <Badge variant={period.is_locked ? "secondary" : "default"}>
                          {period.is_locked ? 'Locked' : 'Open'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Switch
                          checked={period.is_locked}
                          onCheckedChange={(newState) => handleLockToggle(period, newState)}
                          disabled={updatingPeriodId === period.id}
                          aria-label={`Lock period for ${format(new Date(period.year, period.month - 1, 1), 'MMMM yyyy')}`}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center">No payroll periods found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} periods
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || loading}><ChevronLeft className="h-4 w-4" /></Button>
                {pageNumbers.map((page, index) =>
                  page === '...' ? <span key={index} className="px-2">...</span> : 
                  <Button key={index} variant={currentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(page as number)} disabled={loading}>{page}</Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || loading}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}