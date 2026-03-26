"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { createBranch, getBranches, updateBranch, deleteBranch } from "./actions/Branchactions";
import { Branch, BranchPayload } from './types/branchtypes';
import { Warehouse } from "../warehouse/types/WarehouseTypes";
import { getAllWarehouses } from "../warehouse/actions/Warehouseactions";

// Import timezone data
import timezonesData from '@/data/timezones.json';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, MoreHorizontal, Edit, Trash2, Check, X, Search, Loader2, ShieldX, Globe } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const ITEMS_PER_PAGE = 10;

// Define TIMEZONE_OPTIONS using the imported data
const TIMEZONE_OPTIONS = timezonesData;

// Timezone Select Component with Search
const TimezoneSelect = ({ value, onChange }: { value: string, onChange: (value: string) => void }) => {
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);

    const filteredTimezones = TIMEZONE_OPTIONS.filter(tz =>
        tz.label.toLowerCase().includes(search.toLowerCase()) ||
        tz.value.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <Select value={value} onValueChange={onChange} open={open} onOpenChange={setOpen}>
            <SelectTrigger>
                <SelectValue placeholder="Select timezone" />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
                <div className="flex items-center px-3 pb-2 pt-2 sticky top-0 bg-white dark:bg-gray-950 z-10">
                    <div className="relative w-full">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search timezone..."
                            value={search}
                            onChange={(e) => {
                                e.stopPropagation();
                                setSearch(e.target.value);
                            }}
                            className="pl-8 h-9"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
                <div className="overflow-y-auto max-h-[200px]">
                    {filteredTimezones.length > 0 ? (
                        filteredTimezones.map(tz => (
                            <SelectItem key={tz.value} value={tz.value}>
                                {tz.label}
                            </SelectItem>
                        ))
                    ) : (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                            No timezones found
                        </div>
                    )}
                </div>
            </SelectContent>
        </Select>
    );
};

const initialFormData: BranchPayload = {
    name: "",
    code: "",
    timezone: "UTC",
    address: "",
    phone_number: "",
    primary_warehouse: 0,
    is_active: true
};

