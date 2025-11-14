"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import { MoreHorizontal, Eye, FileText, Trash2, PlusCircle, Search, ArrowUpDown, Calendar, Ban, ArrowLeft, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import PrintInvoice from "./PrintInvoice";
import { getInvoices, deleteInvoice, cancelInvoice } from "@/app/(protected)/Sale/invoice/actions/invoiceactions";
import { Invoice } from "./types/invoiceType";
import { formatCurrency } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import { useInvoicePermissions } from "@/hooks/use-invoice-permissions";
import { PermissionGuard } from "@/components/permission-guard";
import { Badge } from "@/components/ui/badge";

const ITEMS_PER_PAGE = 10;

const getStatusColor = (status: Invoice["status"]) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "cancelled":
      return "bg-gray-200 text-gray-600 border-gray-300 line-through";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

// Skeleton component for a single table row
const TableRowSkeleton = () => (
  <TableRow>
    <TableCell className="py-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-24" /></TableCell>
    <TableCell className="py-4 space-y-2">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-3 w-24" />
    </TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-28" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-7 w-24 rounded-full" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-20" /></TableCell>
    <TableCell className="py-4 text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
    <TableCell className="py-4 text-center"><Skeleton className="h-8 w-8 rounded-full mx-auto" /></TableCell>
  </TableRow>
);

