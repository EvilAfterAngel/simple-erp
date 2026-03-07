// app\HR-Department\Holidays\GlobalHoliday\globalholiday.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowLeft, 
  Search, 
  XCircle, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  Calendar,
  Plus,
  Edit,
  Trash2,
  ArrowUpDown,
  ShieldX,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedCallback } from "use-debounce";
import { useAuth } from "@/context/AuthContext";

import { GlobalHoliday, GlobalHolidayFormData, PaginatedGlobalHolidayResponse } from "./types/GlobalHolidayTypes";
import {
  fetchGlobalHolidays,
  fetchGlobalHolidayById,
  createGlobalHoliday,
  updateGlobalHoliday,
  deleteGlobalHoliday
} from "./actions/GlobalHolidayActions";

const ITEMS_PER_PAGE = 10;

const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
  if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function GlobalHolidaysManagement() {
  const [holidays, setHolidays] = useState<GlobalHoliday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<'name' | '-name'>('name');
  const { can, user, loading: authLoading } = useAuth();
  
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

  const fetchHolidaysData = useCallback(async () => {
    if (authLoading) return;
    
    setIsLoading(true);
    try {
      const queryParams: Record<string, string | number> = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        ordering: sortOrder
      };

      if (search) queryParams.search = search;

      const response = await fetchGlobalHolidays(queryParams);

      if (response && response.results) {
        setHolidays(response.results);
        setTotalCount(response.count);
      } else {
        console.warn("Unexpected response format from fetchGlobalHolidays.");
        setHolidays([]);
        setTotalCount(0);
      }
    } catch (error: any) {
      console.error("Failed to fetch holidays:", error);
      toast.error(`Failed to fetch holidays: ${error.message || 'Unknown error'}`);
      setHolidays([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, search, sortOrder, authLoading]);

  useEffect(() => {
    fetchHolidaysData();
  }, [fetchHolidaysData]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setCurrentPage(1);
  }, 500);

  const resetFilters = () => {
    setSearch("");
    setSortOrder('name');
    setCurrentPage(1);
  };

  const toggleSort = () => {
    setSortOrder(prev => prev === 'name' ? '-name' : 'name');
    setCurrentPage(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('add')) {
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
      setFormData({ name: "", start_date: "", end_date: "", description: "", is_paid: true });
      fetchHolidaysData();
    } catch (error: any) {
      toast.error(`Failed to create holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!can('change')) {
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
      fetchHolidaysData();
    } catch (error: any) {
      toast.error(`Failed to update holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!can('delete')) {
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
        fetchHolidaysData();
      }
    } catch (error: any) {
      toast.error(`Failed to delete holiday: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEditing = useCallback(async (holiday: GlobalHoliday) => {
    if (!can('change')) {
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

  const handleCancelAdd = () => setShowForm(false);
  const cancelEditing = () => setEditingId(null);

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

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const pageNumbers = generatePagination(currentPage, totalPages);

  // Permission check loading
  if (authLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Checking permissions...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Permission denied
  if (!can('view')) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex flex-col justify-center items-center h-64 p-4">
            <ShieldX className="h-12 w-12 text-red-600 mb-4" />
            <p className="text-lg font-medium text-red-600">Access Denied</p>
            <p className="text-muted-foreground mb-4">You do not have permission to view global holidays.</p>
            <Button asChild>
              <Link href="/HR/dashboard">Go to HR Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && !holidays.length) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Loading global holidays...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <Toaster />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Global Holidays</h1>
            <p className="text-muted-foreground">Manage company-wide holidays</p>
          </div>
        </div>
        {can('add') && (
          <Button onClick={() => setShowForm(!showForm)} className="hidden sm:flex">
            <Plus className="mr-2 h-4 w-4" />
            {showForm ? 'Cancel' : 'Add Holiday'}
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search holidays..."
              className="pl-10"
              value={search}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>
          
          {/* Add more filters here if needed */}
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
        
        <div className="flex justify-between items-center">
          {can('add') && (
            <Button onClick={() => setShowForm(!showForm)} className="sm:hidden">
              <Plus className="mr-2 h-4 w-4" />
              {showForm ? 'Cancel' : 'Add Holiday'}
            </Button>
          )}
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2 ml-auto">
            <XCircle className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Add Holiday Form */}
      {showForm && can('add') && (
        <div className="border rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Add New Holiday</h3>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Holiday Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange(e, setFormData)}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Paid Holiday</Label>
                  <Select 
                    value={formData.is_paid ? "true" : "false"} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, is_paid: value === "true" }))}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Paid</SelectItem>
                      <SelectItem value="false">Unpaid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date *</Label>
                  <Input
                    id="start_date"
                    name="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => handleInputChange(e, setFormData)}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date *</Label>
                  <Input
                    id="end_date"
                    name="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => handleInputChange(e, setFormData)}
                    required
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange(e, setFormData)}
                  disabled={isSubmitting}
                  rows={3}
                />
              </div>
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Holiday"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="border rounded-lg">
        <div className="relative">
          {isLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating holidays...</p>
              </div>
            </div>
          )}
          
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">SL#</TableHead>
                <TableHead className="cursor-pointer hover:bg-muted" onClick={toggleSort}>
                  <div className="flex items-center">
                    Holiday Name
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-center">Paid</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {holidays.length > 0 ? (
                holidays.map((holiday, index) => (
                  <TableRow key={holiday.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{holiday.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{formatDate(holiday.start_date)}</span>
                        {holiday.start_date !== holiday.end_date && (
                          <>
                            <span className="text-xs text-muted-foreground">to</span>
                            <span>{formatDate(holiday.end_date)}</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        holiday.is_paid 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {holiday.is_paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {can('change') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartEditing(holiday)}
                            disabled={isSubmitting}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        {can('delete') && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" disabled={isSubmitting}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete "{holiday.name}"?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDelete(holiday.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No holidays found matching your filters
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-sm text-muted-foreground">
          Showing {totalCount > 0 ? Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, totalCount) : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} holidays
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage - 1)} 
              disabled={currentPage === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            {pageNumbers.map((page, index) =>
              page === '...' ? (
                <span key={index} className="px-1 text-muted-foreground">...</span>
              ) : (
                <Button
                  key={index}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page as number)}
                  disabled={isLoading}
                  className="h-8 w-8 p-0"
                >
                  {page}
                </Button>
              )
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage + 1)} 
              disabled={currentPage === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}