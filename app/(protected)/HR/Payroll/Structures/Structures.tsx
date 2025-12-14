// app/(protected)/HR/Payroll/Structures/Structures.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useDebouncedCallback } from 'use-debounce';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pencil } from "lucide-react";

import { getSalaryStructures } from "../actions/practions";
import { SalaryStructure } from "../types/prtypes";

const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

const formatCurrency = (amount: string | number) => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numericAmount)) return "N/A";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numericAmount);
};

export default function SalaryStructuresPage() {
  const [structures, setStructures] = useState<SalaryStructure[]>([]);
  const [paginationInfo, setPaginationInfo] = useState({ count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const pageSize = 15;

  const fetchStructures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getSalaryStructures({
        page: currentPage,
        page_size: pageSize,
        search: searchQuery || undefined,
      });
      setStructures(response.results);
      setPaginationInfo({ count: response.count });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch salary structures';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    fetchStructures();
  }, [fetchStructures]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  }, 500);

  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Salary Structures
          </CardTitle>
          <CardDescription>
            Manage salary structures for all employees. Each structure defines an employee's pay rules.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}

          <div className="mb-4 flex items-center justify-between gap-4">
            <Input
              placeholder="Search by employee name or ID..."
              defaultValue={searchQuery}
              onChange={(e) => debouncedSearch(e.target.value)}
              className="max-w-sm"
            />
            <Button asChild>
              <Link href="/HR/Payroll/Structures/new">
                Create New Structure
              </Link>
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Overtime Rate (per hour)</TableHead>
                  <TableHead className="text-center">Allowances</TableHead>
                  <TableHead className="text-center">Deductions</TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center">Loading...</TableCell></TableRow>
                ) : structures.length > 0 ? (
                  structures.map((structure) => (
                    <TableRow key={structure.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="font-medium">{structure.employee_details?.full_name}</div>
                        <div className="text-sm text-muted-foreground">{structure.employee_details?.email}</div>
                      </TableCell>
                      <TableCell>{formatCurrency(structure.overtime_rate)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">{structure.allowances.length}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">{structure.deductions.length}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/HR/Payroll/Structures/${structure.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center">No salary structures found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} structures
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