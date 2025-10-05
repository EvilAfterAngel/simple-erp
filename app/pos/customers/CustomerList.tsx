"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, MoreHorizontal, Edit, Trash2, Plus, Check, X, Phone, Home, Hash, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "./actions/customersaction";
import { Customer, PaginatedResponse } from "./types/customerTypes";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import Link from "next/link";

const initialFormData = {
  title: "Mr",
  customer_name: "",
  phone_number1: "",
  phone_number2: "",
  address: "",
  post_code: "",
  city: "",
  house_or_flat_no: "",
  is_active: true
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(initialFormData);
  const [editData, setEditData] = useState(initialFormData);

  const [currentPage, setCurrentPage] = useState(1);
  const [paginationInfo, setPaginationInfo] = useState<Omit<PaginatedResponse<any>, 'results'>>({
    count: 0,
    next: null,
    previous: null,
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [refetchTrigger, setRefetchTrigger] = useState(0);

  const PAGE_SIZE = 10;

  // --- START OF FIX ---

  // HOOK 1: This hook ONLY debounces the user's input.
  // It only depends on the raw `searchQuery`.
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500); // 500ms delay
    return () => clearTimeout(timerId);
  }, [searchQuery]);

  // HOOK 2: This hook ONLY resets the page number when a new search is performed.
  // It depends on the `debouncedSearchQuery`.
  useEffect(() => {
    // This check is important to prevent resetting on the initial page load
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchQuery]);

  // --- END OF FIX ---


  // Main data fetching hook - this is correct.
  useEffect(() => {
    const doFetch = async () => {
      setLoading(true);
      try {
        const filters = {
          page: currentPage,
          page_size: PAGE_SIZE,
          search: debouncedSearchQuery || undefined,
        };

        const response = await getCustomers(filters);

        setCustomers(response.results || []);
        setPaginationInfo({
          count: response.count || 0,
          next: response.next || null,
          previous: response.previous || null,
        });
      } catch (error) {
        toast.error("Failed to fetch customers");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    doFetch();
  }, [currentPage, debouncedSearchQuery, refetchTrigger, PAGE_SIZE]);

  const triggerRefetch = () => setRefetchTrigger(prev => prev + 1);
  const totalCount = paginationInfo.count;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const handleAddClick = () => {
    setShowForm(true);
    setEditingId(null);
    setFormData(initialFormData);
  };

  const startEditing = (customer: Customer) => {
    setEditingId(customer.id);
    setShowForm(false);
    setEditData({
      title: customer.title || "Mr",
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
  const handleCancelAdd = () => setShowForm(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSelectChange = (name: string, value: string) => {
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (checked: boolean) => {
    setFormData(prev => ({ ...prev, is_active: checked }));
  };

  const handleEditCheckboxChange = (checked: boolean) => {
    setEditData(prev => ({ ...prev, is_active: checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_name.trim() || !formData.phone_number1.trim() || !formData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    try {
      await createCustomer({
        ...formData,
        phone_number2: formData.phone_number2 || null,
        post_code: formData.post_code || null,
        city: formData.city || null,
        house_or_flat_no: formData.house_or_flat_no || null
      });
      setShowForm(false);
      toast.success("Customer added successfully!");
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        triggerRefetch();
      }
    } catch (error) {
      toast.error(`Failed to add customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error(error);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editData.customer_name.trim() || !editData.phone_number1.trim() || !editData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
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
    } catch (error) {
      console.error("Update error details:", error);
      toast.error(`Failed to update customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCustomer(id);
      toast.success("Customer deleted successfully!");
      if (customers.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        triggerRefetch();
      }
    } catch (error) {
      toast.error(`Failed to delete customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error(error);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };
  
  // --- NEW: Helper function for generating page numbers ---
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Customer Management
        </h1>

        <Card> {/* Wrap the content in a Card for consistent styling */}
          <CardContent className="pt-6">
            <div className="flex justify-between items-center mb-4">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by name, phone, address..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="pl-8"
                />
              </div>
              <Button size="sm" onClick={handleAddClick}>
                <Plus className="mr-2 h-4 w-4" /> Add New
              </Button>
            </div>
          </CardContent>

          {showForm && (
             <Card className="border-x-0 rounded-none shadow-none"> {/* Adjust styling for inner form */}
              <CardHeader>
                <CardTitle>Add New Customer</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    {/* Your form fields are perfect, no changes needed */}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Select 
                        value={formData.title}
                        onValueChange={(value) => handleSelectChange("title", value)}
                      >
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
                      <Input id="customer_name" name="customer_name" value={formData.customer_name} onChange={handleInputChange} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone_number1">Primary Phone *</Label>
                      <Input id="phone_number1" name="phone_number1" value={formData.phone_number1} onChange={handleInputChange} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone_number2">Secondary Phone</Label>
                      <Input id="phone_number2" name="phone_number2" value={formData.phone_number2} onChange={handleInputChange} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address *</Label>
                      <Input id="address" name="address" value={formData.address} onChange={handleInputChange} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="house_or_flat_no">House/Flat No</Label>
                      <Input id="house_or_flat_no" name="house_or_flat_no" value={formData.house_or_flat_no} onChange={handleInputChange} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input id="city" name="city" value={formData.city} onChange={handleInputChange} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="post_code">Post Code</Label>
                      <Input id="post_code" name="post_code" value={formData.post_code} onChange={handleInputChange} />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox id="is_active" checked={formData.is_active} onCheckedChange={(checked) => handleCheckboxChange(checked as boolean)} />
                    <Label htmlFor="is_active">Active Customer</Label>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 py-2">
                  <Button type="button" variant="outline" onClick={handleCancelAdd}>Cancel</Button>
                  <Button type="submit">Save</Button>
                </CardFooter>
              </form>
            </Card>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {/* Your TableHeader is perfect */}
                 <TableRow>
                  <TableHead>SL#</TableHead> 
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Your TableBody logic is perfect, no changes needed */}
                {loading && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center">
                        <div className="flex justify-center items-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                      </TableCell>
                    </TableRow>
                )}
                {!loading && customers.length > 0 && customers.map((customer, index) => {
                  const serialNumber = (currentPage - 1) * PAGE_SIZE + index + 1;
                  return (
                    <TableRow key={customer.id}>
                      <TableCell><span className="font-mono text-muted-foreground">{serialNumber}</span></TableCell>
                      <TableCell className="font-medium">
                        {editingId === customer.id ? (
                           <div className="space-y-2">
                            <Label htmlFor={`title-${customer.id}`} className="text-xs">Title</Label>
                            <Select value={editData.title} onValueChange={(value) => handleEditSelectChange("title", value)}>
                              <SelectTrigger className="w-[100px]" id={`title-${customer.id}`}><SelectValue placeholder="Title" /></SelectTrigger>
                              <SelectContent><SelectItem value="Mr">Mr</SelectItem><SelectItem value="Miss">Miss</SelectItem><SelectItem value="Mrs">Mrs</SelectItem><SelectItem value="Sir">Sir</SelectItem></SelectContent>
                            </Select>
                            <Label htmlFor={`name-${customer.id}`} className="text-xs">Full Name *</Label>
                            <Input id={`name-${customer.id}`} value={editData.customer_name} onChange={handleEditInputChange} name="customer_name" className="w-full" />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <Link href={`/pos/customers/${customer.id}`} className="hover:underline cursor-pointer font-semibold">
                              {customer.title} {customer.customer_name}
                            </Link>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === customer.id ? (
                           <div className="space-y-2">
                            <Label htmlFor={`phone1-${customer.id}`} className="text-xs">Primary Phone *</Label>
                            <Input id={`phone1-${customer.id}`} value={editData.phone_number1} onChange={handleEditInputChange} name="phone_number1" className="w-full" />
                            <Label htmlFor={`phone2-${customer.id}`} className="text-xs">Secondary Phone</Label>
                            <Input id={`phone2-${customer.id}`} value={editData.phone_number2 || ""} onChange={handleEditInputChange} name="phone_number2" className="w-full" />
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{customer.phone_number1}</div>
                            {customer.phone_number2 && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Phone className="h-4 w-4" />{customer.phone_number2}</div>}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === customer.id ? (
                          <div className="space-y-2">
                            <Label htmlFor={`address-${customer.id}`} className="text-xs">Address *</Label>
                            <Input id={`address-${customer.id}`} value={editData.address} onChange={handleEditInputChange} name="address" className="w-full" />
                            <div className="grid grid-cols-3 gap-2">
                              <div className="space-y-1"><Label htmlFor={`house-${customer.id}`} className="text-xs">House/Flat</Label><Input id={`house-${customer.id}`} value={editData.house_or_flat_no || ""} onChange={handleEditInputChange} name="house_or_flat_no" placeholder="Number" /></div>
                              <div className="space-y-1"><Label htmlFor={`city-${customer.id}`} className="text-xs">City</Label><Input id={`city-${customer.id}`} value={editData.city || ""} onChange={handleEditInputChange} name="city" placeholder="City" /></div>
                              <div className="space-y-1"><Label htmlFor={`postcode-${customer.id}`} className="text-xs">Post Code</Label><Input id={`postcode-${customer.id}`} value={editData.post_code || ""} onChange={handleEditInputChange} name="post_code" placeholder="Post Code" /></div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2"><Home className="h-4 w-4 text-muted-foreground" />{customer.address}</div>
                            {(customer.house_or_flat_no || customer.city || customer.post_code) && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Hash className="h-4 w-4" />{customer.house_or_flat_no} {customer.city} {customer.post_code}</div>}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === customer.id ? (
                          <div className="flex items-center space-x-2 pt-2">
                            <Checkbox id={`is_active-${customer.id}`} checked={editData.is_active} onCheckedChange={(checked) => handleEditCheckboxChange(checked as boolean)} />
                            <Label htmlFor={`is_active-${customer.id}`}>Active</Label>
                          </div>
                        ) : (<Badge variant={customer.is_active ? "default" : "outline"}>{customer.is_active ? "Active" : "Inactive"}</Badge>)}
                      </TableCell>
                      <TableCell className="text-right">
                        {editingId === customer.id ? (
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleUpdate(customer.id)} aria-label="Save changes"><Check className="h-4 w-4 stroke-green-500" /></Button>
                            <Button variant="ghost" size="sm" onClick={cancelEditing} aria-label="Cancel editing"><X className="h-4 w-4 stroke-red-500" /></Button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0" aria-label="Open menu"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => startEditing(customer)}><Edit className="mr-2 h-4 w-4" /><span>Edit</span></DropdownMenuItem>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild><DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Delete</span></DropdownMenuItem></AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete {customer.title} {customer.customer_name}?</AlertDialogTitle>
                                      <AlertDialogDescription>This action cannot be undone. This will permanently delete the customer.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDelete(customer.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!loading && customers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center p-8">
                      <h3 className="text-lg font-semibold">No Customers Found</h3>
                      <p className="text-sm text-muted-foreground">No results for your current search query. Try searching for something else.</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          
          {/* --- NEW: Replaced pagination section --- */}
          {totalPages > 1 && (
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing{" "}
                <strong>
                  {totalCount > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0}-
                  {Math.min(currentPage * PAGE_SIZE, totalCount)}
                </strong>{" "}
                of <strong>{totalCount}</strong> customers
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage(currentPage - 1); }}
                      aria-disabled={currentPage === 1}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {getPageNumbers().map((pageNum) => (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        href="#"
                        isActive={currentPage === pageNum}
                        onClick={(e) => { e.preventDefault(); setCurrentPage(pageNum); }}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage(currentPage + 1); }}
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