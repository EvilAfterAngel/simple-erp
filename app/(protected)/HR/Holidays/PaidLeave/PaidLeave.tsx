"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
    MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, 
    ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, Loader2, ShieldX
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebounce } from "use-debounce";
import { usePermissions } from "@/context/PermissionContext";

import { PaidLeave, PaidLeaveFormData, EmployeeListItem } from "./types/PaidLeaveTypes";
import {
  fetchPaidLeaves,
  createPaidLeave,
  updatePaidLeave,
  deletePaidLeave,
  fetchEmployees
} from "./actions/PaidLeaveActions";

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
  const { can, isLoading: permissionsLoading } = usePermissions();
  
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
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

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
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!permissionsLoading) {
        fetchEntitlements(currentPage, debouncedSearchTerm);
    }
  }, [currentPage, debouncedSearchTerm, fetchEntitlements, permissionsLoading]);

  useEffect(() => {
    if (!permissionsLoading) {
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
  }, [permissionsLoading]);

  const refetchCurrentPage = () => {
    fetchEntitlements(currentPage, debouncedSearchTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('add_paidleave')) {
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
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to create: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!can('change_paidleave')) {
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
    if (!can('delete_paidleave')) {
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
    if (!can('add_paidleave')) {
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
    if (!can('change_paidleave')) {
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
  
  const pageNumbers = generatePagination(currentPage, totalPages);
  
  if (permissionsLoading) {
    return (
        <div className="flex items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (!can('view_paidleave')) {
      return (
          <div className="w-full max-w-7xl mx-auto mt-8 text-center">
              <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                  <div className="flex flex-col items-center gap-4">
                      <ShieldX className="h-12 w-12 text-red-600" />
                      <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                      <p className="text-red-600">You do not have permission to view paid leave entitlements.</p>
                      <Link href="/HR/dashboard">
                          <Button variant="outline">Go to HR Dashboard</Button>
                      </Link>
                  </div>
              </Card>
          </div>
      );
  }

  return (
    <div className="container mx-auto py-8">
      <Toaster richColors />
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Employee Leave Entitlements</CardTitle>
              <CardDescription>Manage annual leave balances for all employees.</CardDescription>
            </div>
            {!showForm && can('add_paidleave') && <Button size="sm" onClick={handleAddClick}><Plus className="mr-2 h-4 w-4" /> Add Entitlement</Button>}
          </div>
          <div className="relative pt-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by employee email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
          </div>
        </CardHeader>
        {showForm && can('add_paidleave') && (
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 border-t pt-6">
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
                  <div><Label>Sick Leave</Label><Input type="number" name="max_sick_leave" value={formData.max_sick_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
                  <div><Label>Annual Leave</Label><Input type="number" name="max_annual_leave" value={formData.max_annual_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
                  <div><Label>Casual Leave</Label><Input type="number" name="max_casual_leave" value={formData.max_casual_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
                  <div><Label>Holiday Pay</Label><Input type="number" name="max_holiday_pay" value={formData.max_holiday_pay} onChange={(e) => handleInputChange(e, setFormData)} /></div>
                  <div><Label>Carry Over</Label><Input type="number" name="carry_over" value={formData.carry_over} onChange={(e) => handleInputChange(e, setFormData)} /></div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2 py-4 border-t">
                <Button variant="outline" type="button" onClick={() => setShowForm(false)} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Entitlement"}</Button>
              </CardFooter>
            </form>
        )}
        <CardContent className="p-0">
          <div className="rounded-b-lg border-t">
             <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="w-[80px]">Year</TableHead>
                    <TableHead className="w-[80px]">Sick</TableHead>
                    <TableHead className="w-[80px]">Annual</TableHead>
                    <TableHead className="w-[80px]">Casual</TableHead>
                    <TableHead className="w-[100px]">Holiday Pay</TableHead>
                    <TableHead className="w-[120px]">Public Hol. Pay</TableHead>
                    <TableHead className="text-right w-[100px]">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {pageLoading ? <TableRow><TableCell colSpan={8} className="text-center h-24">Loading...</TableCell></TableRow>
                    : entitlements.length === 0 ? <TableRow><TableCell colSpan={8} className="text-center h-24">No entitlements found.</TableCell></TableRow>
                    : entitlements.map(item => (
                    <TableRow key={item.id}>
                        <TableCell>
                            <div className="font-medium">{item.employee_email}</div>
                        </TableCell>
                        <TableCell>{item.year}</TableCell>
                        {editingId === item.id && can('change_paidleave') ? (
                            <>
                                <TableCell><Input className="h-8 w-20" type="number" value={editData.max_sick_leave} onChange={e => handleInputChange(e, setEditData)} name="max_sick_leave" /></TableCell>
                                <TableCell><Input className="h-8 w-20" type="number" value={editData.max_annual_leave} onChange={e => handleInputChange(e, setEditData)} name="max_annual_leave" /></TableCell>
                                <TableCell><Input className="h-8 w-20" type="number" value={editData.max_casual_leave} onChange={e => handleInputChange(e, setEditData)} name="max_casual_leave" /></TableCell>
                                <TableCell><Input className="h-8 w-20" type="number" value={editData.max_holiday_pay} onChange={e => handleInputChange(e, setEditData)} name="max_holiday_pay" /></TableCell>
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
                            <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleUpdate(item.id)} disabled={isSubmitting}><Check className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingId(null)} disabled={isSubmitting}><X className="h-4 w-4" /></Button>
                            </div>
                        ) : (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    {can('change_paidleave') && <DropdownMenuItem onClick={() => handleStartEditing(item)}><Edit className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>}
                                    {can('delete_paidleave') && 
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild><DropdownMenuItem className="text-destructive" onSelect={e => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem></AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Delete entitlement for {item.employee_email} ({item.year})?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => handleDelete(item.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    }
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
                </Table>
          </div>
        </CardContent>
        {totalPages > 1 && (
            <CardFooter className="flex items-center justify-between py-4 border-t">
                <div className="text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages} ({totalCount} total records)
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || pageLoading}><ChevronsLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || pageLoading}><ChevronLeft className="h-4 w-4" /></Button>
                    {pageNumbers.map((page, index) =>
                        page === '...' ? (
                            <span key={index} className="px-2">...</span>
                        ) : (
                            <Button key={index} variant={currentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(page as number)} disabled={pageLoading}>{page}</Button>
                        )
                    )}
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || pageLoading}><ChevronRight className="h-4 w-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || pageLoading}><ChevronsRight className="h-4 w-4" /></Button>
                </div>
            </CardFooter>
        )}
      </Card>
    </div>
  );
}