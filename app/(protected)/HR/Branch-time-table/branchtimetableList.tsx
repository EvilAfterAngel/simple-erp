// app\HR-Department\Branch-time-table\branchtimetableList.tsx
"use client";

import { z } from 'zod';
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Edit,
    Trash2,
    Plus,
    Check,
    X,
    ArrowUpDown,
    Store,
    ClockArrowDown,
    ClockArrowUp,
    ClockAlert,
    ArrowLeft,
    Search,
    XCircle,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getBranchAttendanceSettings, createBranchAttendanceSetting, updateBranchAttendanceSetting, deleteBranchAttendanceSetting } from "./actions/branchtimetableactions";
import { BranchAttendanceSetting, CreateBranchAttendanceSettingRequest, UpdateBranchAttendanceSettingRequest, paginatedBranchAttendanceSettingSchema } from "./types/branchtimetableTypes";
import { useDebounce } from "use-debounce";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useDebouncedCallback } from "use-debounce";

const ITEMS_PER_PAGE = 10;

type FormDataState = {
    branch: number | null;
    clock_in_time: string;
    clock_out_time: string;
    off_days: string;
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
        off_days: "",
        is_active: true,
    });

    const [editFormData, setEditFormData] = useState<FormDataState>({
        branch: null,
        clock_in_time: "09:00",
        clock_out_time: "17:00",
        off_days: "",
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
            const responseData = await getBranchAttendanceSettings(page, ITEMS_PER_PAGE, '', search);

            const parsedData = paginatedBranchAttendanceSettingSchema.parse(responseData);

            setSettings(parsedData.results);
            setTotalCount(parsedData.count);
            setTotalPages(Math.ceil(parsedData.count / ITEMS_PER_PAGE));

        } catch (error: any) {
            console.error("Failed to fetch branch attendance settings:", error);
            if (error instanceof z.ZodError) {
                toast.error(`API response validation failed: ${error.issues.map((issue: { message: string }) => issue.message).join(', ')}`);
            } else {
                toast.error(`Failed to fetch branch attendance settings: ${error.message || 'Unknown error'}`);
            }
            setSettings([]);
            setTotalCount(0);
            setTotalPages(1);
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
        let processedValue: string | boolean = value;

        if (type === 'checkbox') {
            processedValue = (e.target as HTMLInputElement).checked;
        }
        setter((prev) => ({ ...prev, [name]: processedValue }));
    };

    const handleCreateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!createFormData.branch) {
            toast.error("Please select a branch.");
            return;
        }
        if (!createFormData.clock_in_time || !createFormData.clock_out_time) {
            toast.error("Please enter valid clock-in and clock-out times.");
            return;
        }
        setIsSubmitting(true);
        try {
            const createData: CreateBranchAttendanceSettingRequest = {
                branch: createFormData.branch,
                clock_in_time: createFormData.clock_in_time,
                clock_out_time: createFormData.clock_out_time,
                off_days: createFormData.off_days,
                is_active: createFormData.is_active,
            };
            await createBranchAttendanceSetting(createData);
            setShowForm(false);
            toast.success("Branch attendance setting created successfully!");
            fetchSettings(currentPage, debouncedSearchTerm);
            setCreateFormData({
                branch: null,
                clock_in_time: "09:00",
                clock_out_time: "17:00",
                off_days: "",
                is_active: true,
            });
        } catch (error: any) {
            console.error("Create error:", error);
            toast.error(`Failed to create setting: ${error.message || 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateSubmit = async (id: number) => {
        if (!editFormData.branch) {
            toast.error("Please select a branch.");
            return;
        }
        if (!editFormData.clock_in_time || !editFormData.clock_out_time) {
            toast.error("Please enter valid clock-in and clock-out times.");
            return;
        }
        setIsSubmitting(true);
        try {
            const updateData: UpdateBranchAttendanceSettingRequest = {
                branch: editFormData.branch,
                clock_in_time: editFormData.clock_in_time,
                clock_out_time: editFormData.clock_out_time,
                off_days: editFormData.off_days,
                is_active: editFormData.is_active,
            };
            await updateBranchAttendanceSetting(id, updateData);
            setEditingId(null);
            toast.success("Branch attendance setting updated successfully!");
            fetchSettings(currentPage, debouncedSearchTerm);
        } catch (error: any) {
            console.error("Update error:", error);
            toast.error(`Failed to update setting: ${error.message || 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deleteBranchAttendanceSetting(id);
            toast.success("Branch attendance setting deleted successfully!");
            if (settings.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                fetchSettings(currentPage, debouncedSearchTerm);
            }
        } catch (error: any) {
            console.error("Delete error:", error);
            toast.error(`Failed to delete setting: ${error.message || 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddClick = () => {
        setShowForm(true);
        setEditingId(null);
        setCreateFormData({
            branch: null,
            clock_in_time: "09:00",
            clock_out_time: "17:00",
            off_days: "",
            is_active: true,
        });
    };

    const startEditing = (setting: BranchAttendanceSetting) => {
        setEditingId(setting.id);
        setEditFormData({
            branch: setting.branch,
            clock_in_time: setting.clock_in_time.substring(0, 5),
            clock_out_time: setting.clock_out_time.substring(0, 5),
            off_days: setting.off_days || "",
            is_active: setting.is_active,
        });
        setShowForm(false);
    };

    const cancelEditing = () => setEditingId(null);
    const handleCancelAdd = () => setShowForm(false);

    const formatDate = (dateString: string | null | undefined) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const resetFilters = () => {
        setSearchTerm('');
        setCurrentPage(1);
    };

    const debouncedSearch = useDebouncedCallback((value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    }, 500);

    if (loading && !settings.length) {
        return (
            <div className="container mx-auto py-8">
                <div className="border rounded-lg">
                    <div className="border-b p-4">
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
                        </Button>
                    </div>
                    <div className="flex justify-center items-center h-64">
                        <div className="flex flex-col items-center gap-2">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                            <p>Loading branch timetable...</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8 space-y-6">
            <Toaster />

            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Branch Timetable</h1>
                        <p className="text-muted-foreground">Manage branch attendance schedules</p>
                    </div>
                </div>
                <Button onClick={handleAddClick} disabled={isSubmitting}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add New Setting
                </Button>
            </div>

            {/* CREATE FORM MODAL/DRAWER */}
            {showForm && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Plus className="h-5 w-5" />
                                Add New Branch Timetable
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateSubmit} className="space-y-4">
                                {/* Branch Select */}
                                <div className="space-y-2">
                                    <Label htmlFor="create-branch">Branch *</Label>
                                    <select
                                        id="create-branch"
                                        name="branch"
                                        value={createFormData.branch || ""}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                        className="w-full p-2 border rounded-md"
                                        required
                                    >
                                        <option value="">Select a branch</option>
                                        {branches.map((branch) => (
                                            <option key={branch.id} value={branch.id}>
                                                {branch.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Clock In Time */}
                                <div className="space-y-2">
                                    <Label htmlFor="create-clock-in">Clock In Time *</Label>
                                    <Input
                                        id="create-clock-in"
                                        name="clock_in_time"
                                        type="time"
                                        value={createFormData.clock_in_time}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                        required
                                    />
                                </div>

                                {/* Clock Out Time */}
                                <div className="space-y-2">
                                    <Label htmlFor="create-clock-out">Clock Out Time *</Label>
                                    <Input
                                        id="create-clock-out"
                                        name="clock_out_time"
                                        type="time"
                                        value={createFormData.clock_out_time}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                        required
                                    />
                                </div>

                                {/* Off Days */}
                                <div className="space-y-2">
                                    <Label htmlFor="create-off-days">Off Days (comma separated)</Label>
                                    <Input
                                        id="create-off-days"
                                        name="off_days"
                                        placeholder="e.g., Saturday, Sunday"
                                        value={createFormData.off_days}
                                        onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Enter days like: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday
                                    </p>
                                </div>

                                {/* Active Status */}
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="create-is-active"
                                        name="is_active"
                                        checked={createFormData.is_active}
                                        onCheckedChange={(checked) =>
                                            setCreateFormData(prev => ({ ...prev, is_active: checked === true }))
                                        }
                                    />
                                    <Label htmlFor="create-is-active">Active</Label>
                                </div>
                            </form>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                            <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                            </Button>
                            <Button onClick={handleCreateSubmit} disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2"></div>
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Create
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            )}

            {/* EDIT FORM IN TABLE ROW */}
            {editingId !== null && settings.map((setting) => (
                setting.id === editingId ? (
                    <TableRow key={`edit-${setting.id}`} className="bg-muted/50">
                        <TableCell colSpan={8}>
                            <Card className="border-primary">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Edit className="h-5 w-5" />
                                        Edit Timetable for {setting.branch_name}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={(e) => {
                                        e.preventDefault();
                                        handleUpdateSubmit(setting.id);
                                    }} className="space-y-4">
                                        {/* Branch (Read-only when editing) */}
                                        <div className="space-y-2">
                                            <Label>Branch</Label>
                                            <div className="flex items-center gap-2 p-2 border rounded-md bg-muted">
                                                <Store className="h-4 w-4" />
                                                <span>{setting.branch_name}</span>
                                            </div>
                                            <input type="hidden" name="branch" value={editFormData.branch || ""} />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {/* Clock In Time */}
                                            <div className="space-y-2">
                                                <Label htmlFor={`edit-clock-in-${setting.id}`}>Clock In Time *</Label>
                                                <Input
                                                    id={`edit-clock-in-${setting.id}`}
                                                    name="clock_in_time"
                                                    type="time"
                                                    value={editFormData.clock_in_time}
                                                    onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                    required
                                                />
                                            </div>

                                            {/* Clock Out Time */}
                                            <div className="space-y-2">
                                                <Label htmlFor={`edit-clock-out-${setting.id}`}>Clock Out Time *</Label>
                                                <Input
                                                    id={`edit-clock-out-${setting.id}`}
                                                    name="clock_out_time"
                                                    type="time"
                                                    value={editFormData.clock_out_time}
                                                    onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        {/* Off Days */}
                                        <div className="space-y-2">
                                            <Label htmlFor={`edit-off-days-${setting.id}`}>Off Days</Label>
                                            <Input
                                                id={`edit-off-days-${setting.id}`}
                                                name="off_days"
                                                placeholder="e.g., Saturday, Sunday"
                                                value={editFormData.off_days}
                                                onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                            />
                                        </div>

                                        {/* Active Status */}
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`edit-is-active-${setting.id}`}
                                                name="is_active"
                                                checked={editFormData.is_active}
                                                onCheckedChange={(checked) =>
                                                    setEditFormData(prev => ({ ...prev, is_active: checked === true }))
                                                }
                                            />
                                            <Label htmlFor={`edit-is-active-${setting.id}`}>Active</Label>
                                        </div>
                                    </form>
                                </CardContent>
                                <CardFooter className="flex justify-end gap-2">
                                    <Button variant="outline" onClick={cancelEditing} disabled={isSubmitting}>
                                        <X className="mr-2 h-4 w-4" />
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={() => handleUpdateSubmit(setting.id)}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2"></div>
                                                Updating...
                                            </>
                                        ) : (
                                            <>
                                                <Check className="mr-2 h-4 w-4" />
                                                Update
                                            </>
                                        )}
                                    </Button>
                                </CardFooter>
                            </Card>
                        </TableCell>
                    </TableRow>
                ) : null
            ))}

            {/* Filters */}
            <div className="border rounded-lg p-4">
                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
                    <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by branch name..."
                            className="pl-10"
                            value={searchTerm}
                            onChange={(e) => debouncedSearch(e.target.value)}
                        />
                    </div>

                    {/* Empty columns to match the 5-column layout */}
                    <div></div>
                    <div></div>
                    <div></div>
                    <div></div>
                </div>

                <div className="flex justify-end">
                    <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
                        <XCircle className="h-4 w-4" />
                        Reset Filters
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="border rounded-lg">
                <div className="relative">
                    {loading && (
                        <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
                            <div className="flex flex-col items-center gap-2">
                                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                                <p className="text-sm">Updating timetable...</p>
                            </div>
                        </div>
                    )}

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>SL#</TableHead>
                                <TableHead>Branch Name</TableHead>
                                <TableHead>Clock In</TableHead>
                                <TableHead>Clock Out</TableHead>
                                <TableHead>Off Days</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {settings.length > 0 ? (
                                settings.map((setting, index) => (
                                    <TableRow key={setting.id}>
                                        <TableCell className="font-medium">
                                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Store className="h-4 w-4" />
                                                <span>{setting.branch_name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <ClockArrowDown className="h-4 w-4" />
                                                <span>{setting.clock_in_time.substring(0, 5)}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <ClockArrowUp className="h-4 w-4" />
                                                <span>{setting.clock_out_time.substring(0, 5)}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{setting.off_days || "N/A"}</TableCell>
                                        <TableCell>
                                            <Badge variant={setting.is_active ? "default" : "secondary"}>
                                                {setting.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{formatDate(setting.updated_at)}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => startEditing(setting)}
                                                    disabled={isSubmitting}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="sm" disabled={isSubmitting}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Delete attendance setting?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will delete the timetable for {setting.branch_name}.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                onClick={() => handleDelete(setting.id)}
                                                                className="bg-red-600 hover:bg-red-700"
                                                            >
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                        No timetable settings found matching your filters
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                    <div className="text-sm text-muted-foreground">
                        Showing {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} settings
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1 || loading}
                            className="h-8 w-8 p-0"
                        >
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(currentPage - 1)}
                            disabled={currentPage === 1 || loading}
                            className="h-8 w-8 p-0"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                            let pageNum = i + 1;
                            if (totalPages > 5) {
                                if (currentPage <= 3) {
                                    pageNum = i + 1;
                                } else if (currentPage > totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                } else {
                                    pageNum = currentPage - 2 + i;
                                }
                            }
                            if (pageNum < 1 || pageNum > totalPages) return null;

                            return (
                                <Button
                                    key={pageNum}
                                    variant={currentPage === pageNum ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setCurrentPage(pageNum)}
                                    disabled={loading}
                                    className="h-8 w-8 p-0"
                                >
                                    {pageNum}
                                </Button>
                            );
                        })}

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(currentPage + 1)}
                            disabled={currentPage === totalPages || loading}
                            className="h-8 w-8 p-0"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages || loading}
                            className="h-8 w-8 p-0"
                        >
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}