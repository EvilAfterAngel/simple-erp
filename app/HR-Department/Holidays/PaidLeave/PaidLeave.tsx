// app/HR-Department/Holidays/PaidLeave/PaidLeave.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, User, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebounce } from "use-debounce";

import { PaidLeave, PaidLeaveFormData, EmployeeListItem } from "./types/PaidLeaveTypes";
import {
  fetchPaidLeaves,
  fetchPaidLeaveById,
  createPaidLeave,
  updatePaidLeave,
  deletePaidLeave,
  fetchEmployees
} from "./actions/PaidLeaveActions";

const ITEMS_PER_PAGE = 10;
const currentYear = new Date().getFullYear();

export default function PaidLeaveManagement() {
  const [entitlements, setEntitlements] = useState<PaidLeave[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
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
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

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
    fetchEntitlements(currentPage, debouncedSearchTerm);
  }, [currentPage, debouncedSearchTerm, fetchEntitlements]);

  useEffect(() => {
    // Fetch employees for the dropdown only once
    const loadEmployees = async () => {
        try {
            const employeeList = await fetchEmployees();
            setEmployees(employeeList);
        } catch (error: any) {
            toast.error(`Failed to load employees: ${error.message}`);
        }
    };
    loadEmployees();
  }, []);

  const refetchCurrentPage = () => {
    fetchEntitlements(currentPage, debouncedSearchTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(`Failed to create entitlement: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    setIsSubmitting(true);
    try {
      await updatePaidLeave(id, editData);
      toast.success("Entitlement updated successfully!");
      setEditingId(null);
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(`Failed to update entitlement: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deletePaidLeave(id);
      toast.success("Entitlement deleted successfully!");
      if (entitlements.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error: any) {
      toast.error(`Failed to delete entitlement: ${error.message}`);
    }
  };
  
  const handleAddClick = () => {
    setShowForm(true);
    setEditingId(null);
    setFormData({
        employee: null,
        year: currentYear,
        max_sick_leave: 10, // Common default
        max_annual_leave: 15, // Common default
        max_casual_leave: 5, // Common default
        max_holiday_pay: 0,
        carry_over: 0,
    });
  };

  const handleStartEditing = (entitlement: PaidLeave) => {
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
    stateSetter((prev: any) => ({ ...prev, [name]: value === '' ? '' : Number(value) }));
  };

  const renderForm = () => (
    <form onSubmit={handleSubmit}>
      <CardContent className="space-y-4 border-t pt-4">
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div><Label>Sick Leave</Label><Input type="number" name="max_sick_leave" value={formData.max_sick_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
          <div><Label>Annual Leave</Label><Input type="number" name="max_annual_leave" value={formData.max_annual_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
          <div><Label>Casual Leave</Label><Input type="number" name="max_casual_leave" value={formData.max_casual_leave} onChange={(e) => handleInputChange(e, setFormData)} /></div>
          <div><Label>Holiday Pay</Label><Input type="number" name="max_holiday_pay" value={formData.max_holiday_pay} onChange={(e) => handleInputChange(e, setFormData)} /></div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2 py-2">
        <Button variant="outline" onClick={() => setShowForm(false)} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Entitlement"}</Button>
      </CardFooter>
    </form>
  );

  const renderTable = () => (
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
        {pageLoading ? <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
        : entitlements.length === 0 ? <TableRow><TableCell colSpan={8} className="text-center py-8">No entitlements found.</TableCell></TableRow>
        : entitlements.map(item => (
          <TableRow key={item.id}>
            <TableCell>
                <div className="font-medium">{item.employee_email.split('@')[0]}</div>
                <div className="text-xs text-muted-foreground">{item.employee_email}</div>
            </TableCell>
            <TableCell>{item.year}</TableCell>
            {editingId === item.id ? (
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
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleUpdate(item.id)} disabled={isSubmitting}><Check className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} disabled={isSubmitting}><X className="h-4 w-4" /></Button>
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleStartEditing(item)}><Edit className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                    <AlertDialog>
                        <AlertDialogTrigger asChild><DropdownMenuItem className="text-red-500" onSelect={e => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem></AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>Delete entitlement for {item.employee_email} ({item.year})?</AlertDialogTitle><AlertDialogDescription>This action is permanent.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(item.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Employee Leave Entitlements</CardTitle>
            <Button size="sm" onClick={handleAddClick} disabled={showForm}><Plus className="mr-2 h-4 w-4" /> Add Entitlement</Button>
          </div>
          <div className="pt-4"><Input placeholder="Search by employee email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </CardHeader>
        {showForm && renderForm()}
        <CardContent className="p-0">
          <div className="rounded-md border-t">{renderTable()}</div>
        </CardContent>
        {totalPages > 1 && (
            <CardFooter className="flex items-center justify-between border-t py-4">
               {/* Pagination Component Here - Copied from your GlobalHoliday component */}
            </CardFooter>
        )}
      </Card>
    </div>
  );
}