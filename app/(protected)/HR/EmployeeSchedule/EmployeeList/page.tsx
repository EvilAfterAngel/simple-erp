//app\(protected)\HR\EmployeeSchedule\EmployeeList\page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebouncedCallback } from "use-debounce";
import { Search, ArrowLeft, XCircle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, User } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getEmployees } from '@/app/(protected)/HR/actions/HRactions';
import { Employee } from '@/app/(protected)/HR/types/HRtypes';
import { PaginatedEmployeeResponse } from '@/app/(protected)/HR/actions/HRschema';

const ITEMS_PER_PAGE = 10;

const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, '...', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function EmployeeList() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: keyof Employee; direction: 'asc' | 'desc' } | null>(null);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const ordering = sortConfig
        ? `${sortConfig.direction === 'desc' ? '-' : ''}${sortConfig.key}`
        : undefined;

      const response: PaginatedEmployeeResponse = await getEmployees({
        page: currentPage,
        pageSize: ITEMS_PER_PAGE,
        search: search || undefined,
        ordering: ordering,
      });

      setEmployees(response.results);
      setTotalCount(response.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(`Failed to fetch employees: ${errorMessage}`);
      setEmployees([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, search, sortConfig]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setCurrentPage(1);
  }, 500);

  const resetFilters = () => {
    setSearch("");
    setCurrentPage(1);
  };

  const requestSort = (key: keyof Employee) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIcon = (key: keyof Employee) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ArrowUpDown className="ml-2 h-4 w-4 opacity-30" />;
    }
    return <ArrowUpDown className="ml-2 h-4 w-4 text-primary" />;
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const pageNumbers = generatePagination(currentPage, totalPages);

  if (isLoading && !employees.length) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Loading employees...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex flex-col justify-center items-center h-64 text-destructive p-4">
            <p className="text-lg font-medium">Error: {error}</p>
            <p className="text-muted-foreground mb-4">Please check your connection and try again</p>
            <Button onClick={fetchEmployees}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Employee Directory</h1>
            <p className="text-muted-foreground">Manage and view employee information</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              className="pl-10"
              value={search}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>
          
          {/* Empty columns to match the 5-column layout */}
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
        
        <div className="flex justify-end">
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <div className="relative">
          {isLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating employees...</p>
              </div>
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('id')}>
                  <div className="flex items-center">
                    ID {getSortIcon('id')}
                  </div>
                </TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('full_name')}>
                  <div className="flex items-center">
                    Full Name {getSortIcon('full_name')}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('branch_name')}>
                  <div className="flex items-center">
                    Branch {getSortIcon('branch_name')}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.length > 0 ? (
                employees.map((employee) => (
                  <TableRow key={employee.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      <Link 
                        href={`/EmployeeSchedule/EmployeeList/${employee.id}`} 
                        className="text-primary hover:underline flex items-center gap-2"
                      >
                        <User className="h-4 w-4" />
                        {employee.id}
                      </Link>
                    </TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>{employee.full_name}</TableCell>
                    <TableCell>
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">
                        {employee.branch_name}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No employees found matching your filters
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-sm text-muted-foreground">
          Showing {totalCount > 0 ? Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, totalCount) : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} employees
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage - 1)} 
              disabled={currentPage === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            {pageNumbers.map((page, index) =>
              page === '...' ? (
                <span key={index} className="px-1 text-muted-foreground">...</span>
              ) : (
                <Button
                  key={index}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page as number)}
                  disabled={isLoading}
                  className="h-8 w-8 p-0"
                >
                  {page}
                </Button>
              )
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage + 1)} 
              disabled={currentPage === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}