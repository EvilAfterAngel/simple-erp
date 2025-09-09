// app/employees/page.tsx (or wherever your employee list resides)

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link"; // Assuming you might want to link to employee details
import { useDebounce } from "use-debounce"; // For debounced search
import { toast } from "sonner"; // For notifications
import { Loader2, Search, ChevronDown, ChevronUp } from "lucide-react"; // Icons

// UI Components (assuming these are available in your @/components/ui/*)
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"; // Using Card for structure
import { Label } from "@/components/ui/label"; // Though not directly used in this refactor, good to have if needed
import { Badge } from "@/components/ui/badge"; // For status if you add it

// Your Server Actions & Types
import { getEmployees } from "../actions/EmployeeScheduleAction"; // Assuming this path is correct
import { Employee, PaginatedEmployeeResponse } from '../types/EmployeeScheduleTypes'; // Assuming this path is correct

export default function EmployeeList() {
  // --- STATE FOR THE LIST VIEW ---
  const [employees, setEmployees] = useState<Employee[]>([]); // Store original Employee type
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const itemsPerPage = 10; // Consistent with your original

  // --- STATE FOR SORTING ---
  const [sortConfig, setSortConfig] = useState<{ key: keyof Employee; direction: 'asc' | 'desc' } | null>(null);

  // --- FUNCTIONS FOR LIST VIEW ---
  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null); // Clear previous errors
    try {
      const ordering = sortConfig
        ? `${sortConfig.direction === 'desc' ? '-' : ''}${sortConfig.key}`
        : undefined;

      const response: PaginatedEmployeeResponse = await getEmployees({
        page: currentPage,
        pageSize: itemsPerPage,
        search: debouncedSearchTerm || undefined,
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
  }, [currentPage, debouncedSearchTerm, sortConfig]); 

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]); 
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm]);

  const requestSort = (key: keyof Employee) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIndicator = (columnName: keyof Employee) => {
    if (!sortConfig || sortConfig.key !== columnName) {
      return null;
    }
    return sortConfig.direction === 'asc' ? (
      <ChevronUp className="ml-2 h-4 w-4" />
    ) : (
      <ChevronDown className="ml-2 h-4 w-4" />
    );
  };

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 3) {
        end = 4;
      }

      if (currentPage >= totalPages - 2) {
        start = totalPages - 3;
      }

      if (start > 2) {
        pages.push(-1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push(-2);
      }

      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mb-2 text-2xl font-bold">Employee Directory</h1>
          <p className="text-muted-foreground">Manage and view employee information</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative w-full md:w-64 mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search employees..."
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {error && <div className="mb-4 rounded-md bg-destructive/10 p-4 text-destructive">{error}</div>}

      <Card className="rounded-md border">
        <CardHeader>
          <CardTitle>Employee List</CardTitle>
          <CardDescription>A list of all employees in the system.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableCaption>Showing {employees.length} of {totalCount} employees.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => requestSort('id')}>
                  <div className="flex items-center">
                    ID {getSortIndicator('id')}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('email')}>
                  <div className="flex items-center">
                    Email {getSortIndicator('email')}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('full_name')}>
                  <div className="flex items-center">
                    Full Name {getSortIndicator('full_name')}
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('branch_name')}>
                  <div className="flex items-center">
                    Branch {getSortIndicator('branch_name')}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center flex items-center justify-center">
                    <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                    Loading employees...
                  </TableCell>
                </TableRow>
              ) : employees.length > 0 ? (
                employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="font-medium">
                      <Link href={`EmployeeSchedule/EmployeeList/${employee.id}`} className="text-primary hover:underline">
                        {employee.id}
                      </Link>
                    </TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>{employee.full_name}</TableCell>
                    <TableCell className="text-blue-500 font-semibold">
                      {employee.branch_name}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No employees found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {/* CardFooter for pagination */}
        {totalCount > itemsPerPage && (
          <CardFooter className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={prevPage}
                disabled={currentPage === 1 || isLoading}
              >
                Previous
              </Button>
              <div className="flex space-x-1">
                {getPageNumbers().map((pageNum, index) =>
                  pageNum === -1 || pageNum === -2 ? (
                    <Button
                      key={`ellipsis-${index}`}
                      variant="outline"
                      className="h-10 w-10 p-0"
                      disabled
                    >
                      ...
                    </Button>
                  ) : (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      onClick={() => setCurrentPage(pageNum)}
                      className="h-10 w-10 p-0"
                      disabled={isLoading}
                    >
                      {pageNum}
                    </Button>
                  )
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={nextPage}
                disabled={currentPage === totalPages || isLoading}
              >
                Next
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}