export default function BranchesPage() {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { can, loading } = useAuth();

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [formData, setFormData] = useState<BranchPayload>(initialFormData);
    const [editData, setEditData] = useState<BranchPayload>(initialFormData);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    const fetchBranches = useCallback(async (page: number, order: string, search: string) => {
        setPageLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
                ...(order && { ordering: order }),
                ...(search && { search: search }),
            });
            const data = await getBranches(params);
            setBranches(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error: any) {
            toast.error("Failed to fetch branches", { description: error.message });
        } finally {
            setPageLoading(false);
        }
    }, []);

    const fetchWarehouses = useCallback(async () => {
        try {
            const allWarehouses = await getAllWarehouses();
            setWarehouses(allWarehouses);
        } catch (error: any) {
            toast.error("Failed to fetch warehouses", { description: error.message });
        }
    }, []);

    useEffect(() => {
        if (!loading) {
            fetchBranches(currentPage, ordering, debouncedSearchTerm);
            fetchWarehouses();
        }
    }, [currentPage, ordering, debouncedSearchTerm, fetchBranches, fetchWarehouses, loading]);

    const refetchCurrentPage = () => fetchBranches(currentPage, ordering, debouncedSearchTerm);

    // --- Handlers ---

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<BranchPayload>>) => {
        const value = e.target.name === 'code' ? e.target.value.toUpperCase() : e.target.value;
        setter(prev => ({ ...prev, [e.target.name]: value }));
    };

    const handleSelectChange = (
        field: string,
        value: string,
        setter: React.Dispatch<React.SetStateAction<BranchPayload>>
    ) => {
        if (field === 'primary_warehouse') {
            setter(prev => ({ ...prev, [field]: parseInt(value) }));
        } else {
            setter(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleCheckboxChange = (checked: boolean | 'indeterminate', setter: React.Dispatch<React.SetStateAction<BranchPayload>>) => {
        setter(prev => ({ ...prev, is_active: !!checked }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!can('add')) return;
        setIsSubmitting(true);
        try {
            await createBranch(formData);
            toast.success("Branch created successfully!");
            setShowForm(false);
            setFormData(initialFormData);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Error", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!can('change')) return;
        setIsSubmitting(true);
        try {
            await updateBranch(id, editData);
            toast.success("Branch updated!");
            setEditingId(null);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Error", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!can('delete')) return;
        setIsSubmitting(true);
        try {
            await deleteBranch(id);
            toast.success("Branch deleted!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Error", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (branch: Branch) => {
        setEditingId(branch.id);
        setEditData({
            name: branch.name,
            code: branch.code,
            timezone: branch.timezone || "UTC",
            address: branch.address,
            phone_number: branch.phone_number,
            primary_warehouse: branch.primary_warehouse || 0,  // Ensure we have a number
            is_active: branch.is_active,
        });
        setShowForm(false);
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString();
    };

    const toggleSortOrder = () => setOrdering(prev => prev === 'name' ? '-name' : 'name');

    if (loading) return <div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;

    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <ShieldX className="h-12 w-12 text-red-600 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                    <Link href="/dashboard"><Button className="mt-4" variant="outline">Go Dashboard</Button></Link>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Branch Management</h1>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Branches ({totalCount})</CardTitle>
                        {can('add') && <Button size="sm" onClick={() => { setShowForm(true); setEditingId(null); setFormData(initialFormData); }}>
                            <Plus className="mr-2 h-4 w-4" /> Add New
                        </Button>}
                    </div>
                    <div className="relative mt-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                            placeholder="Search branches..."
                            className="pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </CardHeader>

                {showForm && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="space-y-4 border-t pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label>Name *</Label>
                                    <Input
                                        name="name"
                                        value={formData.name}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Code * (e.g. MAIN)</Label>
                                    <Input
                                        name="code"
                                        className="uppercase"
                                        value={formData.code}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Timezone *</Label>
                                    <TimezoneSelect
                                        value={formData.timezone}
                                        onChange={(v: string) => handleSelectChange('timezone', v, setFormData)}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Telephone *</Label>
                                    <Input
                                        name="phone_number"
                                        value={formData.phone_number}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Address *</Label>
                                    <Input
                                        name="address"
                                        value={formData.address}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Primary Warehouse *</Label>  {/* Changed label */}
                                    <Select
                                        value={formData.primary_warehouse ? formData.primary_warehouse.toString() : ''}
                                        onValueChange={(v) => handleSelectChange('primary_warehouse', v, setFormData)}  // Fixed field name
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Primary Warehouse" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {warehouses.map(w => (
                                                <SelectItem key={w.id} value={w.id.toString()}>
                                                    {w.warehouse_name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-end space-x-2 pb-2">
                                    <Checkbox
                                        id="is_active"
                                        checked={formData.is_active}
                                        onCheckedChange={(c) => handleCheckboxChange(c, setFormData)}
                                    />
                                    <Label htmlFor="is_active">Active Branch</Label>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 border-t pt-4">
                            <Button variant="outline" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
                            <Button type="submit" disabled={isSubmitting}>Save Branch</Button>
                        </CardFooter>
                    </form>
                )}

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Timezone</TableHead>
                                <TableHead>Address</TableHead>
                                <TableHead>Warehouse</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageLoading ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-10">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                    </TableCell>
                                </TableRow>
                            ) : branches.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                                        No branches found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                branches.map((branch) => (
                                    <TableRow key={branch.id}>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input
                                                    name="name"
                                                    value={editData.name}
                                                    onChange={(e) => handleInputChange(e, setEditData)}
                                                />
                                            ) : (
                                                <div className="font-medium">{branch.name}</div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input
                                                    name="code"
                                                    className="uppercase"
                                                    value={editData.code}
                                                    onChange={(e) => handleInputChange(e, setEditData)}
                                                />
                                            ) : (
                                                <Badge variant="outline">{branch.code}</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <TimezoneSelect
                                                    value={editData.timezone}
                                                    onChange={(v: string) => handleSelectChange('timezone', v, setEditData)}
                                                />
                                            ) : (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Globe className="h-3 w-3" />
                                                    {branch.timezone}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input
                                                    name="address"
                                                    value={editData.address}
                                                    onChange={(e) => handleInputChange(e, setEditData)}
                                                />
                                            ) : (
                                                <div className="text-muted-foreground truncate max-w-[150px]" title={branch.address}>
                                                    {branch.address}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Select
                                                    value={editData.primary_warehouse?.toString() || ''}  // Safe navigation with fallback
                                                    onValueChange={(v) => handleSelectChange('primary_warehouse', v, setEditData)}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Warehouse" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {warehouses.map(w => (
                                                            <SelectItem key={w.id} value={w.id.toString()}>
                                                                {w.warehouse_name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <Badge variant="outline">
                                                    {branch.warehouse_name || `Warehouse #${branch.primary_warehouse}`}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <div className="flex items-center space-x-2">
                                                    <Checkbox
                                                        id={`edit_is_active_${branch.id}`}
                                                        checked={editData.is_active}
                                                        onCheckedChange={(c) => handleCheckboxChange(c, setEditData)}
                                                    />
                                                    <Label htmlFor={`edit_is_active_${branch.id}`}>
                                                        {editData.is_active ? "Active" : "Inactive"}
                                                    </Label>
                                                </div>
                                            ) : (
                                                <Badge variant={branch.is_active ? "default" : "secondary"}>
                                                    {branch.is_active ? "Active" : "Inactive"}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {formatDate(branch.updated_at)}  {/* Fixed: changed from branch_updated_at to updated_at */}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {editingId === branch.id ? (
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() => handleUpdate(branch.id)}
                                                        disabled={isSubmitting}
                                                    >
                                                        <Check className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() => setEditingId(null)}
                                                        disabled={isSubmitting}
                                                    >
                                                        <X className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => startEditing(branch)}>
                                                            <Edit className="mr-2 h-4 w-4" />Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-red-600"
                                                            onClick={() => handleDelete(branch.id)}
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>

                {/* Pagination Controls - Add if needed */}
                {totalPages > 1 && (
                    <CardFooter className="flex justify-between items-center border-t pt-4">
                        <div className="text-sm text-muted-foreground">
                            Page {currentPage} of {totalPages}
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}