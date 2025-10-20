"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } from "./actions/Warehouseactions";
import { WarehousePayload, Warehouse as WarehouseType } from "./types/WarehouseTypes";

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
import { Home, Plus, MoreHorizontal, Edit, Trash2, Check, X, Search, ArrowUpDown, Calendar } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function WarehousesPage() {
    const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState<WarehousePayload>({ warehouse_name: "", warehouse_address: "", warehouse_telephone_number: "", is_active: true });
    const [editData, setEditData] = useState<WarehousePayload>({ warehouse_name: "", warehouse_address: "", warehouse_telephone_number: "", is_active: true });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    const fetchWarehouses = useCallback(async (page: number, order: string, search: string) => {
        setPageLoading(true);
        try {
            const params = { page, page_size: ITEMS_PER_PAGE, ordering: order, search };
            const data = await getWarehouses(params);
            setWarehouses(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error: any) {
            toast.error("Failed to fetch warehouses", { description: error.message });
        } finally {
            setPageLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWarehouses(currentPage, ordering, debouncedSearchTerm);
    }, [currentPage, ordering, debouncedSearchTerm, fetchWarehouses]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering]);
    
    const refetchCurrentPage = () => fetchWarehouses(currentPage, ordering, debouncedSearchTerm);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<WarehousePayload>>) => {
        setter(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCheckboxChange = (checked: boolean | 'indeterminate', setter: React.Dispatch<React.SetStateAction<WarehousePayload>>) => {
        setter(prev => ({ ...prev, is_active: !!checked }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await createWarehouse({...formData,warehouse_telephone_number: formData.warehouse_telephone_number || null,});
            toast.success("Warehouse created successfully!");
            setShowForm(false);
            setFormData({ warehouse_name: "", warehouse_address: "", warehouse_telephone_number: "", is_active: true });
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Failed to create warehouse", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        setIsSubmitting(true);
        try {
            await updateWarehouse(id, editData);
            toast.success("Warehouse updated successfully!");
            setEditingId(null);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Failed to update warehouse", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleArchive = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deleteWarehouse(id);
            toast.success("Warehouse archived successfully!");
             if (warehouses.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error("Failed to archive warehouse", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (warehouse: WarehouseType) => {
        setEditingId(warehouse.id);
        setEditData({
            warehouse_name: warehouse.warehouse_name,
            warehouse_address: warehouse.warehouse_address,
            warehouse_telephone_number: warehouse.warehouse_telephone_number || null,
            is_active: warehouse.is_active,
        });
        setShowForm(false);
    };

    const generatePageNumbers = () => {
        const pages: (string|number)[] = [];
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
    
    const handlePreviousPage = () => {
      if (currentPage > 1) setCurrentPage(p => p - 1);
    };

    const handleNextPage = () => {
      if (currentPage < totalPages) setCurrentPage(p => p + 1);
    };
    
    const handlePageClick = (page: number) => {
      setCurrentPage(page);
    };

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
    const toggleSortOrder = () => setOrdering(prev => prev === 'warehouse_name' ? '-warehouse_name' : 'warehouse_name');

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Warehouse Management</h1>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Warehouses ({totalCount})</CardTitle>
                        <Button size="sm" onClick={() => { setShowForm(true); setEditingId(null); }} disabled={isSubmitting}>
                            <Plus className="mr-2 h-4 w-4" /> Add New
                        </Button>
                    </div>
                </CardHeader>

                <div className="px-6 pb-4 border-t">
                    <div className="relative mt-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input placeholder="Search warehouses by name, address..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                {showForm && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="space-y-4 border-t pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="warehouse_name">Name *</Label>
                                    <Input id="warehouse_name" name="warehouse_name" value={formData.warehouse_name} onChange={(e) => handleInputChange(e, setFormData)} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="warehouse_telephone_number">Telephone</Label>
                                    <Input id="warehouse_telephone_number" name="warehouse_telephone_number" value={formData.warehouse_telephone_number || ''} onChange={(e) => handleInputChange(e, setFormData)} />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="warehouse_address">Address *</Label>
                                <Input id="warehouse_address" name="warehouse_address" value={formData.warehouse_address} onChange={(e) => handleInputChange(e, setFormData)} required />
                            </div>
                            <div className="flex items-center space-x-2 pt-2">
                                <Checkbox id="is_active_add" checked={formData.is_active} onCheckedChange={(c) => handleCheckboxChange(c, setFormData)} />
                                <Label htmlFor="is_active_add">Active</Label>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-2">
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
                                <TableHead>Address</TableHead>
                                <TableHead>Telephone</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageLoading ? (
                                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
                            ) : warehouses.length === 0 ? (
                                <TableRow><TableCell colSpan={7} className="text-center py-8">No warehouses found.</TableCell></TableRow>
                            ) : (
                                warehouses.map((warehouse, index) => (
                                    <TableRow key={warehouse.id}>
                                        <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                                        <TableCell>
                                            {editingId === warehouse.id ? (
                                                <Input name="warehouse_name" value={editData.warehouse_name} onChange={(e) => handleInputChange(e, setEditData)} />
                                            ) : (
                                                <div className="flex items-center gap-2"><Home className="h-4 w-4" />{warehouse.warehouse_name}</div>
                                            )}
                                        </TableCell>
                                        <TableCell>{editingId === warehouse.id ? <Input name="warehouse_address" value={editData.warehouse_address} onChange={(e) => handleInputChange(e, setEditData)} /> : warehouse.warehouse_address}</TableCell>
                                        <TableCell>{editingId === warehouse.id ? <Input name="warehouse_telephone_number" value={editData.warehouse_telephone_number || ''} onChange={(e) => handleInputChange(e, setEditData)} /> : warehouse.warehouse_telephone_number}</TableCell>
                                        <TableCell>
                                            {editingId === warehouse.id ? (
                                                <Checkbox checked={editData.is_active} onCheckedChange={(c) => handleCheckboxChange(c, setEditData)} />
                                            ) : (
                                                <Badge variant={warehouse.is_active ? "default" : "secondary"}>{warehouse.is_active ? "Active" : "Inactive"}</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell><div className="flex items-center gap-2"><Calendar className="h-4 w-4" />{formatDate(warehouse.warehouse_updated_at)}</div></TableCell>
                                        <TableCell className="text-right">
                                            {editingId === warehouse.id ? (
                                                <div className="flex justify-end gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate(warehouse.id)} disabled={isSubmitting}><Check className="h-4 w-4 text-green-500" /></Button>
                                                    <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} disabled={isSubmitting}><X className="h-4 w-4 text-red-500" /></Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => startEditing(warehouse)}><Edit className="mr-2 h-4 w-4" /><span>Edit</span></DropdownMenuItem>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild><DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Archive</span></DropdownMenuItem></AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader><AlertDialogTitle>Archive {warehouse.warehouse_name}?</AlertDialogTitle><AlertDialogDescription>This will mark the warehouse as inactive but will not delete it.</AlertDialogDescription></AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleArchive(warehouse.id)} className="bg-red-600 hover:bg-red-700">Archive</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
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
                        <div className="text-xs text-muted-foreground">
                            Showing <strong>{totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> warehouses
                        </div>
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