//app\(protected)\HR\Holidays\PaidLeave\PaidLeave.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
    MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, 
    ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, 
    Loader2, ShieldX, ArrowLeft, XCircle
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedCallback } from "use-debounce";
import { useAuth } from "@/context/AuthContext";
import { PaidLeave, PaidLeaveFormData, EmployeeListItem } from '@/app/(protected)/HR/types/HRtypes';
import { fetchPaidLeaves, createPaidLeave, updatePaidLeave, deletePaidLeave, fetchEmployees } from '@/app/(protected)/HR/actions/HRactions';

const ITEMS_PER_PAGE = 10;
const currentYear = new Date().getFullYear();

// --- Pagination Helper Function ---
const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function PaidLeaveManagement() {
  const [entitlements, setEntitlements] = useState<PaidLeave[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const { can, loading: authLoading } = useAuth();
  
  const [formData, setFormData] = useState<PaidLeaveFormData>({
    employee: null,
    year: currentYear,
    max_sick_leave: 0,
    max_annual_leave: 0,
    max_casual_leave: 0,
    max_holiday_pay: 0,
    carry_over: 0,
  });

  const [editData, setEditData] = useState<Omit<PaidLeaveFormData, 'employee' | 'year'>>({
    max_sick_leave: 0,
    max_annual_leave: 0,
    max_casual_leave: 0,
    max_holiday_pay: 0,
    carry_over: 0,
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchEntitlements = useCallback(async (page: number, search: string) => {
    setPageLoading(true);
    try {
      const queryParams: Record<string, string | number> = { page, page_size: ITEMS_PER_PAGE };
      if (search) queryParams.search = search;

      const paginatedResponse = await fetchPaidLeaves(queryParams);
      setEntitlements(paginatedResponse.results);
      setTotalCount(paginatedResponse.count);
      setTotalPages(Math.ceil(paginatedResponse.count / ITEMS_PER_PAGE));
    } catch (error: any) {
      toast.error(`Failed to fetch entitlements: ${error.message}`);
      setEntitlements([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
        fetchEntitlements(currentPage, searchTerm);
    }
  }, [currentPage, searchTerm, fetchEntitlements, authLoading]);

  useEffect(() => {
    if (!authLoading) {
        const loadEmployees = async () => {
            try {
                const employeeList = await fetchEmployees();
                setEmployees(employeeList);
            } catch (error: any) {
                toast.error(`Failed to load employees: ${error.message}`);
            }
        };
        loadEmployees();
    }
  }, [authLoading]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, 500);

  const resetFilters = () => {
    setSearchTerm("");
    setCurrentPage(1);
  };

  const refetchCurrentPage = () => {
    fetchEntitlements(currentPage, searchTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('add')) {
        toast.error("You don't have permission to add entitlements.");
        return;
    }
    if (!formData.employee) {
        toast.error("Please select an employee.");
        return;
    }
    
    setIsSubmitting(true);
    try {
      await createPaidLeave(formData);
      toast.success("Entitlement created successfully!");
      setShowForm(false);
      resetFilters();
    } catch (error: any) {
      toast.error(`Failed to create: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!can('change')) {
        toast.error("You don't have permission to update entitlements.");
        return;
    }
    setIsSubmitting(true);
    try {
      await updatePaidLeave(id, editData);
      toast.success("Entitlement updated successfully!");
      setEditingId(null);
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!can('delete')) {
        toast.error("You don't have permission to delete entitlements.");
        return;
    }
    try {
      await deletePaidLeave(id);
      toast.success("Entitlement deleted successfully!");
      if (entitlements.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error: any) {
      toast.error(`Failed to delete: ${error.message}`);
    }
  };
  
  const handleAddClick = () => {
    if (!can('add')) {
        toast.error("You don't have permission to add entitlements.");
        return;
    }
    setShowForm(true);
    setEditingId(null);
    setFormData({
        employee: null, year: currentYear,
        max_sick_leave: 10, max_annual_leave: 15,
        max_casual_leave: 5, max_holiday_pay: 0,
        carry_over: 0,
    });
  };

  const handleStartEditing = (entitlement: PaidLeave) => {
    if (!can('change')) {
        toast.error("You don't have permission to edit entitlements.");
        return;
    }
    setEditingId(entitlement.id);
    setShowForm(false);
    setEditData({
        max_sick_leave: entitlement.max_sick_leave,
        max_annual_leave: entitlement.max_annual_leave,
        max_casual_leave: entitlement.max_casual_leave,
        max_holiday_pay: entitlement.max_holiday_pay,
        carry_over: entitlement.carry_over,
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, stateSetter: Function) => {
    const { name, value } = e.target;
    stateSetter((prev: any) => ({ ...prev, [name]: value === '' ? 0 : Number(value) }));
  };

  const cancelEditing = () => setEditingId(null);
  const handleCancelAdd = () => setShowForm(false);
  
  const pageNumbers = generatePagination(currentPage, totalPages);
  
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
              <p>Loading paid leave management...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
              <div className="flex flex-col items-center gap-4 text-center">
                <ShieldX className="h-12 w-12 text-red-600" />
                <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                <p className="text-red-600">You do not have permission to view paid leave entitlements.</p>
                <Link href="/HR/dashboard">
                  <Button variant="outline">Go to HR Dashboard</Button>
                </Link>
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
            <h1 className="text-2xl font-bold">Paid Leave Management</h1>
            <p className="text-muted-foreground">Manage annual leave balances for all employees</p>
          </div>
        </div>
        {!showForm && can('add') && (
          <Button onClick={handleAddClick}>
            <Plus className="mr-2 h-4 w-4" /> Add Entitlement
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by employee email..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>
          
          {/* Empty columns to match the 5-column layout */}
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
        
        <div className="flex justify-end">
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Form (when adding new) */}
      {showForm && can('add') && (
        <Card>
          <CardHeader>
            <CardTitle>Add New Paid Leave Entitlement</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Employee *</Label>
                  <Select onValueChange={(val) => setFormData(p => ({ ...p, employee: Number(val) }))} disabled={isSubmitting}>
                    <SelectTrigger><SelectValue placeholder="Select an employee" /></SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Employees</SelectLabel>
                        {employees.map(emp => <SelectItem key={emp.id} value={String(emp.id)}>{emp.full_name} ({emp.email})</SelectItem>)}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Year *</Label>
                  <Input type="number" name="year" value={formData.year} onChange={(e) => handleInputChange(e, setFormData)} disabled={isSubmitting} />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <Label>Sick Leave</Label>
                  <Input type="number" name="max_sick_leave" value={formData.max_sick_leave} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div>
                  <Label>Annual Leave</Label>
                  <Input type="number" name="max_annual_leave" value={formData.max_annual_leave} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div>
                  <Label>Casual Leave</Label>
                  <Input type="number" name="max_casual_leave" value={formData.max_casual_leave} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div>
                  <Label>Holiday Pay</Label>
                  <Input type="number" name="max_holiday_pay" value={formData.max_holiday_pay} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div>
                  <Label>Carry Over</Label>
                  <Input type="number" name="carry_over" value={formData.carry_over} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={handleCancelAdd} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Entitlement"}</Button>
            </CardFooter>
          </form>
        </Card>
      )}

      {/* Table */}
      <div className="border rounded-lg">
        <div className="relative">
          {pageLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating entitlements...</p>
              </div>
            </div>
          )}
          
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Sick</TableHead>
                <TableHead>Annual</TableHead>
                <TableHead>Casual</TableHead>
                <TableHead>Holiday Pay</TableHead>
                <TableHead>Public Hol. Pay</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entitlements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No entitlements found matching your filters
                  </TableCell>
                </TableRow>
              ) : (
                entitlements.map(item => (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="font-medium">{item.employee_email}</div>
                    </TableCell>
                    <TableCell>{item.year}</TableCell>
                    {editingId === item.id && can('change') ? (
                      <>
                        <TableCell>
                          <Input className="h-8 w-20" type="number" value={editData.max_sick_leave} 
                            onChange={e => handleInputChange(e, setEditData)} name="max_sick_leave" />
                        </TableCell>
                        <TableCell>
                          <Input className="h-8 w-20" type="number" value={editData.max_annual_leave} 
                            onChange={e => handleInputChange(e, setEditData)} name="max_annual_leave" />
                        </TableCell>
                        <TableCell>
                          <Input className="h-8 w-20" type="number" value={editData.max_casual_leave} 
                            onChange={e => handleInputChange(e, setEditData)} name="max_casual_leave" />
                        </TableCell>
                        <TableCell>
                          <Input className="h-8 w-20" type="number" value={editData.max_holiday_pay} 
                            onChange={e => handleInputChange(e, setEditData)} name="max_holiday_pay" />
                        </TableCell>
                        <TableCell>{item.max_public_holiday_pay}</TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell>{item.max_sick_leave}</TableCell>
                        <TableCell>{item.max_annual_leave}</TableCell>
                        <TableCell>{item.max_casual_leave}</TableCell>
                        <TableCell>{item.max_holiday_pay}</TableCell>
                        <TableCell>{item.max_public_holiday_pay}</TableCell>
                      </>
                    )}
                    <TableCell className="text-right">
                      {editingId === item.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleUpdate(item.id)} disabled={isSubmitting}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting}>
                            <X className="h-4 w-4" />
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
                            {can('change') && (
                              <DropdownMenuItem onClick={() => handleStartEditing(item)}>
                                <Edit className="mr-2 h-4 w-4" />Edit
                              </DropdownMenuItem>
                            )}
                            {can('delete') && 
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem className="text-destructive" onSelect={e => e.preventDefault()}>
                                    <Trash2 className="mr-2 h-4 w-4" />Delete
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete entitlement for {item.employee_email} ({item.year})?</AlertDialogTitle>
                                    <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction className="bg-destructive" onClick={() => handleDelete(item.id)}>
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            }
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-sm text-muted-foreground">
          Showing {totalCount > 0 ? Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, totalCount) : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} entitlements
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1 || pageLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage - 1)} 
              disabled={currentPage === 1 || pageLoading}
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
                  disabled={pageLoading}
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
              disabled={currentPage === totalPages || pageLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages || pageLoading}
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