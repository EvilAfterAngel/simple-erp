//app\(protected)\HR\EmployeeAttendance\EmployeeAttendance.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Loader2, Search, ShieldX } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getEmployeeAttendances } from '@/app/(protected)/HR/actions/HRactions';
import { EmployeeListItem } from '@/app/(protected)/HR/types/HRtypes';
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { useAuth } from "@/context/AuthContext";

export default function EmployeeAttendance() {
  const { can, loading: authLoading } = useAuth();
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const employeesPerPage = 10;
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        search: debouncedSearchQuery,
        page: currentPage,
        page_size: employeesPerPage,
      };
      
      if (branchFilter && branchFilter !== "all") {
        params.branch = parseInt(branchFilter, 10);
      }
      
      const data = await getEmployeeAttendances(params); 
      
      if (data && typeof data === 'object' && 'results' in data && 'count' in data) {
        setEmployees(data.results);
        setTotalCount(data.count);
      } else {
        console.error("Unexpected data structure from getEmployeeAttendances:", data);
        setError("Received invalid data from the server.");
        setEmployees([]);
        setTotalCount(0);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
      console.error("Error fetching employees:", err);
      setError(`Failed to fetch employees: ${errorMessage}`);
      setEmployees([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchQuery, branchFilter]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery, branchFilter]);
  const fetchBranches = async () => {
    setIsLoadingBranches(true);
    try {
      const branchesData = await getAllBranches();
      setBranches(branchesData);
    } catch (error) {
      console.error("Error fetching branches:", error);
      toast.error("Failed to load branches.");
    } finally {
      setIsLoadingBranches(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const totalPages = Math.ceil(totalCount / employeesPerPage);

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
    
    const uniquePages = Array.from(new Set(pages));
    return uniquePages.filter(page => page >= 1 && page <= totalPages || page === -1 || page === -2);
  };

  if (authLoading) {
      return (
          <div className="flex items-center justify-center h-screen">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      );
  }

  if (!can('view_attendance')) {
      return (
          <div className="container mx-auto px-4 py-8 text-center">
              <div className="inline-block p-8 border-dashed border-red-500 bg-red-50 rounded-lg">
                  <ShieldX className="h-12 w-12 text-red-600 mx-auto mb-4" />
                  <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                  <p className="text-red-600 mt-2">You do not have permission to view attendance records.</p>
                  <Link href="/dashboard">
                      <Button className="mt-4" variant="outline">Go to Dashboard</Button>
                  </Link>
              </div>
          </div>
      );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="mb-2 text-2xl font-bold">Employee Attendance</h1>
        <p className="text-muted-foreground">View employee details and branch information.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            type="text" 
            placeholder="Search employees..." 
            className="pl-10" 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
          />
        </div>
        
        <div className="w-full md:w-48">
          <Select 
            value={branchFilter} 
            onValueChange={setBranchFilter}
            disabled={isLoadingBranches}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map(branch => (
                <SelectItem key={branch.id} value={String(branch.id)}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 p-4 text-destructive flex items-center">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> 
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-md border">
        <Table>
          <TableCaption>A list of all employees and their branch assignments.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">SL#</TableHead>
              <TableHead>Employee Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Branch</TableHead>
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
              employees.map((employee, index) => (
                <TableRow key={employee.id}> 
                  <TableCell className="text-muted-foreground">
                    {(currentPage - 1) * employeesPerPage + index + 1}
                  </TableCell>
                  <TableCell className="font-medium">
                    {employee.full_name}
                  </TableCell>
                  <TableCell>
                    <Link href={`/HR-Department/EmployeeAttendance/${employee.id}`} className="text-blue-500 hover:underline">
                      {employee.email}
                    </Link>
                  </TableCell>
                  <TableCell>{employee.branch_name}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No employees found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination controls */}
      {totalCount > employeesPerPage && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between">
          <div className="text-sm text-muted-foreground mb-4 sm:mb-0">
            Showing {(currentPage - 1) * employeesPerPage + 1} to{" "}
            {Math.min(currentPage * employeesPerPage, totalCount)} of{" "}
            {totalCount} employees
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={prevPage}
              disabled={currentPage === 1 || isLoading}
            >
              Previous
            </Button>
            
            <div className="flex space-x-1">
              {getPageNumbers().map((pageNum, index) => {
                if (pageNum === -1 || pageNum === -2) {
                  return (
                    <Button
                      key={`ellipsis-${index}`}
                      variant="ghost" 
                      className="h-10 w-10 p-0 cursor-default" 
                      disabled
                    >
                      ...
                    </Button>
                  );
                }
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    onClick={() => setCurrentPage(pageNum)}
                    className="h-10 w-10 p-0"
                    disabled={isLoading}
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>
            
            <Button
              variant="outline"
              onClick={nextPage}
              disabled={currentPage === totalPages || isLoading}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}