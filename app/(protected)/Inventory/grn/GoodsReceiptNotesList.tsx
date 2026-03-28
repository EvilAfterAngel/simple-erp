// app\(protected)\Inventory\grn\GoodsReceiptNotesList.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, ArrowUpDown, ShieldX, Plus } from "lucide-react";
import { getGrns, approveGRN, reviewGRN } from "./actions/GRNactions";
import { GoodsReceiptNote, GRNStatus } from "./types/GRNTypes";
import { Toaster, toast } from "sonner";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { formatDate } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

const ITEMS_PER_PAGE = 10;

const getStatusBadgeVariant = (
  status: GRNStatus
): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
  switch (status) {
    case "pending": return "default";
    case "reviewed": return "secondary";
    case "approved": return "outline";
    default: return "secondary";
  }
};

export default function GoodsReceiptNotesList() {
  const [grns, setGrns] = useState<GoodsReceiptNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isApproveAlertOpen, setIsApproveAlertOpen] = useState(false);
  const [isReviewAlertOpen, setIsReviewAlertOpen] = useState(false);
  const [selectedGrnId, setSelectedGrnId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<GRNStatus | "all">("all");
  const [ordering, setOrdering] = useState<string>("-created_at");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const { can, loading } = useAuth();

  const fetchGrns = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        search: debouncedSearchTerm,
        status: statusFilter === "all" ? undefined : statusFilter,
        ordering,
      };
      const response = await getGrns(params);
      setGrns(response.results || []);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
    } catch (err: any) {
      toast.error("Failed to load GRNs", { description: err.message });
      console.error("Failed to fetch GRN data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, statusFilter, ordering]);

  useEffect(() => {
    if (!loading) {
      fetchGrns();
    }
  }, [fetchGrns, loading]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, statusFilter, ordering]);

  const handleReviewClick = (grnId: number) => {
    // Check 'review' permission (Manager, Administrator)
    if (!can('review')) {
      toast.error("You don't have permission to review GRNs.");
      return;
    }
    setSelectedGrnId(grnId);
    setIsReviewAlertOpen(true);
  };

  const confirmReview = async () => {
    if (!selectedGrnId) return;
    setIsReviewAlertOpen(false);
    const toastId = toast.loading("Marking GRN as reviewed...");
    try {
      await reviewGRN(selectedGrnId);
      toast.success("GRN marked as reviewed successfully!", { id: toastId });
      fetchGrns();
    } catch (error: any) {
      toast.error("Failed to mark GRN as reviewed.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    } finally {
      setSelectedGrnId(null);
    }
  };

  const handleApproveClick = (grnId: number) => {
    // Check 'approve' permission (Manager, Administrator)
    if (!can('approve')) {
      toast.error("You don't have permission to approve GRNs.");
      return;
    }
    setSelectedGrnId(grnId);
    setIsApproveAlertOpen(true);
  };

  const confirmApprove = async (createReturn: boolean) => {
    if (!selectedGrnId) return;
    setIsApproveAlertOpen(false);
    const toastId = toast.loading("Approving GRN...");
    try {
      const result = await approveGRN(selectedGrnId, { createReturnForDiscrepancies: createReturn });

      let description = "Stock levels have been updated.";
      if (result.return_claim_created) {
        description = "A return claim was auto-generated for discrepancies.";
      } else if (result.discrepancies_found) {
        description = "Discrepancies were noted but no return claim was created.";
      }

      toast.success("GRN approved successfully!", { id: toastId, description });
      fetchGrns();
    } catch (error: any) {
      toast.error("Failed to approve GRN.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    } finally {
      setSelectedGrnId(null);
    }
  };

  const handleSort = (field: string) => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Check 'view' permission (User, Manager, Administrator)
  if (!can('view')) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600" />
            <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
            <p className="text-red-600">You do not have permission to view Goods Receipt Notes.</p>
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
          <h1 className="text-3xl font-bold text-foreground">Goods Receipt Notes</h1>
          <p className="text-muted-foreground">Manage incoming deliveries from suppliers.</p>
        </div>
        {/* Create button - requires 'add' or 'create' permission */}
        <Can perform="add">
          <Link href="/Inventory/grn/create" passHref>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create GRN
            </Button>
          </Link>
        </Can>
      </div>
      <Card className="bg-card text-card-foreground shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by PO# or Supplier..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value: string) => setStatusFilter(value as GRNStatus | "all")}
            >
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO #</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>
                  <Button variant="ghost" className="px-1" onClick={() => handleSort('purchase_order__estimated_delivery_date')}>
                    Expected Date <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" className="px-1" onClick={() => handleSort('created_at')}>
                    Received At <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <p className="mt-2 text-muted-foreground">Loading deliveries...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : grns.length > 0 ? (
                grns.map((grn) => (
                  <TableRow key={grn.id}>
                    <TableCell className="font-medium">
                      <Link href={`/Inventory/grn/${grn.id}`} className="hover:underline text-blue-600 dark:text-blue-400">
                        {grn.purchase_order?.order_number || grn.purchase_order_number || "N/A"}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {grn.supplier_name || grn.purchase_order?.supplier?.supplier_name || "N/A"}
                    </TableCell>
                    <TableCell>
                      {formatDate(grn.purchase_order?.estimated_delivery_date)}
                    </TableCell>
                    <TableCell>
                      {formatDate(grn.created_at)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={getStatusBadgeVariant(grn.status)} className="capitalize">
                        {grn.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem asChild>
                            <Link href={`/Inventory/grn/${grn.id}`}>
                              {grn.status === "pending" ? "Process Receipt" : "View Details"}
                            </Link>
                          </DropdownMenuItem>

                          {/* Review - requires 'review' permission (Manager, Administrator) */}
                          {grn.status === "pending" && (
                            <Can perform="review">
                              <DropdownMenuItem
                                onSelect={(e) => {
                                  e.preventDefault();
                                  handleReviewClick(grn.id);
                                }}
                              >
                                Mark as Reviewed
                              </DropdownMenuItem>
                            </Can>
                          )}

                          {/* Approve - requires 'approve' permission (Manager, Administrator) */}
                          {grn.status === "reviewed" && (
                            <Can perform="approve">
                              <DropdownMenuItem
                                onSelect={(e) => {
                                  e.preventDefault();
                                  handleApproveClick(grn.id);
                                }}
                              >
                                Approve
                              </DropdownMenuItem>
                            </Can>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No Goods Receipt Notes match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> GRNs
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) setCurrentPage(p => p - 1);
                    }}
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
                        onClick={(e) => {
                          e.preventDefault();
                          setCurrentPage(page as number);
                        }}
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage < totalPages) setCurrentPage(p => p + 1);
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

      {/* Approval Modal */}
      <AlertDialog open={isApproveAlertOpen} onOpenChange={setIsApproveAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this Goods Receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              This will finalize the receipt and update stock levels.
              {selectedGrnId && grns.find(g => g.id === selectedGrnId)?.status === "reviewed" && (
                <span className="block mt-2 text-sm">
                  The GRN must be in "Reviewed" status before approval.
                </span>
              )}
              If there are any damaged or missing items, you can choose to create a return claim.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
            <AlertDialogCancel onClick={() => setSelectedGrnId(null)}>
              Cancel
            </AlertDialogCancel>
            <div className="flex flex-col sm:flex-row gap-2">
              <AlertDialogAction
                onClick={() => confirmApprove(false)}
                className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
              >
                Approve Only
              </AlertDialogAction>
              <AlertDialogAction onClick={() => confirmApprove(true)}>
                Approve & Create Return Claim
              </AlertDialogAction>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Review Modal */}
      <AlertDialog open={isReviewAlertOpen} onOpenChange={setIsReviewAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this Goods Receipt as Reviewed?</AlertDialogTitle>
            <AlertDialogDescription>
              This action confirms that goods have been physically checked and
              quantities are accurate. The GRN will then be ready for final
              approval.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedGrnId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmReview}>
              Mark as Reviewed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}