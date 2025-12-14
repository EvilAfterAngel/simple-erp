"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronRight, User, Search, ChevronLeft, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useDebouncedCallback } from 'use-debounce';
import Link from "next/link";
import { getEmployeeSummaries } from "./actions/employee-summariesActions";
import { EmployeeSummary } from "./types/employee-summariesType";
import { Branch } from "../../Settings/branch/types/branchtypes";
import { getAllBranches } from "../../Settings/branch/actions/Branchactions";


const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function EmployeeSummaryList() {
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [paginationInfo, setPaginationInfo] = useState({ count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [filters, setFilters] = useState({
    branch: "all",
    search: "",
  });

  const pageSize = 20;

  const fetchEmployeeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getEmployeeSummaries({
        page: currentPage,
        page_size: pageSize,
        branch: filters.branch !== "all" ? filters.branch : undefined,
        search: filters.search || undefined,
      });
      setEmployees(response.results);
      setPaginationInfo({ count: response.count });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch employee data');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters]);

  const fetchBranches = async () => {
    try { const branchData = await getAllBranches(); setBranches(branchData); }
    catch (err) { console.error("Failed to fetch branches:", err); }
  };

  useEffect(() => { fetchBranches(); }, []);
  useEffect(() => { fetchEmployeeData(); }, [fetchEmployeeData]);

  const handleFilterChange = (filterKey: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterKey]: value }));
    setCurrentPage(1);
  };

  const debouncedSearch = useDebouncedCallback((value: string) => {
    handleFilterChange('search', value);
  }, 500);

  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />Employee Summary</CardTitle>
          <CardDescription>View employee summaries. Click an employee to see their detailed log.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}

          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
            <Input
              placeholder="Search email or ID..."
              defaultValue={filters.search}
              onChange={(e) => debouncedSearch(e.target.value)}
              className="pl-10"
            />
            <Select value={filters.branch} onValueChange={(value) => handleFilterChange('branch', value)} disabled={branches.length === 0}>
              <SelectTrigger><SelectValue placeholder="Filter by branch" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {branches.map((branch) => ( <SelectItem key={branch.id} value={String(branch.id)}>{branch.name}</SelectItem> ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">Total Hrs</TableHead>
                  <TableHead className="text-right">OT Hrs</TableHead>
                  <TableHead className="text-right">Present</TableHead>
                  <TableHead className="text-right">Absent</TableHead>
                  <TableHead className="text-right">Late</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                    <TableRow><TableCell colSpan={7} className="h-24 text-center">Loading...</TableCell></TableRow>
                ) : employees.length > 0 ? (
                  employees.map((employee) => (
                    <TableRow key={employee.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="font-medium">{employee.emp_id}</div>
                        <div className="text-sm text-muted-foreground">{employee.email}</div>
                      </TableCell>
                      <TableCell>{employee.branch_name}</TableCell>
                      <TableCell className="text-right">{employee.total_hours?.toFixed(1) ?? '0.0'}</TableCell>
                      <TableCell className="text-right">{employee.overtime_hours?.toFixed(1) ?? '0.0'}</TableCell>
                      <TableCell className="text-right">{employee.present_days ?? 0}</TableCell>
                      <TableCell className="text-right">{employee.absent_days ?? 0}</TableCell>
                      <TableCell className="text-right">{employee.late_days ?? 0}</TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/HR-Department/Attendance-Summary/${employee.id}`}>
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={7} className="h-24 text-center">No employees found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} employees
            </div>
            {totalPages > 1 && (
                <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}><ChevronsLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || loading}><ChevronLeft className="h-4 w-4" /></Button>
                    {pageNumbers.map((page, index) =>
                        page === '...' ? (
                            <span key={index} className="px-2">...</span>
                        ) : (
                            <Button key={index} variant={currentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(page as number)} disabled={loading}>{page}</Button>
                        )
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