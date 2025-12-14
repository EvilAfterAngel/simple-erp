//C:\Users\ivo_i\Desktop\ERP\frontend\simple-erp\app\(protected)\HR\Payroll\Payslips\Payslips.tsx
// app/(protected)/HR/Payroll/Payslips/page.tsx

"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useDebouncedCallback } from 'use-debounce';
import { format } from "date-fns";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { Banknote, CalendarIcon, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { getPayslips, markPayslipAsPaid, getPayrollPeriods, revalidatePayrollData } from "../actions/practions";
import { Payslip, PayslipFilter, PayrollPeriod, PayslipStatus, BankAccount, User } from "../types/prtypes";
import { getAllUsers } from "@/app/(protected)/Settings/users/actions/userActions";
import { getAllBankAccounts } from "@/app/(protected)/Accounts/bank/actions/bankaccountActions"; // Assuming you have this action

// Zod schema for the "Mark as Paid" form
const paymentSchema = z.object({
  bank_account_id: z.string().min(1, { message: "Please select a bank account." }),
  payment_date: z.date({ required_error: "A payment date is required." }),
});

const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function PayslipsPage() {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [paginationInfo, setPaginationInfo] = useState({ count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<PayslipFilter>({
    period: undefined,
    employee: undefined,
    status: undefined,
    search: "",
  });

  const [filterOptions, setFilterOptions] = useState<{ periods: PayrollPeriod[]; employees: User[]; bankAccounts: BankAccount[] }>({
    periods: [],
    employees: [],
    bankAccounts: [],
  });
  
  const [isPaidModalOpen, setIsPaidModalOpen] = useState(false);
  const [payslipToPay, setPayslipToPay] = useState<Payslip | null>(null);

  const pageSize = 20;

  const paymentForm = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
  });

  const fetchPayslips = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const activeFilters = { ...filters };
      for (const key in activeFilters) {
        if (!activeFilters[key as keyof typeof activeFilters]) {
          delete activeFilters[key as keyof typeof activeFilters];
        }
      }
      const response = await getPayslips({ ...activeFilters, page: currentPage, page_size: pageSize });
      setPayslips(response.results);
      setPaginationInfo({ count: response.count });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch payslips');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters]);

  const fetchFilterData = async () => {
    try {
      const [periodsData, employeesData, bankAccountsData] = await Promise.all([
        getPayrollPeriods({ page_size: 100 }), // Get recent 100 periods
        getAllUsers(), // Assuming this fetches all users for the dropdown
        getAllBankAccounts(), // Fetch bank accounts for the payment modal
      ]);
      setFilterOptions({
        periods: periodsData.results,
        employees: employeesData,
        bankAccounts: bankAccountsData.filter(acc => !acc.is_default_clearing_account),
      });
    } catch (err) {
      console.error("Failed to fetch filter options:", err);
      toast.error("Could not load filter options.");
    }
  };

  useEffect(() => { fetchFilterData(); }, []);
  useEffect(() => { fetchPayslips(); }, [fetchPayslips]);

  const handleFilterChange = (filterKey: keyof PayslipFilter, value: string | number) => {
    setFilters(prev => ({ ...prev, [filterKey]: value === "all" ? undefined : value }));
    setCurrentPage(1);
  };
  
  const debouncedSearch = useDebouncedCallback((value: string) => {
    handleFilterChange('search', value);
  }, 500);

  const handleOpenPaidModal = (payslip: Payslip) => {
    setPayslipToPay(payslip);
    paymentForm.reset();
    setIsPaidModalOpen(true);
  };
  
  const handleMarkAsPaidSubmit = async (values: z.infer<typeof paymentSchema>) => {
    if (!payslipToPay) return;
    try {
      await markPayslipAsPaid(payslipToPay.id, {
        bank_account_id: parseInt(values.bank_account_id),
        payment_date: format(values.payment_date, "yyyy-MM-dd"),
      });
      toast.success(`Payslip for ${payslipToPay.employee.full_name} marked as paid.`);
      setIsPaidModalOpen(false);
      await revalidatePayrollData();
      await fetchPayslips();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark as paid.");
    }
  };

  const getStatusVariant = (status: PayslipStatus): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'PAID': return 'default';
      case 'GENERATED': return 'secondary';
      case 'PENDING': return 'outline';
      case 'CANCELED': return 'destructive';
      default: return 'outline';
    }
  };

  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Banknote className="h-5 w-5" />Employee Payslips</CardTitle>
          <CardDescription>View, filter, and manage employee payslips.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}

          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Search by Employee Name/ID..."
              defaultValue={filters.search}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
            <Select onValueChange={(value) => handleFilterChange('period', value)} disabled={filterOptions.periods.length === 0}>
              <SelectTrigger><SelectValue placeholder="Filter by Period" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Periods</SelectItem>
                {filterOptions.periods.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.year} - {format(new Date(p.year, p.month - 1, 1), 'MMMM')}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select onValueChange={(value) => handleFilterChange('employee', value)} disabled={filterOptions.employees.length === 0}>
              <SelectTrigger><SelectValue placeholder="Filter by Employee" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {filterOptions.employees.map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select onValueChange={(value) => handleFilterChange('status', value)}>
              <SelectTrigger><SelectValue placeholder="Filter by Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {Object.values(PayslipStatus).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Net Pay</TableHead>
                  <TableHead className="w-[120px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center">Loading...</TableCell></TableRow>
                ) : payslips.length > 0 ? (
                  payslips.map((payslip) => (
                    <TableRow key={payslip.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="font-medium">{payslip.employee.full_name}</div>
                        <div className="text-sm text-muted-foreground">{payslip.employee.email}</div>
                      </TableCell>
                      <TableCell>{payslip.period.year} - {format(new Date(payslip.period.year, payslip.period.month - 1, 1), 'MMMM')}</TableCell>
                      <TableCell><Badge variant={getStatusVariant(payslip.status)}>{payslip.status}</Badge></TableCell>
                      <TableCell className="text-right font-semibold">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(parseFloat(payslip.net_pay))}
                      </TableCell>
                      <TableCell className="text-right">
                        {payslip.status === 'GENERATED' && (
                          <Button variant="outline" size="sm" onClick={() => handleOpenPaidModal(payslip)}>Mark as Paid</Button>
                        )}
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/HR/Payroll/Payslips/${payslip.id}`}>
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={5} className="h-24 text-center">No payslips found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} payslips
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || loading}><ChevronLeft className="h-4 w-4" /></Button>
                {pageNumbers.map((page, index) =>
                  page === '...' ? <span key={index} className="px-2">...</span> : 
                  <Button key={index} variant={currentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(page as number)} disabled={loading}>{page}</Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || loading}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Mark as Paid Dialog */}
      <Dialog open={isPaidModalOpen} onOpenChange={setIsPaidModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Mark Payslip as Paid</DialogTitle>
          </DialogHeader>
          {payslipToPay && (
            <div className="text-sm text-muted-foreground">
              Paying <span className="font-semibold">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(parseFloat(payslipToPay.net_pay))}</span> for {payslipToPay.employee.full_name}.
            </div>
          )}
          <Form {...paymentForm}>
            <form onSubmit={paymentForm.handleSubmit(handleMarkAsPaidSubmit)} className="space-y-4 py-4">
              <FormField
                control={paymentForm.control}
                name="bank_account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Account</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a bank account" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filterOptions.bankAccounts.map(acc => (
                          <SelectItem key={acc.id} value={String(acc.id)}>{acc.account_name} ({acc.account_number})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={paymentForm.control}
                name="payment_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Payment Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsPaidModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={paymentForm.formState.isSubmitting}>
                  {paymentForm.formState.isSubmitting ? 'Processing...' : 'Confirm Payment'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}