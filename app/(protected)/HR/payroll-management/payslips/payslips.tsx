"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

// UI Components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Icons
import { 
  Loader2, Search, Plus, Eye, Wallet, Calendar, 
  User, FileText, CheckCircle, CircleX, Clock, 
  Banknote, Download, Printer, Send 
} from "lucide-react";

// Server Actions & Types
import { 
  getPayslips, 
  markPayslipAsPaid, 
  cancelPayslip,
  getPaymentBankAccounts,  // Use this instead of getBankAccounts
  getPayrollPeriods
} from "../actions/payroll-actions";

import { Payslip, BankAccount, MarkAsPaidPayload } from "../types/payroll-types"; // FIXED: Use MarkAsPaidPayload
import { formatCurrency } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

export default function PayslipsPage() {
  const { can, user } = useAuth();
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 500);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [periods, setPeriods] = useState<any[]>([]);
  
  // Payment dialog states
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [paymentData, setPaymentData] = useState<MarkAsPaidPayload>({ // FIXED: Use MarkAsPaidPayload
    bank_account_id: 0,
    payment_date: new Date().toISOString().split('T')[0],
  });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  // Cancel dialog states
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [payslipToCancel, setPayslipToCancel] = useState<Payslip | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);

  const fetchPayslips = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        page_size: ITEMS_PER_PAGE.toString(),
      });
      
      if (debouncedSearch) {
        params.append("search", debouncedSearch);
      }
      
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      
      if (periodFilter !== "all") {
        params.append("period", periodFilter);
      }
      
      // If user is not admin/manager, only show their own payslips
      if (!can("view")) {
        params.append("employee", user?.id?.toString() || "");
      }
      
      const { results, count } = await getPayslips(params);
      setPayslips(results);
      setTotalCount(count);
    } catch (error) {
      toast.error("Failed to load payslips");
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter, periodFilter, can, user]);

  const fetchPeriods = async () => {
    try {
      const { results } = await getPayrollPeriods();
      setPeriods(results);
    } catch (error) {
      console.error("Failed to load periods:", error);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      // Use the payroll action that already filters accounts
      const accounts = await getPaymentBankAccounts();
      setBankAccounts(accounts);
    } catch (error) {
      console.error("Failed to load bank accounts:", error);
      toast.error("Failed to load bank accounts");
    }
  };

  useEffect(() => {
    fetchPayslips();
    fetchPeriods();
    if (can("change")) {
      fetchBankAccounts();
    }
  }, [fetchPayslips]);

  const handlePaymentClick = (payslip: Payslip) => {
    if (!can("change")) {
      toast.error("You don't have permission to process payments");
      return;
    }
    
    if (payslip.status !== "GENERATED") {
      toast.error(`Payslip must be in "GENERATED" status. Current status: ${payslip.status}`);
      return;
    }
    
    setSelectedPayslip(payslip);
    setPaymentData({
      bank_account_id: bankAccounts[0]?.id || 0,
      payment_date: new Date().toISOString().split('T')[0],
    });
    setPaymentDialogOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!selectedPayslip || !can("change")) return;
    
    // Ensure bank_account_id is a valid number
    const bankAccountId = paymentData.bank_account_id || 0;
    if (bankAccountId <= 0) {
      toast.error("Please select a bank account");
      return;
    }
    
    setIsProcessingPayment(true);
    try {
      await markPayslipAsPaid(selectedPayslip.id, {
        ...paymentData,
        bank_account_id: bankAccountId
      });
      toast.success("Payment processed successfully");
      setPaymentDialogOpen(false);
      fetchPayslips();
    } catch (error) {
      toast.error(`Failed to process payment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleCancelClick = (payslip: Payslip) => {
    if (!can("change")) {
      toast.error("You don't have permission to cancel payslips");
      return;
    }
    
    if (payslip.status === "PAID") {
      toast.error("Cannot cancel a paid payslip");
      return;
    }
    
    setPayslipToCancel(payslip);
    setCancelDialogOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (!payslipToCancel || !can("change")) return;
    
    setIsCanceling(true);
    try {
      await cancelPayslip(payslipToCancel.id);
      toast.success("Payslip cancelled successfully");
      setCancelDialogOpen(false);
      fetchPayslips();
    } catch (error) {
      toast.error(`Failed to cancel payslip: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCanceling(false);
      setPayslipToCancel(null);
    }
  };

  const getStatusBadge = (status: Payslip['status']) => {
    const variants: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
      GENERATED: "bg-blue-100 text-blue-800 hover:bg-blue-100",
      PAID: "bg-green-100 text-green-800 hover:bg-green-100",
      CANCELED: "bg-red-100 text-red-800 hover:bg-red-100",
    };
    
    const icons: Record<string, React.ReactNode> = {
      PENDING: <Clock className="h-3 w-3 mr-1" />,
      GENERATED: <FileText className="h-3 w-3 mr-1" />,
      PAID: <CheckCircle className="h-3 w-3 mr-1" />,
      CANCELED: <CircleX className="h-3 w-3 mr-1" />,
    };
    
    const labels: Record<string, string> = {
      PENDING: "Pending",
      GENERATED: "Generated",
      PAID: "Paid",
      CANCELED: "Canceled",
    };
    
    return (
      <Badge variant="outline" className={variants[status]}>
        {icons[status]}
        {labels[status]}
      </Badge>
    );
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payslip Management</h1>
          <p className="text-muted-foreground">
            View, manage, and process employee payslips
          </p>
        </div>
        
        {can("add") && (
          <Button asChild>
            <Link href="/HR/payroll-management/generate">
              <Plus className="mr-2 h-4 w-4" />
              Generate Payslips
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Search by employee name..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="GENERATED">Generated</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="CANCELED">Canceled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Payroll Period</label>
              <Select value={periodFilter} onValueChange={setPeriodFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Periods</SelectItem>
                  {periods.map((period) => (
                    <SelectItem key={period.id} value={period.id.toString()}>
                      {period.month_display} {period.year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payslips Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">SL#</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Basic Salary</TableHead>
                <TableHead>Gross Earnings</TableHead>
                <TableHead>Net Pay</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : payslips.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No payslips found
                  </TableCell>
                </TableRow>
              ) : (
                payslips.map((payslip, index) => (
                  <TableRow key={payslip.id}>
                    <TableCell className="font-mono text-sm">
                      {startIndex + index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{payslip.employee.full_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {payslip.employee.emp_id}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        {payslip.period.month_display} {payslip.period.year}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(payslip.status)}
                    </TableCell>
                    <TableCell>
                      {formatCurrency(parseFloat(payslip.basic_salary_snapshot || "0"))}
                    </TableCell>
                    <TableCell>
                      {formatCurrency(parseFloat(payslip.gross_earnings || "0"))}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {formatCurrency(parseFloat(payslip.net_pay || "0"))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {payslip.payment_date ? (
                        new Date(payslip.payment_date).toLocaleDateString()
                      ) : (
                        <span className="text-muted-foreground">Not paid</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/HR/payroll-management/payslips/${payslip.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        
                        {can("change") && payslip.status === "GENERATED" && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handlePaymentClick(payslip)}
                          >
                            <Banknote className="h-4 w-4" />
                          </Button>
                        )}
                        
                        {can("change") && payslip.status !== "PAID" && payslip.status !== "CANCELED" && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleCancelClick(payslip)}
                          >
                            <CircleX className="h-4 w-4" />
                          </Button>
                        )}
                        
                        <Button variant="outline" size="sm" title="Download PDF">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <CardFooter className="flex justify-center py-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentPage((prev: number) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                </PaginationItem>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <PaginationItem key={pageNum}>
                      <Button
                        variant={currentPage === pageNum ? "default" : "ghost"}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    </PaginationItem>
                  );
                })}
                
                <PaginationItem>
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentPage((prev: number) => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              Process payment for {selectedPayslip?.employee.full_name}'s payslip
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Employee</div>
                  <div className="font-medium">{selectedPayslip?.employee.full_name}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Net Pay</div>
                  <div className="font-medium text-lg">
                    {selectedPayslip && formatCurrency(parseFloat(selectedPayslip.net_pay || "0"))}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Period</div>
                  <div className="font-medium">
                    {selectedPayslip?.period.month_display} {selectedPayslip?.period.year}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Basic Salary</div>
                  <div className="font-medium">
                    {selectedPayslip && formatCurrency(parseFloat(selectedPayslip.basic_salary_snapshot || "0"))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Bank Account *</label>
              <Select
                value={paymentData.bank_account_id?.toString() || ""}
                onValueChange={(value) => setPaymentData(prev => ({ 
                  ...prev, 
                  bank_account_id: parseInt(value) || 0 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id.toString()}>
                      {account.account_name} ({account.bank_name}) - Balance: {formatCurrency(parseFloat(account.balance || "0"))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Ensure sufficient balance before processing payment.
              </p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Date *</label>
              <Input
                type="date"
                value={paymentData.payment_date}
                onChange={(e) => setPaymentData(prev => ({ 
                  ...prev, 
                  payment_date: e.target.value 
                }))}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
              disabled={isProcessingPayment}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProcessPayment}
              disabled={isProcessingPayment || !paymentData.bank_account_id}
            >
              {isProcessingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Process Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Payslip</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this payslip for {payslipToCancel?.employee.full_name}?
              This action cannot be undone. The payslip will be marked as canceled and removed from payment processing.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCanceling}>No, Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              className="bg-red-600 hover:bg-red-700"
              disabled={isCanceling}
            >
              {isCanceling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Yes, Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}