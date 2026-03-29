// app/(protected)/Sale/invoice/InvoiceList.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import {
  MoreHorizontal, Eye, FileText, Trash2, PlusCircle, Search,
  ArrowUpDown, Calendar, Ban, ArrowLeft, Edit, Archive, RotateCcw,
  Package, CreditCard, Loader2, RefreshCw
} from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  getInvoices,
  softDeleteInvoice,
  restoreInvoice,
  hardDeleteInvoice,
  cancelInvoice,
  updateInvoiceDelivery
} from "@/app/(protected)/Sale/invoice/actions/invoiceactions";
import { Invoice, DeliveryStatus } from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { formatCurrency } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import DeliveryUpdateModal from "./DeliveryUpdateModal"; // Changed from AddDeliveryChargeModal
import { useAuth } from "@/context/AuthContext";

const ITEMS_PER_PAGE = 10;

const getStatusColor = (status: Invoice["status"], isActive: boolean = true) => {
  if (!isActive) {
    return "bg-gray-200 text-gray-600 border-gray-300 line-through";
  }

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

const getDeliveryStatusBadge = (status: DeliveryStatus) => {
  switch (status) {
    case "PAID_BY_CUSTOMER":
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Paid by Customer</Badge>;
    case "PAID_BY_BRANCH":
      return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Paid by Branch</Badge>;
    case "FREE":
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Free Delivery</Badge>;
    case "NONE":
    default:
      return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Self Pickup</Badge>;
  }
};

const TableRowSkeleton = () => (
  <TableRow>
    <TableCell className="py-4 text-center"><Skeleton className="h-5 w-8 mx-auto" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-24" /></TableCell>
    <TableCell className="py-4 space-y-2"><Skeleton className="h-5 w-32" /><Skeleton className="h-3 w-24" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-28" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-7 w-24 rounded-full" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-20" /></TableCell>
    <TableCell className="py-4"><Skeleton className="h-5 w-20" /></TableCell>
    <TableCell className="py-4 text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
    <TableCell className="py-4 text-center"><Skeleton className="h-8 w-8 rounded-full mx-auto" /></TableCell>
  </TableRow>
);

const InvoiceListSkeleton = () => (
  <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
    <div className="flex items-center justify-between mb-4">
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-6 w-32" />
    </div>
    <div className="flex items-center justify-between mb-6">
      <Skeleton className="h-10 w-60" />
      <Skeleton className="h-10 w-36" />
    </div>
    <Card className="shadow-sm border rounded-lg overflow-hidden">
      <CardHeader><Skeleton className="h-7 w-40" /></CardHeader>
      <div className="px-6 pb-4"><Skeleton className="h-10 w-full" /></div>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                {[...Array(9)].map((_, i) => (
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
  const { can, loading: authLoading, user } = useAuth();
  const isSuperuser = user?.is_superuser || false;

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-created_at');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedInvoiceForDelivery, setSelectedInvoiceForDelivery] = useState<Invoice | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const formatInvoiceDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const fetchInvoices = useCallback(async (page: number, order: string, search: string, showInactive: boolean) => {
    setDataLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page,
        page_size: ITEMS_PER_PAGE
      };

      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      // Add filter for active/inactive
      if (!showInactive) {
        queryParams.is_active = 'true';
      } else {
        queryParams.is_active = 'false';
      }

      const response = await getInvoices(queryParams);

      if (response && Array.isArray(response.results)) {
        setInvoices(response.results);
        setTotalCount(response.count);
        setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
      } else {
        console.error("Unexpected response format:", response);
        toast.error("Unexpected response format from server");
      }
    } catch (error) {
      console.error("Fetch invoices error:", error);
      toast.error(`Failed to fetch invoices: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setDataLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
  }, [currentPage, ordering, debouncedSearchTerm, showInactive, fetchInvoices]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, ordering, showInactive]);

  const toggleSortOrder = (field: string) => {
    setOrdering(ordering === field ? `-${field}` : field);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
  };

  // SOFT DELETE (Archive)
  const handleSoftDeleteInvoice = async (id: number, number: string) => {
    if (!can('delete_saleorder') && !isSuperuser) {
      toast.error("You do not have permission to archive invoices.");
      return;
    }

    const toastId = toast.loading(`Archiving invoice #${number}...`);
    try {
      const result = await softDeleteInvoice(id);
      toast.success(result.message || "Invoice archived successfully.", { id: toastId });
      fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
    } catch (error: any) {
      toast.error("Failed to archive invoice.", {
        id: toastId,
        description: error.message || "Please try again."
      });
    }
  };

  // RESTORE
  const handleRestoreInvoice = async (id: number, number: string) => {
    if (!can('change_saleorder') && !isSuperuser) {
      toast.error("You do not have permission to restore invoices.");
      return;
    }

    const toastId = toast.loading(`Restoring invoice #${number}...`);
    try {
      const result = await restoreInvoice(id);
      toast.success(result.message || "Invoice restored successfully.", { id: toastId });
      fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
    } catch (error: any) {
      toast.error("Failed to restore invoice.", {
        id: toastId,
        description: error.message || "Please try again."
      });
    }
  };

  // HARD DELETE (Superuser only)
  const handleHardDeleteInvoice = async (id: number, number: string) => {
    if (!isSuperuser) {
      toast.error("Only superusers can permanently delete invoices.");
      return;
    }

    const toastId = toast.loading(`Permanently deleting invoice #${number}...`);
    try {
      await hardDeleteInvoice(id);
      toast.success("Invoice permanently deleted.", { id: toastId });
      if (invoices.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
      }
    } catch (error: any) {
      toast.error("Failed to delete invoice.", {
        id: toastId,
        description: error.message || "Please try again."
      });
    }
  };

  // CANCEL
  const handleCancelInvoice = async (id: number, number: string) => {
    if (!can('change_saleorder')) {
      toast.error("You do not have permission to cancel invoices.");
      return;
    }

    const toastId = toast.loading(`Cancelling invoice #${number}...`);
    try {
      const result = await cancelInvoice(id);
      toast.success(result.message, { id: toastId });
      fetchInvoices(currentPage, ordering, debouncedSearchTerm, showInactive);
    } catch (error: any) {
      toast.error(`Failed to cancel invoice #${number}.`, {
        id: toastId,
        description: error.message || "Please try again."
      });
    }
  };

  // UPDATE DELIVERY - Fixed type signature
  const handleSaveDeliveryCharge = async (
    invoiceId: number,
    deliveryData: { delivery_charge: string; delivery_status: DeliveryStatus } // Changed to DeliveryStatus
  ) => {
    if (!can('change_saleorder')) {
      toast.error("You do not have permission to edit invoices.");
      return;
    }

    setIsSaving(true);
    const toastId = toast.loading(`Updating delivery for Invoice #${invoiceId}...`);
    try {
      const updatedInvoice = await updateInvoiceDelivery(invoiceId, deliveryData);
      toast.success("Delivery details updated successfully.", { id: toastId });
      setShowDeliveryModal(false);
      setSelectedInvoiceForDelivery(null);

      // Update the invoice in the list optimistically
      setInvoices(prev => prev.map(inv =>
        inv.id === invoiceId ? { ...inv, ...updatedInvoice } : inv
      ));
    } catch (error: any) {
      toast.error("Failed to update delivery details.", {
        id: toastId,
        description: error.message || "Please try again."
      });
    } finally {
      setIsSaving(false);
    }
  };

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);

      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 2) end = 4;
      if (currentPage >= totalPages - 1) start = totalPages - 3;

      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');
      if (totalPages > 1) pages.push(totalPages);
    }
    return pages;
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(p => p + 1);
  };

  const handlePageClick = (page: number) => setCurrentPage(page);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const isLoading = dataLoading || authLoading;

  // Count active vs inactive
  const activeCount = invoices.filter(inv => inv.is_active !== false).length;
  const inactiveCount = invoices.length - activeCount;

  if (isLoading && invoices.length === 0) {
    return <InvoiceListSkeleton />;
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
      <Toaster richColors position="top-right" />

      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
          <Link href="/Sale/dashboard">
            <span className="flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </span>
          </Link>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">Invoices</h1>
          <Badge variant="outline" className="text-sm">
            Total: {totalCount}
          </Badge>
          {inactiveCount > 0 && (
            <Badge variant="secondary" className="text-sm">
              Archived: {inactiveCount}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {/* Toggle active/inactive view */}
          <Button
            variant={showInactive ? "default" : "outline"}
            size="sm"
            onClick={() => setShowInactive(!showInactive)}
            className="flex items-center gap-2"
          >
            <Archive className="h-4 w-4" />
            {showInactive ? "Showing Archived" : "Show Archived"}
          </Button>

          {can('add_saleorder') && (
            <Link href="/Sale/invoice/create">
              <Button size="sm">
                <PlusCircle className="mr-2 h-4 w-4" /> New Invoice
              </Button>
            </Link>
          )}
        </div>
      </div>

      <Card className="bg-card text-card-foreground shadow-sm border rounded-lg overflow-hidden">
        <CardHeader>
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
                    <Button variant="ghost" onClick={() => toggleSortOrder('invoice_number')} className="px-1 font-semibold">
                      Invoice #<ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Customer</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">
                    <Button variant="ghost" onClick={() => toggleSortOrder('invoice_date')} className="px-1 font-semibold">
                      Date<ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Status</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Delivery</TableHead>
                  <TableHead className="font-semibold text-foreground py-3">Due Amount</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-right">Grand Total</TableHead>
                  <TableHead className="font-semibold text-foreground py-3 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {invoices.length > 0 ? (
                  invoices.map((invoice, index) => {
                    const dueAmount = parseFloat(invoice.due_amount || '0');
                    const grandTotal = parseFloat(invoice.grand_total || invoice.total_amount || '0');
                    const isActive = invoice.is_active !== false;

                    return (
                      <TableRow
                        key={invoice.id}
                        className={`border-b hover:bg-muted/50 transition-colors ${!isActive ? 'opacity-70 bg-gray-50' : ''}`}
                      >
                        <TableCell className="py-4 text-center font-medium">
                          {startIndex + index + 1}
                        </TableCell>

                        <TableCell>
                          {can('view_saleorder') && isActive ? (
                            <Link
                              href={`/Sale/invoice/${invoice.id}`}
                              className="hover:underline font-medium text-blue-600"
                            >
                              {invoice.invoice_number}
                            </Link>
                          ) : (
                            <span className="font-medium text-gray-500">
                              {invoice.invoice_number}
                              {!isActive && " (Archived)"}
                            </span>
                          )}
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
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(invoice.status, isActive)}`}>
                            {invoice.status}
                          </span>
                        </TableCell>

                        <TableCell className="py-4">
                          {getDeliveryStatusBadge(invoice.delivery_status)}
                          {parseFloat(invoice.delivery_charge || '0') > 0 && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Charge: {formatCurrency(parseFloat(invoice.delivery_charge))}
                              {parseFloat(invoice.delivery_charge_paid || '0') > 0 &&
                                ` (Paid: ${formatCurrency(parseFloat(invoice.delivery_charge_paid))})`
                              }
                            </div>
                          )}
                        </TableCell>

                        <TableCell className={`py-4 font-medium ${dueAmount > 0 ? "text-red-500" : "text-green-600"}`}>
                          {formatCurrency(dueAmount)}
                        </TableCell>

                        <TableCell className="py-4 text-right font-medium">
                          {formatCurrency(grandTotal)}
                        </TableCell>

                        <TableCell className="py-4 text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted rounded-full">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuLabel>
                                Actions - {invoice.invoice_number}
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />

                              {/* View Details - Only for active invoices */}
                              {can('view_saleorder') && isActive && (
                                <DropdownMenuItem asChild>
                                  <Link href={`/Sale/invoice/${invoice.id}`}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    <span>View Details</span>
                                  </Link>
                                </DropdownMenuItem>
                              )}

                              {/* View PDF - Only for active invoices */}
                              {can('view_saleorder') && isActive && (
                                <DropdownMenuItem asChild>
                                  <Link href={`/Sale/invoice/${invoice.id}/invoice-pdf-viewer`}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    <span>View/Download PDF</span>
                                  </Link>
                                </DropdownMenuItem>
                              )}

                              {/* Edit Delivery - Only for active, non-cancelled invoices */}
                              {can('change_saleorder') && isActive && invoice.status !== 'cancelled' && (
                                <DropdownMenuItem
                                  onSelect={() => {
                                    setSelectedInvoiceForDelivery(invoice);
                                    setShowDeliveryModal(true);
                                  }}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Add/Edit Delivery</span>
                                </DropdownMenuItem>
                              )}

                              {/* Cancel Invoice - Only for active, non-completed/non-cancelled */}
                              {can('change_saleorder') && isActive &&
                                invoice.status !== 'completed' &&
                                invoice.status !== 'cancelled' && (
                                  <DropdownMenuItem
                                    onSelect={() => handleCancelInvoice(invoice.id, invoice.invoice_number)}
                                    className="text-orange-600 focus:text-orange-600"
                                  >
                                    <Ban className="mr-2 h-4 w-4" />
                                    <span>Cancel Invoice</span>
                                  </DropdownMenuItem>
                                )}

                              {/* Restore - Only for inactive invoices */}
                              {!isActive && can('change_saleorder') && (
                                <DropdownMenuItem
                                  onSelect={() => handleRestoreInvoice(invoice.id, invoice.invoice_number)}
                                  className="text-green-600 focus:text-green-600"
                                >
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  <span>Restore Invoice</span>
                                </DropdownMenuItem>
                              )}

                              {/* Soft Delete / Archive - For active invoices */}
                              {isActive && can('delete_saleorder') && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                      className="text-amber-600 focus:text-amber-600"
                                    >
                                      <Archive className="mr-2 h-4 w-4" />
                                      <span>Archive Invoice</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Archive this invoice?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This will soft-delete invoice <strong>{invoice.invoice_number}</strong>.
                                        It will be hidden from default views but can be restored later.
                                        All financial impacts will be reversed.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleSoftDeleteInvoice(invoice.id, invoice.invoice_number)}
                                        className="bg-amber-600 hover:bg-amber-700"
                                      >
                                        Confirm Archive
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}

                              {/* Hard Delete - Superuser only, for any invoice */}
                              {isSuperuser && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                      className="text-red-600 focus:text-red-600"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Permanently Delete</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This will permanently delete invoice <strong>{invoice.invoice_number}</strong> from the database.
                                        This action cannot be undone. Only proceed if you're certain.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleHardDeleteInvoice(invoice.id, invoice.invoice_number)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Permanently Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                      {searchTerm
                        ? "No invoices match your search."
                        : showInactive
                          ? "No archived invoices found."
                          : "No invoices found."}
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
              Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> invoices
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
                      <PaginationLink
                        href="#"
                        isActive={currentPage === page}
                        onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                      >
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

      {/* Delivery Update Modal - Using DeliveryUpdateModal instead of AddDeliveryChargeModal */}
      {selectedInvoiceForDelivery && (
        <DeliveryUpdateModal
          isOpen={showDeliveryModal}
          onClose={() => {
            setSelectedInvoiceForDelivery(null);
            setShowDeliveryModal(false);
          }}
          invoice={selectedInvoiceForDelivery}
          onSave={handleSaveDeliveryCharge}
        />
      )}
    </div>
  );
};

export default InvoiceList;