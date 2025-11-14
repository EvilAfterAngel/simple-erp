// This is your existing client component file, now it will work correctly.
// e.g., components/AttendanceRecordsDetail.tsx

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Save, X, Trash2, Plus, Calendar as CalendarIcon, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { IAttendance } from "../types/attendance-records-types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { updateAttendanceRecord } from "../actions/attendance-records-actions";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

interface AttendanceDetailProps {
  record: IAttendance;
}

interface EditableBreakPair {
  break_start: string | null;
  break_end: string | null;
}

export default function AttendanceRecordsDetail({ record }: AttendanceDetailProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [editedClockIn, setEditedClockIn] = useState<string | null>(null);
  const [editedClockOut, setEditedClockOut] = useState<string | null>(null);
  const [editedBreakStartEndTimes, setEditedBreakStartEndTimes] = useState<EditableBreakPair[]>([]);

  useEffect(() => {
    if (record) { // Check if record exists before setting state
        setEditedClockIn(record.clockIn);
        setEditedClockOut(record.clockOut);
        setEditedBreakStartEndTimes(record.breakStartEndTimes?.map(breakTime => ({ ...breakTime })) || []);
    }
  }, [record]);

  // If for some reason the record is not passed, show a loading/error state.
  if (!record) {
      return <div>Loading record...</div>;
  }

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "PPP 'at' p");
    } catch {
      return "Invalid Date";
    }
  };

  const formatForInput = (dateString: string | null): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    } catch {
      return "";
    }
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

  const handleBreakTimeChange = (
    index: number,
    field: 'break_start' | 'break_end',
    value: string
  ) => {
    setEditedBreakStartEndTimes(prev => {
      const newTimes = [...prev];
      newTimes[index] = { ...newTimes[index], [field]: value || null };
      return newTimes;
    });
  };
  
  const addBreakEntry = () => {
    setEditedBreakStartEndTimes(prev => [...prev, { break_start: null, break_end: null }]);
  };

  const removeBreakEntry = (index: number) => {
    setEditedBreakStartEndTimes(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updateData = {
        clock_in: editedClockIn ? new Date(editedClockIn).toISOString() : null,
        clock_out: editedClockOut ? new Date(editedClockOut).toISOString() : null,
        break_start_end_times: editedBreakStartEndTimes.map(breakTime => ({
          break_start: breakTime.break_start ? new Date(breakTime.break_start).toISOString() : null,
          break_end: breakTime.break_end ? new Date(breakTime.break_end).toISOString() : null,
        })).filter(bt => bt.break_start || bt.break_end),
      };

      await updateAttendanceRecord(record.id, updateData);
      toast.success("Record updated successfully!");
      setIsEditing(false);
      router.refresh();
    } catch (error: any) {
      toast.error(`Failed to update: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedClockIn(record.clockIn);
    setEditedClockOut(record.clockOut);
    setEditedBreakStartEndTimes(record.breakStartEndTimes || []);
    setIsEditing(false);
  };

  const calculateDuration = (startStr: string | null, endStr: string | null): string => {
    if (!startStr || !endStr) return "N/A";
    const start = new Date(startStr);
    const end = new Date(endStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return "N/A";
    
    const diffMs = end.getTime() - start.getTime();
    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="container mx-auto py-8">
      <Toaster richColors />
      <div className="flex justify-between items-center mb-6">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <h1 className="text-2xl font-bold">Attendance Details</h1>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            <Edit className="mr-2 h-4 w-4" /> Edit
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
              <X className="mr-2 h-4 w-4" /> Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              <Save className="mr-2 h-4 w-4" /> {isSaving ? "Saving..." : "Save"}
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                {format(new Date(record.timestamp), "PPPP")}
              </CardTitle>
              <span className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                {record.status}
              </span>
            </div>
            <div className="text-right">
                <p className="text-sm font-medium">{record.empId} - {record.email}</p>
                <p className="text-sm text-muted-foreground">{record.branch}</p>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-4">Work Session</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label className="text-sm font-medium text-muted-foreground">Clock In</label>
                    {isEditing ? (
                        <Input type="datetime-local" value={formatForInput(editedClockIn)} onChange={(e) => setEditedClockIn(e.target.value)} disabled={isSaving} />
                    ) : (
                        <p className="text-lg font-semibold">{formatDateTime(record.clockIn)}</p>
                    )}
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground">Clock Out</label>
                    {isEditing ? (
                        <Input type="datetime-local" value={formatForInput(editedClockOut)} onChange={(e) => setEditedClockOut(e.target.value)} disabled={isSaving} />
                    ) : (
                        <p className="text-lg font-semibold">{formatDateTime(record.clockOut)}</p>
                    )}
                </div>
                 <div>
                    <label className="text-sm font-medium text-muted-foreground">Work Duration</label>
                    <p className="text-lg font-semibold">{calculateDuration(record.clockIn, record.clockOut)}</p>
                </div>
            </div>
             <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label className="text-sm font-medium text-muted-foreground">Credited Hours</label>
                    <p className="text-lg font-semibold">{record.totalHours.toFixed(2)}</p>
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground">Overtime Hours</label>
                    <p className="text-lg font-semibold">{record.overtimeHours.toFixed(2)}</p>
                </div>
            </div>
        </CardContent>

        <CardContent className="border-t pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Break Times</h3>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={addBreakEntry} disabled={isSaving}>
                <Plus className="mr-2 h-4 w-4" /> Add Break
              </Button>
            )}
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead>Duration</TableHead>
                  {isEditing && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {editedBreakStartEndTimes.length > 0 ? (
                  editedBreakStartEndTimes.map((breakTime, index) => (
                    <TableRow key={index}>
                      <TableCell>{isEditing ? <Input type="datetime-local" value={formatForInput(breakTime.break_start)} onChange={(e) => handleBreakTimeChange(index, 'break_start', e.target.value)} disabled={isSaving} /> : formatDateTime(breakTime.break_start)}</TableCell>
                      <TableCell>{isEditing ? <Input type="datetime-local" value={formatForInput(breakTime.break_end)} onChange={(e) => handleBreakTimeChange(index, 'break_end', e.target.value)} disabled={isSaving} /> : formatDateTime(breakTime.break_end)}</TableCell>
                      <TableCell>{calculateDuration(breakTime.break_start, breakTime.break_end)}</TableCell>
                      {isEditing && <TableCell className="text-right"><Button variant="destructive" size="icon" onClick={() => removeBreakEntry(index)} disabled={isSaving}><Trash2 className="h-4 w-4" /></Button></TableCell>}
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={isEditing ? 4 : 3} className="h-24 text-center text-muted-foreground">No breaks recorded.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}