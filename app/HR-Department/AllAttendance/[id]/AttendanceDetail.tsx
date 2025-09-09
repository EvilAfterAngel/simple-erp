"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, User, Building, Edit, Save, X, AtSign, MoreHorizontal, Trash2, Check, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { IAttendance } from "../types/AllAttendanceTypes";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState, useEffect, useCallback } from "react"; // Added useCallback
import { Input } from "@/components/ui/input";
import { updateAttendanceRecord } from "../actions/AllAttendanceActions";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { toast } from "sonner"; // Added toast for notifications
import { Toaster } from "@/components/ui/sonner"; // Added Toaster

interface AttendanceDetailProps {
  record: IAttendance;
}

// Helper types for editable state
interface EditableClockInOutPair {
  clock_in: string | null;
  clock_out: string | null;
}

interface EditableBreakPair {
  break_start: string | null;
  break_end: string | null;
}

export default function AttendanceDetail({ record }: AttendanceDetailProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // State for edited data
  const [editedClockInOutTimes, setEditedClockInOutTimes] = useState<EditableClockInOutPair[]>([]);
  const [editedBreakStartEndTimes, setEditedBreakStartEndTimes] = useState<EditableBreakPair[]>([]);

  // Initialize state from props
  useEffect(() => {
    setEditedClockInOutTimes(record.clockInOutTimes?.map(time => ({
      clock_in: time.clock_in,
      clock_out: time.clock_out
    })) || []);
    setEditedBreakStartEndTimes(record.breakStartEndTimes?.map(breakTime => ({
      break_start: breakTime.break_start,
      break_end: breakTime.break_end
    })) || []);
  }, [record]);

  // Check for changes
  useEffect(() => {
    const originalClockInOut = record.clockInOutTimes?.map(time => ({
      clock_in: time.clock_in,
      clock_out: time.clock_out
    })) || [];
    const originalBreakTimes = record.breakStartEndTimes?.map(breakTime => ({
      break_start: breakTime.break_start,
      break_end: breakTime.break_end
    })) || [];

    const hasClockInOutChanges = JSON.stringify(editedClockInOutTimes) !== JSON.stringify(originalClockInOut);
    const hasBreakChanges = JSON.stringify(editedBreakStartEndTimes) !== JSON.stringify(originalBreakTimes);

    setHasChanges(hasClockInOutChanges || hasBreakChanges);
  }, [editedClockInOutTimes, editedBreakStartEndTimes, record.clockInOutTimes, record.breakStartEndTimes]);


  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "PPP 'at' p");
    } catch (error) {
      console.error("Error formatting date:", error);
      return "Invalid Date";
    }
  };

  const formatTimeOnly = (dateString: string | null) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "p");
    } catch (error) {
      console.error("Error formatting time:", error);
      return "Invalid Time";
    }
  };

  // Handles converting date string to local datetime-local input format
  const formatForInput = (dateString: string | null): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch (error) {
      console.error("Invalid date string for input:", dateString);
      return "";
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Present": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "Absent": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "Late": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "Half Day": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "Holiday": case "Paid Holiday": case "Global Holiday": return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      case "Sick Leave": case "Annual Leave": case "Casual Leave": case "Paid Leave": return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200";
      case "Unpaid Holiday": case "Unpaid Leave": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      case "Off Day": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    }
  };

  // Handle time changes for editing
  const handleTimeChange = useCallback((
    type: 'clockInOut' | 'break',
    index: number,
    field: 'clock_in' | 'clock_out' | 'break_start' | 'break_end',
    value: string
  ) => {
    if (type === 'clockInOut') {
      setEditedClockInOutTimes(prev => {
        const newTimes = [...prev];
        newTimes[index] = {
          ...newTimes[index],
          [field]: value || null // Ensure null if input is cleared
        };
        return newTimes;
      });
    } else {
      setEditedBreakStartEndTimes(prev => {
        const newTimes = [...prev];
        newTimes[index] = {
          ...newTimes[index],
          [field]: value || null // Ensure null if input is cleared
        };
        return newTimes;
      });
    }
  }, []);

  // Remove time entry
  const removeTimeEntry = useCallback((type: 'clockInOut' | 'break', index: number) => {
    if (type === 'clockInOut') {
      setEditedClockInOutTimes(prev => {
        const newTimes = [...prev];
        newTimes.splice(index, 1);
        return newTimes;
      });
    } else {
      setEditedBreakStartEndTimes(prev => {
        const newTimes = [...prev];
        newTimes.splice(index, 1);
        return newTimes;
      });
    }
  }, []);

  // Save changes
  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Convert local datetime strings to ISO format for the backend
      const updateData = {
        clock_in_out_times: editedClockInOutTimes.map(time => ({
          clock_in: time.clock_in ? new Date(time.clock_in).toISOString() : null,
          clock_out: time.clock_out ? new Date(time.clock_out).toISOString() : null,
        })).filter(time => time.clock_in || time.clock_out), // Filter out entries with no data
        break_start_end_times: editedBreakStartEndTimes.map(breakTime => ({
          // Ensure break_start is provided as ISO string. If null, use current date.
          break_start: breakTime.break_start
            ? new Date(breakTime.break_start).toISOString()
            : new Date().toISOString(),
          break_end: breakTime.break_end ? new Date(breakTime.break_end).toISOString() : null,
        })).filter(breakTime => breakTime.break_start || breakTime.break_end), // Filter out entries with no data
      };

      await updateAttendanceRecord(record.id, updateData);
      toast.success("Attendance record updated successfully!");
      setIsEditing(false);
      router.refresh(); // Refresh the server component to get updated data
    } catch (error: any) {
      console.error("Failed to update attendance record:", error);
      toast.error(`Failed to update record: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    // Revert to original data
    setEditedClockInOutTimes(record.clockInOutTimes?.map(time => ({
      clock_in: time.clock_in,
      clock_out: time.clock_out
    })) || []);
    setEditedBreakStartEndTimes(record.breakStartEndTimes?.map(breakTime => ({
      break_start: breakTime.break_start,
      break_end: breakTime.break_end
    })) || []);
    setIsEditing(false);
    setHasChanges(false); // Reset changes
  };

  // Calculate duration for a given time pair
  const calculateDuration = (item: { clock_in?: string | null; clock_out?: string | null } | { break_start?: string | null; break_end?: string | null }): string => {
    let start: Date | null = null;
    let end: Date | null = null;

    if ('clock_in' in item && 'clock_out' in item) {
      start = item.clock_in ? new Date(item.clock_in) : null;
      end = item.clock_out ? new Date(item.clock_out) : null;
    } else if ('break_start' in item && 'break_end' in item) {
      start = item.break_start ? new Date(item.break_start) : null;
      end = item.break_end ? new Date(item.break_end) : null;
    }

    if (start && end && !isNaN(start.getTime()) && !isNaN(end.getTime()) && end.getTime() >= start.getTime()) {
      const diffMs = end.getTime() - start.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return `${hours}h ${minutes}m`;
    }
    return "N/A";
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster /> {/* Ensure Toaster is present for notifications */}
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Records
          </Button>
          <h1 className="text-3xl font-bold">Attendance Record Details</h1>
          {/* Action Buttons Group */}
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)} className="flex items-center">
              <Edit className="mr-2 h-4 w-4" />
              Edit Record
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleCancel} disabled={isSaving} className="flex items-center">
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="flex items-center"
              >
                <Save className="mr-2 h-4 w-4" />
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {format(new Date(record.timestamp), "PP")}
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                  {record.status}
                </span>
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="rounded-md border-t">
              {/* Basic Info Section (simplified to fit the table layout) */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/5">Employee Info</TableHead>
                    <TableHead className="w-1/5">Branch</TableHead>
                    <TableHead className="w-1/5">Total Hours</TableHead>
                    <TableHead className="w-1/5">Overtime</TableHead>
                    <TableHead className="w-1/5 text-right">Last Modified</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-muted-foreground text-xs">ID:</span> {record.empId}
                        <br />
                        <span className="text-muted-foreground text-xs">Email:</span> {record.email}
                      </div>
                    </TableCell>
                    <TableCell className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      {record.branch}
                    </TableCell>
                    <TableCell>
                      <Clock className="h-4 w-4 inline-block mr-1 text-muted-foreground" />
                      {record.totalHours}h
                    </TableCell>
                    <TableCell>
                      <Clock className="h-4 w-4 inline-block mr-1 text-muted-foreground" />
                      {record.overtimeHours}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(record.lastModified), "PP")}
                      </div>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>

          {/* Clock In/Out Times Table */}
          <CardContent className="p-0">
            <div className="rounded-md border-t">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Clock In</TableHead>
                    <TableHead>Clock Out</TableHead>
                    <TableHead>Duration</TableHead>
                    {isEditing && <TableHead className="text-center">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {editedClockInOutTimes.length > 0 ? (
                    editedClockInOutTimes.map((time, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="datetime-local"
                              value={formatForInput(time.clock_in)}
                              onChange={(e) => handleTimeChange('clockInOut', index, 'clock_in', e.target.value)}
                              className="w-full h-8 px-2"
                              disabled={isSaving}
                            />
                          ) : (
                            <div className="flex flex-col">
                              <span className="font-medium">{formatTimeOnly(time.clock_in)}</span>
                              <span className="text-xs text-muted-foreground">{formatDateTime(time.clock_in)}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="datetime-local"
                              value={formatForInput(time.clock_out)}
                              onChange={(e) => handleTimeChange('clockInOut', index, 'clock_out', e.target.value)}
                              className="w-full h-8 px-2"
                              disabled={isSaving}
                            />
                          ) : (
                            <div className="flex flex-col">
                              <span className="font-medium">{formatTimeOnly(time.clock_out)}</span>
                              <span className="text-xs text-muted-foreground">{formatDateTime(time.clock_out)}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{calculateDuration(time)}</span>
                        </TableCell>
                        {isEditing && (
                          <TableCell className="text-center">
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => removeTimeEntry('clockInOut', index)}
                              className="h-7 w-7 p-0"
                              disabled={isSaving}
                              aria-label="Remove Clock Entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditing ? 5 : 4} className="text-center py-8 text-muted-foreground">
                        No clock in/out times recorded.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            {/* Removed the "Add Clock Entry" button */}
          </CardContent>

          {/* Break Times Table */}
          <CardContent className="p-0">
            <div className="rounded-md border-t">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Break Start</TableHead>
                    <TableHead>Break End</TableHead>
                    <TableHead>Duration</TableHead>
                    {isEditing && <TableHead className="text-center">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {editedBreakStartEndTimes.length > 0 ? (
                    editedBreakStartEndTimes.map((breakTime, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="datetime-local"
                              value={formatForInput(breakTime.break_start)}
                              onChange={(e) => handleTimeChange('break', index, 'break_start', e.target.value)}
                              className="w-full h-8 px-2"
                              disabled={isSaving}
                            />
                          ) : (
                            <div className="flex flex-col">
                              <span className="font-medium">{formatTimeOnly(breakTime.break_start)}</span>
                              <span className="text-xs text-muted-foreground">{formatDateTime(breakTime.break_start)}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="datetime-local"
                              value={formatForInput(breakTime.break_end)}
                              onChange={(e) => handleTimeChange('break', index, 'break_end', e.target.value)}
                              className="w-full h-8 px-2"
                              disabled={isSaving}
                            />
                          ) : (
                            <div className="flex flex-col">
                              <span className="font-medium">{formatTimeOnly(breakTime.break_end)}</span>
                              <span className="text-xs text-muted-foreground">{formatDateTime(breakTime.break_end)}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{calculateDuration(breakTime)}</span>
                        </TableCell>
                        {isEditing && (
                          <TableCell className="text-center">
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => removeTimeEntry('break', index)}
                              className="h-7 w-7 p-0"
                              disabled={isSaving}
                              aria-label="Remove Break Entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={isEditing ? 5 : 4} className="text-center py-8 text-muted-foreground">
                        No break times recorded.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            {/* Removed the "Add Break" button */}
          </CardContent>
          </Card>
      </div>
    </div>
  );
}