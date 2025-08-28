"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2 } from "lucide-react";
import { getGrns, approveGRN, reviewGRN } from "./actions/GRNactions";
import { GoodsReceiptNote } from "./types/GRNTypes";
import { Toaster, toast } from "sonner";
import { Card,CardContent,CardDescription,CardHeader,CardTitle,} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuTrigger,} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from "@/components/ui/select";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,} from "@/components/ui/alert-dialog";
import { formatDateTime } from "@/lib/utils/utils";


type GRNStatus = "pending" | "reviewed" | "approved";

const getStatusBadgeVariant = (
  status: GRNStatus
): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
  switch (status) {
    case "pending":
      return "destructive";
    case "reviewed":
      return "secondary";
    case "approved":
      return "outline";
    default:
      return "secondary";
  }
};

// --- Main Component Definition ---
export default function GoodsReceiptNotesList() {
  const [grns, setGrns] = useState<GoodsReceiptNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<GRNStatus | "all">("all");
  const [isApproveAlertOpen, setIsApproveAlertOpen] = useState(false);
  const [isReviewAlertOpen, setIsReviewAlertOpen] = useState(false);
  const [selectedGrnId, setSelectedGrnId] = useState<number | null>(null);

  const fetchGrns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getGrns();
      setGrns(response.results || []);
    } catch (err) {
      console.error("Failed to fetch GRN data:", err);
      setError(
        "Failed to load Goods Receipt Notes. Please try refreshing the page."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGrns();
  }, [fetchGrns]);

  const handleReviewClick = (grnId: number) => {
    setSelectedGrnId(grnId);
    setIsReviewAlertOpen(true);
  };

  const confirmReview = async () => {
    if (!selectedGrnId) return;
    const originalGrns = [...grns];
    const grnToUpdate = grns.find(g => g.id === selectedGrnId);

    setGrns(prevGrns => prevGrns.map(g => g.id === selectedGrnId ? { ...g, status: 'reviewed' } : g));
    setIsReviewAlertOpen(false);

    const toastId = toast.loading("Marking GRN as reviewed...");
    try {
      await reviewGRN(selectedGrnId);
      toast.success("GRN marked as reviewed successfully!", { id: toastId });
      fetchGrns();
    } catch (error: any) {
      setGrns(originalGrns);
      toast.error("Failed to mark GRN as reviewed.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
      console.error("Failed to mark GRN as reviewed:", error);
    } finally {
      setSelectedGrnId(null);
    }
  };

  const handleApproveClick = (grnId: number) => {
    setSelectedGrnId(grnId);
    setIsApproveAlertOpen(true);
  };

  const confirmApprove = async (createReturn: boolean) => {
    if (!selectedGrnId) return;
    setIsApproveAlertOpen(false);

    const toastId = toast.loading("Approving GRN...");
    try {
      await approveGRN(selectedGrnId, {
        createReturnForDiscrepancies: createReturn,
      });

      toast.success("GRN approved successfully!", { 
        id: toastId,
        description: createReturn ? "A return claim was auto-generated for discrepancies." : "Stock levels have been updated."
      });
      fetchGrns();
    } catch (error: any) {
      toast.error("Failed to approve GRN.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
      console.error("Failed to approve GRN:", error);
    } finally {
      setSelectedGrnId(null);
    }
  };

  const filteredGrns = useMemo(() => {
    return grns.filter((grn) => {
      const lowerSearchTerm = searchTerm.toLowerCase();
      const matchesSearch =
        searchTerm === "" ||
        grn.purchase_order.order_number.toLowerCase().includes(lowerSearchTerm) ||
        grn.supplier.supplier_name.toLowerCase().includes(lowerSearchTerm);

      const matchesStatus =
        statusFilter === "all" || grn.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [grns, searchTerm, statusFilter]);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />
      <div className="flex items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Goods Receipt Notes
          </h1>
          <p className="text-muted-foreground">
            Manage incoming deliveries from suppliers.
          </p>
        </div>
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
              onValueChange={(value: string) =>
                setStatusFilter(value as GRNStatus | "all")
              }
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
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-muted-foreground">
                Loading deliveries...
              </p>
            </div>
          ) : error ? (
            <div className="text-center h-64 flex flex-col justify-center items-center text-destructive">
              <CardTitle className="text-destructive">
                An Error Occurred
              </CardTitle>
              <CardDescription className="text-destructive/80 mt-2">
                {error}
              </CardDescription>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Purchase Order #</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Expected Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Received By</TableHead>
                  <TableHead>Reviewed By</TableHead>
                  <TableHead>Reviewed At</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGrns.length > 0 ? (
                  filteredGrns.map((grn) => (
                    <TableRow key={grn.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/inventory/grn/${grn.id}`}
                          className="hover:underline text-blue-600 dark:text-blue-400"
                        >
                          {grn.purchase_order.order_number}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {grn.supplier.supplier_name || "N/A"}
                      </TableCell>
                      <TableCell>
                        {formatDateTime(grn.estimated_delivery_date)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={getStatusBadgeVariant(grn.status)}
                          className="capitalize"
                        >
                          {grn.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {grn.received_by?.full_name || "N/A"}
                      </TableCell>
                      <TableCell>
                        {grn.reviewed_by?.full_name || "N/A"}
                      </TableCell>
                      <TableCell>{formatDateTime(grn.reviewed_at)}</TableCell>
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
                              <Link href={`/inventory/grn/${grn.id}`}>
                                {grn.status === "pending"
                                  ? "Process Receipt"
                                  : "View Details"}
                              </Link>
                            </DropdownMenuItem>
                            {grn.status === "pending" && (
                              <DropdownMenuItem
                                onSelect={(e) => {
                                  e.preventDefault();
                                  handleReviewClick(grn.id);
                                }}
                              >
                                Mark as Reviewed
                              </DropdownMenuItem>
                            )}
                            {grn.status === "reviewed" && (
                              <DropdownMenuItem
                                onSelect={(e) => {
                                  e.preventDefault();
                                  handleApproveClick(grn.id);
                                }}
                              >
                                Approve
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No Goods Receipt Notes match your filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <AlertDialog
        open={isApproveAlertOpen}
        onOpenChange={setIsApproveAlertOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this Goods Receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              This will update stock levels. If there are any damaged or missing
              items, do you want to automatically create a return claim for the
              supplier?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedGrnId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmApprove(false)}
              className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
            >
              Approve Only
            </AlertDialogAction>
            <AlertDialogAction onClick={() => confirmApprove(true)}>
              Approve & Create Return Claim
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={isReviewAlertOpen} onOpenChange={setIsReviewAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Mark this Goods Receipt as Reviewed?
            </AlertDialogTitle>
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
