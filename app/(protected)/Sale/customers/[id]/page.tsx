// app/Sale/customers/[id]/page.tsx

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
import { User, Phone, MapPin, Home, Hash, Calendar, CreditCard, Banknote, ShoppingCart, HandCoins, Siren, ArrowLeft, RefreshCw, Eye } from "lucide-react";
import Link from "next/link";
import { Customer, Transaction, InvoiceHistoryItem } from "../types/CustomerTypes";
import { getCustomer, getCustomerTransactions, getCustomerInvoices } from "../actions/customers";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

// Import sidebar components
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import BreadCrumb from "@/components/BreadCrumb"; // Import BreadCrumb

const ITEMS_PER_PAGE = 10;

interface PurchaseHistoryTabProps {
  customerId: number;
}

const PurchaseHistoryTab: FC<PurchaseHistoryTabProps> = ({ customerId }) => {
    const router = useRouter();
    const [invoices, setInvoices] = useState<InvoiceHistoryItem[]>([] as InvoiceHistoryItem[]); // Explicitly type as InvoiceHistoryItem[]
    const [isLoading, setIsLoading] = useState(true);
    const [totalInvoices, setTotalInvoices] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalInvoices / ITEMS_PER_PAGE);

    useEffect(() => {
        const fetchInvoices = async () => {
            setIsLoading(true);
            try {
                const data = await getCustomerInvoices(customerId, { page: currentPage, page_size: ITEMS_PER_PAGE });
                setInvoices(data.results);
                setTotalInvoices(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch purchase history", { description: error.message });
            } finally {
                setIsLoading(false);
            }
        };
        fetchInvoices();
    }, [customerId, currentPage]);
    
    const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1) };
    const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1) };
    // const handlePageClick = (page: number) => setCurrentPage(page); // Not used in current pagination UI

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5" />Purchase History</CardTitle>
                <CardDescription>All invoices associated with this customer.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Invoice Number</TableHead>
                            <TableHead>Invoice Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Total Value</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell></TableRow>
                            ))
                        ) : invoices.length > 0 ? (
                            invoices.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                                    <TableCell>{new Date(invoice.invoice_date).toLocaleDateString('en-CA')}</TableCell>
                                    <TableCell><Badge variant="outline">{invoice.status}</Badge></TableCell>
                                    <TableCell className="text-right">{formatCurrency(invoice.total_amount)}</TableCell>
                                    <TableCell>
                                        <Button variant="ghost" size="icon" onClick={() => router.push(`/Sale/invoice/${invoice.id}`)}>
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No invoices found.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
             {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalInvoices)}</strong> of <strong>{totalInvoices}</strong> invoices</div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                            <PaginationItem><PaginationLink href="#">{currentPage}</PaginationLink></PaginationItem>
                            <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </CardFooter>
            )}
        </Card>
    );
};

