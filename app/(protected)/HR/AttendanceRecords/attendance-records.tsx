//app\(protected)\HR\AttendanceRecords\attendance-records.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useDebouncedCallback } from 'use-debounce';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Search,
  ArrowUpDown,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Calendar as CalendarIcon,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";

import { getAttendanceRecords } from '@/app/(protected)/HR/actions/HRactions';
import { IAttendance, PaginatedResponse, AttendanceStatusChoices } from '@/app/(protected)/HR/actions/HRschema';

const ITEMS_PER_PAGE = 20;

export default function AttendanceRecordsTable() {
  const [records, setRecords] = useState<IAttendance[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'timestamp', direction: 'desc' });

  const [filters, setFilters] = useState({
    search: "",
    employee__branch: "",
    status: "all" as "all" | string,
    start_date: "",
    end_date: "",
  });

  const [paginationInfo, setPaginationInfo] = useState({
    count: 0,
    next: null as string | null,
    previous: null as string | null
  });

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

  const handleFilterChange = useDebouncedCallback((key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, 500);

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
    return <ArrowUpDown className="ml-2 h-4 w-4 text-primary" />;
  };

  const totalPages = Math.ceil(paginationInfo.count / ITEMS_PER_PAGE);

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
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Loading attendance records...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Attendance Records</h1>
            <p className="text-muted-foreground">View employee attendance records</p>
          </div>
        </div>
      </div>

      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-10"
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
            />
          </div>

          <Input
            placeholder="Branch"
            value={filters.employee__branch}
            onChange={(e) => handleFilterChange("employee__branch", e.target.value)}
          />

          <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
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
              onChange={(e) => handleFilterChange('start_date', e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="relative">
            <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              type="date"
              value={filters.end_date}
              onChange={(e) => handleFilterChange('end_date', e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      <div className="border rounded-lg">
        <div className="relative">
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
                <TableHead className="cursor-pointer" onClick={() => requestSort('employee__emp_id')}>
                  <div className="flex items-center">Emp ID {getSortIcon('employee__emp_id')}</div>
                </TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('total_hours')}>
                  <div className="flex items-center">Hours {getSortIcon('total_hours')}</div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('break_duration_hours')}>
                  <div className="flex items-center">Break {getSortIcon('break_duration_hours')}</div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => requestSort('timestamp')}>
                  <div className="flex items-center">Date {getSortIcon('timestamp')}</div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <Link href={`/HR/AttendanceRecords/${record.id}`} className="text-primary hover:underline">
                      {record.empId}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div>{record.employeeFullName}</div>
                    <div className="text-sm text-muted-foreground">{record.email}</div>
                  </TableCell>
                  <TableCell>{record.branch}</TableCell>
                  <TableCell>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                      {record.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div>Total: {record.totalHours.toFixed(2)}h</div>
                    <div className="text-sm text-muted-foreground">OT: {record.overtimeHours.toFixed(2)}h</div>
                  </TableCell>
                  <TableCell>
                    <div>Break: {record.breakDurationHours.toFixed(2)}h</div>
                    <div className="text-sm text-muted-foreground">
                      {record.breakDurationHours > 0 ? `${(record.breakDurationHours * 60).toFixed(0)} min` : 'No break'}
                    </div>
                  </TableCell>
                  <TableCell>{record.attendanceDate}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, paginationInfo.count)} of {paginationInfo.count} records
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>

          <Button variant={currentPage === 1 ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(1)}>1</Button>
          {totalPages > 1 && <Button variant={currentPage === 2 ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(2)}>2</Button>}
          {totalPages > 3 && <span className="px-1 text-muted-foreground">...</span>}
          {totalPages > 2 && <Button variant={currentPage === totalPages ? "default" : "outline"} size="sm" onClick={() => setCurrentPage(totalPages)}>{totalPages}</Button>}

          <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}><ChevronsRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );
}