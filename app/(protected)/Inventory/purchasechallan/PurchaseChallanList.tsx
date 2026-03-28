// app\(protected)\Inventory\purchasechallan\PurchaseChallanList.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, ShieldX, Download, Eye, Archive, ArchiveRestore } from "lucide-react";
import { useDebounce } from "use-debounce";
import { getPurchaseChallans, softDeletePurchaseChallan, restorePurchaseChallan } from "./actions/PCactions";
import { PurchaseChallan, PurchaseChallanStatus } from "./types/PCtype";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const ITEMS_PER_PAGE = 10;

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getStatusBadgeVariant = (
  status: PurchaseChallanStatus
): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
  switch (status) {
    case "delivered": return "default";
    case "in_progress": return "secondary";
    case "returned": return "destructive";
    case "exchanged": return "outline";
    default: return "secondary";
  }
};

export default function PurchaseChallanList() {
  const [challans, setChallans] = useState<PurchaseChallan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [selectedChallanId, setSelectedChallanId] = useState<number | null>(null);
  const [selectedChallanName, setSelectedChallanName] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // State for filtering and searching
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState<PurchaseChallanStatus | "all">("all");
  const [showInactive, setShowInactive] = useState(false);
  const startSerialNumber = (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const { can, loading: authLoading } = useAuth();

  // Permission checks
  const canView = can('view');
  const canEdit = can('edit');
  const canDelete = can('delete');
  const canExport = can('export');

  const fetchChallans = useCallback(async (page: number, search: string, status: string, includeInactive: boolean) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("page_size", String(ITEMS_PER_PAGE));
      if (search) {
        params.set("search", search);
      }
      if (status && status !== "all") {
        params.set("status", status);
      }
      // Don't filter by is_active if we want to show inactive
      if (!includeInactive) {
        params.set("is_active", "true");
      }
      params.set("ordering", "-created_at");
      const response = await getPurchaseChallans(params);
      setChallans(response.results || []);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
    } catch (err) {
      console.error("Failed to fetch purchase challans:", err);
      setError("Failed to load Purchase Challans. Please try refreshing the page.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && canView) {
      fetchChallans(currentPage, debouncedSearchTerm, statusFilter, showInactive);
    }
  }, [currentPage, debouncedSearchTerm, statusFilter, showInactive, fetchChallans, authLoading, canView]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, statusFilter, showInactive]);

  const handleSoftDelete = async (id: number, orderNumber: string) => {
    if (!canDelete) {
      toast.error("You don't have permission to delete purchase challans.");
      return;
    }
    setIsSubmitting(true);
    try {
      await softDeletePurchaseChallan(id);
      toast.success(`Purchase Challan ${orderNumber} archived successfully!`);
      if (challans.length === 1 && currentPage > 1) {
        setCurrentPage(prev => prev - 1);
      } else {
        fetchChallans(currentPage, debouncedSearchTerm, statusFilter, showInactive);
      }
    } catch (error) {
      toast.error("Failed to archive purchase challan");
    } finally {
      setIsSubmitting(false);
      setSelectedChallanId(null);
    }
  };

  const handleRestore = async (id: number, orderNumber: string) => {
    if (!canEdit) {
      toast.error("You don't have permission to restore purchase challans.");
      return;
    }
    setIsSubmitting(true);
    try {
      await restorePurchaseChallan(id);
      toast.success(`Purchase Challan ${orderNumber} restored successfully!`);
      fetchChallans(currentPage, debouncedSearchTerm, statusFilter, showInactive);
    } catch (error) {
      toast.error("Failed to restore purchase challan");
    } finally {
      setIsSubmitting(false);
      setSelectedChallanId(null);
    }
  };

  const handleExport = async () => {
    if (!canExport) {
      toast.error("You don't have permission to export purchase challans.");
      return;
    }

    try {
      toast.loading("Preparing export...");

      // Fetch all challans without pagination for export
      const params = new URLSearchParams();
      params.set("page_size", "10000");
      if (debouncedSearchTerm) params.set("search", debouncedSearchTerm);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (!showInactive) params.set("is_active", "true");

      const response = await getPurchaseChallans(params);
      const allChallans = response.results;

      // Convert to CSV - FIX: Use different property names to avoid duplicates
      const csvData = allChallans.map(challan => ({
        'Challan #': challan.order_number,
        'Warehouse': challan.warehouse_name,
        'Challan Status': challan.status.replace(/_/g, " "),  // Changed from 'Status' to 'Challan Status'
        'Delivery Date': formatDate(challan.delivery_date),
        'Total Items': challan.items.reduce((sum, item) => sum + item.quantity, 0),
        'Created By': challan.created_by_email || 'N/A',
        'Created At': new Date(challan.created_at).toLocaleString(),
        'Last Updated': new Date(challan.updated_at).toLocaleString(),
        'Record Status': challan.is_active ? 'Active' : 'Archived'  // This was the duplicate
      }));

      if (csvData.length === 0) {
        toast.dismiss();
        toast.warning("No data to export");
        return;
      }

      // Convert to CSV string
      const headers = Object.keys(csvData[0]);
      const csvRows = [
        headers.join(','),
        ...csvData.map(row => headers.map(header => JSON.stringify(row[header as keyof typeof row] || '')).join(','))
      ];
      const csvString = csvRows.join('\n');

      // Download CSV
      const blob = new Blob([csvString], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchase-challans-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(`Exported ${csvData.length} purchase challans successfully!`);
    } catch (error) {
      toast.dismiss();
      toast.error(`Failed to export: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };
  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(p => p + 1);
  };
  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };

  const generatePageNumbers = () => {
    const pages = [];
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

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600" />
            <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
            <p className="text-red-600">You do not have permission to view purchase challans.</p>
            <Link href="/Inventory/dashboard">
              <Button variant="outline">Go to Inventory Dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />
      <div className="flex items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Purchase Challans
          </h1>
          <p className="text-muted-foreground">
            View posted internal stock transfers and deliveries to warehouses.
          </p>
        </div>
        <div className="flex gap-2">
          {/* Export button - requires 'export' permission */}
          {canExport && (
            <Button variant="outline" onClick={handleExport} disabled={isSubmitting}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          )}
        </div>
      </div>
      <Card className="bg-card text-card-foreground shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by Challan # or Warehouse..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as PurchaseChallanStatus | "all")}
              disabled={isSubmitting}
            >
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="returned">Returned</SelectItem>
                <SelectItem value="exchanged">Exchanged</SelectItem>
              </SelectContent>
            </Select>

            {/* Show Archived toggle - only for users with edit/delete permissions */}
            {(canEdit || canDelete) && (
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="show-inactive"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                  disabled={isSubmitting}
                />
                <label htmlFor="show-inactive" className="text-sm text-muted-foreground">
                  Show Archived
                </label>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">SL#</TableHead>
                  <TableHead>Challan #</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Delivery Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead className="text-center">Total Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="mt-2 text-muted-foreground">Loading challans...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-64 text-center text-destructive">
                      <CardTitle className="text-destructive">An Error Occurred</CardTitle>
                      <CardDescription className="text-destructive/80 mt-2">{error}</CardDescription>
                    </TableCell>
                  </TableRow>
                ) : challans.length > 0 ? (
                  challans.map((challan, index) => (
                    <TableRow key={challan.id} className={!challan.is_active ? "opacity-60 bg-muted/30" : ""}>
                      <TableCell className="font-medium">{startSerialNumber + index}</TableCell>
                      <TableCell className="font-medium">
                        <Link
                          href={`/Inventory/purchasechallan/${challan.id}`}
                          className="hover:underline text-blue-600 dark:text-blue-400"
                        >
                          {challan.order_number}
                        </Link>
                      </TableCell>
                      <TableCell>{challan.warehouse_name}</TableCell>
                      <TableCell>{formatDate(challan.delivery_date)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getStatusBadgeVariant(challan.status)} className="capitalize">
                          {challan.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{challan.created_by_email || "N/A"}</TableCell>
                      <TableCell className="text-center">{challan.items.reduce((sum, item) => sum + item.quantity, 0)}</TableCell>
                      <TableCell>
                        {challan.is_active ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                            Archived
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={isSubmitting}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem asChild>
                              <Link href={`/Inventory/purchasechallan/${challan.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </Link>
                            </DropdownMenuItem>

                            {/* Print option - all authenticated users */}
                            <DropdownMenuItem asChild>
                              <Link href={`/Inventory/purchasechallan/${challan.id}/print`}>
                                <Download className="mr-2 h-4 w-4" />
                                Print Challan
                              </Link>
                            </DropdownMenuItem>

                            {/* Archive/Restore actions based on active status */}
                            {challan.is_active ? (
                              // Archive - requires 'delete' permission
                              canDelete && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-amber-600"
                                    onClick={() => {
                                      setSelectedChallanId(challan.id);
                                      setSelectedChallanName(challan.order_number);
                                      setIsDeleteAlertOpen(true);
                                    }}
                                  >
                                    <Archive className="mr-2 h-4 w-4" />
                                    Archive
                                  </DropdownMenuItem>
                                </>
                              )
                            ) : (
                              // Restore - requires 'edit' permission
                              canEdit && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-green-600"
                                    onClick={() => handleRestore(challan.id, challan.order_number)}
                                  >
                                    <ArchiveRestore className="mr-2 h-4 w-4" />
                                    Restore
                                  </DropdownMenuItem>
                                </>
                              )
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      No Purchase Challans match your filters.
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
                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> challans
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

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Purchase Challan?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive Purchase Challan <strong>{selectedChallanName}</strong>?
              This will mark it as inactive. You can restore it later if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedChallanId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedChallanId && handleSoftDelete(selectedChallanId, selectedChallanName)}
              className="bg-amber-600 hover:bg-amber-700"
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}