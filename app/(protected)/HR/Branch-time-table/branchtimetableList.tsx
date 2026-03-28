//app\(protected)\HR\Branch-time-table\branchtimetableList.tsx
"use client";

import { z } from 'zod';
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Edit, Trash2, Plus, Check, X, Store,
    ClockArrowDown, ClockArrowUp, ArrowLeft, Search,
    XCircle, ChevronLeft, ChevronRight, ChevronsLeft,
    ChevronsRight, Globe
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    getBranchAttendanceSettings,
    createBranchAttendanceSetting,
    updateBranchAttendanceSetting,
    deleteBranchAttendanceSetting
} from '@/app/(protected)/HR/actions/HRactions';
import {
    BranchAttendanceSetting,
    CreateBranchAttendanceSettingRequest,
    UpdateBranchAttendanceSettingRequest,
    paginatedBranchAttendanceSettingSchema
} from '@/app/(protected)/HR/actions/HRschema';
import { useDebounce } from "use-debounce";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useDebouncedCallback } from "use-debounce";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const ITEMS_PER_PAGE = 10;

// Valid days array (must match backend)
const VALID_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Editable fields only
type FormDataState = {
    branch: number | null;
    clock_in_time: string;
    clock_out_time: string;
    off_days: string[];
    is_active: boolean;
};

