// app\HR-Department\Holidays\GlobalHoliday\globalholidat.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Search, Loader2, ShieldX } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebounce } from "use-debounce";
import { usePermissions } from "@/context/PermissionContext";

import { GlobalHoliday, GlobalHolidayFormData, PaginatedGlobalHolidayResponse } from "./types/GlobalHolidayTypes";
import {
  fetchGlobalHolidays,
  fetchGlobalHolidayById,
  createGlobalHoliday,
  updateGlobalHoliday,
  deleteGlobalHoliday
} from "./actions/GlobalHolidayActions";

const ITEMS_PER_PAGE = 10;

export default function GlobalHolidaysManagement() {
  const [holidays, setHolidays] = useState<GlobalHoliday[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const { can, isLoading: permissionsLoading } = usePermissions();
  
  // State for the "Add New" form
  const [formData, setFormData] = useState<Omit<GlobalHolidayFormData, 'id'>>({ 
    name: "",
    start_date: "",
    end_date: "",
    description: "",
    is_paid: true
  });

  const [editData, setEditData] = useState<GlobalHolidayFormData>({
    name: "",
    start_date: "",
    end_date: "",
    description: "",
    is_paid: true
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  /**
   * Fetches holidays from the API.
   * @param page Current page number.
   * @param order Sorting parameter (e.g., 'name' or '-name').
   * @param search Search term.
   */
  const fetchHolidays = useCallback(async (page: number, order: string, search: string) => {
    setPageLoading(true);
    try {
      const queryParams: Record<string, string | number> = {
        page: page,
        page_size: ITEMS_PER_PAGE
      };

      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      const paginatedResponse = await fetchGlobalHolidays(queryParams);

      const { results, count } = paginatedResponse;

      if (Array.isArray(results)) {
        setHolidays(results);
        setTotalCount(count);
        setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
      } else {
        console.warn("fetchHolidays - Unexpected response format from fetchGlobalHolidays.");
      }
    } catch (error: any) {
      console.error("fetchHolidays - Failed to fetch holidays:", error);
      toast.error(`Failed to fetch holidays: ${error.message || 'Unknown error'}`);
    } finally {
      setPageLoading(false);
    }
  }, [])

  useEffect(() => {
    if (!permissionsLoading) {
        fetchHolidays(currentPage, ordering, debouncedSearchTerm);
    }
  }, [currentPage, ordering, debouncedSearchTerm, fetchHolidays, permissionsLoading]);
  
  useEffect(() => {
    setCurrentPage(1);
  }, [ordering, debouncedSearchTerm]);

  const toggleSortOrder = () => {
    let newOrdering = ordering === 'name' ? '-name' : 'name';
    setOrdering(newOrdering);
  };

  const refetchCurrentPage = () => {
    fetchHolidays(currentPage, ordering, debouncedSearchTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('add_globalholiday')) {
        toast.error("You don't have permission to add holidays.");
        return;
    }
    if (!formData.name.trim()) {
      toast.error("Holiday name is required.");
      return;
    }
    if (!formData.start_date || !formData.end_date) {
      toast.error("Start and end dates are required.");
      return;
    }
    if (formData.start_date > formData.end_date) {
        toast.error("End date cannot be before start date.");
        return;
    }

    setIsSubmitting(true);
    try {
      await createGlobalHoliday(formData);
      toast.success("Global holiday created successfully!");
      setShowForm(false);
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to create holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!can('change_globalholiday')) {
        toast.error("You don't have permission to update holidays.");
        return;
    }
    if (!editData.name.trim()) {
      toast.error("Holiday name is required.");
      return;
    }
    if (!editData.start_date || !editData.end_date) {
      toast.error("Start and end dates are required.");
      return;
    }
     if (editData.start_date > editData.end_date) {
        toast.error("End date cannot be before start date.");
        return;
    }

    setIsSubmitting(true);
    try {
      await updateGlobalHoliday(id, editData);
      toast.success("Global holiday updated successfully!");
      setEditingId(null);
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to update holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleDelete = async (id: number) => {
    if (!can('delete_globalholiday')) {
        toast.error("You don't have permission to delete holidays.");
        return;
    }
    setIsSubmitting(true);
    try {
      await deleteGlobalHoliday(id);
      toast.success("Global holiday deleted successfully!");
      if (holidays.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error: any) {
      toast.error(`Failed to delete holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddClick = () => {
    setShowForm(true);
    setEditingId(null);
    setFormData({
      name: "",
      start_date: "",
      end_date: "",
      description: "",
      is_paid: true
    });
  };

  const handleStartEditing = useCallback(async (holiday: GlobalHoliday) => {
    if (!can('change_globalholiday')) {
        toast.error("You don't have permission to edit holidays.");
        return;
    }
    setEditingId(holiday.id);
    setShowForm(false);
    try {
      const fetchedHoliday = await fetchGlobalHolidayById(holiday.id);
      setEditData({
        name: fetchedHoliday.name,
        start_date: fetchedHoliday.start_date,
        end_date: fetchedHoliday.end_date,
        description: fetchedHoliday.description || "",
        is_paid: fetchedHoliday.is_paid
      });
    } catch (error: any) {
      toast.error(`Failed to load holiday details for editing: ${error.message || 'Unknown error'}`);
      setEditingId(null);
    }
  }, [can]);

  const cancelEditing = () => {
    setEditingId(null);
  };
  const handleCancelAdd = () => {
    setShowForm(false);
  };
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    setter: React.Dispatch<React.SetStateAction<any>>
  ) => {
    const { name, value, type } = e.target;
    const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;
    setter((prev: any) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  };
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

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  if (permissionsLoading) {
    return (
        <div className="flex items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (!can('view_globalholiday')) {
      return (
          <div className="w-full max-w-7xl mx-auto mt-8 text-center">
              <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                  <div className="flex flex-col items-center gap-4">
                      <ShieldX className="h-12 w-12 text-red-600" />
                      <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                      <p className="text-red-600">You do not have permission to view global holidays.</p>
                      <Link href="/HR/dashboard">
                          <Button variant="outline">Go to HR Dashboard</Button>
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
        <h1 className="text-3xl font-bold mb-8">Global Holidays Management</h1>
        
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Global Holidays</CardTitle>
              {can('add_globalholiday') && (
                <Button size="sm" onClick={handleAddClick} disabled={isSubmitting || editingId !== null}>
                  <Plus className="mr-2 h-4 w-4" /> Add New
                </Button>
              )}
            </div>
          </CardHeader>
          
          {/* Search Bar */}
          <div className="px-6 pb-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                type="text"
                placeholder="Search holidays by name..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          {/* Add New Holiday Form */}
          {showForm && can('add_globalholiday') && ( 
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 border-t pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="form-name">Holiday Name *</Label>
                    <Input 
                      id="form-name" 
                      name="name" 
                      value={formData.name} 
                      onChange={(e) => handleInputChange(e, setFormData)} 
                      required 
                      disabled={isSubmitting}
                      aria-required="true"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="form-is_paid">Paid Holiday</Label>
                    <Select 
                      value={formData.is_paid ? "true" : "false"} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, is_paid: value === "true" }))}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select paid status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="form-start_date">Start Date *</Label>
                    <Input 
                      id="form-start_date" 
                      name="start_date" 
                      type="date" 
                      value={formData.start_date} 
                      onChange={(e) => handleInputChange(e, setFormData)} 
                      required 
                      disabled={isSubmitting}
                      aria-required="true"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="form-end_date">End Date *</Label>
                    <Input 
                      id="form-end_date" 
                      name="end_date" 
                      type="date" 
                      value={formData.end_date} 
                      onChange={(e) => handleInputChange(e, setFormData)} 
                      required 
                      disabled={isSubmitting}
                      aria-required="true"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="form-description">Description</Label>
                  <Textarea 
                    id="form-description" 
                    name="description" 
                    value={formData.description} 
                    onChange={(e) => handleInputChange(e, setFormData)} 
                    disabled={isSubmitting}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2 py-2">
                <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Holiday"}
                </Button>
              </CardFooter>
            </form> 
          )}
          
          {/* Holidays Table */}
          <CardContent className="p-0">
            <div className="rounded-md border-t">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">SL#</TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={toggleSortOrder} className="px-1 h-8">
                        Holiday Name
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                        {ordering === 'name' && <span className="ml-1 text-xs">(A-Z)</span>}
                        {ordering === '-name' && <span className="ml-1 text-xs">(Z-A)</span>}
                      </Button>
                    </TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead className="text-center">Paid</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <div className="flex items-center justify-center space-x-2">
                           <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600"></div>
                           <span>Loading holidays...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : holidays.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        {searchTerm ? "No holidays match your search criteria." : "No global holidays have been added yet."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    holidays.map((holiday, index) => (
                      <TableRow key={holiday.id}>
                        <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                        
                        {/* Holiday Name Cell (Editable or Display) */}
                        <TableCell className="font-medium">
                          {editingId === holiday.id && can('change_globalholiday') ? ( 
                            <div className="space-y-2">
                              <Label htmlFor={`edit-name-${holiday.id}`} className="text-xs">Holiday Name *</Label>
                              <Input 
                                id={`edit-name-${holiday.id}`} 
                                name="name" 
                                value={editData.name} 
                                onChange={(e) => handleInputChange(e, setEditData)} 
                                required 
                                disabled={isSubmitting}
                                aria-required="true"
                              />
                            </div> 
                          ) : ( 
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span>{holiday.name}</span>
                            </div> 
                          )}
                        </TableCell>
                        
                        {/* Dates Cell (Editable or Display) */}
                        <TableCell>
                          {editingId === holiday.id && can('change_globalholiday') ? (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label htmlFor={`edit-start-${holiday.id}`} className="text-xs">Start</Label>
                                <Input 
                                  id={`edit-start-${holiday.id}`} 
                                  type="date" 
                                  value={editData.start_date} 
                                  onChange={(e) => handleInputChange(e, setEditData)} 
                                  name="start_date" 
                                  disabled={isSubmitting}
                                />
                              </div>
                              <div>
                                <Label htmlFor={`edit-end-${holiday.id}`} className="text-xs">End</Label>
                                <Input 
                                  id={`edit-end-${holiday.id}`} 
                                  type="date" 
                                  value={editData.end_date} 
                                  onChange={(e) => handleInputChange(e, setEditData)} 
                                  name="end_date" 
                                  disabled={isSubmitting}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col">
                              <span>{formatDate(holiday.start_date)}</span>
                              {holiday.start_date !== holiday.end_date && (
                                <>
                                  <span className="text-xs text-muted-foreground">to</span>
                                  <span>{formatDate(holiday.end_date)}</span>
                                </>
                              )}
                            </div>
                          )}
                        </TableCell>
                        
                        {/* Paid Status Cell (Editable or Display) */}
                        <TableCell className="text-center">
                          {editingId === holiday.id && can('change_globalholiday') ? (
                            <Select 
                              value={editData.is_paid ? "true" : "false"} 
                              onValueChange={(value) => setEditData(prev => ({ ...prev, is_paid: value === "true" }))}
                              disabled={isSubmitting}
                            >
                              <SelectTrigger className="w-20 mx-auto h-8">
                                <SelectValue placeholder="Paid" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Yes</SelectItem>
                                <SelectItem value="false">No</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs ${holiday.is_paid ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                              {holiday.is_paid ? 'Paid' : 'Unpaid'}
                            </span>
                          )}
                        </TableCell>
                        
                        {/* Actions Cell */}
                        <TableCell className="text-right">
                          {editingId === holiday.id ? ( 
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleUpdate(holiday.id)} disabled={isSubmitting} aria-label="Save changes">
                                <Check className="h-4 w-4 stroke-green-500" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting} aria-label="Cancel editing">
                                <X className="h-4 w-4 stroke-red-500" />
                              </Button>
                            </div> 
                          ) : ( 
                            <div className="flex justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting} aria-label="Holiday actions">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {can('change_globalholiday') && (
                                    <DropdownMenuItem onClick={() => handleStartEditing(holiday)} disabled={isSubmitting}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      <span>Edit</span>
                                    </DropdownMenuItem>
                                  )}
                                  {can('delete_globalholiday') && (
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <DropdownMenuItem className="text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400" onSelect={(e) => e.preventDefault()} disabled={isSubmitting}>
                                          <Trash2 className="mr-2 h-4 w-4" />
                                          <span>Delete</span>
                                        </DropdownMenuItem>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Delete "{holiday.name}"?</AlertDialogTitle>
                                          <AlertDialogDescription>Are you sure you want to delete this global holiday? This action cannot be undone.</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDelete(holiday.id)} className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800">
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
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          
          {/* Pagination */}
          {totalPages > 1 && ( 
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing{" "}
                <strong>
                  {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                </strong>{" "}
                of <strong>{totalCount}</strong> holidays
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
                  {getPageNumbers().map((pageNum) => (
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
                  ))}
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
        </Card>
      </div>
    </div>
  );
}