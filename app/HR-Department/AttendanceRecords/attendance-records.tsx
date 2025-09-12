"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Clock, Search } from "lucide-react";
import { getAttendanceRecords } from "./actions/attendance-records-actions";
import { IAttendance, AttendanceStatus } from "./types/attendance-records-types";
import Link from "next/link";

const ITEMS_PER_PAGE = 5;

export default function AttendanceRecordsTable() {
  // State management
  const [records, setRecords] = useState<IAttendance[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<IAttendance[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: keyof IAttendance; direction: 'asc' | 'desc' } | null>(null);
  const [filters, setFilters] = useState({
    employeeId: "",
    email: "",
    branch: "",
    status: "all" as "all" | AttendanceStatus,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await getAttendanceRecords({});
        setRecords(response.results);
        setFilteredRecords(response.results);
      } catch (err) {
        console.error("Failed to fetch attendance records:", err);
        setError(err instanceof Error ? err.message : "An unknown error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Apply filters
  useEffect(() => {
    let result = [...records];
    
    if (filters.employeeId) {
      result = result.filter(record => 
        record.empId.toLowerCase().includes(filters.employeeId.toLowerCase())
      );
    }
    
    if (filters.email) {
      result = result.filter(record => 
        record.email.toLowerCase().includes(filters.email.toLowerCase())
      );
    }
    
    if (filters.branch) {
      result = result.filter(record => 
        record.branch.toLowerCase().includes(filters.branch.toLowerCase())
      );
    }
    
    // Only filter by status if not "all"
    if (filters.status !== "all") {
      result = result.filter(record => record.status === filters.status);
    }
    
    setFilteredRecords(result);
    setCurrentPage(1); // Reset to first page when filters change
  }, [filters, records]);

  // Apply sorting
  const sortedRecords = useMemo(() => {
    if (!sortConfig) return filteredRecords;
    
    return [...filteredRecords].sort((a, b) => {
      // Handle null values in sorting
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue === null || aValue === undefined) return sortConfig.direction === 'asc' ? -1 : 1;
      if (bValue === null || bValue === undefined) return sortConfig.direction === 'asc' ? 1 : -1;
      
      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredRecords, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedRecords.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedRecords = sortedRecords.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Handle sorting
  const requestSort = (key: keyof IAttendance) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Handle filter changes
  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value as any }));
  };

  // Reset all filters
  const resetFilters = () => {
    setFilters({
      employeeId: "",
      email: "",
      branch: "",
      status: "all",
    });
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Status badge styling
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Present":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "Absent":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "Late":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "Half Day":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "Holiday":
      case "Paid Holiday":
      case "Global Holiday":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      case "Sick Leave":
      case "Annual Leave":
      case "Casual Leave":
      case "Paid Leave":
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200";
      case "Unpaid Holiday":
      case "Unpaid Leave":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      case "Off Day":
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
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
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center text-destructive">
              <p className="font-semibold">Error loading attendance records</p>
              <p className="text-sm mt-2">{error}</p>
              <Button className="mt-4" onClick={() => window.location.reload()}>
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Attendance Records</span>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search records..."
                className="pl-10 bg-background"
                value={filters.employeeId || filters.email}
                onChange={(e) => {
                  handleFilterChange("employeeId", e.target.value);
                  handleFilterChange("email", e.target.value);
                }}
              />
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
            <Input
              placeholder="Employee ID"
              value={filters.employeeId}
              onChange={(e) => handleFilterChange("employeeId", e.target.value)}
              className="bg-background"
            />
            <Input
              placeholder="Email"
              value={filters.email}
              onChange={(e) => handleFilterChange("email", e.target.value)}
              className="bg-background"
            />
            <Input
              placeholder="Branch"
              value={filters.branch}
              onChange={(e) => handleFilterChange("branch", e.target.value)}
              className="bg-background"
            />
            <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Present">Present</SelectItem>
                <SelectItem value="Absent">Absent</SelectItem>
                <SelectItem value="Late">Late</SelectItem>
                <SelectItem value="Half Day">Half Day</SelectItem>
                <SelectItem value="Holiday">Holiday</SelectItem>
                <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                <SelectItem value="Annual Leave">Annual Leave</SelectItem>
                <SelectItem value="Casual Leave">Casual Leave</SelectItem>
                <SelectItem value="Unpaid Leave">Unpaid Leave</SelectItem>
                <SelectItem value="Off Day">Off Day</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('empId')}
                  >
                    Employee ID
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('email')}
                  >
                    Email
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('branch')}
                  >
                    Branch
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('status')}
                  >
                    Status
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('totalHours')}
                  >
                    <div className="flex items-center">
                      <Clock className="mr-1 h-4 w-4" />
                      Total Hours
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('overtimeHours')}
                  >
                    <div className="flex items-center">
                      <Clock className="mr-1 h-4 w-4" />
                      Overtime
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => requestSort('lastModified')}
                  >
                    <div className="flex items-center">
                      <Calendar className="mr-1 h-4 w-4" />
                      Last Modified
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRecords.length > 0 ? (
                  paginatedRecords.map((record) => (
                    <TableRow key={record.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium">
                        <Link 
                          href={`/HR-Department/AttendanceRecords/${record.id}`}
                          className="text-primary hover:text-primary/80 hover:underline transition-colors"
                        >
                          {record.empId}
                        </Link>
                      </TableCell>
                      <TableCell>{record.email}</TableCell>
                      <TableCell>{record.branch}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                          {record.status}
                        </span>
                      </TableCell>
                      <TableCell>{record.totalHours}</TableCell>
                      <TableCell>{record.overtimeHours}</TableCell>
                      <TableCell>{formatDate(record.lastModified)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No attendance records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to {Math.min(startIndex + ITEMS_PER_PAGE, sortedRecords.length)} of {sortedRecords.length} records
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              <div className="flex items-center">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    className="mx-1"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                ))}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
            
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}