// Skeleton component for the entire list page
const InvoiceListSkeleton = () => (
    <div className="w-full max-w-7xl mx-auto mt-8 animate-pulse">
        {/* Placeholder for header - Go Back, Role, Title, Add New */}
        <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-6 w-32" />
        </div>
        <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-10 w-60" />
            <Skeleton className="h-10 w-36" />
        </div>
        <Card className="shadow-sm border rounded-lg overflow-hidden">
            <CardHeader>
                <Skeleton className="h-7 w-40" />
            </CardHeader>
            <div className="px-6 pb-4">
                <Skeleton className="h-10 w-full" />
            </div>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted">
                            <TableRow>
                                {[...Array(8)].map((_, i) => (
                                    <TableHead key={i} className="py-5"><Skeleton className="h-5 w-full" /></TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {[...Array(ITEMS_PER_PAGE)].map((_, i) => <TableRowSkeleton key={i} />)}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t py-4">
                <Skeleton className="h-5 w-48" />
                <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-9 w-9" />
                    <Skeleton className="h-9 w-9" />
                    <Skeleton className="h-9 w-20" />
                </div>
            </CardFooter>
        </Card>
    </div>
);


const InvoiceList: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [printingInvoiceId, setPrintingInvoiceId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  
  // Destructure relevant user permissions and loading state
  const { 
    invoicePermissions, 
    loading: userLoading, 
    isAdmin, 
    isManager, 
    isRegularUser, 
    isSaleSupport 
  } = useInvoicePermissions(); 

  const formatInvoiceDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };


  const fetchInvoices = useCallback(async (page: number, order: string, search: string) => {
    setIsLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE
      };

      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      const response = await getInvoices(queryParams);

      if (Array.isArray(response.results)) {
        setInvoices(response.results);
        setTotalCount(response.count);
        setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
      } else {
        console.warn("fetchInvoices - Unexpected response format");
        toast.error("Unexpected response format from server");
      }
    } catch (error) {
      console.error("fetchInvoices - Failed to fetch invoices:", error);
      toast.error(`Failed to fetch invoices: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchInvoices]);
  
  useEffect(() => {
    // Reset to page 1 when search or sort changes, but not for the initial load
    if (currentPage !== 1) {
        setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchTerm, ordering]);

  const toggleSortOrder = (field: string) => {
    let newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const handleDeleteInvoice = async (id: number) => {
    const toastId = toast.loading("Deleting invoice...");
    try {
      await deleteInvoice(id);
      toast.success("Invoice deleted successfully.", { id: toastId });
      
      if (invoices.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        fetchInvoices(currentPage, ordering, debouncedSearchTerm);
      }
    } catch (error: any) {
      toast.error("Failed to delete invoice.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    }
  };

  const handleCancelInvoice = async (id: number, number: string) => {
    const toastId = toast.loading(`Cancelling invoice #${number}...`);
    try {
      const result = await cancelInvoice(id);
      toast.success(result.message, { id: toastId });
      fetchInvoices(currentPage, ordering, debouncedSearchTerm);
    } catch (error: any) {
      toast.error(`Failed to cancel invoice #${number}.`, {
        id: toastId,
        description: error.message || "Please try again.",
      });
    }
  };
  const handlePrintInvoice = (id: number) => {
    setPrintingInvoiceId(id);
  };

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      if (currentPage <= 2) {
        end = 4;
      }
      if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }
      if (start > 2) {
        pages.push('...');
      }
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) {
        pages.push('...');
      }
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
        setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
      if (currentPage < totalPages) {
          setCurrentPage(prev => prev + 1);
      }
  };

  const handlePageClick = (page: number) => {
      setCurrentPage(page);
  };

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  // Loading state for user permissions
  if (userLoading) {
    return (
      <div className="min-h-screen bg-background p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading permissions...</p>
        </div>
      </div>
    );
  }

  // Loading state for invoice data after permissions are loaded
  if (isLoading && invoices.length === 0) {
    return <InvoiceListSkeleton />;
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
      <Toaster richColors position="top-right" />
      
      {/* Top Section: Go Back Button and User Role Badge */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
            {/* FIX: Ensure Link has a single child by wrapping its content in a span */}
            <Link href="/Sale/dashboard">
                <span className="flex items-center">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                </span>
            </Link>
        </Button>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="outline" className="capitalize">
            {isAdmin && "Admin"} {isManager && "Manager"} {isRegularUser && "User"} {isSaleSupport && "Sale Support"}
          </Badge>
        </div>
      </div>

      {/* Main Title and Add New Button */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">Invoices ({totalCount})</h1>
        <PermissionGuard permissions={invoicePermissions} action="create">
          <Link href="/Sale/invoice/create">
            <Button size="sm"><PlusCircle className="mr-2 h-4 w-4" /> New Invoice</Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card className="bg-card text-card-foreground shadow-sm border rounded-lg overflow-hidden">
        <CardHeader>
          {/* Search Input in CardHeader */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search invoices by number, customer, status..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
      
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="font-semibold text-foreground py-3 w-12">SL#</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">
                    <Button 
                      variant="ghost" 
                      onClick={() => toggleSortOrder('invoice_number')}
                      className="px-1 font-semibold"
                    >
                      Invoice #
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="font-semibold text-foreground py-3">
                    Customer
                  </TableHead>
                  <TableHead className="font-semibold text-foreground py-3">
                    <Button 
                      variant="ghost" 
                      onClick={() => toggleSortOrder('invoice_date')}
                      className="px-1 font-semibold"
                    >
                      Date
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Status</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Due Amount</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-right">Total Value</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
              {invoices.length > 0 ? (
                invoices.map((invoice, index) => {
                  const dueAmount = parseFloat(invoice.due_amount);
                  const totalAmount = parseFloat(invoice.adjusted_total_amount);
                  return (
                    <TableRow key={invoice.id} className="border-b hover:bg-muted/50 transition-colors">
                      <TableCell className="py-4 text-center font-medium">
                          {startIndex + index + 1}
                        </TableCell>
                        <TableCell className="py-4 font-medium">
                          <Link
                            href={`/Sale/invoice/${invoice.id}`}
                            className="hover:underline font-medium text-blue-600"
                          >
                            {invoice.invoice_number}
                          </Link>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="font-medium">{invoice.customer.customer_name}</div>
                          <div className="text-xs text-muted-foreground">{invoice.customer.phone_number1}</div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {formatInvoiceDate(invoice.invoice_date)}
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(invoice.status)}`}>
                            {invoice.status}
                          </span>
                        </TableCell>
                        <TableCell
                          className={`py-4 font-medium ${
                            dueAmount > 0 ? "text-red-500" : "text-green-600"
                          }`}
                        >
                          {formatCurrency(dueAmount)}
                        </TableCell>
                        <TableCell className="py-4 text-right font-medium">
                          {formatCurrency(totalAmount)}
                        </TableCell>
                      <TableCell className="py-4 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted rounded-full">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                              <Link href={`/Sale/invoice/${invoice.id}`}>
                                <Eye className="mr-2 h-4 w-4" /><span>View Details</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handlePrintInvoice(invoice.id)}>
                              <FileText className="mr-2 h-4 w-4" /><span>Print Invoice</span>
                            </DropdownMenuItem>

                            <PermissionGuard permissions={invoicePermissions} action="cancel">
                              {invoice.status !== 'completed' && invoice.status !== 'cancelled' && (
                                <DropdownMenuItem onSelect={() => handleCancelInvoice(invoice.id, invoice.invoice_number)} className="text-orange-600 focus:text-orange-600"><Ban className="mr-2 h-4 w-4" /><span>Cancel Invoice</span></DropdownMenuItem>
                              )}
                            </PermissionGuard>
                               
                            <PermissionGuard permissions={invoicePermissions} action="delete">
                              <AlertDialog>
                                <AlertDialogTrigger asChild><DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600 focus:text-red-600"><Trash2 className="mr-2 h-4 w-4" /><span>Delete Invoice</span></DropdownMenuItem></AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete invoice <strong className="font-medium">{invoice.invoice_number}</strong>. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteInvoice(invoice.id)} className="bg-red-600 hover:bg-red-700">Confirm Delete</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </PermissionGuard>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">{searchTerm ? "No invoices match your search." : "No invoices found."}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing{" "}
              <strong>
                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> invoices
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
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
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
      {printingInvoiceId && (<PrintInvoice params={{ invoiceId: String(printingInvoiceId) }} onClose={() => setPrintingInvoiceId(null)} />)}
    </div>
  );
};

export default InvoiceList;