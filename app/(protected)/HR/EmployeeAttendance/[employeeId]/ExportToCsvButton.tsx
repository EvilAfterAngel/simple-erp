//app\(protected)\HR\EmployeeAttendance\[employeeId]\ExportToCsvButton.tsx
"use client";

import { useState, useEffect } from 'react';
import { CSVLink } from 'react-csv';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { format } from 'date-fns';
import { AttendanceRecord } from '@/app/(protected)/HR/types/HRtypes';

// Define the updated props the component will accept
interface ExportToCsvButtonProps {
  logData: AttendanceRecord[];
  employeeName: string;
  employeeEmpId: string; // Accepts the employee's ID
  startDate: string;
  endDate: string;
}

export default function ExportToCsvButton({ logData, employeeName, employeeEmpId, startDate, endDate }: ExportToCsvButtonProps) {
  // State to ensure this component only renders on the client
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!logData || logData.length === 0) {
    return null;
  }

  // 1. Define the complete headers for your new CSV file
  const headers = [
    { label: "Employee ID", key: "employee_id" },
    { label: "Employee Name", key: "employee_name" },
    { label: "Month", key: "month" },
    { label: "Date", key: "date" },
    { label: "Status", key: "status" },
    { label: "Total Hours", key: "total_hours" },
    { label: "Overtime Hours", key: "overtime_hours" },
    { label: "Clock In/Out Times", key: "clock_times" },
    { label: "Break Times", key: "break_times" },
  ];

  // 2. Transform the log data to include all required fields
  const csvData = logData.map(record => ({
    employee_id: employeeEmpId,
    employee_name: employeeName,
    month: format(new Date(record.timestamp), 'MMMM yyyy'),
    date: format(new Date(record.timestamp), 'yyyy-MM-dd'),
    status: record.status,
    total_hours: record.total_hours.toFixed(2),
    overtime_hours: record.overtime_hours.toFixed(2),
    clock_times: (record.clock_in_out_times || [])
      .map(s => `${s.clock_in ? format(new Date(s.clock_in), 'p') : ''} - ${s.clock_out ? format(new Date(s.clock_out), 'p') : 'Active'}`)
      .join(' | '),
    break_times: (record.break_start_end_times || [])
      .map(b => `${b.break_start ? format(new Date(b.break_start), 'p') : ''} - ${b.break_end ? format(new Date(b.break_end), 'p') : 'Active'}`)
      .join(' | '),
  }));

  // 3. Create a dynamic filename
  const filename = `attendance-log_${employeeName.replace(/\s+/g, '_')}_from_${startDate}_to_${endDate}.csv`;

  // 4. Conditionally render the CSVLink only on the client to prevent hydration errors
  return (
    <>
      {isClient && (
        <CSVLink
          data={csvData}
          headers={headers}
          filename={filename}
          className="no-underline"
          target="_blank"
        >
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </CSVLink>
      )}
    </>
  );
}