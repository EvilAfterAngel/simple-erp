// app\(protected)\Sale\customers\[id]\page.tsx
"use client";

import { useState, useEffect, FC } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { User, Phone, MapPin, CreditCard, Banknote, ShoppingCart, ArrowLeft, RefreshCw, Eye, Building2, Mail } from "lucide-react";
import Link from "next/link";
import { Customer, Transaction, InvoiceHistoryItem } from "../types/CustomerTypes";
import { getCustomer, getCustomerInvoices, getCustomerFinancialTransactions } from "../actions/customers";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import BreadCrumb from "@/components/BreadCrumb";

const ITEMS_PER_PAGE = 10;

// ========== PURCHASE HISTORY TAB ==========
const PurchaseHistoryTab: FC<{ customerId: number }> = ({ customerId }) => {
    const router = useRouter();
    const [invoices, setInvoices] = useState<InvoiceHistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalInvoices, setTotalInvoices] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalInvoices / ITEMS_PER_PAGE);

    useEffect(() => {
        const fetchInvoices = async () => {
            setIsLoading(true);
            try {
                const data = await getCustomerInvoices(customerId, { 
                    page: currentPage, 
                    page_size: ITEMS_PER_PAGE 
                });
                setInvoices(data.results);
                setTotalInvoices(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch purchase history", { 
                    description: error?.message || "Please try again" 
                });
            } finally {
                setIsLoading(false);
            }
        };
        fetchInvoices();
    }, [customerId, currentPage]);
    
    const handlePreviousPage = () => { 
        if (currentPage > 1) setCurrentPage(p => p - 1) 
    };
    
    const handleNextPage = () => { 
        if (currentPage < totalPages) setCurrentPage(p => p + 1) 
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
                <CardContent><Skeleton className="h-64 w-full" /></CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Purchase History
                </CardTitle>
                <CardDescription>
                    All invoices associated with this customer.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Invoice #</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Total Value</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoices.length > 0 ? (
                            invoices.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="font-medium">
                                        {invoice.invoice_number}
                                    </TableCell>
                                    <TableCell>{formatDate(invoice.invoice_date)}</TableCell>
                                    <TableCell>
                                        <Badge variant={
                                            invoice.status === 'completed' ? 'default' : 
                                            invoice.status === 'cancelled' ? 'destructive' : 
                                            'outline'
                                        }>
                                            {invoice.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {formatCurrency(invoice.adjusted_total_amount)}
                                    </TableCell>
                                    <TableCell>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => router.push(`/Sale/invoice/${invoice.id}`)}
                                        >
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                                    No invoices found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">
                        Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-
                        {Math.min(currentPage * ITEMS_PER_PAGE, totalInvoices)}</strong> of{' '}
                        <strong>{totalInvoices}</strong> invoices
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious 
                                    href="#" 
                                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} 
                                    aria-disabled={currentPage === 1} 
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} 
                                />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationLink href="#">{currentPage}</PaginationLink>
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationNext 
                                    href="#" 
                                    onClick={(e) => { e.preventDefault(); handleNextPage(); }} 
                                    aria-disabled={currentPage === totalPages} 
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} 
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </CardFooter>
            )}
        </Card>
    );
};

// ========== TRANSACTION HISTORY TAB ==========
const TransactionHistoryTab: FC<{ customerId: number }> = ({ customerId }) => {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalTransactions, setTotalTransactions] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalTransactions / ITEMS_PER_PAGE);
    
    const getTransactionDescription = (t: Transaction): string => {
        if (t.notes) return t.notes;
        switch (t.transaction_type) {
            case 'sale': return `Sale Payment`;
            case 'delivery_income': return `Delivery Charge Payment`;
            case 'refund': return `Refund`;
            default: return `Transaction ID: ${t.id}`;
        }
    };

    const getTransactionVariant = (type: string) => {
        if (type.includes('income') || type === 'sale') return 'default';
        if (type === 'refund') return 'destructive';
        return 'outline';
    };

    useEffect(() => {
        const fetchTransactions = async () => {
            setIsLoading(true);
            try {
                const data = await getCustomerFinancialTransactions(customerId, { 
                    page: currentPage, 
                    page_size: ITEMS_PER_PAGE 
                });
                setTransactions(data.results);
                setTotalTransactions(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch transaction history", { 
                    description: error?.message || "Please try again" 
                });
            } finally { 
                setIsLoading(false); 
            }
        };
        fetchTransactions();
    }, [customerId, currentPage]);

    const handlePreviousPage = () => { 
        if (currentPage > 1) setCurrentPage(p => p - 1); 
    };
    
    const handleNextPage = () => { 
        if (currentPage < totalPages) setCurrentPage(p => p + 1); 
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
                <CardContent><Skeleton className="h-64 w-full" /></CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Banknote className="h-5 w-5" />
                    Transaction History
                </CardTitle>
                <CardDescription>
                    All financial transactions related to this customer's invoices.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Invoice #</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Payment Method</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.length > 0 ? (
                            transactions.map((t) => {
                                const invoiceDetails = t.source_object_display?.invoice;
                                return (
                                    <TableRow key={t.id}>
                                        <TableCell>{formatDate(t.date)}</TableCell>
                                        <TableCell>
                                            <Badge variant={getTransactionVariant(t.transaction_type)}>
                                                {t.transaction_type.replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {invoiceDetails?.id ? (
                                                <Link 
                                                    href={`/Sale/invoice/${invoiceDetails.id}`} 
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    #{invoiceDetails.invoice_number}
                                                </Link>
                                            ) : 'N/A'}
                                        </TableCell>
                                        <TableCell>{getTransactionDescription(t)}</TableCell>
                                        <TableCell className="text-right font-medium">
                                            {formatCurrency(t.amount)}
                                        </TableCell>
                                        <TableCell>{t.payment_type?.name || 'N/A'}</TableCell>
                                    </TableRow>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                                    No transactions found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">
                        Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-
                        {Math.min(currentPage * ITEMS_PER_PAGE, totalTransactions)}</strong> of{' '}
                        <strong>{totalTransactions}</strong> transactions
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious 
                                    href="#" 
                                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} 
                                    aria-disabled={currentPage === 1} 
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} 
                                />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationLink href="#">{currentPage}</PaginationLink>
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationNext 
                                    href="#" 
                                    onClick={(e) => { e.preventDefault(); handleNextPage(); }} 
                                    aria-disabled={currentPage === totalPages} 
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} 
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </CardFooter>
            )}
        </Card>
    );
};

