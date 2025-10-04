"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger,} from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import { Loader2,MoreHorizontal,Edit,CreditCard,XCircle,} from "lucide-react";
import POCreateForm from "./POCreateForm";
import POUpdateForm from "./POUpdateForm";
import PurchasePaymentForm from "./PurchasePaymentForm";
import { createPurchaseOrder,getPurchaseOrders,updatePurchaseOrder,cancelPurchaseOrder,} from "./actions/POactions";
import { getAllProducts  } from "../product-catalogs/actions/products";
import { getSuppliers } from "../supplier/actions/Supplieractions";
import { getWarehouses } from "../warehouse/actions/Warehouseactions";
import { CreatePurchaseOrderPayload,PurchaseOrder,UpdatePurchaseOrderPayload,} from "./types/POtype";
import { Product } from "../product-catalogs/ProductTypes/ProductType";
import { Supplier } from "../supplier/types/SupplierTypes";
import { Warehouse } from "../warehouse/types/WarehouseTypes";
import { formatCurrency } from "@/lib/utils/utils";

type PurchaseOrderWithTotals = PurchaseOrder & {
  totalValue: number;
  paidAmount: number;
  dueAmount: number;
};
const getStatusBadgeVariant = (
  status: PurchaseOrder["status"]
): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
  switch (status) {
    case "ordered":
      return "default";
    case "completed":
      return "destructive";
    case "draft":
      return "secondary";
    case "cancelled":
      return "outline";
    default:
      return "secondary";
  }
};

const PurchaseOrderList: React.FC = () => {
  const [orders, setOrders] = useState<PurchaseOrderWithTotals[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isUpdateFormOpen, setIsUpdateFormOpen] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [ordersResponse, suppliersData, warehousesData, allProductsData] =
        await Promise.all([
          getPurchaseOrders(),
          getSuppliers(),
          getWarehouses(),
          getAllProducts(),
        ]);

      const ordersData = ordersResponse.results || [];

      setOrders(
        ordersData.map((order) => {
          const totalValue =
            order.details?.reduce(
              (sum, item) => sum + parseFloat(item.total_price || "0"),
              0
            ) || 0;
          const paidAmount = parseFloat(order.paid_amount || "0");

          return {
            ...order,
            totalValue,
            paidAmount,
            dueAmount: totalValue - paidAmount,
          };
        })
      );

      setSuppliers(suppliersData.results || []);
      setWarehouses(warehousesData.results || []);
      setProducts(allProductsData || []); 
    } catch (error) {
      console.error("Failed to fetch initial data:", error);
      toast.error("An error occurred while fetching data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleCreateOrder = async (payload: CreatePurchaseOrderPayload) => {
    await createPurchaseOrder(payload);
    fetchAllData();
  };

  const handleUpdateOrder = async (
    id: number,
    payload: UpdatePurchaseOrderPayload
  ) => {
    await updatePurchaseOrder(id, payload);
  };

  const handleCancelOrder = async (id: number) => {
    const toastId = toast.loading("Cancelling order...");
    try {
      await cancelPurchaseOrder(id);
      toast.success("Order cancelled successfully.", { id: toastId });
      fetchAllData();
    } catch (error: any) {
      toast.error("Failed to cancel order.", {
        id: toastId,
        description: error.message,
      });
    }
  };

  const handleActionSuccess = () => {
    fetchAllData();
    setIsUpdateFormOpen(false);
    setIsPaymentFormOpen(false);
    setSelectedOrderId(null);
  };

  const openUpdateForm = (orderId: number) => {
    setSelectedOrderId(orderId);
    setIsUpdateFormOpen(true);
  };

  const openPaymentForm = (orderId: number) => {
    setSelectedOrderId(orderId);
    setIsPaymentFormOpen(true);
  };

  if (isLoading) {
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
        <h1 className="text-3xl font-bold">Purchase Orders</h1>
        <POCreateForm
          suppliers={suppliers}
          warehouses={warehouses}
          products={products}
          createPurchaseOrderAction={handleCreateOrder}
        />
      </div>

      <Card className="bg-card text-card-foreground shadow-sm">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Amount</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length > 0 ? (
                orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/inventory/purchaseorder/${order.id}`}
                        className="hover:underline text-blue-600"
                      >
                        {order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>{order.supplier.supplier_name}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(order.status)}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={
                        order.dueAmount > 0
                          ? "text-red-500 font-medium"
                          : "text-green-600"
                      }
                    >
                      {formatCurrency(order.dueAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(order.totalValue)}
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => openUpdateForm(order.id)}
                            disabled={
                              order.status === "completed" ||
                              order.status === "cancelled"
                            }
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            <span>Update Order</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => openPaymentForm(order.id)}
                            disabled={
                                (order.status === "completed" && order.dueAmount > 0) ? false : (order.status !== "ordered" || order.dueAmount < 0.01)
                            }
                        >
                            <CreditCard className="mr-2 h-4 w-4" />
                            <span>Add Payment</span>
                        </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={order.status !== "ordered"}
                            className="text-red-600 focus:text-red-600"
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            <span>Cancel Order</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No purchase orders found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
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
          // FIX: Pass the fetched data to the update form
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