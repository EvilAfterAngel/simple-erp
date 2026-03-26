// app\(protected)\Sale\customers\customerList.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User as UserIcon, MoreHorizontal, Edit, Trash2, Plus, Check, X, Phone, Home, Hash, Search, Loader2, Eye, ArrowLeft, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Customer } from "./types/CustomerTypes";
import { useDebounce } from "use-debounce";
import { createCustomer, deleteCustomer, getCustomers, updateCustomer, restoreCustomer } from "./actions/customers";
import { useAuth } from "@/context/AuthContext";

const initialFormData = {
  title: "",
  customer_name: "",
  phone_number1: "",
  phone_number2: "",
  address: "",
  post_code: "",
  city: "",
  house_or_flat_no: "",
  is_active: true
};

const PAGE_SIZE = 10;

export default function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(initialFormData);
  const [editData, setEditData] = useState(initialFormData);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  
  const { can, user, loading: isUserLoading } = useAuth();

  // Permissions
  const canCreateCustomer = can('add');
  const canViewCustomerDetails = can('view');
  const canEditCustomer = can('change');
  const canDeleteCustomer = can('delete');
  const canRestoreCustomer = can('change'); // Restore uses same permission as edit

  const showActionsColumn = canEditCustomer || canDeleteCustomer || canViewCustomerDetails || canRestoreCustomer;

  // Reset to page 1 when search changes
  useEffect(() => {
    if (currentPage !== 1 && debouncedSearchQuery !== searchQuery) {
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery, searchQuery, currentPage]);

  // Fetch customers
  const fetchCustomers = useCallback(async (page: number, search: string) => {
    setLoading(true);
    try {
      const filters = {
        page: page,
        page_size: PAGE_SIZE,
        search: search || undefined,
      };
      const response = await getCustomers(filters);
      setCustomers(response.results || []);
      setTotalCount(response.count || 0);
      setTotalPages(Math.ceil((response.count || 0) / PAGE_SIZE));
    } catch (error: any) {
      toast.error("Failed to fetch customers", {
        description: error?.message || "Please try again"
      });
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers(currentPage, debouncedSearchQuery);
  }, [currentPage, debouncedSearchQuery, refetchTrigger, fetchCustomers]);

  // Loading state for auth
  if (isUserLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const triggerRefetch = () => setRefetchTrigger(prev => prev + 1);

  // Add customer
  const handleAddClick = () => {
    setShowForm(true);
    setEditingId(null);
    setFormData(initialFormData);
  };

  const handleCancelAdd = () => setShowForm(false);

  // Edit customer
  const startEditing = (customer: Customer) => {
    setEditingId(customer.id);
    setShowForm(false);
    setEditData({
      title: customer.title || "",
      customer_name: customer.customer_name,
      phone_number1: customer.phone_number1,
      phone_number2: customer.phone_number2 || "",
      address: customer.address,
      post_code: customer.post_code || "",
      city: customer.city || "",
      house_or_flat_no: customer.house_or_flat_no || "",
      is_active: customer.is_active
    });
  };

  const cancelEditing = () => setEditingId(null);

  // Input handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (editingId) {
      setEditData(prev => ({ ...prev, [name]: value }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    if (editingId) {
      setEditData(prev => ({ ...prev, [name]: value }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleCheckboxChange = (checked: boolean) => {
    if (editingId) {
      setEditData(prev => ({ ...prev, is_active: checked }));
    } else {
      setFormData(prev => ({ ...prev, is_active: checked }));
    }
  };

  // Submit handlers
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_name.trim() || !formData.phone_number1.trim() || !formData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    
    setActionLoading(0); // Using 0 for create action
    try {
      await createCustomer({ 
        ...formData, 
        phone_number2: formData.phone_number2 || null, 
        post_code: formData.post_code || null, 
        city: formData.city || null, 
        house_or_flat_no: formData.house_or_flat_no || null 
      });
      setShowForm(false);
      setFormData(initialFormData);
      toast.success("Customer added successfully!");
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        triggerRefetch();
      }
    } catch (error: any) {
      toast.error(`Failed to add customer: ${error?.message || 'Unknown error'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editData.customer_name.trim() || !editData.phone_number1.trim() || !editData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    
    setActionLoading(id);
    try {
      await updateCustomer(id, { 
        ...editData, 
        phone_number2: editData.phone_number2 || null, 
        post_code: editData.post_code || null, 
        city: editData.city || null, 
        house_or_flat_no: editData.house_or_flat_no || null 
      });
      setEditingId(null);
      toast.success("Customer updated successfully!");
      triggerRefetch();
    } catch (error: any) {
      toast.error(`Failed to update customer: ${error?.message || 'Unknown error'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: number) => {
    setActionLoading(id);
    try {
      await deleteCustomer(id);
      toast.success("Customer deleted successfully!");
      if (customers.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        triggerRefetch();
      }
    } catch (error: any) {
      toast.error(`Failed to delete customer: ${error?.message || 'Unknown error'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRestore = async (id: number) => {
    setActionLoading(id);
    try {
      await restoreCustomer(id);
      toast.success("Customer restored successfully!");
      triggerRefetch();
    } catch (error: any) {
      toast.error(`Failed to restore customer: ${error?.message || 'Unknown error'}`);
    } finally {
      setActionLoading(null);
    }
  };

  // Search handler
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value);

  // Pagination
  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      
      if (currentPage <= 2) end = Math.min(totalPages - 1, 4);
      if (currentPage >= totalPages - 1) start = Math.max(2, totalPages - 3);
      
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

  const handlePageClick = (page: number) => setCurrentPage(page);

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 space-y-6">
      <Toaster />
      
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
          <Link href="/Sale/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Link>
        </Button>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">Customer Management ({totalCount})</h1>
        {canCreateCustomer && (
          <Button size="sm" onClick={handleAddClick} disabled={actionLoading !== null}>
            <Plus className="mr-2 h-4 w-4" /> Add New
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, address..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="pl-8"
            />
          </div>
        </CardHeader>

        {/* Add Form */}
        {showForm && (
          <Card className="border-x-0 rounded-none shadow-none mt-4">
            <CardHeader>
              <CardTitle>Add New Customer</CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Select value={formData.title} onValueChange={(value) => handleSelectChange("title", value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select title" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Mr">Mr</SelectItem>
                        <SelectItem value="Miss">Miss</SelectItem>
                        <SelectItem value="Mrs">Mrs</SelectItem>
                        <SelectItem value="Sir">Sir</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer_name">Full Name *</Label>
                    <Input
                      id="customer_name"
                      name="customer_name"
                      value={formData.customer_name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone_number1">Primary Phone *</Label>
                    <Input
                      id="phone_number1"
                      name="phone_number1"
                      value={formData.phone_number1}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone_number2">Secondary Phone</Label>
                    <Input
                      id="phone_number2"
                      name="phone_number2"
                      value={formData.phone_number2}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="address">Address *</Label>
                    <Input
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="house_or_flat_no">House/Flat No</Label>
                    <Input
                      id="house_or_flat_no"
                      name="house_or_flat_no"
                      value={formData.house_or_flat_no}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="post_code">Post Code</Label>
                    <Input
                      id="post_code"
                      name="post_code"
                      value={formData.post_code}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => handleCheckboxChange(checked as boolean)}
                  />
                  <Label htmlFor="is_active">Active Customer</Label>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2 py-2">
                <Button type="button" variant="outline" onClick={handleCancelAdd} disabled={actionLoading !== null}>
                  Cancel
                </Button>
                <Button type="submit" disabled={actionLoading !== null}>
                  {actionLoading === 0 ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save
                </Button>
              </CardFooter>
            </form>
          </Card>
        )}

        <CardContent className="p-0">
          <div className="rounded-md border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SL#</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Status</TableHead>
                  {showActionsColumn && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={showActionsColumn ? 7 : 6} className="text-center">
                      <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                
                {!loading && customers.map((customer, index) => {
                  const serialNumber = (currentPage - 1) * PAGE_SIZE + index + 1;
                  const isLoading = actionLoading === customer.id;
                  
                  return (
                    <TableRow key={customer.id} className={!customer.is_active ? "bg-muted/30" : ""}>
                      <TableCell>
                        <span className="font-mono text-muted-foreground">{serialNumber}</span>
                      </TableCell>
                      
                      <TableCell className="font-medium">
                        {editingId === customer.id ? (
                          <div className="space-y-2">
                            <Label htmlFor={`title-${customer.id}`} className="text-xs">Title</Label>
                            <Select
                              value={editData.title}
                              onValueChange={(value) => handleSelectChange("title", value)}
                            >
                              <SelectTrigger className="w-[100px]" id={`title-${customer.id}`}>
                                <SelectValue placeholder="Title" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Mr">Mr</SelectItem>
                                <SelectItem value="Miss">Miss</SelectItem>
                                <SelectItem value="Mrs">Mrs</SelectItem>
                                <SelectItem value="Sir">Sir</SelectItem>
                              </SelectContent>
                            </Select>
                            <Label htmlFor={`name-${customer.id}`} className="text-xs">Full Name *</Label>
                            <Input
                              id={`name-${customer.id}`}
                              value={editData.customer_name}
                              onChange={handleInputChange}
                              name="customer_name"
                              className="w-full"
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <UserIcon className="h-4 w-4 text-muted-foreground" />
                            {canViewCustomerDetails ? (
                              <Link
                                href={`/Sale/customers/${customer.id}`}
                                className="hover:underline cursor-pointer font-semibold"
                              >
                                {customer.title} {customer.customer_name}
                              </Link>
                            ) : (
                              <span className="font-semibold cursor-default">
                                {customer.title} {customer.customer_name}
                              </span>
                            )}
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {editingId === customer.id ? (
                          <div className="space-y-2">
                            <Label htmlFor={`phone1-${customer.id}`} className="text-xs">Primary Phone *</Label>
                            <Input
                              id={`phone1-${customer.id}`}
                              value={editData.phone_number1}
                              onChange={handleInputChange}
                              name="phone_number1"
                            />
                            <Label htmlFor={`phone2-${customer.id}`} className="text-xs">Secondary Phone</Label>
                            <Input
                              id={`phone2-${customer.id}`}
                              value={editData.phone_number2 || ""}
                              onChange={handleInputChange}
                              name="phone_number2"
                            />
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              {customer.phone_number1}
                            </div>
                            {customer.phone_number2 && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Phone className="h-4 w-4" />
                                {customer.phone_number2}
                              </div>
                            )}
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {editingId === customer.id ? (
                          <div className="space-y-2">
                            <Label htmlFor={`address-${customer.id}`} className="text-xs">Address *</Label>
                            <Input
                              id={`address-${customer.id}`}
                              value={editData.address}
                              onChange={handleInputChange}
                              name="address"
                            />
                            <div className="grid grid-cols-3 gap-2">
                              <div className="space-y-1">
                                <Label htmlFor={`house-${customer.id}`} className="text-xs">House/Flat</Label>
                                <Input
                                  id={`house-${customer.id}`}
                                  value={editData.house_or_flat_no || ""}
                                  onChange={handleInputChange}
                                  name="house_or_flat_no"
                                  placeholder="Number"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label htmlFor={`city-${customer.id}`} className="text-xs">City</Label>
                                <Input
                                  id={`city-${customer.id}`}
                                  value={editData.city || ""}
                                  onChange={handleInputChange}
                                  name="city"
                                  placeholder="City"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label htmlFor={`postcode-${customer.id}`} className="text-xs">Post Code</Label>
                                <Input
                                  id={`postcode-${customer.id}`}
                                  value={editData.post_code || ""}
                                  onChange={handleInputChange}
                                  name="post_code"
                                  placeholder="Post Code"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Home className="h-4 w-4 text-muted-foreground" />
                              {customer.address}
                            </div>
                            {(customer.house_or_flat_no || customer.city || customer.post_code) && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Hash className="h-4 w-4" />
                                {`${customer.house_or_flat_no || ''} ${customer.city || ''} ${customer.post_code || ''}`.trim()}
                              </div>
                            )}
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {editingId === customer.id ? (
                          <div className="flex items-center space-x-2 pt-2">
                            <Checkbox
                              id={`is_active-${customer.id}`}
                              checked={editData.is_active}
                              onCheckedChange={(checked) => handleCheckboxChange(checked as boolean)}
                            />
                            <Label htmlFor={`is_active-${customer.id}`}>Active</Label>
                          </div>
                        ) : (
                          <Badge variant={customer.is_active ? "default" : "outline"}>
                            {customer.is_active ? "Active" : "Inactive"}
                          </Badge>
                        )}
                      </TableCell>
                      
                      {showActionsColumn && (
                        <TableCell className="text-right">
                          {editingId === customer.id ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUpdate(customer.id)}
                                disabled={isLoading}
                              >
                                {isLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin stroke-green-500" />
                                ) : (
                                  <Check className="h-4 w-4 stroke-green-500" />
                                )}
                              </Button>
                              <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isLoading}>
                                <X className="h-4 w-4 stroke-red-500" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0" disabled={isLoading}>
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {canEditCustomer && (
                                    <DropdownMenuItem onClick={() => startEditing(customer)}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      <span>Edit</span>
                                    </DropdownMenuItem>
                                  )}
                                  
                                  {canViewCustomerDetails && (
                                    <Link href={`/Sale/customers/${customer.id}`} passHref>
                                      <DropdownMenuItem>
                                        <Eye className="mr-2 h-4 w-4" />
                                        <span>View Details</span>
                                      </DropdownMenuItem>
                                    </Link>
                                  )}
                                  
                                  {!customer.is_active && canRestoreCustomer && (
                                    <DropdownMenuItem onClick={() => handleRestore(customer.id)}>
                                      <RotateCcw className="mr-2 h-4 w-4" />
                                      <span>Restore</span>
                                    </DropdownMenuItem>
                                  )}
                                  
                                  {customer.is_active && canDeleteCustomer && (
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
                                          <AlertDialogTitle>
                                            Delete {customer.title} {customer.customer_name}?
                                          </AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete the customer
                                            and all associated data.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => handleDelete(customer.id)}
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
                            </div>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
                
                {!loading && customers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={showActionsColumn ? 7 : 6} className="text-center p-8">
                      <h3 className="text-lg font-semibold">No Customers Found</h3>
                      <p className="text-sm text-muted-foreground">
                        {searchQuery
                          ? "No results for your current search."
                          : "There are no customers yet."}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>
                {totalCount > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0}-
                {Math.min(currentPage * PAGE_SIZE, totalCount)}
              </strong> of <strong>{totalCount}</strong> customers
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