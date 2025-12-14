// app\HR-Department\Branch-time-table\branchtimetableList.tsx
"use client";

import { z } from 'zod';
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Store, ClockArrowDown, ClockArrowUp, ClockAlert } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, } from "@/components/ui/pagination";
import { getBranchAttendanceSettings, createBranchAttendanceSetting, updateBranchAttendanceSetting, deleteBranchAttendanceSetting } from "./actions/branchtimetableactions";
import { BranchAttendanceSetting, CreateBranchAttendanceSettingRequest, UpdateBranchAttendanceSettingRequest, paginatedBranchAttendanceSettingSchema } from "./types/branchtimetableTypes";
import { useDebounce } from "use-debounce";
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

const ITEMS_PER_PAGE = 10;

type FormDataState = {
    branch: number | null;
    clock_in_time: string;
    clock_out_time: string;
    off_days: string;
    is_active: boolean;
};

// Reusable Loading Skeleton component
function LoadingSkeleton() {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">SL#</TableHead>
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
          {Array.from({ length: 5 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell>
                <div className="h-4 w-6 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-4 w-20 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-4 w-20 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-4 w-24 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-6 w-16 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell>
                <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
              </TableCell>
              <TableCell className="text-right">
                <div className="h-8 w-8 bg-muted rounded animate-pulse ml-auto"></div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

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
    const [ordering, setOrdering] = useState<string>('');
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

    const fetchSettings = useCallback(async (page: number, order: string, search: string) => {
        setLoading(true);
        try {
            const responseData = await getBranchAttendanceSettings(page, ITEMS_PER_PAGE, order, search);
            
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
        fetchSettings(currentPage, ordering, debouncedSearchTerm);
    }, [currentPage, ordering, debouncedSearchTerm, fetchSettings]);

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
            fetchSettings(currentPage, ordering, debouncedSearchTerm);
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
            fetchSettings(currentPage, ordering, debouncedSearchTerm);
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
                fetchSettings(currentPage, ordering, debouncedSearchTerm);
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

    const toggleSortOrder = () => {
        const sortField = 'branch__name';
        let newOrdering = ordering === sortField ? `-${sortField}` : sortField;
        setOrdering(newOrdering);
        setCurrentPage(1);
    };

if (loading) {
  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-foreground">
          Branch Attendance Settings Management
        </h1>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-foreground">
              Attendance Settings
            </h2>
            <Button size="sm" disabled>
              <Plus className="mr-2 h-4 w-4" /> Add New Setting
            </Button>
          </div>
          <LoadingSkeleton />
        </div>
      </div>
    </div>
  );
}

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const hasData = settings && settings.length > 0;
    const showPagination = totalPages > 1;

    return (
        <div className="min-h-screen bg-background p-4 md:p-8">
            <Toaster />
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-foreground">
                    Branch Attendance Settings Management
                </h1>

                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-semibold text-foreground">
                            Attendance Settings
                        </h2>
                        <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
                            <Plus className="mr-2 h-4 w-4" /> Add New Setting
                        </Button>
                    </div>

                    {showForm && (
                        <Card className="bg-card text-card-foreground">
                            <CardHeader>
                                <CardTitle>Add New Attendance Setting</CardTitle>
                            </CardHeader>
                            <form onSubmit={handleCreateSubmit}>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="create-branch">Branch *</Label>
                                            <select
                                                id="create-branch"
                                                name="branch"
                                                value={createFormData.branch ?? ''}
                                                onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                                required
                                                disabled={isSubmitting}
                                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <option value="" disabled>Select a branch</option>
                                                {branches.map(branch => (
                                                    <option key={branch.id} value={branch.id}>
                                                        {branch.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="create-clock_in_time">Clock In Time *</Label>
                                            <Input
                                                id="create-clock_in_time"
                                                type="time"
                                                name="clock_in_time"
                                                value={createFormData.clock_in_time}
                                                onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                                required
                                                disabled={isSubmitting}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="create-clock_out_time">Clock Out Time *</Label>
                                            <Input
                                                id="create-clock_out_time"
                                                type="time"
                                                name="clock_out_time"
                                                value={createFormData.clock_out_time}
                                                onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                                required
                                                disabled={isSubmitting}
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2 col-span-1 md:col-span-2">
                                            <Label htmlFor="create-off_days">Off Days</Label>
                                            <Input
                                                id="create-off_days"
                                                name="off_days"
                                                value={createFormData.off_days}
                                                onChange={(e) => handleFormInputChange(e, setCreateFormData)}
                                                placeholder="e.g., Saturday, Sunday"
                                                disabled={isSubmitting}
                                            />
                                        </div>
                                        <div className="space-y-2 flex items-center pt-5">
                                            <Checkbox
                                                id="create-is_active"
                                                checked={createFormData.is_active}
                                                onCheckedChange={(checked) =>
                                                    setCreateFormData((prev) => ({
                                                        ...prev,
                                                        is_active: !!checked,
                                                    }))
                                                }
                                                disabled={isSubmitting}
                                            />
                                            <Label htmlFor="create-is_active" className="ml-2">Active</Label>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="flex justify-end gap-2">
                                    <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Saving..." : "Save"}
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    )}

                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">SL#</TableHead>
                                    <TableHead>
                                        <Button variant="ghost" onClick={toggleSortOrder} className="p-0 h-auto hover:bg-transparent">
                                            <span className="flex items-center text-foreground font-semibold">
                                                Branch Name
                                                <ArrowUpDown className="ml-2 h-4 w-4" />
                                            </span>
                                        </Button>
                                    </TableHead>
                                    <TableHead>
                                        <div className="flex items-center text-foreground font-semibold">
                                            <ClockArrowDown className="h-4 w-4 mr-2" /> Clock In
                                        </div>
                                    </TableHead>
                                    <TableHead>
                                        <div className="flex items-center text-foreground font-semibold">
                                            <ClockArrowUp className="h-4 w-4 mr-2" /> Clock Out
                                        </div>
                                    </TableHead>
                                    <TableHead>
                                        <div className="text-foreground font-semibold">Off Days</div>
                                    </TableHead>
                                    <TableHead>
                                        <div className="text-foreground font-semibold">Status</div>
                                    </TableHead>
                                    <TableHead>
                                        <div className="text-foreground font-semibold">Last Updated</div>
                                    </TableHead>
                                    <TableHead className="text-right">
                                        <div className="text-foreground font-semibold">Actions</div>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {!hasData ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-center py-8">
                                            {searchTerm ? "No settings match your search." : "No attendance settings found."}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    settings.map((setting, index) => (
                                        <TableRow key={setting.id}>
                                            <TableCell className="font-medium text-center">{startIndex + index + 1}</TableCell>
                                            <TableCell>
                                                {editingId === setting.id ? (
                                                    <div className="space-y-2">
                                                        <select
                                                            id={`edit-branch-${setting.id}`}
                                                            name="branch"
                                                            value={editFormData.branch ?? ''}
                                                            onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                            required
                                                            disabled={isSubmitting}
                                                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <option value="" disabled>Select a branch</option>
                                                            {branches.map(branch => (
                                                                <option key={branch.id} value={branch.id}>
                                                                    {branch.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <Store className="h-4 w-4" />
                                                        <span>{setting.branch_name}</span>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {editingId === setting.id ? (
                                                    <Input
                                                        id={`edit-clock_in_time-${setting.id}`}
                                                        type="time"
                                                        name="clock_in_time"
                                                        value={editFormData.clock_in_time}
                                                        onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                        required
                                                        disabled={isSubmitting}
                                                        className="w-auto"
                                                    />
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <ClockArrowDown className="h-4 w-4" />
                                                        <span>{setting.clock_in_time.substring(0, 5)}</span>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {editingId === setting.id ? (
                                                    <Input
                                                        id={`edit-clock_out_time-${setting.id}`}
                                                        type="time"
                                                        name="clock_out_time"
                                                        value={editFormData.clock_out_time}
                                                        onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                        required
                                                        disabled={isSubmitting}
                                                        className="w-auto"
                                                    />
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <ClockArrowUp className="h-4 w-4" />
                                                        <span>{setting.clock_out_time.substring(0, 5)}</span>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {editingId === setting.id ? (
                                                    <Input
                                                        id={`edit-off_days-${setting.id}`}
                                                        name="off_days"
                                                        value={editFormData.off_days}
                                                        onChange={(e) => handleFormInputChange(e, setEditFormData)}
                                                        placeholder="e.g., Saturday, Sunday"
                                                        disabled={isSubmitting}
                                                        className="w-auto"
                                                    />
                                                ) : (
                                                    <span>{setting.off_days || "N/A"}</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {editingId === setting.id ? (
                                                    <Checkbox
                                                        id={`edit-is_active-${setting.id}`}
                                                        checked={editFormData.is_active}
                                                        onCheckedChange={(checked) =>
                                                            setEditFormData((prev) => ({
                                                                ...prev,
                                                                is_active: !!checked,
                                                            }))
                                                        }
                                                        disabled={isSubmitting}
                                                    />
                                                ) : (
                                                    // --- Using Badge component for Status ---
                                                    <Badge
                                                        variant={setting.is_active ? "default" : "secondary"}
                                                    >
                                                        {setting.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                    // ----------------------------------------
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <ClockAlert className="h-4 w-4" />
                                                    <span>{formatDate(setting.updated_at)}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {editingId === setting.id ? (
                                                    <div className="flex justify-end gap-2">
                                                        <Button variant="ghost" size="sm" onClick={() => handleUpdateSubmit(setting.id)} disabled={isSubmitting}>
                                                            <Check className="h-4 w-4 stroke-green-500" />
                                                        </Button>
                                                        <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting}>
                                                            <X className="h-4 w-4 stroke-red-500" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <div className="flex justify-end">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                                                    <span className="sr-only">Open menu</span>
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem onClick={() => startEditing(setting)}>
                                                                    <Edit className="mr-2 h-4 w-4" />
                                                                    <span>Edit</span>
                                                                </DropdownMenuItem>
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}>
                                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                                            <span>Delete</span>
                                                                        </DropdownMenuItem>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent>
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle>Delete attendance setting for {setting.branch_name}?</AlertDialogTitle>
                                                                            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter>
                                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handleDelete(setting.id)} className="bg-red-600 hover:bg-red-700">
                                                                                Delete
                                                                            </AlertDialogAction>
                                                                        </AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>

                {showPagination && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                            Showing{" "}
                            <strong>
                                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                            </strong>{" "}
                            of <strong>{totalCount}</strong> settings
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (currentPage > 1) setCurrentPage(currentPage - 1);
                                        }}
                                        aria-disabled={currentPage === 1}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                    let pageNum = i + 1;
                                    // Basic pagination logic to show a few pages around the current one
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
                                        <PaginationItem key={pageNum}>
                                            <PaginationLink
                                                href="#"
                                                isActive={currentPage === pageNum}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setCurrentPage(pageNum);
                                                }}
                                            >
                                                {pageNum}
                                            </PaginationLink>
                                        </PaginationItem>
                                    );
                                })}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                                        }}
                                        aria-disabled={currentPage === totalPages}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </div>
        </div>
    );
}