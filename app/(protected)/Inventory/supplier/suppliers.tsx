"use client";

import { getSuppliers, createSupplier, updateSupplier, deleteSupplier, softDeleteSupplier, restoreSupplier } from "./actions/Supplieractions";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Handshake, Trash2, Edit, MoreHorizontal, Check, X, ArrowUpDown, Search, Loader2, Eye, ShieldX, Archive, RotateCcw } from "lucide-react";
import { Supplier, SupplierListQueryParams } from "./types/SupplierTypes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useDebounce } from "use-debounce";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ITEMS_PER_PAGE = 10;

type FormData = {
  supplier_name: string;
  supplier_address: string;
  supplier_telephone_number: string;
  is_active: boolean;
  branch?: number | null; // Added branch field
};

export default function SuppliersPage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<FormData>({ 
    supplier_name: "", 
    supplier_address: "", 
    supplier_telephone_number: "", 
    is_active: true,
    branch: null 
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<FormData>({ 
    supplier_name: "", 
    supplier_address: "", 
    supplier_telephone_number: "", 
    is_active: true,
    branch: null 
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-created_at'); // Updated field name
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [showInactive, setShowInactive] = useState(false); // Toggle for showing inactive
  const { can, user, loading } = useAuth();

const fetchSuppliers = useCallback(async (page: number, order: string, search: string, showInactive: boolean) => {
    if (loading) return; 
    
    setPageLoading(true);
    try {
      const params: SupplierListQueryParams = { 
        page, 
        page_size: ITEMS_PER_PAGE 
      };
      
      if (order) params.ordering = order as SupplierListQueryParams['ordering'];
      if (search) params.search = search;
      if (!showInactive) params.is_active = true; // This will work now with the updated type
      
      const { results, count } = await getSuppliers(params);
      setSuppliers(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error: any) {
      toast.error("Error fetching suppliers", { description: error.message || "Something went wrong." });
    } finally {
      setPageLoading(false);
    }
}, [loading]);

  useEffect(() => {
    if (!loading) {
        fetchSuppliers(currentPage, ordering, debouncedSearchTerm, showInactive);
    }
  }, [currentPage, ordering, debouncedSearchTerm, showInactive, fetchSuppliers, loading]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, ordering, showInactive]);

  const refetchCurrentPage = () => fetchSuppliers(currentPage, ordering, debouncedSearchTerm, showInactive);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<FormData>>) => {
    setter(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCheckboxChange = (checked: boolean, setter: React.Dispatch<React.SetStateAction<FormData>>) => {
    setter(prev => ({ ...prev, is_active: checked }));
  };

  const handleBranchChange = (value: string, setter: React.Dispatch<React.SetStateAction<FormData>>) => {
    setter(prev => ({ ...prev, branch: value === 'global' ? null : parseInt(value) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createSupplier(formData);
      setShowForm(false);
      setFormData({ 
        supplier_name: "", 
        supplier_address: "", 
        supplier_telephone_number: "", 
        is_active: true,
        branch: null 
      });
      toast.success("Supplier added successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error("Error adding supplier", { description: error.message || "Something went wrong." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    setIsSubmitting(true);
    try {
      await updateSupplier(id, editData);
      setEditingId(null);
      toast.success("Supplier updated successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to update supplier: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteSupplier(id);
      toast.success("Supplier deleted successfully!");
      if (suppliers.length === 1 && currentPage > 1) {
        setCurrentPage(prev => prev - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error) {
      toast.error("Failed to delete supplier");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSoftDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await softDeleteSupplier(id);
      toast.success("Supplier archived successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error("Failed to archive supplier");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async (id: number) => {
    setIsSubmitting(true);
    try {
      await restoreSupplier(id);
      toast.success("Supplier restored successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error("Failed to restore supplier");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditing = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setEditData({
      supplier_name: supplier.supplier_name,
      supplier_address: supplier.supplier_address,
      supplier_telephone_number: supplier.supplier_telephone_number,
      is_active: supplier.is_active,
      branch: supplier.branch,
    });
  };

  const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
  
  const toggleSortOrder = (field: string) => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const generatePageNumbers = () => {
    const pages = [];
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

  const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1) };
  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1) };
  const handlePageClick = (page: number) => setCurrentPage(page);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading permissions...</p>
        </div>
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
                    <p className="text-red-600">You do not have permission to view the supplier list.</p>
                    <Button variant="outline" asChild><Link href="/">Go to Dashboard</Link></Button> 
                </div>
            </Card>
        </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Supplier Management</h1>
      </div>
      
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Suppliers ({totalCount})</CardTitle>
            
            <div className="flex items-center gap-4">
              {/* Toggle for showing inactive */}
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="showInactive" 
                  checked={showInactive} 
                  onCheckedChange={(c) => setShowInactive(!!c)} 
                />
                <Label htmlFor="showInactive">Show Archived</Label>
              </div>

              {can('add') && (
                <Button size="sm" onClick={() => setShowForm(true)} disabled={isSubmitting}>
                  <Plus className="mr-2 h-4 w-4" /> Add New
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        
        <div className="px-6 pb-4 border-t">
          <div className="relative mt-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input 
              type="text" 
              placeholder="Search suppliers by name, address, phone..." 
              className="pl-10" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </div>

        {can('add') && showForm && (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 border-t pt-4">
              <div className="space-y-2">
                <Label htmlFor="supplier_name">Name *</Label>
                <Input 
                  id="supplier_name" 
                  name="supplier_name" 
                  value={formData.supplier_name} 
                  onChange={(e) => handleInputChange(e, setFormData)} 
                  required 
                  disabled={isSubmitting} 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="supplier_address">Address *</Label>
                <Input 
                  id="supplier_address" 
                  name="supplier_address" 
                  value={formData.supplier_address} 
                  onChange={(e) => handleInputChange(e, setFormData)} 
                  required 
                  disabled={isSubmitting} 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="supplier_telephone_number">Telephone *</Label>
                <Input 
                  id="supplier_telephone_number" 
                  name="supplier_telephone_number" 
                  value={formData.supplier_telephone_number} 
                  onChange={(e) => handleInputChange(e, setFormData)} 
                  required 
                  disabled={isSubmitting} 
                />
              </div>
              
              {/* Branch selection - optional */}
              {/* <div className="space-y-2">
                <Label htmlFor="branch">Branch (Optional)</Label>
                <Select 
                  onValueChange={(value) => handleBranchChange(value, setFormData)}
                  value={formData.branch?.toString() || 'global'}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch or global" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">Global Supplier</SelectItem>
                    <SelectItem value="1">Branch 1</SelectItem>
                    <SelectItem value="2">Branch 2</SelectItem>
                  </SelectContent>
                </Select>
              </div> */}
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="is_active_add" 
                  checked={formData.is_active} 
                  onCheckedChange={(c) => handleCheckboxChange(!!c, setFormData)} 
                />
                <Label htmlFor="is_active_add">Active</Label>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 py-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save"}</Button>
            </CardFooter>
          </form>
        )}
        
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button variant="ghost" onClick={() => toggleSortOrder('supplier_name')} className="px-1">
                    Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Telephone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => toggleSortOrder('created_at')} className="px-1">
                    Created At <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex justify-center items-center">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : suppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <h3 className="text-lg font-semibold">No Suppliers Found</h3>
                    <p className="text-sm text-muted-foreground">
                      {searchTerm ? "No results for your current search." : "There are no suppliers yet."}
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                suppliers.map((supplier) => (
                  <TableRow key={supplier.id} className={!supplier.is_active ? "bg-muted/50" : ""}>
                    <TableCell className="font-medium">
                      {editingId === supplier.id ? (
                        <Input 
                          value={editData.supplier_name} 
                          onChange={(e) => handleInputChange(e, setEditData)} 
                          name="supplier_name" 
                          disabled={isSubmitting} 
                        />
                      ) : (
                        can('view') ? (
                          <Link href={`/Inventory/supplier/${supplier.id}`} className="flex items-center gap-2 hover:underline">
                            <Handshake className="h-4 w-4" />
                            <span>{supplier.supplier_name}</span>
                            {!supplier.is_active && (
                              <Badge variant="outline" className="ml-2">Archived</Badge>
                            )}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Handshake className="h-4 w-4" />
                            <span>{supplier.supplier_name}</span>
                          </div>
                        )
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Input 
                          value={editData.supplier_address} 
                          onChange={(e) => handleInputChange(e, setEditData)} 
                          name="supplier_address" 
                          disabled={isSubmitting} 
                        />
                      ) : (
                        supplier.supplier_address
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Input 
                          value={editData.supplier_telephone_number} 
                          onChange={(e) => handleInputChange(e, setEditData)} 
                          name="supplier_telephone_number" 
                          disabled={isSubmitting} 
                        />
                      ) : (
                        supplier.supplier_telephone_number
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Checkbox 
                          checked={editData.is_active} 
                          onCheckedChange={(c) => handleCheckboxChange(!!c, setEditData)} 
                          disabled={isSubmitting} 
                        />
                      ) : (
                        <Badge variant={supplier.is_active ? "default" : "secondary"}>
                          {supplier.is_active ? "Active" : "Archived"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(supplier.created_at)}</TableCell>
                    <TableCell className="text-right">
                      {editingId === supplier.id ? (
                        can('change') ? (
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleUpdate(supplier.id)} disabled={isSubmitting}>
                              <Check className="h-4 w-4 stroke-green-500" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} disabled={isSubmitting}>
                              <X className="h-4 w-4 stroke-red-500" />
                            </Button>
                          </div>
                        ) : (
                            <div className="text-muted-foreground text-xs">Read Only</div>
                        )
                      ) : (
                        (() => {
                          const canEdit = can('change');
                          const canDelete = can('delete');
                          const canViewDetails = can('view');

                          const canShowDropdown = canEdit || canDelete || canViewDetails;
                          
                          if (canShowDropdown) {
                            return (
                              <div className="flex justify-end">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                      <span className="sr-only">Open menu</span>
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {canViewDetails && (
                                      <Link href={`/Inventory/supplier/${supplier.id}`}>
                                        <DropdownMenuItem>
                                          <Eye className="mr-2 h-4 w-4" />
                                          <span>View Details</span>
                                        </DropdownMenuItem>
                                      </Link>
                                    )}

                                    {canEdit && supplier.is_active && (
                                      <DropdownMenuItem onClick={() => startEditing(supplier)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        <span>Edit</span>
                                      </DropdownMenuItem>
                                    )}
                                    
                                    {canEdit && supplier.is_active && (
                                      <DropdownMenuItem 
                                        onClick={() => handleSoftDelete(supplier.id)}
                                        className="text-amber-600 focus:text-amber-600"
                                      >
                                        <Archive className="mr-2 h-4 w-4" />
                                        <span>Archive</span>
                                      </DropdownMenuItem>
                                    )}

                                    {canEdit && !supplier.is_active && (
                                      <DropdownMenuItem 
                                        onClick={() => handleRestore(supplier.id)}
                                        className="text-green-600 focus:text-green-600"
                                      >
                                        <RotateCcw className="mr-2 h-4 w-4" />
                                        <span>Restore</span>
                                      </DropdownMenuItem>
                                    )}

                                    {canDelete && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}>
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Permanently Delete</span>
                                          </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>Delete {supplier.supplier_name}?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              This action cannot be undone. This will permanently delete the supplier 
                                              and all associated records.
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction 
                                              onClick={() => handleDelete(supplier.id)} 
                                              className="bg-red-600 hover:bg-red-700"
                                            >
                                              Permanently Delete
                                            </AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            );
                          }
                          return null;
                        })()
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
              Showing{" "}<strong>
                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> suppliers
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} 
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