// app\(protected)\HR\Attendance-Summary\attendance-summary.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronRight, User, Search, ChevronLeft, ChevronsLeft, ChevronsRight, ArrowLeft, XCircle } from "lucide-react";
import { useDebouncedCallback } from 'use-debounce';
import Link from "next/link";
import { getEmployeeSummaries } from '@/app/(protected)/HR/actions/HRactions';
import { EmployeeSummary } from '@/app/(protected)/HR/types/HRtypes';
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
    
    // HANDLE BOTH RESPONSE FORMATS:
    // 1. If response is an array (non-paginated)
    if (Array.isArray(response)) {
      console.log('API returned array (non-paginated):', response.length, 'items');
      setEmployees(response);
      setPaginationInfo({ 
        count: response.length 
      });
    }
    // 2. If response has results property (paginated)
    else if (response && Array.isArray(response.results)) {
      console.log('API returned paginated response:', response.count, 'total items');
      setEmployees(response.results);
      setPaginationInfo({ 
        count: response.count || 0 
      });
    }
    // 3. If response is something else
    else {
      console.warn('Unexpected API response format:', response);
      setEmployees([]);
      setPaginationInfo({ count: 0 });
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to fetch employee data');
    console.error('Fetch error details:', err);
    setEmployees([]);
    setPaginationInfo({ count: 0 });
  } finally {
    setLoading(false);
  }
}, [currentPage, filters]);

  const fetchBranches = async () => {
    try { 
      const branchData = await getAllBranches(); 
      setBranches(branchData || []); 
    } catch (err) { 
      console.error("Failed to fetch branches:", err); 
      setBranches([]);
    }
  };

  useEffect(() => { 
    fetchBranches(); 
  }, []);

  useEffect(() => { 
    fetchEmployeeData(); 
  }, [fetchEmployeeData]);

  const handleFilterChange = useDebouncedCallback((key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, 500);

  const resetFilters = () => {
    setFilters({ search: "", branch: "all" });
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);
  
  if (loading && employees.length === 0) { // Use employees.length === 0 instead of !employees.length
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
              <p>Loading employee data...</p>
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
            <Button onClick={fetchEmployeeData}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header - EXACTLY like Attendance Records */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Employee Summary</h1>
            <p className="text-muted-foreground">View employee summaries. Click an employee to see their detailed log.</p>
          </div>
        </div>
      </div>

      {/* Filters - Same pattern as Attendance Records */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search email or ID..."
              className="pl-10"
              defaultValue={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
            />
          </div>
          
          <Select 
            value={filters.branch} 
            onValueChange={(value) => handleFilterChange("branch", value)} 
            disabled={branches.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((branch) => ( 
                <SelectItem key={branch.id} value={String(branch.id)}>
                  {branch.name}
                </SelectItem> 
              ))}
            </SelectContent>
          </Select>
          
          {/* Empty columns to match the 5-column layout */}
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

      {/* Table with Loading Overlay - Same pattern */}
      <div className="border rounded-lg">
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating records...</p>
              </div>
            </div>
          )}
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
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* FIXED: Add null check for employees */}
              {Array.isArray(employees) && employees.length > 0 ? (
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
                        <Link href={`/HR/Attendance-Summary/${employee.id}`}>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    {Array.isArray(employees) && employees.length === 0 
                      ? "No employees found matching your filters" 
                      : "Failed to load employee data"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination - Same pattern */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-sm text-muted-foreground">
          Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} employees
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}><ChevronsLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || loading}><ChevronLeft className="h-4 w-4" /></Button>
            
            {pageNumbers.map((page, index) =>
              page === '...' ? (
                <span key={index} className="px-1 text-muted-foreground">...</span>
              ) : (
                <Button
                  key={index}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page as number)}
                  disabled={loading}
                  className="h-8 w-8 p-0"
                >
                  {page}
                </Button>
              )
            )}
            
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || loading}><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}><ChevronsRight className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
    </div>
  );
}