interface TransactionHistoryTabProps {
  customerId: number;
}
const TransactionHistoryTab: FC<TransactionHistoryTabProps> = ({ customerId }) => {
    const [transactions, setTransactions] = useState<Transaction[]>([] as Transaction[]); // Explicitly type as Transaction[]
    const [isLoading, setIsLoading] = useState(true);
    const [totalTransactions, setTotalTransactions] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalTransactions / ITEMS_PER_PAGE);

    useEffect(() => {
        const fetchTransactions = async () => {
            setIsLoading(true);
            try {
                const data = await getCustomerTransactions(customerId, { page: currentPage, page_size: ITEMS_PER_PAGE });
                setTransactions(data.results);
                setTotalTransactions(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch transaction history", { description: error.message });
            } finally {
                setIsLoading(false);
            }
        };
        fetchTransactions();
    }, [customerId, currentPage]);

    const getTransactionDescription = (t: Transaction): string => {
        switch (t.transaction_type) {
            case 'purchased': return `Initial purchase on Invoice #${t.invoice.invoice_number}`;
            case 'payment': return `Payment received for Invoice #${t.invoice.invoice_number}`;
            case 'returned': return `Item return from Invoice #${t.invoice.invoice_number}. Reason: ${t.return_reason || 'N/A'}`;
            case 'exchanged': return `Item exchange on Invoice #${t.invoice.invoice_number}`;
            default: return `Transaction on Invoice #${t.invoice.invoice_number}`;
        }
    };
    
    const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1) };
    const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1) };
    // const handlePageClick = (page: number) => setCurrentPage(page); // Not used in current pagination UI
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Banknote className="h-5 w-5" />Transaction History</CardTitle>
                <CardDescription>All financial transactions with this customer.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="text-right">Balance After</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell></TableRow>
                            ))
                        ) : transactions.length > 0 ? (
                            transactions.map((t) => (
                                <TableRow key={t.id}>
                                    <TableCell>{formatDateTime(t.payment_date)}</TableCell>
                                    <TableCell><Badge variant={t.transaction_type === 'payment' ? 'default' : 'secondary'}>{t.transaction_type}</Badge></TableCell>
                                    <TableCell>{getTransactionDescription(t)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(t.amount_paid)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(t.amount_due)}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No transactions found.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalTransactions)}</strong> of <strong>{totalTransactions}</strong> transactions</div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                            <PaginationItem><PaginationLink href="#">{currentPage}</PaginationLink></PaginationItem>
                            <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </CardFooter>
            )}
        </Card>
    );
};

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
      toast.error("Error fetching customer details", { description: error.message });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => { if (id) fetchCustomer(); }, [id]);
  const handleRefresh = () => fetchCustomer(true);
  
  // SKELETON UI
  if (isLoading) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        {/* Render BreadCrumb for the header, without dynamic title */}
                        <BreadCrumb />
                    </div>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
                        <div className="w-full max-w-6xl mx-auto mt-8 space-y-6">
                            <div className="flex items-center gap-4">
                                <Skeleton className="h-8 w-8" /><Skeleton className="h-8 w-64" />
                            </div>
                            <Card><CardHeader><Skeleton className="h-6 w-48" /><Skeleton className="h-4 w-96" /></CardHeader>
                                <CardContent className="space-y-4">
                                    <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" />
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
  }

  // NOT FOUND UI
  if (!customer) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                         {/* Render BreadCrumb for the header */}
                        <BreadCrumb />
                    </div>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
                        <div className="w-full max-w-6xl mx-auto mt-8">
                            <div className="flex items-center gap-4 mb-6">
                                <Link href="/Sale/customers"><Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-2" />Go Back</Button></Link>
                            </div>
                            <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">Customer not found</p></CardContent></Card>
                        </div>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
            <div className="w-full max-w-6xl mx-auto mt-8 space-y-6">
              <Toaster />
              {/* Moved Go Back button here, similar to InvoiceUpdatePage */}
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                  <Link href="/Sale/customers"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
                </Button>
                <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />Refresh
                </Button>
              </div>

              <header className="flex items-center justify-between">
                  <div className="flex-grow">
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                      <User className="h-8 w-8 text-muted-foreground" />
                      {customer.title} {customer.customer_name}
                    </h1>
                    {/* <p className="text-muted-foreground mt-1">Customer Details</p> - Can be removed if not needed */}
                  </div>
                  {/* The refresh button was moved up */}
              </header>
              
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="purchases">Purchase History</TabsTrigger>
                  <TabsTrigger value="transactions">Transactions</TabsTrigger>
                </TabsList>
                
                <TabsContent value="overview">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
                      <div className="lg:col-span-2 space-y-6">
                        <Card>
                          <CardHeader>
                            <div className="flex justify-between items-center">
                              <div>
                                <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />{customer.title} {customer.customer_name}</CardTitle>
                                <CardDescription>Customer ID: {customer.id}</CardDescription>
                              </div>
                              <Badge variant={customer.is_active ? "default" : "outline"}>{customer.is_active ? "Active" : "Inactive"}</Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2 text-sm">
                                <h3 className="font-semibold flex items-center gap-2"><Phone className="h-4 w-4" />Contact Information</h3>
                                <p><strong>Primary:</strong> {customer.phone_number1}</p>
                                {customer.phone_number2 && <p><strong>Secondary:</strong> {customer.phone_number2}</p>}
                            </div>
                            <div className="space-y-2 text-sm">
                                <h3 className="font-semibold flex items-center gap-2"><MapPin className="h-4 w-4" />Address</h3>
                                <p>{customer.address}</p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                      <div className="lg:col-span-1 space-y-6">
                        <Card>
                          <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" />Financial Summary</CardTitle></CardHeader>
                          <CardContent className="space-y-3">
                            <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Balance</span><span className="font-semibold">{formatCurrency(customer.customer_balance)}</span></div>
                            <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Total Purchased</span><span className="font-semibold">{formatCurrency(customer.total_purchased)}</span></div>
                            <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Total Paid</span><span className="font-semibold">{formatCurrency(customer.total_paid)}</span></div>
                            <div className="flex justify-between items-center text-sm"><span className="text-muted-foreground">Total Due</span><span className="font-semibold">{formatCurrency(customer.total_due)}</span></div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                </TabsContent>
                
                <TabsContent value="purchases">
                  <PurchaseHistoryTab customerId={id} />
                </TabsContent>
                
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