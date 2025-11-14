"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useDebouncedCallback } from 'use-debounce';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Clock, 
  Search, 
  ArrowUpDown, 
  XCircle, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  Calendar as CalendarIcon // Renamed to avoid conflict with Calendar component
} from "lucide-react";
import Link from "next/link";

// Adjust these imports to your project structure
import { getAttendanceRecords } from "./actions/attendance-records-actions";
import { IAttendance, AttendanceStatus, PaginatedResponse, AttendanceStatusChoices } from "./types/attendance-records-types";

const ITEMS_PER_PAGE = 20;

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

// --- MAIN COMPONENT ---
export default function AttendanceRecordsTable() {
  const [records, setRecords] = useState<IAttendance[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'last_modified', direction: 'desc' });

  const [filters, setFilters] = useState({
    search: "",
    employee__branch: "",
    status: "all" as "all" | AttendanceStatus,
    start_date: "",
    end_date: "",
  });

  const [paginationInfo, setPaginationInfo] = useState({ count: 0, next: null, previous: null });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const apiFilters: { [key: string]: any } = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
      };

      if (filters.search) apiFilters.search = filters.search;
      if (filters.employee__branch) apiFilters.employee__branch = filters.employee__branch;
      if (filters.status !== 'all') apiFilters.status = filters.status;
      if (filters.start_date) apiFilters.start_date = filters.start_date;
      if (filters.end_date) apiFilters.end_date = filters.end_date;

      if (sortConfig) {
        apiFilters.ordering = `${sortConfig.direction === 'desc' ? '-' : ''}${sortConfig.key}`;
      }

      const response: PaginatedResponse<IAttendance> = await getAttendanceRecords(apiFilters);
      
      setRecords(response.results);
      setPaginationInfo({
        count: response.count,
        next: response.next,
        previous: response.previous,
      });
    } catch (err) {
      console.error("Failed to fetch attendance records:", err);
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, filters, sortConfig]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // Handler for text inputs, now debounced
  const handleFilterChange = useDebouncedCallback((key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, 500);

  // Specific handler for date inputs (no debounce needed)
  const handleDateChange = (key: 'start_date' | 'end_date', date: string) => {
    setFilters(prev => ({ ...prev, [key]: date }));
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setFilters(prev => ({...prev, status: value as any}));
    setCurrentPage(1);
  }

  const resetFilters = () => {
    setFilters({ search: "", employee__branch: "", status: "all", start_date: "", end_date: "" });
    setCurrentPage(1);
  };
  
  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
        return <ArrowUpDown className="ml-2 h-4 w-4 opacity-30" />;
    }
    // Simplified return
    return <ArrowUpDown className="ml-2 h-4 w-4 text-primary" />;
  };

  const totalPages = Math.ceil(paginationInfo.count / ITEMS_PER_PAGE);
  const pageNumbers = generatePagination(currentPage, totalPages);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Present": return "bg-green-100 text-green-800";
      case "Absent": return "bg-red-100 text-red-800";
      case "Late": return "bg-yellow-100 text-yellow-800";
      case "Early Out": return "bg-blue-100 text-blue-800";
      case "Holiday": case "Paid Holiday": case "Global Holiday": return "bg-purple-100 text-purple-800";
      case "Sick Leave": case "Annual Leave": case "Casual Leave": case "Paid Leave": return "bg-indigo-100 text-indigo-800";
      case "Unpaid Holiday": case "Unpaid Leave": return "bg-orange-100 text-orange-800";
      case "Off Day": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading && !records.length) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Loading attendance records...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex flex-col justify-center items-center h-64 text-destructive">
            <p className="text-lg font-medium">Error: {error}</p>
            <p className="text-muted-foreground mb-4">Please check your connection and try again</p>
            <Button onClick={fetchRecords}>Retry</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-2xl font-bold">Attendance Records</CardTitle>
          <p className="text-muted-foreground">
            View and manage employee attendance records
          </p>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by Emp ID, Email..."
                className="pl-10"
                value={filters.search} // Use value for controlled component
                onChange={(e) => handleFilterChange("search", e.target.value)}
              />
            </div>
            
            <Input
              placeholder="Branch ID"
              value={filters.employee__branch} // Use value for controlled component
              onChange={(e) => handleFilterChange("employee__branch", e.target.value)}
            />
            
            <Select value={filters.status} onValueChange={handleStatusChange}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {AttendanceStatusChoices.map(status => (
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="relative">
              <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={filters.start_date}
                onChange={(e) => handleDateChange('start_date', e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="relative">
              <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={filters.end_date}
                onChange={(e) => handleDateChange('end_date', e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="mb-4 flex justify-end">
            <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
              <XCircle className="h-4 w-4" />
              Reset Filters
            </Button>
          </div>
          
          <div className="rounded-md border relative">
            {isLoading && (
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
                  <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('employee__emp_id')}>
                    <div className="flex items-center">Emp ID {getSortIcon('employee__emp_id')}</div>
                  </TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="cursor-pointer hover:bg-muted text-center" onClick={() => requestSort('total_hours')}>
                    <div className="flex items-center justify-center">Hours {getSortIcon('total_hours')}</div>
                  </TableHead>
                  <TableHead className="cursor-pointer hover:bg-muted" onClick={() => requestSort('last_modified')}>
                    <div className="flex items-center">Last Modified {getSortIcon('last_modified')}</div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.length > 0 ? (
                  records.map((record) => (
                    <TableRow key={record.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        <Link href={`/HR-Department/AttendanceRecords/${record.id}`} className="text-primary hover:underline">
                          {record.empId}
                        </Link>
                      </TableCell>
                      <TableCell>{record.email}</TableCell>
                      <TableCell>{record.branch}</TableCell>
                      <TableCell>
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                          {record.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">{record.totalHours.toFixed(2)}</TableCell>
                      <TableCell>{formatDate(record.lastModified)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No records found matching your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          
          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, paginationInfo.count) : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, paginationInfo.count)} of {paginationInfo.count} records
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || isLoading}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || isLoading}><ChevronLeft className="h-4 w-4" /></Button>
                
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
                
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || isLoading}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || isLoading}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}