// ========== MAIN PAGE ==========
export default function CustomerDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchCustomer = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true); else setIsLoading(true);
    try {
      const data = await getCustomer(id);
      setCustomer(data);
    } catch (error: any) {
      toast.error("Error fetching customer details", { 
        description: error?.message || "Please try again" 
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => { 
    if (id) fetchCustomer(); 
  }, [id]);

  const handleRefresh = () => fetchCustomer(true);
  
  // Loading State
  if (isLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="relative flex h-16 shrink-0 items-center gap-2">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <BreadCrumb />
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 p-4">
              <div className="w-full max-w-6xl mx-auto space-y-6">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-12 w-96" />
                <div className="grid grid-cols-3 gap-4">
                  <Skeleton className="h-64 col-span-2" />
                  <Skeleton className="h-64 col-span-1" />
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // Not Found State
  if (!customer) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 items-center justify-center">
            <Card className="w-96">
              <CardHeader>
                <CardTitle>Customer Not Found</CardTitle>
                <CardDescription>
                  The customer you're looking for doesn't exist or has been deleted.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button asChild>
                  <Link href="/Sale/customers">Back to Customers</Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 p-4">
            <div className="w-full max-w-6xl mx-auto space-y-6">
              <Toaster />
              
              {/* Header Actions */}
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/Sale/customers">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                  </Link>
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleRefresh} 
                  disabled={isRefreshing}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>

              {/* Customer Name Header */}
              <header>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                  <User className="h-8 w-8 text-muted-foreground" />
                  {customer.title} {customer.customer_name}
                </h1>
              </header>
              
              {/* Tabs */}
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="purchases">Purchase History</TabsTrigger>
                  <TabsTrigger value="transactions">Transactions</TabsTrigger>
                </TabsList>
                
                {/* Overview Tab */}
                <TabsContent value="overview">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
                    {/* Contact Information */}
                    <div className="lg:col-span-2 space-y-6">
                      <Card>
                        <CardHeader>
                          <div className="flex justify-between items-center">
                            <div>
                              <CardTitle className="flex items-center gap-2">
                                <User className="h-5 w-5" />
                                {customer.title} {customer.customer_name}
                              </CardTitle>
                              <CardDescription>
                                Customer ID: {customer.id}
                              </CardDescription>
                            </div>
                            <Badge variant={customer.is_active ? "default" : "outline"}>
                              {customer.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-3 text-sm">
                            <h3 className="font-semibold flex items-center gap-2">
                              <Phone className="h-4 w-4" /> Contact Information
                            </h3>
                            <p><strong>Primary:</strong> {customer.phone_number1}</p>
                            {customer.phone_number2 && (
                              <p><strong>Secondary:</strong> {customer.phone_number2}</p>
                            )}
                          </div>
                          <div className="space-y-3 text-sm">
                            <h3 className="font-semibold flex items-center gap-2">
                              <MapPin className="h-4 w-4" /> Address
                            </h3>
                            <p>{customer.address}</p>
                            {(customer.city || customer.post_code) && (
                              <p>
                                {customer.city && <span>{customer.city}</span>}
                                {customer.post_code && <span> - {customer.post_code}</span>}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Financial Summary */}
                    <div className="lg:col-span-1 space-y-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5" /> Financial Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex justify-between items-center text-sm font-medium">
                            <span className="text-muted-foreground">Total Purchased</span>
                            <span>{formatCurrency(customer.total_purchased)}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm font-medium">
                            <span className="text-muted-foreground">Total Paid</span>
                            <span>{formatCurrency(customer.total_paid)}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between items-center text-lg font-bold">
                            <span className="text-muted-foreground">Total Due</span>
                            <span className={Number(customer.total_due) > 0 ? "text-red-600" : "text-green-600"}>
                              {formatCurrency(customer.total_due)}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>
                
                {/* Purchase History Tab */}
                <TabsContent value="purchases">
                  <PurchaseHistoryTab customerId={id} />
                </TabsContent>
                
                {/* Transactions Tab */}
                <TabsContent value="transactions">
                  <TransactionHistoryTab customerId={id} />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}