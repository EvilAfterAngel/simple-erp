// app/HR/Attendance-Summary/[id]/AttendanceLogClient.tsx
"use client";

import React, { useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import { toast } from "sonner";
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Clock, Hourglass, UserCheck, UserX, AlertTriangle, X } from 'lucide-react';

// FIXED: Import the correct function - You don't have getEmployeeLogCsvExportUrl in your actions file!
// You need to either create it or use a different approach
import { getEmployeeAttendanceLog } from '../actions/employee-summariesActions';
import { EmployeeAttendanceDetail } from '../types/employee-summariesType';

interface AttendanceLogClientProps {
  initialData: EmployeeAttendanceDetail;
}

const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case 'Present':
    case 'Off Day':
      return 'default';
    case 'Late':
    case 'Early Out':
      return 'secondary';
    case 'Absent':
    case 'Unpaid Leave':
      return 'destructive';
    default:
      return 'outline';
  }
};

const formatTime = (isoString: string | null) => {
  if (!isoString) return 'N/A';
  return format(new Date(isoString), 'h:mm a');
};

export function AttendanceLogClient({ initialData }: AttendanceLogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isExporting, setIsExporting] = useState(false);
  const [data, setData] = useState<EmployeeAttendanceDetail>(initialData);
  const [loading, setLoading] = useState(false);

  const [date, setDate] = useState({
    from: searchParams.get('start_date') || '',
    to: searchParams.get('end_date') || '',
  });

  const handleDateChange = (field: 'from' | 'to', value: string) => {
    setDate(prev => ({...prev, [field]: value }));
  };
  
  // FIXED: Create a function to handle CSV export
  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const employeeId = String(data.employee_details.id);
      const params = new URLSearchParams();
      if (date.from) params.append('start_date', date.from);
      if (date.to) params.append('end_date', date.to);
      
      // You need to implement this endpoint in Django
      // For now, let's create a temporary solution
      const exportUrl = `${window.location.origin}/api/attendance/export-attendance/${employeeId}?${params.toString()}`;
      
      // Create a temporary link and click it
      const link = document.createElement('a');
      link.href = exportUrl;
      link.setAttribute('download', `attendance_${employeeId}_${date.from || 'start'}_to_${date.to || 'end'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("Export Started", {
        description: "CSV download has started. If it doesn't work, check if the endpoint is implemented.",
      });
    } catch (error) {
      console.error("Failed to export CSV:", error);
      toast.error("Export Failed", {
        description: error instanceof Error ? error.message : "Could not generate the CSV export.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDateFilter = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams);
      if (date.from) {
        params.set('start_date', date.from);
      } else {
        params.delete('start_date');
      }
      if (date.to) {
        params.set('end_date', date.to);
      } else {
        params.delete('end_date');
      }
      
      // Update URL
      router.push(`${pathname}?${params.toString()}`);
      
      // Fetch new data with filters
      const newData = await getEmployeeAttendanceLog(
        String(data.employee_details.id),
        date.from || undefined,
        date.to || undefined
      );
      setData(newData);
      
      toast.success("Filter Applied", {
        description: "Attendance log has been filtered.",
      });
    } catch (error) {
      toast.error("Filter Failed", {
        description: error instanceof Error ? error.message : "Could not apply filter.",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = async () => {
    setLoading(true);
    setDate({ from: '', to: '' });
    try {
      router.push(pathname);
      // Fetch data without filters
      const newData = await getEmployeeAttendanceLog(String(data.employee_details.id));
      setData(newData);
      
      toast.success("Filters Cleared", {
        description: "Showing all attendance records.",
      });
    } catch (error) {
      toast.error("Failed to clear filters", {
        description: error instanceof Error ? error.message : "Could not clear filters.",
      });
    } finally {
      setLoading(false);
    }
  };

  const summaryStats = useMemo(() => {
    const log = data.attendance_log || [];
    if (log.length === 0) {
      return { totalHours: 0, overtimeHours: 0, presentDays: 0, absentDays: 0, lateDays: 0 };
    }
    
    const stats = log.reduce((acc, record) => {
      acc.totalHours += record.total_hours || 0;
      acc.overtimeHours += record.overtime_hours || 0;
      if (['Present', 'Late', 'Early Out'].includes(record.status)) acc.presentDays++;
      if (record.status === 'Absent') acc.absentDays++;
      if (record.status === 'Late') acc.lateDays++;
      return acc;
    }, { totalHours: 0, overtimeHours: 0, presentDays: 0, absentDays: 0, lateDays: 0 });

    return stats;
  }, [data.attendance_log]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{data.employee_details.full_name}</CardTitle>
          <CardDescription>
            {data.employee_details.emp_id} | {data.employee_details.email} | {data.employee_details.branch}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 text-sm">
            <Badge variant={data.is_currently_clocked_in ? "default" : "destructive"}>
              {data.is_currently_clocked_in ? "Clocked In" : "Clocked Out"}
            </Badge>
            {data.is_currently_clocked_in && (
              <Badge variant={data.is_on_break ? "secondary" : "outline"}>
                {data.is_on_break ? "On Break" : "Working"}
              </Badge>
            )}
            {data.todays_attendance && (
              <Badge variant="outline">
                Today: {data.todays_attendance.status}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Filter & Summary</CardTitle>
          <CardDescription>Select a date range to view specific logs and summary statistics.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex flex-wrap items-end gap-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor="start-date">From</Label>
              <Input
                type="date"
                id="start-date"
                value={date.from}
                onChange={(e) => handleDateChange('from', e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor="end-date">To</Label>
              <Input
                type="date"
                id="end-date"
                value={date.to}
                onChange={(e) => handleDateChange('to', e.target.value)}
                min={date.from}
                disabled={loading}
              />
            </div>
            <Button onClick={handleDateFilter} disabled={loading}>
              {loading ? 'Applying...' : 'Apply Filter'}
            </Button>
            <Button variant="ghost" size="icon" onClick={clearFilters} disabled={loading} title="Clear filters">
              <X className="h-4 w-4"/>
            </Button>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
                  <Hourglass className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summaryStats.totalHours.toFixed(1)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Overtime</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summaryStats.overtimeHours.toFixed(1)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Present</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summaryStats.presentDays}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Absent</CardTitle>
                  <UserX className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summaryStats.absentDays}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Late</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summaryStats.lateDays}</div>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Attendance Log</CardTitle>
            <CardDescription>
              {data.attendance_log.length} record{data.attendance_log.length !== 1 ? 's' : ''} found
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleExportCsv}
            disabled={isExporting || loading}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Clock In</TableHead>
                    <TableHead>Clock Out</TableHead>
                    <TableHead className="text-right">Total Hours</TableHead>
                    <TableHead className="text-right">Overtime</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.attendance_log.length > 0 ? (
                    data.attendance_log.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{format(new Date(record.timestamp), 'PPP')}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(record.status)}>
                            {record.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatTime(record.clock_in)}</TableCell>
                        <TableCell>{formatTime(record.clock_out)}</TableCell>
                        <TableCell className="text-right">{record.total_hours.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{record.overtime_hours.toFixed(2)}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        No attendance records found for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}