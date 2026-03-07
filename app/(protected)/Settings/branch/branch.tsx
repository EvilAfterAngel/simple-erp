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

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package2, Plus, MoreHorizontal, Edit, Trash2, Check, X, Search, ArrowUpDown, Calendar, MapPin, Phone, Loader2, ShieldX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const ITEMS_PER_PAGE = 10;

const initialFormData: BranchPayload = { name: "", code: "", address: "", phone_number: "", warehouse: 0, is_active: true };

export default function BranchesPage() {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { can, user, loading } = useAuth();

    // UI State
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    // Form Data State
    const [formData, setFormData] = useState<BranchPayload>(initialFormData);
    const [editData, setEditData] = useState<BranchPayload>(initialFormData);

    // Pagination & Filtering State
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
            // Fetches all warehouses for the dropdown, assuming it's not a huge list
            const allWarehouses = await getAllWarehouses();
            setWarehouses(allWarehouses);
        } catch (error: any) {
            toast.error("Failed to fetch warehouses", { description: error.message });
        }
    }, []);

    useEffect(() => {
        if (!loading) {
            fetchBranches(currentPage, ordering, debouncedSearchTerm);
        }
    }, [currentPage, ordering, debouncedSearchTerm, fetchBranches, loading]);

    useEffect(() => {
        if (!loading) {
            fetchWarehouses();
        }
    }, [fetchWarehouses, loading]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering]);

    const refetchCurrentPage = () => fetchBranches(currentPage, ordering, debouncedSearchTerm);

    // --- Handlers ---

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<BranchPayload>>) => {
        setter(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSelectChange = (value: string, setter: React.Dispatch<React.SetStateAction<BranchPayload>>) => {
        setter(prev => ({ ...prev, warehouse: parseInt(value) }));
    };

    const handleCheckboxChange = (checked: boolean | 'indeterminate', setter: React.Dispatch<React.SetStateAction<BranchPayload>>) => {
        setter(prev => ({ ...prev, is_active: !!checked }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!can('add')) {
            toast.error("You don't have permission to add branches.");
            return;
        }
        setIsSubmitting(true);
        try {
            await createBranch(formData);
            toast.success("Branch created successfully!");
            setShowForm(false);
            setFormData(initialFormData);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Failed to create branch", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!can('change')) {
            toast.error("You don't have permission to update branches.");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateBranch(id, editData);
            toast.success("Branch updated successfully!");
            setEditingId(null);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Failed to update branch", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!can('delete')) {
            toast.error("You don't have permission to delete branches.");
            return;
        }
        setIsSubmitting(true);
        try {
            await deleteBranch(id);
            toast.success("Branch deleted successfully!");
            if (branches.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error("Failed to delete branch", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (branch: Branch) => {
        if (!can('change')) {
            toast.error("You don't have permission to edit branches.");
            return;
        }
        setEditingId(branch.id);
        setEditData({
            name: branch.name,
            code: branch.code,
            address: branch.address,
            phone_number: branch.phone_number,
            warehouse: branch.warehouse,
            is_active: branch.is_active,
        });
        setShowForm(false);
    };

    // --- Pagination ---
    const generatePageNumbers = () => {
        const pages: (string | number)[] = [];
        const maxVisiblePages = 5;
        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);
            if (currentPage <= 2) end = 4;
            if (currentPage >= totalPages - 1) start = totalPages - 3;
            if (start > 2) pages.push('...');
            for (let i = start; i <= end; i++) pages.push(i);
            if (end < totalPages - 1) pages.push('...');
            if (totalPages > 1) pages.push(totalPages);
        }
        return pages;
    };
    const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1); };
    const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1); };
    const handlePageClick = (page: number) => setCurrentPage(page);

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
    const toggleSortOrder = () => setOrdering(prev => prev === 'name' ? '-name' : 'name');

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view branches.</p>
                        <Link href="/dashboard">
                            <Button variant="outline">Go to Dashboard</Button>
                        </Link>
                    </div>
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
                        {can('add') && <Button size="sm" onClick={() => { setShowForm(true); setEditingId(null); }} disabled={isSubmitting}>
                            <Plus className="mr-2 h-4 w-4" /> Add New
                        </Button>}
                    </div>
                    <div className="relative mt-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input placeholder="Search branches by name, address..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </CardHeader>

                {showForm && can('add') && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="space-y-4 border-t pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name *</Label>
                                    <Input id="name" name="name" value={formData.name} onChange={(e) => handleInputChange(e, setFormData)} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="code">Branch Code *</Label>
                                    <Input
                                        id="code"
                                        name="code"
                                        value={formData.code}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                        placeholder="e.g., MAIN, WH01"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="phone_number">Telephone *</Label>
                                    <Input id="phone_number" name="phone_number" value={formData.phone_number} onChange={(e) => handleInputChange(e, setFormData)} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="address">Address *</Label>
                                    <Input id="address" name="address" value={formData.address} onChange={(e) => handleInputChange(e, setFormData)} required />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2"><Label htmlFor="warehouse">Warehouse *</Label>
                                    <Select required onValueChange={(v) => handleSelectChange(v, setFormData)}><SelectTrigger><SelectValue placeholder="Select a warehouse" /></SelectTrigger><SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.warehouse_name}</SelectItem>)}</SelectContent></Select>
                                </div>
                                <div className="flex items-end space-x-2 pb-1.5"><Checkbox id="is_active_add" checked={formData.is_active} onCheckedChange={(c) => handleCheckboxChange(c, setFormData)} /><Label htmlFor="is_active_add" className="leading-none">Active Branch</Label></div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-2 border-t">
                            <Button variant="outline" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
                            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save"}</Button>
                        </CardFooter>
                    </form>
                )}

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-16">SL#</TableHead>
                                <TableHead>
                                    <Button variant="ghost" onClick={toggleSortOrder} className="px-1">
                                        Name <ArrowUpDown className="ml-2 h-4 w-4" />
                                    </Button>
                                </TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Address</TableHead>
                                <TableHead>Telephone</TableHead>
                                <TableHead>Warehouse</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageLoading ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-8">  {/* Changed from 8 to 9 */}
                                        Loading branches...
                                    </TableCell>
                                </TableRow>
                            ) : branches.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-8">  {/* Changed from 8 to 9 */}
                                        {searchTerm ? "No branches match your search." : "No branches found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                branches.map((branch, index) => (
                                    <TableRow key={branch.id}>
                                        <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input name="name" value={editData.name} onChange={(e) => handleInputChange(e, setEditData)} />
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Package2 className="h-4 w-4 text-muted-foreground" />
                                                    {branch.name}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-muted-foreground">
                                            {editingId === branch.id ? (
                                                <Input name="code" value={editData.code} onChange={(e) => handleInputChange(e, setEditData)} />
                                            ) : (
                                                branch.code
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input name="address" value={editData.address} onChange={(e) => handleInputChange(e, setEditData)} />
                                            ) : (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <MapPin className="h-4 w-4" />
                                                    {branch.address}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Input name="phone_number" value={editData.phone_number} onChange={(e) => handleInputChange(e, setEditData)} />
                                            ) : (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Phone className="h-4 w-4" />
                                                    {branch.phone_number}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Select defaultValue={editData.warehouse.toString()} onValueChange={(v) => handleSelectChange(v, setEditData)}>
                                                    <SelectTrigger>
                                                        <SelectValue />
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
                                                branch.warehouse_name
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === branch.id ? (
                                                <Checkbox checked={editData.is_active} onCheckedChange={(c) => handleCheckboxChange(c, setEditData)} />
                                            ) : (
                                                <Badge variant={branch.is_active ? "default" : "secondary"}>
                                                    {branch.is_active ? "Active" : "Inactive"}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Calendar className="h-4 w-4" />
                                                {formatDate(branch.branch_updated_at)}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {editingId === branch.id ? (
                                                <div className="flex justify-end gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate(branch.id)} disabled={isSubmitting}>
                                                        <Check className="h-4 w-4 text-green-500" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} disabled={isSubmitting}>
                                                        <X className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        {can('change') && (
                                                            <DropdownMenuItem onClick={() => startEditing(branch)}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                <span>Edit</span>
                                                            </DropdownMenuItem>
                                                        )}
                                                        {can('delete') && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <DropdownMenuItem
                                                                        className="text-red-600 focus:text-red-600"
                                                                        onSelect={(e) => e.preventDefault()}
                                                                    >
                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                        <span>Delete</span>
                                                                    </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Delete {branch.name}?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            This action cannot be undone and will permanently delete the branch.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction
                                                                            onClick={() => handleDelete(branch.id)}
                                                                            className="bg-red-600 hover:bg-red-700"
                                                                        >
                                                                            Delete
                                                                        </AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        )}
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
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(startIndex + ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> branches</div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? <span className="px-4 py-2">...</span> : <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>}
                                    </PaginationItem>
                                ))}
                                <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}