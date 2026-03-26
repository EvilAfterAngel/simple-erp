//app\(protected)\HR\EmployeeSchedule\EmployeeList\[id]\page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Plus, Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { getEmployeeById, getEmployeeSchedules, createEmployeeSchedule, updateEmployeeSchedule, deleteEmployeeSchedule } from '@/app/(protected)/HR/actions/HRactions';
import { Employee } from '@/app/(protected)/HR/types/HRtypes';
import { EmployeeSchedule, CreateEmployeeScheduleRequest, UpdateEmployeeScheduleRequest, DayOfWeek } from '@/app/(protected)/HR/actions/HRschema';

const dayNames = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours, 10);
  return `${hour > 12 ? hour - 12 : hour}:${minutes} ${hour >= 12 ? "PM" : "AM"}`;
};

const formatDate = (dateString: string | null) => {
  if (!dateString) return "No end date";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Parse datetime string to handle various formats
const parseDateTime = (dateString: string): Date => {
  // Handle ISO format with timezone
  if (dateString.includes('+') || dateString.includes('Z')) {
    return new Date(dateString);
  }

  // Handle other formats
  return new Date(dateString);
};

// Format datetime for display
const formatDateTime = (dateString: string): string => {
  try {
    const date = parseDateTime(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
};

export default function EmployeeDetailPage() {
  const params = useParams();
  const router = useRouter();

  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [schedules, setSchedules] = useState<EmployeeSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    day_of_week: 0 as DayOfWeek,
    start_time: "09:00",
    end_time: "17:00",
    effective_start_date: "",
    effective_end_date: "",
  });

  const fetchEmployeeDetails = useCallback(async () => {
    if (!employeeId) return;

    setIsLoading(true);
    setError(null);
    try {
      const fetchedEmployee = await getEmployeeById(Number(employeeId));
      setEmployee(fetchedEmployee);

      const scheduleResponse = await getEmployeeSchedules({ employee: Number(employeeId) });
      setSchedules(scheduleResponse.results);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(`Failed to fetch employee details: ${errorMessage}`);
      toast.error(`Failed to fetch employee details: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchEmployeeDetails();
  }, [fetchEmployeeDetails]);

  useEffect(() => {
    if (employeeId && isNaN(Number(employeeId))) {
      setError("Invalid employee ID in URL.");
      toast.error("Invalid employee ID in URL.");
      setIsLoading(false);
    }
  }, [employeeId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: parseInt(value) as DayOfWeek }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId !== null) {
        // For update, use UpdateEmployeeScheduleRequest type
        const updateData: UpdateEmployeeScheduleRequest = {
          employee: Number(employeeId),
          day_of_week: formData.day_of_week,
          start_time: formData.start_time,
          end_time: formData.end_time,
          effective_start_date: formData.effective_start_date || null,
          effective_end_date: formData.effective_end_date || null,
        };
        await updateEmployeeSchedule(editingId, updateData);
        toast.success("Schedule updated successfully!");
      } else {
        // For create, use CreateEmployeeScheduleRequest type
        const createData: CreateEmployeeScheduleRequest = {
          employee: Number(employeeId),
          day_of_week: formData.day_of_week,
          start_time: formData.start_time,
          end_time: formData.end_time,
          effective_start_date: formData.effective_start_date || null,
          effective_end_date: formData.effective_end_date || null,
        };
        await createEmployeeSchedule(createData);
        toast.success("Schedule added successfully!");
      }

      // Refresh data
      await fetchEmployeeDetails();
      cancelForm();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      toast.error(`Error saving schedule: ${errorMessage}`);
    }
  };

  const handleEdit = (schedule: EmployeeSchedule) => {
    setFormData({
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time.slice(0, 5),
      end_time: schedule.end_time.slice(0, 5),
      effective_start_date: schedule.effective_start_date || "",
      effective_end_date: schedule.effective_end_date || "",
    });
    setEditingId(schedule.id);
    setIsAdding(false);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteEmployeeSchedule(id);
      toast.success("Schedule deleted successfully!");
      // Refresh data
      await fetchEmployeeDetails();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      toast.error(`Error deleting schedule: ${errorMessage}`);
    }
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      day_of_week: 0,
      start_time: "09:00",
      end_time: "17:00",
      effective_start_date: "",
      effective_end_date: "",
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-screen">
        <Loader2 className="mr-2 h-12 w-12 animate-spin" />
        <span className="text-lg">Loading employee details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">{error}</p>
            <Button variant="outline" onClick={() => router.push('/employees')} className="mt-4">
              Go back to Employee List
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Employee Details</h1>
          <p className="text-muted-foreground">Viewing details for {employee?.full_name}</p>
        </div>
        <Button variant="outline" onClick={() => router.back()} className="flex items-center">
          Back to List
        </Button>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{employee?.full_name}</CardTitle>
          <CardDescription>Employee ID: {employee?.id}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Email</Label>
            <p className="text-lg">{employee?.email}</p>
          </div>
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Branch</Label>
            <p className="text-lg">{employee?.branch_name || 'N/A'}</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Work Schedules</h2>
        <Button onClick={() => setIsAdding(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add Schedule
        </Button>
      </div>

      <Card className="mb-8">
        <CardContent className="p-6">
          {(isAdding || editingId !== null) && (
            <Card className="mb-6 border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 p-6">
              <h3 className="font-semibold text-lg mb-4">
                {editingId !== null ? "Edit Schedule" : "Add New Schedule"}
              </h3>
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="day_of_week">Day of Week</Label>
                    <Select
                      value={formData.day_of_week.toString()}
                      onValueChange={(value) =>
                        handleSelectChange("day_of_week", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                      <SelectContent>
                        {dayNames.map((day, index) => (
                          <SelectItem key={index} value={index.toString()}>
                            {day}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="start_time">Start Time</Label>
                    <Input
                      type="time"
                      id="start_time"
                      name="start_time"
                      value={formData.start_time}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="end_time">End Time</Label>
                    <Input
                      type="time"
                      id="end_time"
                      name="end_time"
                      value={formData.end_time}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="effective_start_date">Start Date</Label>
                    <Input
                      type="date"
                      id="effective_start_date"
                      name="effective_start_date"
                      value={formData.effective_start_date}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div>
                    <Label htmlFor="effective_end_date">End Date</Label>
                    <Input
                      type="date"
                      id="effective_end_date"
                      name="effective_end_date"
                      value={formData.effective_end_date}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <Button type="button" variant="outline" onClick={cancelForm}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingId !== null ? "Update Schedule" : "Add Schedule"}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            {schedules.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">No schedules found</p>
                <Button
                  onClick={() => setIsAdding(true)}
                  className="mt-4"
                  variant="outline"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Schedule
                </Button>
              </div>
            ) : (
              schedules
                .sort((a, b) => a.day_of_week - b.day_of_week)
                .map((schedule) => (
                  <Card key={schedule.id} className="border border-gray-200 dark:border-gray-700">
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-semibold text-muted-foreground">
                            {dayNames[schedule.day_of_week]}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {formatTime(schedule.start_time)} -{" "}
                            {formatTime(schedule.end_time)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {schedule.effective_start_date ? (
                              <>
                                Effective: {formatDate(schedule.effective_start_date)} to{" "}
                                {formatDate(schedule.effective_end_date)}
                              </>
                            ) : (
                              "No end date"
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Created: {formatDateTime(schedule.created_at)} |
                            Updated: {formatDateTime(schedule.updated_at)}
                          </p>
                        </div>
                        <div className="mt-2 flex space-x-2 sm:mt-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(schedule)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(schedule.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Fixed Schedule Summary with dark mode support */}
      <div className="rounded-lg p-6 shadow-sm bg-card text-card-foreground">
        <h2 className="mb-4 text-lg font-semibold">Schedule Summary</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {dayNames.map((day, index) => {
            const schedule = schedules.find(
              (s) => s.day_of_week === index
            );
            return (
              <div
                key={index}
                className={`rounded-lg border p-4 text-center ${schedule
                    ? "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950"
                    : "border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-gray-800"
                  }`}
              >
                <p className="font-medium">{day.substring(0, 3)}</p>
                {schedule ? (
                  <p className="mt-1 text-sm">
                    {formatTime(schedule.start_time)} -{" "}
                    {formatTime(schedule.end_time)}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">Off</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}