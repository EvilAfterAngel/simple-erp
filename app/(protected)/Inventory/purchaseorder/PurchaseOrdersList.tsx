// app/(protected)/Inventory/purchaseorder/PurchaseOrdersList.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Toaster, toast } from "sonner";
import { Loader2, MoreHorizontal, Edit, CreditCard, XCircle, Search, ArrowUpDown, PlusCircle, Eye, ArrowLeft, ShieldX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useDebounce } from "use-debounce";
import POUpdateForm from "./POUpdateForm";
import PurchasePaymentForm from "./PurchasePaymentForm";
import { getPurchaseOrders, updatePurchaseOrder, cancelPurchaseOrder } from "./actions/POactions";
import { getAllProducts } from "../product-catalogs/actions/products";
import { getSuppliers } from "../supplier/actions/Supplieractions";
import { getWarehouses } from "@/app/(protected)/Settings/warehouse/actions/Warehouseactions";
import { PurchaseOrder, UpdatePurchaseOrderPayload, CancelOrderResponse } from "./types/POtype";
import { Product } from "../product-catalogs/ProductTypes/ProductType";
import { Supplier } from "../supplier/types/SupplierTypes";
import { Warehouse } from "@/app/(protected)/Settings/warehouse/types/WarehouseTypes";
import { formatCurrency } from "@/lib/utils/utils";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

const ITEMS_PER_PAGE = 10;

type PurchaseOrderWithTotals = PurchaseOrder & {
  totalValue: number;
  paidAmount: number;
  dueAmount: number;
};

const getStatusBadgeVariant = (
  status: PurchaseOrder["status"]
): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
  switch (status) {
    case "ordered": return "default";
    case "completed": return "destructive";
    case "draft": return "secondary";
    case "cancelled": return "outline";
    default: return "secondary";
  }
};