export default function BranchTimeTableList({ searchParams }: {
    searchParams: { [key: string]: string | undefined };
}) {
    const page = Number(searchParams.page) || 1;
    const search = searchParams.search || '';

    const [settings, setSettings] = useState<BranchAttendanceSetting[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [createFormData, setCreateFormData] = useState<FormDataState>({
        branch: null,
        clock_in_time: "09:00",
        clock_out_time: "17:00",
        off_days: [],
        is_active: true,
    });

    const [editFormData, setEditFormData] = useState<FormDataState>({
        branch: null,
        clock_in_time: "09:00",
        clock_out_time: "17:00",
        off_days: [],
        is_active: true,
    });

    const [currentPage, setCurrentPage] = useState(page);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState(search);
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    const fetchBranches = useCallback(async () => {
        try {
            const fetchedBranches = await getAllBranches();
            setBranches(fetchedBranches);
        } catch (error: any) {
            console.error("Failed to fetch branches:", error);
            toast.error(`Failed to load branch data: ${error.message || 'Unknown error'}`);
        }
    }, []);

    const fetchSettings = useCallback(async (page: number, search: string) => {
        setLoading(true);
        try {
            const responseData = await getBranchAttendanceSettings(page, ITEMS_PER_PAGE, 'branch__name', search);

            // The schema now expects branch_name and branch_timezone from Django
            const parsedData = paginatedBranchAttendanceSettingSchema.parse(responseData);

            setSettings(parsedData.results);
            setTotalCount(parsedData.count);
            setTotalPages(Math.ceil(parsedData.count / ITEMS_PER_PAGE));

        } catch (error: any) {
            console.error("Failed to fetch branch attendance settings:", error);
            if (error instanceof z.ZodError) {
                toast.error("Data formatting error from server. Check console.");
                console.error("Zod Issues:", error.format());
            } else {
                toast.error(`Error: ${error.message || 'Unknown error'}`);
            }
            setSettings([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBranches();
    }, [fetchBranches]);

    useEffect(() => {
        fetchSettings(currentPage, debouncedSearchTerm);
    }, [currentPage, debouncedSearchTerm, fetchSettings]);

    const handleFormInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
        setter: React.Dispatch<React.SetStateAction<FormDataState>>
    ) => {
        const { name, value, type } = e.target;
        let processedValue: string | boolean | number = value;

        if (type === 'checkbox') {
            processedValue = (e.target as HTMLInputElement).checked;
        } else if (name === 'branch') {
            processedValue = parseInt(value) || 0;
        }
        setter((prev) => ({ ...prev, [name]: processedValue }));
    };

    // Handle off days checkbox toggle
    const handleOffDayToggle = (day: string, isCreate: boolean) => {
        if (isCreate) {
            setCreateFormData(prev => {
                const currentDays = prev.off_days;
                const updatedDays = currentDays.includes(day)
                    ? currentDays.filter(d => d !== day)
                    : [...currentDays, day];
                return { ...prev, off_days: updatedDays };
            });
        } else {
            setEditFormData(prev => {
                const currentDays = prev.off_days;
                const updatedDays = currentDays.includes(day)
                    ? currentDays.filter(d => d !== day)
                    : [...currentDays, day];
                return { ...prev, off_days: updatedDays };
            });
        }
    };

    const handleCreateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!createFormData.branch) {
            toast.error("Please select a branch.");
            return;
        }
        setIsSubmitting(true);
        try {
            // Convert off_days array to comma-separated string
            const createData: CreateBranchAttendanceSettingRequest = {
                branch: createFormData.branch,
                clock_in_time: createFormData.clock_in_time,
                clock_out_time: createFormData.clock_out_time,
                off_days: createFormData.off_days.join(', '),
                is_active: createFormData.is_active,
            };
            await createBranchAttendanceSetting(createData);
            setShowForm(false);
            toast.success("Branch attendance setting created successfully!");
            fetchSettings(currentPage, debouncedSearchTerm);
            // Reset form
            setCreateFormData({
                branch: null,
                clock_in_time: "09:00",
                clock_out_time: "17:00",
                off_days: [],
                is_active: true,
            });
        } catch (error: any) {
            toast.error(error.message || "Failed to create setting");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateSubmit = async (id: number) => {
        setIsSubmitting(true);
        try {
            // Convert off_days array to comma-separated string
            const updateData: UpdateBranchAttendanceSettingRequest = {
                branch: editFormData.branch!,
                clock_in_time: editFormData.clock_in_time,
                clock_out_time: editFormData.clock_out_time,
                off_days: editFormData.off_days.join(', '),
                is_active: editFormData.is_active,
            };
            await updateBranchAttendanceSetting(id, updateData);
            setEditingId(null);
            toast.success("Settings updated!");
            fetchSettings(currentPage, debouncedSearchTerm);
        } catch (error: any) {
            toast.error(error.message || "Update failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deleteBranchAttendanceSetting(id);
            toast.success("Setting deleted (Soft Delete)");
            fetchSettings(currentPage, debouncedSearchTerm);
        } catch (error: any) {
            toast.error("Delete failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (setting: BranchAttendanceSetting) => {
        // Convert comma-separated off_days string to array
        const offDaysArray = setting.off_days
            ? setting.off_days.split(',').map(day => day.trim())
            : [];

        setEditingId(setting.id);
        setEditFormData({
            branch: setting.branch,
            clock_in_time: setting.clock_in_time.substring(0, 5),
            clock_out_time: setting.clock_out_time.substring(0, 5),
            off_days: offDaysArray,
            is_active: setting.is_active,
        });
        setShowForm(false);
    };

    const formatDate = (dateString: string | null | undefined) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString();
    };

    const debouncedSearch = useDebouncedCallback((value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    }, 500);

    // Off Days Checkbox Component
    const OffDaysSelector = ({ offDays, onToggle, disabled = false }: {
        offDays: string[],
        onToggle: (day: string) => void,
        disabled?: boolean
    }) => (
        <div className="grid grid-cols-2 gap-2 mt-2">
            {VALID_DAYS.map((day) => (
                <div key={day} className="flex items-center space-x-2">
                    <Checkbox
                        id={`off-day-${day}`}
                        checked={offDays.includes(day)}
                        onCheckedChange={() => onToggle(day)}
                        disabled={disabled}
                    />
                    <Label
                        htmlFor={`off-day-${day}`}
                        className="text-sm font-normal cursor-pointer"
                    >
                        {day}
                    </Label>
                </div>
            ))}
        </div>
    );

    return (
        <div className="container mx-auto py-8 space-y-6">
            <Toaster position="top-right" />

            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Branch Timetable</h1>
                        <p className="text-muted-foreground">Manage local attendance hours per branch</p>
                    </div>
                </div>
                <Button onClick={() => setShowForm(true)} disabled={isSubmitting}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Setting
                </Button>
            </div>

            {/* Create Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md shadow-lg border-2 max-h-[90vh] overflow-y-auto">
                        <CardHeader>
                            <CardTitle>New Branch Schedule</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Select Branch</Label>
                                <Select
                                    value={createFormData.branch?.toString()}
                                    onValueChange={(value) => {
                                        setCreateFormData(prev => ({
                                            ...prev,
                                            branch: parseInt(value)
                                        }));
                                    }}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Choose a branch..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {branches.map(b => (
                                            <SelectItem key={b.id} value={b.id.toString()}>
                                                {b.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Clock In</Label>
                                    <Input
                                        name="clock_in_time"
                                        type="time"
                                        value={createFormData.clock_in_time}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Clock Out</Label>
                                    <Input
                                        name="clock_out_time"
                                        type="time"
                                        value={createFormData.clock_out_time}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Off Days</Label>
                                <div className="text-sm text-muted-foreground mb-2">
                                    Select days when the branch is closed
                                </div>
                                <OffDaysSelector
                                    offDays={createFormData.off_days}
                                    onToggle={(day) => handleOffDayToggle(day, true)}
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Checkbox
                                    checked={createFormData.is_active}
                                    onCheckedChange={(val) =>
                                        setCreateFormData(prev => ({ ...prev, is_active: val === true }))
                                    }
                                />
                                <Label>Active</Label>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                            <Button onClick={handleCreateSubmit} disabled={isSubmitting}>
                                {isSubmitting ? "Saving..." : "Save Setting"}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            )}

            {/* Filters */}
            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search branch..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => debouncedSearch(e.target.value)}
                    />
                </div>
                <Button variant="outline" onClick={() => { setSearchTerm(''); setCurrentPage(1); }}>
                    Reset
                </Button>
            </div>

            {/* Table */}
            <div className="border rounded-lg bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Branch</TableHead>
                            <TableHead>Timezone</TableHead>
                            <TableHead>Hours (Local)</TableHead>
                            <TableHead>Off Days</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {settings.map((setting) => (
                            <TableRow key={setting.id}>
                                <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                        <Store className="h-4 w-4 text-primary" />
                                        {setting.branch_name}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Globe className="h-3 w-3" />
                                        {setting.branch_timezone}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col text-sm">
                                        <span className="flex items-center gap-1 text-green-600">
                                            <ClockArrowDown className="h-3 w-3" /> {setting.clock_in_time.substring(0, 5)}
                                        </span>
                                        <span className="flex items-center gap-1 text-red-600">
                                            <ClockArrowUp className="h-3 w-3" /> {setting.clock_out_time.substring(0, 5)}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                        {setting.off_days?.split(',').map(day => (
                                            <Badge key={day} variant="outline" className="text-[10px]">{day.trim()}</Badge>
                                        )) || "None"}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={setting.is_active ? "default" : "secondary"}>
                                        {setting.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => startEditing(setting)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will soft-delete the schedule for {setting.branch_name}.
                                                        It can be restored by a Superuser.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(setting.id)} className="bg-destructive">
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Edit Mode Modal */}
            {editingId && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md shadow-lg border-2 border-primary max-h-[90vh] overflow-y-auto">
                        <CardHeader>
                            <CardTitle>Edit Schedule: {settings.find(s => s.id === editingId)?.branch_name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Clock In</Label>
                                    <Input
                                        name="clock_in_time"
                                        type="time"
                                        value={editFormData.clock_in_time}
                                        onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Clock Out</Label>
                                    <Input
                                        name="clock_out_time"
                                        type="time"
                                        value={editFormData.clock_out_time}
                                        onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Off Days</Label>
                                <div className="text-sm text-muted-foreground mb-2">
                                    Select days when the branch is closed
                                </div>
                                <OffDaysSelector
                                    offDays={editFormData.off_days}
                                    onToggle={(day) => handleOffDayToggle(day, false)}
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Checkbox
                                    checked={editFormData.is_active}
                                    onCheckedChange={(val) =>
                                        setEditFormData(prev => ({ ...prev, is_active: val === true }))
                                    }
                                />
                                <Label>Active</Label>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                            <Button variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                            <Button onClick={() => handleUpdateSubmit(editingId)} disabled={isSubmitting}>
                                {isSubmitting ? "Updating..." : "Update"}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            )}

            {/* Simple Pagination */}
            <div className="flex justify-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => p - 1)}
                    disabled={currentPage === 1}
                >
                    Prev
                </Button>
                <span className="py-2 px-4 text-sm">
                    Page {currentPage} of {totalPages}
                </span>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => p + 1)}
                    disabled={currentPage === totalPages}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}