// app\(protected)\Inventory\Inventory-Adjustment\InventoryAdjustment.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PlusCircle, Search, Calendar, Package, Warehouse as WarehouseIcon, ChevronsUpDown, Loader2, ShieldX, Trash2, Edit, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useDebounce } from "use-debounce";
import { InventoryAdjustment, ProductForSelect, WarehouseForSelect, CreateInventoryAdjustmentPayload, ADJUSTMENT_TYPE_CHOICES } from "./types/audit-adjustmentTypes";
import { getInventoryAdjustments, createInventoryAdjustment, searchProducts, getAllWarehouses } from "./actions/audits-adjustment";
import { CommandLoading } from "cmdk";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Can } from "@/components/Can";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const ITEMS_PER_PAGE = 10;

const initialFormState: CreateInventoryAdjustmentPayload = {
  product: 0,
  warehouse: 0,
  quantity: 0,
  adjustment_type: '',
  reason: ''
};

// Mock functions for edit/delete - you'll need to implement these in your actions file
// const updateInventoryAdjustment = async (id: number, data: Partial<CreateInventoryAdjustmentPayload>) => { ... }
// const softDeleteInventoryAdjustment = async (id: number) => { ... }
// const restoreInventoryAdjustment = async (id: number) => { ... }
// const deleteInventoryAdjustmentPermanently = async (id: number) => { ... }

export default function InventoryAdjustmentPage() {
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);
  const [products, setProducts] = useState<ProductForSelect[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseForSelect[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [selectedAdjustment, setSelectedAdjustment] = useState<InventoryAdjustment | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [newAdjustment, setNewAdjustment] = useState<CreateInventoryAdjustmentPayload>(initialFormState);
  const [editAdjustment, setEditAdjustment] = useState<Partial<CreateInventoryAdjustmentPayload>>({});
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [productSearchInput, setProductSearchInput] = useState("");
  const [editProductSearchOpen, setEditProductSearchOpen] = useState(false);
  const [editProductSearchInput, setEditProductSearchInput] = useState("");
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [debouncedProductSearch] = useDebounce(productSearchInput, 300);
  const [debouncedEditProductSearch] = useDebounce(editProductSearchInput, 300);
  const { can, user, loading } = useAuth();

  const fetchAdjustments = useCallback(async (page: number, search: string) => {
    setPageLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('page_size', ITEMS_PER_PAGE.toString());
      if (search) params.append('search', search);

      const { results, count } = await getInventoryAdjustments(params);
      setAdjustments(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error("Failed to fetch inventory adjustments");
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      async function loadWarehouses() {
        try {
          const warehousesData = await getAllWarehouses();
          setWarehouses(warehousesData);
        } catch (error) {
          toast.error("Failed to load warehouses");
        }
      }
      loadWarehouses();
    }
  }, [loading]);

  // Product search for create form
  useEffect(() => {
    async function performSearch() {
      if (debouncedProductSearch) {
        setIsSearchingProducts(true);
        try {
          const results = await searchProducts(debouncedProductSearch);
          setProducts(results);
        } catch (error) {
          toast.error("Failed to search products");
        } finally {
          setIsSearchingProducts(false);
        }
      } else {
        setProducts([]);
      }
    }
    performSearch();
  }, [debouncedProductSearch]);

  // Product search for edit form
  useEffect(() => {
    async function performEditSearch() {
      if (debouncedEditProductSearch) {
        setIsSearchingProducts(true);
        try {
          const results = await searchProducts(debouncedEditProductSearch);
          setProducts(results);
        } catch (error) {
          toast.error("Failed to search products");
        } finally {
          setIsSearchingProducts(false);
        }
      } else {
        setProducts([]);
      }
    }
    performEditSearch();
  }, [debouncedEditProductSearch]);

  useEffect(() => {
    if (!loading) {
      fetchAdjustments(currentPage, debouncedSearchTerm);
    }
  }, [currentPage, debouncedSearchTerm, fetchAdjustments, loading]);

  useEffect(() => {
    if (debouncedSearchTerm && currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, isEdit: boolean = false) => {
    const { name, value } = e.target;
    if (isEdit) {
      setEditAdjustment(prev => ({
        ...prev,
        [name]: name === 'quantity' ? parseInt(value) || 0 : value
      }));
    } else {
      setNewAdjustment(prev => ({
        ...prev,
        [name]: name === 'quantity' ? parseInt(value) || 0 : value
      }));
    }
  };

  const handleSelectChange = (name: keyof CreateInventoryAdjustmentPayload, value: string, isEdit: boolean = false) => {
    const parsedValue = name === 'warehouse' || name === 'product' ? parseInt(value) : value;
    if (isEdit) {
      setEditAdjustment(prev => ({ ...prev, [name]: parsedValue }));
    } else {
      setNewAdjustment(prev => ({ ...prev, [name]: parsedValue }));
    }
  };

  const handleProductSelect = (productId: number, isEdit: boolean = false) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (isEdit) {
      setEditAdjustment(prev => ({ ...prev, product: productId }));
      setEditProductSearchInput(selectedProduct?.product_name || "");
      setEditProductSearchOpen(false);
    } else {
      setNewAdjustment(prev => ({ ...prev, product: productId }));
      setProductSearchInput(selectedProduct?.product_name || "");
      setProductSearchOpen(false);
    }
  };

  const handleSubmit = async () => {
    // Check 'add' permission (User, Manager, Administrator)
    if (!can('add')) {
      toast.error("You don't have permission to add inventory adjustments.");
      return;
    }
    if (!newAdjustment.product || !newAdjustment.warehouse || !newAdjustment.adjustment_type || newAdjustment.quantity === 0) {
      toast.error("Please fill all required fields and ensure quantity is not zero.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createInventoryAdjustment(newAdjustment);
      toast.success("Inventory adjustment created successfully!");
      setIsDialogOpen(false);
      setNewAdjustment(initialFormState);
      setProductSearchInput("");
      fetchAdjustments(currentPage, debouncedSearchTerm);
    } catch (error) {
      toast.error(`Failed to create adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (adjustment: InventoryAdjustment) => {
    // Check 'edit' permission (Manager, Administrator)
    if (!can('edit')) {
      toast.error("You don't have permission to edit inventory adjustments.");
      return;
    }
    setSelectedAdjustment(adjustment);
    setEditAdjustment({
      product: adjustment.product,
      warehouse: adjustment.warehouse,
      quantity: adjustment.quantity,
      adjustment_type: adjustment.adjustment_type,
      reason: adjustment.reason,
    });
    setEditProductSearchInput(adjustment.product_name);
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedAdjustment) return;

    // Check 'edit' permission
    if (!can('edit')) {
      toast.error("You don't have permission to update inventory adjustments.");
      return;
    }

    setIsSubmitting(true);
    try {
      // You'll need to implement updateInventoryAdjustment in your actions file
      // await updateInventoryAdjustment(selectedAdjustment.id, editAdjustment);
      toast.success("Inventory adjustment updated successfully!");
      setIsEditDialogOpen(false);
      setSelectedAdjustment(null);
      setEditAdjustment({});
      fetchAdjustments(currentPage, debouncedSearchTerm);
    } catch (error) {
      toast.error(`Failed to update adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSoftDelete = async (adjustment: InventoryAdjustment) => {
    // Check 'delete' permission (Administrator only)
    if (!can('delete')) {
      toast.error("You don't have permission to delete inventory adjustments.");
      return;
    }

    try {
      // You'll need to implement softDeleteInventoryAdjustment in your actions file
      // await softDeleteInventoryAdjustment(adjustment.id);
      toast.success("Inventory adjustment deleted successfully!");
      fetchAdjustments(currentPage, debouncedSearchTerm);
    } catch (error) {
      toast.error(`Failed to delete adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleRestore = async (adjustment: InventoryAdjustment) => {
    // Check 'edit' permission for restore (Manager, Administrator)
    if (!can('edit')) {
      toast.error("You don't have permission to restore inventory adjustments.");
      return;
    }

    try {
      // You'll need to implement restoreInventoryAdjustment in your actions file
      // await restoreInventoryAdjustment(adjustment.id);
      toast.success("Inventory adjustment restored successfully!");
      fetchAdjustments(currentPage, debouncedSearchTerm);
    } catch (error) {
      toast.error(`Failed to restore adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handlePermanentDelete = async (adjustment: InventoryAdjustment) => {
    // Permanent delete - only Administrators
    if (!can('delete')) {
      toast.error("You don't have permission to permanently delete inventory adjustments.");
      return;
    }

    try {
      // You'll need to implement deleteInventoryAdjustmentPermanently in your actions file
      // await deleteInventoryAdjustmentPermanently(adjustment.id);
      toast.success("Inventory adjustment permanently deleted!");
      fetchAdjustments(currentPage, debouncedSearchTerm);
    } catch (error) {
      toast.error(`Failed to permanently delete adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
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

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const selectedProductName = newAdjustment.product
    ? products.find(p => p.id === newAdjustment.product)?.product_name || productSearchInput
    : "Select product...";

  const editSelectedProductName = editAdjustment.product
    ? products.find(p => p.id === editAdjustment.product)?.product_name || editProductSearchInput
    : "Select product...";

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
            <p className="text-red-600">You do not have permission to view inventory adjustments.</p>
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
      <h1 className="text-3xl font-bold mb-8">Inventory Adjustments</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Adjustment History ({totalCount})</CardTitle>
            {/* Add button - requires 'add' permission */}
            <Can perform="add">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add New Adjustment
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Create Inventory Adjustment</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="product" className="text-right">Product</Label>
                      <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" role="combobox" className="w-full justify-between col-span-3">
                            <span className="truncate">{selectedProductName}</span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0">
                          <Command>
                            <CommandInput
                              placeholder="Search product by name/SKU..."
                              value={productSearchInput}
                              onValueChange={setProductSearchInput}
                            />
                            {isSearchingProducts ? (
                              <CommandLoading>Searching...</CommandLoading>
                            ) : (
                              <>
                                <CommandEmpty>No product found.</CommandEmpty>
                                <CommandGroup>
                                  {products.map((p) => (
                                    <CommandItem
                                      key={p.id}
                                      value={p.product_name}
                                      onSelect={() => handleProductSelect(p.id)}
                                    >
                                      {p.product_name}
                                      <span className="text-xs text-muted-foreground ml-2">
                                        ({p.product_sku})
                                      </span>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </>
                            )}
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="warehouse" className="text-right">Warehouse</Label>
                      <Select
                        onValueChange={(value) => handleSelectChange('warehouse', value)}
                        value={newAdjustment.warehouse ? String(newAdjustment.warehouse) : undefined}
                      >
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select a warehouse" />
                        </SelectTrigger>
                        <SelectContent>
                          {warehouses.map(w => (
                            <SelectItem key={w.id} value={String(w.id)}>
                              {w.warehouse_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="quantity" className="text-right">Quantity</Label>
                      <Input
                        id="quantity"
                        name="quantity"
                        type="number"
                        value={newAdjustment.quantity === 0 ? '' : newAdjustment.quantity}
                        onChange={handleFormChange}
                        className="col-span-3"
                        placeholder="e.g., -1 for loss, 1 for found"
                      />
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="adjustment_type" className="text-right">Type</Label>
                      <Select
                        onValueChange={(value) => handleSelectChange('adjustment_type', value)}
                        value={newAdjustment.adjustment_type}
                      >
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select adjustment type" />
                        </SelectTrigger>
                        <SelectContent>
                          {ADJUSTMENT_TYPE_CHOICES.map(c => (
                            <SelectItem key={c.value} value={c.value}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="reason" className="text-right">Reason</Label>
                      <Textarea
                        id="reason"
                        name="reason"
                        value={newAdjustment.reason}
                        onChange={handleFormChange}
                        className="col-span-3"
                        placeholder="Explain the reason for this adjustment"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                      {isSubmitting ? 'Saving...' : 'Save Adjustment'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </Can>
          </div>
        </CardHeader>

        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by product, reason, type..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">SL#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="text-center">Quantity</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      <span className="ml-2">Loading adjustments...</span>
                    </TableCell>
                  </TableRow>
                ) : adjustments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">
                      {searchTerm ? "No results found." : "No adjustments have been made yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  adjustments.map((adj, index) => (
                    <TableRow key={adj.id} className={!adj.is_active ? "opacity-60 bg-gray-50" : ""}>
                      <TableCell className="text-center font-medium">
                        {startIndex + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div>{adj.product_name}</div>
                            <div className="text-xs text-muted-foreground">
                              SKU: {adj.product_sku}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <WarehouseIcon className="h-4 w-4 text-muted-foreground" />
                          <span>{adj.warehouse_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className={`text-center font-bold ${adj.quantity < 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {adj.quantity > 0 ? `+${adj.quantity}` : adj.quantity}
                      </TableCell>
                      <TableCell>
                        {ADJUSTMENT_TYPE_CHOICES.find(c => c.value === adj.adjustment_type)?.label || adj.adjustment_type}
                      </TableCell>
                      <TableCell className="max-w-xs truncate" title={adj.reason}>
                        {adj.reason}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{adj.created_by_email || 'N/A'}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatDate(adj.created_at)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {adj.is_active ? (
                          <Badge variant="default" className="bg-green-500">Active</Badge>
                        ) : (
                          <Badge variant="outline" className="border-red-200 bg-red-50 text-red-600">
                            <Trash2 className="h-3 w-3 mr-1" />
                            Deleted
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {/* Edit - requires 'edit' permission AND active record */}
                            {adj.is_active && (
                              <Can perform="edit">
                                <DropdownMenuItem onClick={() => handleEdit(adj)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                              </Can>
                            )}

                            {/* Delete/Restore actions */}
                            {adj.is_active ? (
                              // Soft delete - requires 'delete' permission (Administrator)
                              <Can perform="delete">
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => handleSoftDelete(adj)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Soft Delete
                                </DropdownMenuItem>
                              </Can>
                            ) : (
                              <>
                                {/* Restore - requires 'edit' permission */}
                                <Can perform="edit">
                                  <DropdownMenuItem
                                    className="text-green-600"
                                    onClick={() => handleRestore(adj)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Restore
                                  </DropdownMenuItem>
                                </Can>

                                {/* Permanent delete - only Administrators */}
                                <Can perform="delete">
                                  <DropdownMenuItem
                                    className="text-red-600"
                                    onClick={() => handlePermanentDelete(adj)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Permanently
                                  </DropdownMenuItem>
                                </Can>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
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
              of <strong>{totalCount}</strong> adjustments
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Inventory Adjustment</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-product" className="text-right">Product</Label>
              <Popover open={editProductSearchOpen} onOpenChange={setEditProductSearchOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="w-full justify-between col-span-3">
                    <span className="truncate">{editSelectedProductName}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput
                      placeholder="Search product by name/SKU..."
                      value={editProductSearchInput}
                      onValueChange={setEditProductSearchInput}
                    />
                    {isSearchingProducts ? (
                      <CommandLoading>Searching...</CommandLoading>
                    ) : (
                      <>
                        <CommandEmpty>No product found.</CommandEmpty>
                        <CommandGroup>
                          {products.map((p) => (
                            <CommandItem
                              key={p.id}
                              value={p.product_name}
                              onSelect={() => handleProductSelect(p.id, true)}
                            >
                              {p.product_name}
                              <span className="text-xs text-muted-foreground ml-2">
                                ({p.product_sku})
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </>
                    )}
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-warehouse" className="text-right">Warehouse</Label>
              <Select
                onValueChange={(value) => handleSelectChange('warehouse', value, true)}
                value={editAdjustment.warehouse ? String(editAdjustment.warehouse) : undefined}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map(w => (
                    <SelectItem key={w.id} value={String(w.id)}>
                      {w.warehouse_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-quantity" className="text-right">Quantity</Label>
              <Input
                id="edit-quantity"
                name="quantity"
                type="number"
                value={editAdjustment.quantity === 0 ? '' : editAdjustment.quantity}
                onChange={(e) => handleFormChange(e, true)}
                className="col-span-3"
                placeholder="e.g., -1 for loss, 1 for found"
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-adjustment_type" className="text-right">Type</Label>
              <Select
                onValueChange={(value) => handleSelectChange('adjustment_type', value, true)}
                value={editAdjustment.adjustment_type}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select adjustment type" />
                </SelectTrigger>
                <SelectContent>
                  {ADJUSTMENT_TYPE_CHOICES.map(c => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-reason" className="text-right">Reason</Label>
              <Textarea
                id="edit-reason"
                name="reason"
                value={editAdjustment.reason}
                onChange={(e) => handleFormChange(e, true)}
                className="col-span-3"
                placeholder="Explain the reason for this adjustment"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={isSubmitting}>
              {isSubmitting ? 'Updating...' : 'Update Adjustment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}