const PurchaseOrderList: React.FC = () => {
  const { can, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrderWithTotals[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdateFormOpen, setIsUpdateFormOpen] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [ordering, setOrdering] = useState<string>('-created_at');

  // Permission checks
  const canView = can('view_purchaseorder');
  const canAdd = can('add_purchaseorder');
  const canEdit = can('change_purchaseorder');
  const canDelete = can('delete_purchaseorder');

  const fetchOrders = useCallback(async (page: number, search: string, order: string) => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(ITEMS_PER_PAGE),
      });
      if (search) params.set('search', search);
      if (order) params.set('ordering', order);

      const ordersResponse = await getPurchaseOrders(params);
      const ordersData = ordersResponse.results || [];

      setOrders(
        ordersData.map((order) => {
          const totalValue = parseFloat(order.total_order_value || order.total_value || "0");
          const paidAmount = parseFloat(order.paid_amount || "0");
          return {
            ...order,
            totalValue,
            paidAmount,
            dueAmount: totalValue - paidAmount
          };
        })
      );
      setTotalCount(ordersResponse.count);
      setTotalPages(Math.ceil(ordersResponse.count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error(`Failed to fetch purchase orders: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, [canView]);

  const fetchDropdownData = useCallback(async () => {
    if (!canView) return;

    try {
      const [suppliersData, warehousesData, allProductsData] = await Promise.all([
        getSuppliers(),
        getWarehouses(),
        getAllProducts(),
      ]);
      setSuppliers(suppliersData.results || []);
      setWarehouses(warehousesData.results || []);
      setProducts(allProductsData || []);
    } catch (error) {
      toast.error("An error occurred while fetching dropdown data.");
    }
  }, [canView]);

  useEffect(() => {
    if (!authLoading && canView) {
      fetchDropdownData();
    }
  }, [fetchDropdownData, authLoading, canView]);

  useEffect(() => {
    if (!authLoading && canView) {
      fetchOrders(currentPage, debouncedSearchTerm, ordering);
    }
  }, [currentPage, debouncedSearchTerm, ordering, fetchOrders, authLoading, canView]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, ordering]);

  const refetchCurrentPage = () => {
    fetchOrders(currentPage, debouncedSearchTerm, ordering);
  };

  const handleUpdateOrder = async (id: number, payload: UpdatePurchaseOrderPayload) => {
    if (!canEdit) {
      toast.error("You don't have permission to update purchase orders.");
      return;
    }
    await updatePurchaseOrder(id, payload);
  };

  const handleCancelOrder = async (id: number) => {
    if (!canDelete) {
      toast.error("You don't have permission to cancel purchase orders.");
      return;
    }

    const toastId = toast.loading("Cancelling order...");
    try {
      const response: CancelOrderResponse = await cancelPurchaseOrder(id);
      toast.success(response.message || "Order cancelled successfully.", { id: toastId });
      refetchCurrentPage();
    } catch (error: any) {
      toast.error("Failed to cancel order.", {
        id: toastId,
        description: error?.message || "An unknown error occurred."
      });
    }
  };

  const handleActionSuccess = () => {
    refetchCurrentPage();
    setIsUpdateFormOpen(false);
    setIsPaymentFormOpen(false);
    setSelectedOrderId(null);
  };

  const openUpdateForm = (orderId: number) => {
    if (!canEdit) {
      toast.error("You don't have permission to edit purchase orders.");
      return;
    }
    setSelectedOrderId(orderId);
    setIsUpdateFormOpen(true);
  };

  const openPaymentForm = (orderId: number) => {
    if (!canEdit) {
      toast.error("You don't have permission to add payments.");
      return;
    }
    setSelectedOrderId(orderId);
    setIsPaymentFormOpen(true);
  };

  const handleSort = (field: string) => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const handlePreviousPage = () => currentPage > 1 && setCurrentPage(currentPage - 1);
  const handleNextPage = () => currentPage < totalPages && setCurrentPage(currentPage + 1);
  const handlePageClick = (page: number) => setCurrentPage(page);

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

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  // Loading state
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Access denied for view
  if (!canView) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
            <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
            <p className="text-red-600 dark:text-red-400">
              You do not have permission to view purchase orders.
            </p>
            <Link href="/Inventory/dashboard">
              <Button variant="outline">Go to Inventory Dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
      <Toaster richColors position="top-right" />

      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
          <Link href="/Inventory/dashboard">
            <span className="flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </span>
          </Link>
        </Button>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Purchase Orders</h1>

        <div className="flex items-center gap-2">
          {/* Create button - requires 'add' permission */}
          <Can perform="add_purchaseorder">
            <Link href="/Inventory/purchaseorder/create" passHref>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Purchase Order
              </Button>
            </Link>
          </Can>
        </div>
      </div>

      <Card className="bg-card text-card-foreground shadow-sm border rounded-lg overflow-hidden">
        <CardHeader>
          <CardTitle>Purchase Order List ({totalCount})</CardTitle>
        </CardHeader>

        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search by Order #, Supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full"
            />
          </div>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="w-16 text-center">SL#</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => handleSort('order_number')}>
                    Order # <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => handleSort('supplier__supplier_name')}>
                    Supplier <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => handleSort('status')}>
                    Status <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Due Amount</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <Loader2 className="h-10 w-10 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : orders.length > 0 ? (
                orders.map((order, index) => (
                  <TableRow key={order.id} className="border-b hover:bg-muted/50 transition-colors">
                    <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/Inventory/purchaseorder/${order.id}`} className="hover:underline text-blue-600">
                        {order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>{order.supplier?.supplier_name || 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(order.status)}>
                        {order.status?.toUpperCase() || 'UNKNOWN'}
                      </Badge>
                    </TableCell>
                    <TableCell className={order.dueAmount > 0 ? "text-red-500 font-medium" : "text-green-600"}>
                      {formatCurrency(order.dueAmount)}
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(order.totalValue)}</TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />

                          {/* View Details - requires 'view' permission */}
                          <Can perform="view_purchaseorder">
                            <DropdownMenuItem asChild>
                              <Link href={`/Inventory/purchaseorder/${order.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                <span>View Details</span>
                              </Link>
                            </DropdownMenuItem>
                          </Can>

                          {/* Update Order - requires 'edit' permission and non-completed/cancelled status */}
                          <Can perform="change_purchaseorder">
                            <DropdownMenuItem
                              onClick={() => openUpdateForm(order.id)}
                              disabled={order.status === "completed" || order.status === "cancelled"}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Update Order</span>
                            </DropdownMenuItem>
                          </Can>

                          {/* Add Payment - requires 'edit' permission and eligible order */}
                          <Can perform="edit">
                            <DropdownMenuItem
                              onClick={() => openPaymentForm(order.id)}
                              disabled={order.status !== "ordered" || order.dueAmount < 0.01}
                            >
                              <CreditCard className="mr-2 h-4 w-4" />
                              <span>Add Payment</span>
                            </DropdownMenuItem>
                          </Can>

                          {/* Cancel Order - requires 'delete' permission and ordered status */}
                          <Can perform="delete_purchaseorder">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                  disabled={order.status !== "ordered"}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  <span>Cancel Order</span>
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Are you sure you want to cancel?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will cancel purchase order <strong>{order.order_number}</strong> and reverse all financial impacts. This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Close</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleCancelOrder(order.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Confirm Cancel
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </Can>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    {searchTerm ? "No purchase orders match your search." : "No purchase orders found."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> orders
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

      {isUpdateFormOpen && selectedOrderId && (
        <POUpdateForm
          key={`update-${selectedOrderId}`}
          isOpen={isUpdateFormOpen}
          onClose={() => setIsUpdateFormOpen(false)}
          onUpdateSuccess={handleActionSuccess}
          id={selectedOrderId}
          products={products}
          updatePurchaseOrderAction={handleUpdateOrder}
          cancelPurchaseOrderAction={cancelPurchaseOrder}
          suppliers={suppliers}
          warehouses={warehouses}
        />
      )}

      {isPaymentFormOpen && selectedOrderId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-5xl bg-background rounded-lg p-8 max-h-[100vh] overflow-y-auto">
            <PurchasePaymentForm
              key={`payment-${selectedOrderId}`}
              isOpen={isPaymentFormOpen}
              onClose={() => setIsPaymentFormOpen(false)}
              onPaymentSuccess={handleActionSuccess}
              purchaseOrderId={selectedOrderId}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchaseOrderList;