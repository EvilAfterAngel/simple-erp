//app\(protected)\HR\EmployeeAttendance\[employeeId]\page.tsx
import Link from 'next/link';
import { getEmployeeAttendanceById } from '@/app/(protected)/HR/actions/HRactions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, Briefcase, CalendarCheck, CalendarX, UserCheck } from 'lucide-react';
import { format, startOfMonth } from 'date-fns';

import AttendanceReportTabs from './AttendanceReportTabs';
import ReportDisplay from './ReportDisplay'; // Import the new client component
import { getStatusVisuals } from './utils';
import { AttendanceRecord } from '@/app/(protected)/HR/types/HRtypes';

interface PageProps {
  params: {
    employeeId: string;
  };
  searchParams: {
    start_date?: string;
    end_date?: string;
  }
}

// Helper function to calculate totals for the selected period
const calculatePeriodSummary = (log: AttendanceRecord[]) => {
  return log.reduce(
    (acc, record) => {
      acc.totalHours += record.total_hours;
      acc.overtimeHours += record.overtime_hours;
      if (record.status === 'Present') acc.presentDays++;
      if (record.status === 'Absent') acc.absentDays++;
      if (record.status.includes('Leave')) acc.leaveDays++;
      return acc;
    },
    {
      totalHours: 0,
      overtimeHours: 0,
      presentDays: 0,
      absentDays: 0,
      leaveDays: 0,
    }
  );
};

export default async function EmployeeAttendanceDetailPage({ params, searchParams }: PageProps) {
  const employeeId = parseInt(params.employeeId, 10);
  const today = new Date();
  
  // Set default date range to the current month if not provided
  const startDate = searchParams.start_date || format(startOfMonth(today), 'yyyy-MM-dd');
  const endDate = searchParams.end_date || format(today, 'yyyy-MM-dd');

  // Fetch the report data from your API
  const report = await getEmployeeAttendanceById(employeeId, {
    start_date: startDate,
    end_date: endDate,
  });

  // Handle potential API errors gracefully
  if (!report || !report.employee_details) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-destructive">Error</h1>
        <p className="text-muted-foreground">Could not fetch attendance data for this employee.</p>
        <Link href="/HR-Department/EmployeeAttendance">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Employee List
          </Button>
        </Link>
      </div>
    );
  }

  const { employee_details, attendance_log, todays_attendance } = report;
  // Replace hyphens with slashes for Safari compatibility with the Date constructor
  const displayStartDate = new Date(startDate.replace(/-/g, '/'));
  const displayEndDate = new Date(endDate.replace(/-/g, '/'));

  // Calculate the summary for the currently displayed period
  const periodSummary = calculatePeriodSummary(attendance_log);

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
            <Link href="/HR-Department/EmployeeAttendance">
                <Button variant="outline" className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Employee List
                </Button>
            </Link>
          <h1 className="text-3xl font-bold tracking-tight">
            Report: {employee_details.full_name}
          </h1>
          <p className="text-muted-foreground">
            Displaying records from {format(displayStartDate, 'MMMM d, yyyy')} to {format(displayEndDate, 'MMMM d, yyyy')}.
          </p>
        </div>
      </div>
      
      {/* --- SUMMARY CARDS SECTION --- */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{periodSummary.totalHours.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Overtime: {periodSummary.overtimeHours.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present Days</CardTitle>
            <CalendarCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{periodSummary.presentDays}</div>
            <p className="text-xs text-muted-foreground">Days of attendance</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent Days</CardTitle>
            <CalendarX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{periodSummary.absentDays}</div>
            <p className="text-xs text-muted-foreground">Unexcused absences</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">On Leave</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{periodSummary.leaveDays}</div>
            <p className="text-xs text-muted-foreground">Approved leave days</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Status</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {todays_attendance ? (
              <Badge variant="outline" className={`mt-2 ${getStatusVisuals(todays_attendance.status).color}`}>
                {getStatusVisuals(todays_attendance.status).icon}
                <span className="ml-2">{todays_attendance.status}</span>
              </Badge>
            ) : (
              <p className="text-sm text-muted-foreground pt-2">No record for today</p>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Interactive Tabs for Date Selection */}
      <AttendanceReportTabs employeeId={employeeId} />
      
      {/* Display the Detailed Log */}
      <ReportDisplay 
        attendance_log={attendance_log} 
        employee_name={employee_details.full_name}
        emp_id={employee_details.emp_id}
        start_date={startDate}
        end_date={endDate}
      />
    </div>
  );
}