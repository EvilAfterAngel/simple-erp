// app\(protected)\HR\AttendanceRecords\[id]\attendance-records-detail.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Save, X, Trash2, Plus, Calendar as CalendarIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { IAttendance, IPunch } from '@/app/(protected)/HR/actions/HRschema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { updateAttendanceRecord } from '@/app/(protected)/HR/actions/HRactions';
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

interface AttendanceDetailProps {
  record: IAttendance;
}

export default function AttendanceRecordsDetail({ record }: AttendanceDetailProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedPunches, setEditedPunches] = useState<IPunch[]>([]);

  useEffect(() => {
    if (record) {
      setEditedPunches([...record.punches]);
    }
  }, [record]);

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

  const formatForInput = (dateString: string): string => {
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
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const handlePunchChange = (index: number, field: 'time', value: string) => {
    const newPunches = [...editedPunches];
    newPunches[index] = { ...newPunches[index], [field]: value };
    setEditedPunches(newPunches);
  };

  const addPunch = (type: 'IN' | 'OUT') => {
    const newPunch: IPunch = {
      type,
      time: new Date().toISOString()
    };
    setEditedPunches([...editedPunches, newPunch]);
  };

  const removePunch = (index: number) => {
    setEditedPunches(editedPunches.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updateData = {
        punches: editedPunches
      };

      await updateAttendanceRecord(record.id, updateData);
      toast.success("Record updated successfully!");
      setIsEditing(false);
      router.refresh();
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(`Failed to update: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedPunches([...record.punches]);
    setIsEditing(false);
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
                {record.attendanceDate}
              </CardTitle>
              <span className={`mt-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(record.status)}`}>
                {record.status}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">{record.empId} - {record.employeeFullName}</p>
              <p className="text-sm text-muted-foreground">{record.branch}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="border-t pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="text-sm font-medium text-muted-foreground">First Clock In</label>
              <p className="text-lg font-semibold mt-1">{record.firstClockInDisplay || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Last Clock Out</label>
              <p className="text-lg font-semibold mt-1">{record.lastClockOutDisplay || "N/A"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Break Duration</label>
              <p className="text-lg font-semibold mt-1">{record.breakDurationHours}h</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Scheduled</label>
              <p className="text-lg font-semibold mt-1">{record.scheduledStartTime} - {record.scheduledEndTime}</p>
            </div>
          </div>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Total Hours</label>
              <p className="text-lg font-semibold mt-1">{record.totalHours.toFixed(2)}h</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Overtime</label>
              <p className="text-lg font-semibold mt-1">{record.overtimeHours.toFixed(2)}h</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Manually Edited</label>
              <p className="text-lg font-semibold mt-1">{record.isManuallyEdited ? "Yes" : "No"}</p>
            </div>
          </div>
        </CardContent>

        <CardContent className="border-t pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Punches</h3>
            {isEditing && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => addPunch('IN')} disabled={isSaving}>
                  <Plus className="mr-2 h-4 w-4" /> Add IN
                </Button>
                <Button size="sm" variant="outline" onClick={() => addPunch('OUT')} disabled={isSaving}>
                  <Plus className="mr-2 h-4 w-4" /> Add OUT
                </Button>
              </div>
            )}
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Time</TableHead>
                  {isEditing && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {editedPunches.length > 0 ? (
                  editedPunches.map((punch, index) => (
                    <TableRow key={index}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                          punch.type === 'IN' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {punch.type}
                        </span>
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <Input
                            type="datetime-local"
                            value={formatForInput(punch.time)}
                            onChange={(e) => handlePunchChange(index, 'time', e.target.value)}
                            disabled={isSaving}
                            className="w-full"
                          />
                        ) : (
                          formatDateTime(punch.time)
                        )}
                      </TableCell>
                      {isEditing && (
                        <TableCell className="text-right">
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => removePunch(index)}
                            disabled={isSaving}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={isEditing ? 4 : 3} className="h-24 text-center text-muted-foreground">
                      No punches recorded.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}