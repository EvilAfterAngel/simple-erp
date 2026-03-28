//app\(protected) \Inventory\brand\brands.tsx
"use client";

import { getBrands, createBrand, updateBrand, deleteBrand } from "./actions/Brandsactions";
import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Edit, MoreHorizontal, Check, X, Search, Loader2, ShieldX } from "lucide-react";
import { Brand } from "./types/BrandTypes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Supplier } from "../supplier/types/SupplierTypes";
import { getAllSuppliers } from "../supplier/actions/Supplieractions";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useAuth } from "@/context/AuthContext";

const ITEMS_PER_PAGE = 10;

type FormData = {
    brand_name: string;
    supplier: number;
};

const initialFormData: FormData = {
    brand_name: "",
    supplier: 0,
};

export default function BrandsPage() {
    const [brands, setBrands] = useState<Brand[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [tableLoading, setTableLoading] = useState(true);
    const { can, user, loading: authLoading } = useAuth();
    const [showAddForm, setShowAddForm] = useState(false);
    const [addFormData, setAddFormData] = useState<FormData>(initialFormData);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editData, setEditData] = useState<FormData>({ brand_name: "", supplier: 0 });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Determine user role for debugging
    const userGroups = user?.groups?.map(g => typeof g === 'string' ? g : g.name) ?? [];
    const isAdministrator = user?.is_superuser || userGroups.includes('Administrator');
    const isManager = isAdministrator || userGroups.includes('Manager');
    const isUser = isManager || userGroups.includes('User');

    // Pagination and Search State
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
    const startSerialNumber = (currentPage - 1) * ITEMS_PER_PAGE + 1;

    const fetchBrands = useCallback(async (page: number, search: string) => {
        setTableLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("page", String(page));
            params.set("page_size", String(ITEMS_PER_PAGE));
            if (search) {
                params.set("search", search);
            }

            const data = await getBrands(params);
            setBrands(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error: any) {
            toast.error("Error fetching brands", { description: error.message || "Something went wrong." });
        } finally {
            setTableLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!authLoading) {
            fetchBrands(currentPage, debouncedSearchTerm);
        }
    }, [currentPage, debouncedSearchTerm, fetchBrands, authLoading]);

    useEffect(() => {
        if (!authLoading) {
            const fetchSuppliers = async () => {
                try {
                    const supplierData = await getAllSuppliers();
                    setSuppliers(supplierData);
                } catch (error: any) {
                    toast.error("Error fetching suppliers", { description: error.message || "Something went wrong." });
                }
            };
            fetchSuppliers();
        }
    }, [authLoading]);

    const refetchCurrentPage = () => fetchBrands(currentPage, debouncedSearchTerm);

    const handleAddInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAddFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleAddSupplierChange = (value: string) => {
        setAddFormData(prev => ({ ...prev, supplier: parseInt(value, 10) || 0 }));
    };

    const handleAddSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Check 'add' permission (matches ACTION_GROUP_MAP)
        if (!can('add')) {
            toast.error("You don't have permission to add brands.");
            return;
        }
        setIsSubmitting(true);
        try {
            if (!addFormData.brand_name.trim()) throw new Error("Brand name is required.");
            if (!addFormData.supplier) throw new Error("Supplier is required.");

            await createBrand(addFormData);
            toast.success("Brand added successfully!");
            setShowAddForm(false);
            setAddFormData(initialFormData);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Error adding brand", { description: error.message || "Something went wrong." });
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (brand: Brand) => {
        // Check 'edit' permission (matches ACTION_GROUP_MAP)
        if (!can('edit')) {
            toast.error("You don't have permission to edit brands.");
            return;
        }
        setEditingId(brand.id);
        setEditData({
            brand_name: brand.brand_name,
            supplier: brand.supplier,
        });
    };

    const cancelEditing = () => setEditingId(null);

    const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEditData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleEditSupplierChange = (value: string) => {
        setEditData(prev => ({ ...prev, supplier: parseInt(value, 10) || 0 }));
    };

    const handleUpdate = async (id: number) => {
        // Check 'edit' permission for updates
        if (!can('edit')) {
            toast.error("You don't have permission to update brands.");
            return;
        }
        setIsSubmitting(true);
        try {
            if (!editData.brand_name.trim()) throw new Error("Brand name cannot be empty.");

            const originalBrand = brands.find((b) => b.id === id);
            if (originalBrand && originalBrand.brand_name === editData.brand_name && originalBrand.supplier === editData.supplier) {
                cancelEditing();
                return;
            }

            await updateBrand(id, editData);
            toast.success("Brand updated successfully!");
            setEditingId(null);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error("Failed to update brand", { description: error.message || "Unknown error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        // Check 'delete' permission
        if (!can('delete')) {
            toast.error("You don't have permission to delete brands.");
            return;
        }
        setIsSubmitting(true);
        try {
            await deleteBrand(id);
            toast.success("Brand deleted successfully!");
            if (brands.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error) {
            toast.error("Failed to delete brand");
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDate = (dateString: string) => new Date(dateString).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

    // --- PAGINATION HANDLERS ---
    const handlePreviousPage = () => {
        if (currentPage > 1) setCurrentPage(prev => prev - 1);
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
    };

    const handlePageClick = (page: number) => setCurrentPage(page);

    const generatePageNumbers = () => {
        const pages = [];
        if (totalPages <= 5) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            if (currentPage > 3) pages.push('...');
            const start = Math.max(2, currentPage - 1);
            const end = Math.min(totalPages - 1, currentPage + 1);
            for (let i = start; i <= end; i++) pages.push(i);
            if (currentPage < totalPages - 2) pages.push('...');
            pages.push(totalPages);
        }
        return pages;
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    // Check 'view' permission (maps to GET in backend)
    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view brands.</p>
                        <Link href="/Inventory/dashboard">
                            <Button variant="outline">Go to Inventory Dashboard</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Brand Management</h1>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Brands ({totalCount})</CardTitle>
                        {/* Add button only visible to users with 'add' permission */}
                        {can('add') && (
                            <Button size="sm" onClick={() => setShowAddForm(true)}>
                                <Plus className="mr-2 h-4 w-4" /> Add New Brand
                            </Button>
                        )}
                    </div>
                </CardHeader>

                {/* Add form - only shown if user has 'add' permission */}
                {showAddForm && can('add') && (
                    <div className="p-6 border-b">
                        <form onSubmit={handleAddSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="brand_name_add">Name</Label>
                                    <Input id="brand_name_add" name="brand_name" value={addFormData.brand_name} onChange={handleAddInputChange} required />
                                </div>
                                <div>
                                    <Label htmlFor="supplier_add">Supplier</Label>
                                    <Select onValueChange={handleAddSupplierChange} value={String(addFormData.supplier || '')}>
                                        <SelectTrigger><SelectValue placeholder="Select a supplier" /></SelectTrigger>
                                        <SelectContent>
                                            {suppliers.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.supplier_name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)} disabled={isSubmitting}>Cancel</Button>
                                <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Brand'}</Button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="px-6 pb-4 border-b">
                    <div className="relative mt-4">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search brands..."
                            className="pl-8 w-full"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>SL#</TableHead>
                                <TableHead>Brand Name</TableHead>
                                <TableHead>Supplier</TableHead>
                                <TableHead>Created At</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tableLoading ? (
                                <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                            ) : brands.length === 0 ? (
                                <TableRow><TableCell colSpan={6} className="text-center py-8">No brands found.</TableCell></TableRow>
                            ) : (
                                brands.map((brand, index) => (
                                    <TableRow key={brand.id}>
                                        <TableCell>{startSerialNumber + index}</TableCell>
                                        <TableCell>
                                            {editingId === brand.id && can('edit') ? (
                                                <Input value={editData.brand_name} name="brand_name" onChange={handleEditInputChange} />
                                            ) : (
                                                brand.brand_name
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === brand.id && can('edit') ? (
                                                <Select value={String(editData.supplier)} onValueChange={handleEditSupplierChange}>
                                                    <SelectTrigger><SelectValue placeholder="Select supplier" /></SelectTrigger>
                                                    <SelectContent>
                                                        {suppliers.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.supplier_name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                brand.supplier_name
                                            )}
                                        </TableCell>
                                        <TableCell>{formatDate(brand.brand_created_at)}</TableCell>
                                        <TableCell>{formatDate(brand.brand_updated_at)}</TableCell>
                                        <TableCell className="text-right">
                                            {editingId === brand.id ? (
                                                <div className="flex justify-end gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate(brand.id)} disabled={isSubmitting}>
                                                        <Check className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={cancelEditing} disabled={isSubmitting}>
                                                        <X className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        {/* Edit option only for users with 'edit' permission */}
                                                        {can('edit') && (
                                                            <DropdownMenuItem onClick={() => startEditing(brand)}>
                                                                <Edit className="mr-2 h-4 w-4" /> Edit
                                                            </DropdownMenuItem>
                                                        )}
                                                        {/* Delete option only for users with 'delete' permission */}
                                                        {can('delete') && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}>
                                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                                    </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Delete {brand.brand_name}?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            This action cannot be undone. This will permanently delete the brand.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleDelete(brand.id)}>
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
                        <div className="text-xs text-muted-foreground">
                            Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> brands
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                                        aria-disabled={currentPage === 1}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? (
                                            <span className="px-4 py-2">...</span>
                                        ) : (
                                            <PaginationLink
                                                href="#"
                                                isActive={currentPage === page}
                                                onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                                            >
                                                {page}
                                            </PaginationLink>
                                        )}
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                                        aria-disabled={currentPage === totalPages}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}