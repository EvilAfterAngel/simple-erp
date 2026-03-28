//app\(protected)\Inventory\category\categories.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Tag, MoreHorizontal, Edit, Trash2, Plus, Check, X, Calendar,
    ArrowUpDown, Search, Loader2, ShieldX, Archive, ArchiveRestore, Power
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    softDeleteCategory,
    restoreCategory
} from "./actions/Categoryactions";
import { Category, CategoryListQueryParams, CategoryPayload } from "./types/CategoryTypes";
import { useDebounce } from "use-debounce";
import { useAuth } from "@/context/AuthContext";

const ITEMS_PER_PAGE = 10;

export default function Categories() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState<CategoryPayload>({ category_name: "", is_active: true });
    const [editData, setEditData] = useState<CategoryPayload>({ category_name: "", is_active: true });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showInactive, setShowInactive] = useState(false);
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
    const { can, user, loading } = useAuth();

    // Get user groups for debugging (optional)
    const userGroups = user?.groups?.map(g => typeof g === 'string' ? g : g.name) ?? [];
    const isAdministrator = user?.is_superuser || userGroups.includes('Administrator');
    const isManager = isAdministrator || userGroups.includes('Manager');

    const fetchCategories = useCallback(async (page: number, order: string, search: string, showInactive: boolean) => {
        setPageLoading(true);
        try {
            const queryParams: CategoryListQueryParams = {
                page: page,
                page_size: ITEMS_PER_PAGE
            };
            if (order) queryParams.ordering = order;
            if (search) queryParams.search = search;
            if (!showInactive) queryParams.is_active = true;

            const { results, count } = await getCategories(queryParams);
            if (Array.isArray(results)) {
                setCategories(results);
                setTotalCount(count);
                setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
            } else {
                console.warn("fetchCategories - Unexpected response format: expected an array of categories.");
                toast.error("Received an unexpected format for categories.");
            }
        } catch (error) {
            console.error("fetchCategories - Failed to fetch categories:", error);
            toast.error(`Failed to fetch categories: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setPageLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!loading) {
            fetchCategories(currentPage, ordering, debouncedSearchTerm, showInactive);
        }
    }, [currentPage, ordering, debouncedSearchTerm, showInactive, fetchCategories, loading]);

    // When search, sort, or filter changes, go back to page 1
    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering, showInactive]);

    const toggleSortOrder = () => {
        let newOrdering = ordering === 'category_name' ? '-category_name' : 'category_name';
        setOrdering(newOrdering);
    };

    const refetchCurrentPage = () => {
        fetchCategories(currentPage, ordering, debouncedSearchTerm, showInactive);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Check 'add' permission (User, Manager, Administrator)
        if (!can('add')) {
            toast.error("You don't have permission to add categories.");
            return;
        }
        if (!formData.category_name.trim()) {
            toast.error("Please enter a category name");
            return;
        }

        setIsSubmitting(true);
        try {
            await createCategory(formData);
            setShowForm(false);
            setFormData({ category_name: "", is_active: true });
            toast.success("Category added successfully!");
            refetchCurrentPage();
        } catch (error) {
            toast.error(`Failed to add category: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        // Check 'edit' permission (Manager, Administrator)
        if (!can('edit')) {
            toast.error("You don't have permission to update categories.");
            return;
        }
        if (!editData.category_name.trim()) {
            toast.error("Please enter a category name");
            return;
        }

        setIsSubmitting(true);
        try {
            await updateCategory(id, editData);
            setEditingId(null);
            toast.success("Category updated successfully!");
            refetchCurrentPage();
        } catch (error) {
            toast.error(`Failed to update category: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSoftDelete = async (id: number, categoryName: string) => {
        // Archive (soft delete) - available to Managers and Admins (edit permission)
        if (!can('edit')) {
            toast.error("You don't have permission to archive categories.");
            return;
        }

        setIsSubmitting(true);
        try {
            await softDeleteCategory(id);
            toast.success(`Category "${categoryName}" archived successfully!`);
            if (categories.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error) {
            toast.error("Failed to archive category");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRestore = async (id: number, categoryName: string) => {
        // Restore - available to Managers and Admins (edit permission)
        if (!can('edit')) {
            toast.error("You don't have permission to restore categories.");
            return;
        }

        setIsSubmitting(true);
        try {
            await restoreCategory(id);
            toast.success(`Category "${categoryName}" restored successfully!`);
            refetchCurrentPage();
        } catch (error) {
            toast.error("Failed to restore category");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePermanentDelete = async (id: number, categoryName: string) => {
        // Permanent delete - only Administrators
        if (!can('delete')) {
            toast.error("You don't have permission to permanently delete categories.");
            return;
        }

        setIsSubmitting(true);
        try {
            await deleteCategory(id);
            toast.success(`Category "${categoryName}" permanently deleted!`);
            if (categories.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error) {
            toast.error("Failed to delete category");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddClick = () => {
        setShowForm(true);
        setFormData({ category_name: "", is_active: true });
        setEditingId(null);
    };

    const startEditing = (category: Category) => {
        setEditingId(category.id);
        setEditData({
            category_name: category.category_name,
            is_active: category.is_active
        });
        setShowForm(false);
    };

    const cancelEditing = () => setEditingId(null);
    const handleCancelAdd = () => setShowForm(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<CategoryPayload>>) => {
        const { name, value } = e.target;
        setter(prev => ({ ...prev, [name]: value }));
    };

    const handleSwitchChange = (checked: boolean, setter: React.Dispatch<React.SetStateAction<CategoryPayload>>) => {
        setter(prev => ({ ...prev, is_active: checked }));
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString();
    };

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);
            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);

            if (currentPage <= 2) {
                end = 4;
            }
            if (currentPage >= totalPages - 1) {
                start = totalPages - 3;
            }
            if (start > 2) {
                pages.push('...');
            }
            for (let i = start; i <= end; i++) {
                pages.push(i);
            }
            if (end < totalPages - 1) {
                pages.push('...');
            }
            if (totalPages > 1) {
                pages.push(totalPages);
            }
        }
        return pages;
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const handlePageClick = (page: number) => {
        setCurrentPage(page);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    // Check 'view' permission (User, Manager, Administrator)
    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view categories.</p>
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
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8">Category Management</h1>
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle>Categories ({totalCount})</CardTitle>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center space-x-2">
                                    <Switch
                                        id="show-inactive"
                                        checked={showInactive}
                                        onCheckedChange={setShowInactive}
                                    />
                                    <Label htmlFor="show-inactive">Show Archived</Label>
                                </div>
                                {/* Add button - visible to users with 'add' permission */}
                                {can('add') && (
                                    <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
                                        <Plus className="mr-2 h-4 w-4" /> Add New
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <div className="px-6 pb-4">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-gray-400" />
                            </div>
                            <Input
                                type="text"
                                placeholder="Search categories by name..."
                                className="pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Add Form - only visible if user has 'add' permission */}
                    {showForm && can('add') && (
                        <form onSubmit={handleSubmit}>
                            <CardContent className="space-y-4 border-t pt-4">
                                <div className="space-y-2">
                                    <Label htmlFor="category_name">Category Name *</Label>
                                    <Input
                                        id="category_name"
                                        name="category_name"
                                        value={formData.category_name}
                                        onChange={(e) => handleInputChange(e, setFormData)}
                                        required
                                        disabled={isSubmitting}
                                    />
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Switch
                                        id="form-is-active"
                                        checked={formData.is_active}
                                        onCheckedChange={(checked) => handleSwitchChange(checked, setFormData)}
                                        disabled={isSubmitting}
                                    />
                                    <Label htmlFor="form-is-active">Active</Label>
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-end gap-2 py-2">
                                <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? "Saving..." : "Save"}
                                </Button>
                            </CardFooter>
                        </form>
                    )}

                    <CardContent className="p-0">
                        <div className="rounded-md border-t">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12">SL#</TableHead>
                                        <TableHead>
                                            <Button variant="ghost" onClick={toggleSortOrder} className="px-1">
                                                Category
                                                <ArrowUpDown className="ml-2 h-4 w-4" />
                                                {ordering === 'category_name' && '(A-Z)'}
                                                {ordering === '-category_name' && '(Z-A)'}
                                            </Button>
                                        </TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Last Updated</TableHead>
                                        <TableHead>Created By</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pageLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8">
                                                <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                                <span className="mt-2 block">Loading categories...</span>
                                            </TableCell>
                                        </TableRow>
                                    ) : categories.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8">
                                                {searchTerm ? "No categories match your search." : "No categories found."}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        categories.map((category, index) => (
                                            <TableRow key={category.id} className={!category.is_active ? "bg-gray-50" : ""}>
                                                <TableCell className="text-center font-medium">
                                                    {startIndex + index + 1}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {editingId === category.id && can('edit') ? (
                                                        <div className="space-y-2">
                                                            <Label htmlFor={`name-${category.id}`} className="text-xs">
                                                                Category Name *
                                                            </Label>
                                                            <Input
                                                                id={`name-${category.id}`}
                                                                value={editData.category_name}
                                                                onChange={(e) => handleInputChange(e, setEditData)}
                                                                name="category_name"
                                                                className="w-full"
                                                                disabled={isSubmitting}
                                                            />
                                                            <div className="flex items-center space-x-2 pt-2">
                                                                <Switch
                                                                    id={`edit-active-${category.id}`}
                                                                    checked={editData.is_active}
                                                                    onCheckedChange={(checked) =>
                                                                        setEditData(prev => ({ ...prev, is_active: checked }))
                                                                    }
                                                                    disabled={isSubmitting}
                                                                />
                                                                <Label htmlFor={`edit-active-${category.id}`}>Active</Label>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <Tag className="h-4 w-4" />
                                                            <span>{category.category_name}</span>
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {category.is_active ? (
                                                        <Badge variant="default" className="bg-green-500">Active</Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="text-gray-500">Archived</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="h-4 w-4" />
                                                        <span>{formatDate(category.updated_at_local || category.updated_at)}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {category.created_by_email || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {editingId === category.id ? (
                                                        <div className="flex justify-end gap-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleUpdate(category.id)}
                                                                disabled={isSubmitting}
                                                            >
                                                                <Check className="h-4 w-4 stroke-green-500" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={cancelEditing}
                                                                disabled={isSubmitting}
                                                            >
                                                                <X className="h-4 w-4 stroke-red-500" />
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex justify-end">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    {/* Edit option - visible to users with 'edit' permission */}
                                                                    {can('edit') && (
                                                                        <DropdownMenuItem onClick={() => startEditing(category)}>
                                                                            <Edit className="mr-2 h-4 w-4" />
                                                                            <span>Edit</span>
                                                                        </DropdownMenuItem>
                                                                    )}

                                                                    {category.is_active ? (
                                                                        // Archive (soft delete) - visible to users with 'edit' permission
                                                                        can('edit') && (
                                                                            <AlertDialog>
                                                                                <AlertDialogTrigger asChild>
                                                                                    <DropdownMenuItem
                                                                                        className="text-amber-600 focus:text-amber-600"
                                                                                        onSelect={(e) => e.preventDefault()}
                                                                                    >
                                                                                        <Archive className="mr-2 h-4 w-4" />
                                                                                        <span>Archive</span>
                                                                                    </DropdownMenuItem>
                                                                                </AlertDialogTrigger>
                                                                                <AlertDialogContent>
                                                                                    <AlertDialogHeader>
                                                                                        <AlertDialogTitle>Archive {category.category_name}?</AlertDialogTitle>
                                                                                        <AlertDialogDescription>
                                                                                            This will archive the category. You can restore it later from the archive.
                                                                                        </AlertDialogDescription>
                                                                                    </AlertDialogHeader>
                                                                                    <AlertDialogFooter>
                                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                                        <AlertDialogAction
                                                                                            onClick={() => handleSoftDelete(category.id, category.category_name)}
                                                                                            className="bg-amber-600 hover:bg-amber-700"
                                                                                        >
                                                                                            Archive
                                                                                        </AlertDialogAction>
                                                                                    </AlertDialogFooter>
                                                                                </AlertDialogContent>
                                                                            </AlertDialog>
                                                                        )
                                                                    ) : (
                                                                        <>
                                                                            {/* Restore option - visible to users with 'edit' permission */}
                                                                            {can('edit') && (
                                                                                <DropdownMenuItem
                                                                                    onClick={() => handleRestore(category.id, category.category_name)}
                                                                                    className="text-green-600 focus:text-green-600"
                                                                                >
                                                                                    <ArchiveRestore className="mr-2 h-4 w-4" />
                                                                                    <span>Restore</span>
                                                                                </DropdownMenuItem>
                                                                            )}

                                                                            {/* Permanent delete - only for Administrators (delete permission) */}
                                                                            {can('delete') && (
                                                                                <>
                                                                                    <DropdownMenuSeparator />
                                                                                    <AlertDialog>
                                                                                        <AlertDialogTrigger asChild>
                                                                                            <DropdownMenuItem
                                                                                                className="text-red-600 focus:text-red-600"
                                                                                                onSelect={(e) => e.preventDefault()}
                                                                                            >
                                                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                                                <span>Delete Permanently</span>
                                                                                            </DropdownMenuItem>
                                                                                        </AlertDialogTrigger>
                                                                                        <AlertDialogContent>
                                                                                            <AlertDialogHeader>
                                                                                                <AlertDialogTitle>Permanently Delete {category.category_name}?</AlertDialogTitle>
                                                                                                <AlertDialogDescription>
                                                                                                    This action cannot be undone. This will permanently delete the category.
                                                                                                </AlertDialogDescription>
                                                                                            </AlertDialogHeader>
                                                                                            <AlertDialogFooter>
                                                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                                                <AlertDialogAction
                                                                                                    onClick={() => handlePermanentDelete(category.id, category.category_name)}
                                                                                                    className="bg-red-600 hover:bg-red-700"
                                                                                                >
                                                                                                    Delete Permanently
                                                                                                </AlertDialogAction>
                                                                                            </AlertDialogFooter>
                                                                                        </AlertDialogContent>
                                                                                    </AlertDialog>
                                                                                </>
                                                                            )}
                                                                        </>
                                                                    )}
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
                    </CardContent>

                    {totalPages > 1 && (
                        <CardFooter className="flex items-center justify-between border-t py-4">
                            <div className="text-xs text-muted-foreground">
                                Showing{" "}
                                <strong>
                                    {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                                </strong>{" "}
                                of <strong>{totalCount}</strong> categories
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
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        handlePageClick(page as number);
                                                    }}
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
        </div>
    );
}