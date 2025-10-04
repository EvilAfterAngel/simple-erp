"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import { Loader2, MoreHorizontal, Eye, FileText, Trash2, PlusCircle, Search, ArrowUpDown, Calendar } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import PrintInvoice from "./PrintInvoice";
import { getInvoices, deleteInvoice } from "@/app/pos/invoice/actions/invoiceactions";
import { Invoice, PaginatedResponse } from "./types/invoiceType";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";

const ITEMS_PER_PAGE = 10;

const getStatusColor = (status: Invoice["status"]) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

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

      console.log("fetchInvoices - queryParams:", queryParams);
      const response = await getInvoices(queryParams);
      console.log("fetchInvoices - response:", response);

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
      toast.error("Failed to fetch invoices");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchInvoices]);

  // Reset to page 1 when search or ordering changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchInvoices(1, ordering, debouncedSearchTerm);
    }
  }, [ordering, debouncedSearchTerm, fetchInvoices]);

  const toggleSortOrder = (field: string) => {
    let newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const handleDeleteInvoice = async (id: number) => {
    const toastId = toast.loading("Deleting invoice...");
    try {
      await deleteInvoice(id);
      toast.success("Invoice deleted successfully.", { id: toastId });
      
      // Refetch current page or go to previous page if this was the last item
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

  const handlePrintInvoice = (id: number) => {
    setPrintingInvoiceId(id);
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

  if (isLoading && invoices.length === 0) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Invoices</h1>
        <Link href="/pos/invoice/create">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Invoice
          </Button>
        </Link>
      </div>

      <Card className="bg-card text-card-foreground shadow-sm border rounded-lg overflow-hidden">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Invoice List</CardTitle>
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
              placeholder="Search invoices by number, customer, status..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-full">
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
                      {ordering === 'invoice_number' && '(A-Z)'}
                      {ordering === '-invoice_number' && '(Z-A)'}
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
                      {ordering === 'invoice_date' && '(Newest)'}
                      {ordering === '-invoice_date' && '(Oldest)'}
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
                    const totalAmount = parseFloat(invoice.total_amount);

                    return (
                      <TableRow
                        key={invoice.id}
                        className="border-b hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="py-4 text-center font-medium">
                          {startIndex + index + 1}
                        </TableCell>
                        <TableCell className="py-4 font-medium">
                          <Link
                            href={`/pos/invoice/${invoice.id}`}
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
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link href={`/pos/invoice/${invoice.id}`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  <span>View Details</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => handlePrintInvoice(invoice.id)}>
                                <FileText className="mr-2 h-4 w-4" />
                                <span>Print Invoice</span>
                              </DropdownMenuItem>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>Delete Invoice</span>
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Are you absolutely sure?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete invoice{" "}
                                      <strong className="font-medium">
                                        {invoice.invoice_number}
                                      </strong>
                                      . This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteInvoice(invoice.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Confirm Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      {searchTerm ? "No invoices match your search." : "No invoices found."}
                    </TableCell>
                  </TableRow>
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

      {printingInvoiceId && (
        <PrintInvoice
          params={{ invoiceId: String(printingInvoiceId) }}
          onClose={() => setPrintingInvoiceId(null)}
        />
      )}
    </div>
  );
};

export default InvoiceList;