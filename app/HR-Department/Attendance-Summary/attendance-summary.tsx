// app/HR-Department/Attendance-Summary/attendance-summary.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronRight, Clock, User, Search } from "lucide-react";
import { useDebounce } from 'use-debounce';
import { getEmployeeSummaries } from "./actions/employee-summariesActions";
import { EmployeeSummary } from "./types/employee-summariesType";
import { getAllBranches } from "@/app/pos/branch/actions/Branchactions";
import { Branch } from "@/app/pos/branch/types/branchtypes";

const formatDate = (dateString: string | null, format: "date" | "time"): string => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (format === 'date') {
      return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
    }
    if (format === 'time') {
      return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
    }
    return date.toISOString();
  } catch (e) {
    return 'Invalid Date';
  }
};

export default function EmployeeSummaryList() {
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [emailFilter, setEmailFilter] = useState<string>("");
  const [debouncedEmailFilter] = useDebounce(emailFilter, 500);
  const [expandedEmployeeId, setExpandedEmployeeId] = useState<number | null>(null);

  const pageSize = 5;

  const fetchEmployeeData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getEmployeeSummaries({
        page: currentPage,
        page_size: pageSize,
        branch: branchFilter !== "all" ? branchFilter : undefined,
        search: debouncedEmailFilter || undefined,
      });
      setEmployees(response.results);
      setTotalCount(response.count);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch employee data');
      setEmployees([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, branchFilter, debouncedEmailFilter]);

    const fetchBranches = async () => {
    try {
      const branchData = await getAllBranches();
      setBranches(branchData);
    } catch (err) {
      // You can set a separate error state for branches if you want
      console.error("Failed to fetch branches:", err);
      setError(prev => prev ? `${prev}\nFailed to fetch branches.` : 'Failed to fetch branches.');
    }
  };

useEffect(() => {
    fetchBranches();
}, []);

useEffect(() => {
    fetchEmployeeData();
}, [fetchEmployeeData]);

useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
}, [branchFilter, debouncedEmailFilter]);

  const totalPages = Math.ceil(totalCount / pageSize);

  const toggleExpand = (id: number) => {
    setExpandedEmployeeId(expandedEmployeeId === id ? null : id);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      setExpandedEmployeeId(null);
    }
  };

  let tableBodyContent;
  if (loading) {
    tableBodyContent = Array.from({ length: pageSize }).map((_, index) => (
      <TableRow key={`loading-${index}`}>
        <TableCell colSpan={9} className="h-16 text-center">
          <div className="flex items-center justify-center">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            <span className="ml-2">Loading...</span>
          </div>
        </TableCell>
      </TableRow>
    ));
  } else if (employees.length > 0) {
    tableBodyContent = employees.map((employee, index) => (
      <React.Fragment key={employee.id}>
        <TableRow onClick={() => toggleExpand(employee.id)} className="cursor-pointer">
          <TableCell>{(currentPage - 1) * pageSize + index + 1}</TableCell>
          <TableCell>
            {expandedEmployeeId === employee.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </TableCell>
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
        </TableRow>
        {expandedEmployeeId === employee.id && (
          <TableRow>
            <TableCell colSpan={9} className="p-0">
              <div className="bg-muted/50 p-4">
                <h4 className="mb-3 flex items-center gap-2 font-medium">
                  <Clock className="h-4 w-4" /> Attendance Records ({employee.attendance_record_count})
                </h4>
                {employee.attendances.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Check In</TableHead>
                        <TableHead>Check Out</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employee.attendances.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>{formatDate(record.timestamp, "date")}</TableCell>
                          {/* --- FIX STARTS HERE --- */}
                          <TableCell>{formatDate(record.clock_in_out_times?.[0]?.clock_in, "time")}</TableCell>
                          <TableCell>{formatDate(record.clock_in_out_times?.[0]?.clock_out, "time")}</TableCell>
                          {/* --- FIX ENDS HERE --- */}
                          <TableCell className="text-right">{record.total_hours.toFixed(1)}</TableCell>
                          <TableCell>{record.status}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (<p className="text-sm text-muted-foreground">No attendance records in the selected date range.</p>)}
              </div>
            </TableCell>
          </TableRow>
        )}
      </React.Fragment>
    ));
  } else {
    tableBodyContent = (
      <TableRow>
        <TableCell colSpan={9} className="h-24 text-center">
          No employees found.
        </TableCell>
      </TableRow>
    );
  }
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />Employee Summary</CardTitle>
          <CardDescription>View employee summaries and detailed attendance records</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}
          
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter by email..."
                value={emailFilter}
                onChange={(e) => setEmailFilter(e.target.value)}
                className="pl-10"
              />
            </div>
            <div>
              {/* --- V V V DYNAMIC SELECT CONTENT V V V --- */}
              <Select value={branchFilter} onValueChange={setBranchFilter} disabled={branches.length === 0}>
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
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">SL#</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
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
                {tableBodyContent}
              </TableBody>
            </Table>
          </div>
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {totalCount > 0 ? Math.min((currentPage - 1) * pageSize + 1, totalCount) : 0} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} employees
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1}>Previous</Button>
              <span className="mx-2 text-sm">Page {currentPage} of {totalPages || 1}</span>
              <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages || totalPages === 0}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}