//app\(protected)\HR\EmployeeAttendance\[employeeId]\ReportDisplay.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronsUpDown, Timer, Coffee } from 'lucide-react';
import { format } from 'date-fns';
import React from 'react';
import { getStatusVisuals } from './utils';
import ExportToCsvButton from './ExportToCsvButton';
import { AttendanceRecord } from '@/app/(protected)/HR/types/HRtypes';

// Update the props interface to include emp_id
interface ReportDisplayProps {
  attendance_log: AttendanceRecord[];
  employee_name: string;
  emp_id: string; // <-- Add this line
  start_date: string;
  end_date: string;
}

export default function ReportDisplay({ attendance_log, employee_name, emp_id, start_date, end_date }: ReportDisplayProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Detailed Log</CardTitle>
        <ExportToCsvButton
          logData={attendance_log}
          employeeName={employee_name}
          employeeEmpId={emp_id} // <-- Pass the prop here with the correct name
          startDate={start_date}
          endDate={end_date}
        />
      </CardHeader>
      {/* ... the rest of your table logic remains the same ... */}
       <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]"></TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total Hours</TableHead>
                <TableHead className="text-right">Overtime</TableHead>
              </TableRow>
            </TableHeader>
            
            {attendance_log.length > 0 ? (
              attendance_log.map(record => {
                const { icon, color } = getStatusVisuals(record.status);
                const hasDetails = (record.clock_in_out_times?.length > 0) || (record.break_start_end_times?.length > 0);

                return (
                  <Collapsible asChild key={record.id}>
                    <tbody className="border-t">
                      <TableRow>
                        <TableCell>
                          {hasDetails && (
                            <CollapsibleTrigger asChild>
                              <button className="flex items-center justify-center p-1 rounded-md hover:bg-muted">
                                <ChevronsUpDown className="h-4 w-4" />
                                <span className="sr-only">Toggle details</span>
                              </button>
                            </CollapsibleTrigger>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{format(new Date(record.timestamp), 'EEEE, MMM d, yyyy')}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`font-mono ${color}`}>
                            {icon}<span className="ml-2">{record.status}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">{record.total_hours.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono">{record.overtime_hours.toFixed(2)}</TableCell>
                      </TableRow>

                      <CollapsibleContent asChild>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableCell colSpan={5} className="p-0">
                             <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="flex items-center font-semibold mb-2 text-sm"><Timer className="h-4 w-4 mr-2" />Clock In / Out</h4>
                                <div className="space-y-1 text-sm text-muted-foreground">
                                  {(record.clock_in_out_times || []).length > 0 ? (
                                    record.clock_in_out_times.map((session, index) => (
                                      <div key={index} className="flex justify-between font-mono">
                                        <span>{session.clock_in ? format(new Date(session.clock_in), 'p') : '--:--'}</span>
                                        <span>→</span>
                                        <span>{session.clock_out ? format(new Date(session.clock_out), 'p') : 'Active'}</span>
                                      </div>
                                    ))
                                  ) : <p>No clock-in data.</p>}
                                </div>
                              </div>
                              <div>
                                <h4 className="flex items-center font-semibold mb-2 text-sm"><Coffee className="h-4 w-4 mr-2" />Breaks</h4>
                                <div className="space-y-1 text-sm text-muted-foreground">
                                  {(record.break_start_end_times || []).length > 0 ? (
                                    record.break_start_end_times.map((br, index) => (
                                      <div key={index} className="flex justify-between font-mono">
                                        <span>{br.break_start ? format(new Date(br.break_start), 'p') : '--:--'}</span>
                                        <span>→</span>
                                        <span>{br.break_end ? format(new Date(br.break_end), 'p') : 'Active'}</span>
                                      </div>
                                    ))
                                  ) : <p>No breaks recorded.</p>}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      </CollapsibleContent>
                    </tbody>
                  </Collapsible>
                );
              })
            ) : (
              <TableBody>
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">No attendance records found for this period.</TableCell>
                </TableRow>
              </TableBody>
            )}
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}