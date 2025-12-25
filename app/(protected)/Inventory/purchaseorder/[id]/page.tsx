import Link from "next/link";
import { notFound } from "next/navigation";
import { getPurchaseOrder } from "../actions/POactions";
import { PurchaseOrder } from "../types/POtype";
import { Card,CardHeader,CardTitle,CardContent,CardFooter,} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { ArrowLeft,FileText,Truck,Warehouse,Calendar,User,Building,Phone,CreditCard,Package,Box,AlertCircle,Check,} from "lucide-react";
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import type { Metadata } from "next";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  try {
    const params = await props.params;
    const po = await getPurchaseOrder(Number(params.id));
    const supplierName = po.supplier?.supplier_name || "a supplier";
    return {
      title: `${po.order_number} - Purchase Order Details`,
      description: `Details for Purchase Order #${po.order_number} from supplier ${supplierName}.`,
    };
  } catch (error) {
    return {
      title: "Purchase Order Not Found",
    };
  }
}

const getStatusBadgeVariant = (
  status: PurchaseOrder["status"]
): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "ordered":
      return "default";
    case "completed":
      return "destructive";
    case "draft":
      return "secondary";
    default:
      return "secondary";
  }
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PurchaseOrderDetailPage(props: PageProps) {
  const params = await props.params;
  let order: PurchaseOrder;

  try {
    order = await getPurchaseOrder(Number(params.id));
  } catch (error) {
    console.error("Failed to fetch purchase order:", error);
    notFound();
  }

  const totalValue = order.details.reduce(
    (acc, item) => acc + parseFloat(item.total_price || "0"),
    0
  );
  const totalQuantity = order.details.reduce(
    (acc, item) => acc + (item.quantity || 0),
    0
  );
  const paidAmount = parseFloat(order.paid_amount || "0");
  const dueAmount = totalValue - paidAmount;
  const paymentPercentage =
    totalValue > 0 ? Math.round((paidAmount / totalValue) * 100) : 0;

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-2">
          <Button asChild variant="outline" size="sm" className="mb-2">
            <Link href="/Inventory/purchaseorder">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Orders
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="mb-2 ml-2">
            <Link href={`/Inventory/purchaseorder/${order.id}/po-pdf-viewer`}>
              <FileText className="mr-2 h-4 w-4" />
              View PDF
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                PO# {order.order_number}
              </h1>
              <p className="text-muted-foreground">
                From{" "}
                <span className="font-medium text-primary">
                  {order.supplier.supplier_name}
                </span>
              </p>
            </div>
          </div>
        </div>
      </header>
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Order Items</CardTitle>
                <Badge variant="outline" className="text-sm font-normal">
                  {order.details.length} items • {totalQuantity} units
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[300px]">Product</TableHead>
                    <TableHead className="text-center">Quantity</TableHead>
                    <TableHead className="text-right">Unit Cost</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.details.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <div className="bg-muted rounded-md p-2">
                            <Package className="h-4 w-4" />
                          </div>
                          <div>
                            <Link
                              href={`/Inventory/products/${item.product}`}
                              className="hover:underline text-primary font-medium"
                            >
                              {item.product_name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              (View product for SKU)
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Box className="h-4 w-4 text-muted-foreground" />
                          <span>{item.quantity}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unit_cost)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.total_price)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between items-center border-t bg-muted/50 p-4">
              <div className="text-sm text-muted-foreground">
                Total {order.details.length} items
              </div>
              <div className="text-lg font-bold">
                {formatCurrency(totalValue)}
              </div>
            </CardFooter>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    variant={getStatusBadgeVariant(order.status)}
                    className="mt-1 capitalize"
                  >
                    {order.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Order Date</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{formatDate(order.order_date)}</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Est. Delivery</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Truck className="h-4 w-4 text-muted-foreground" />
                    <span>{formatDate(order.estimated_delivery_date)}</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created By</p>
                  <div className="flex items-center gap-2 mt-1">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>{order.created_by_email || "N/A"}</span>
                  </div>
                </div>
              </div>
              <Separator className="my-4" />
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">
                    Payment Progress
                  </span>
                  <span>{paymentPercentage}%</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${paymentPercentage}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">
                    Total Value
                  </span>
                  <span className="font-medium">
                    {formatCurrency(totalValue)}
                  </span>
                </div>
                <div className="flex justify-between text-green-600">
                    <span className="text-sm flex items-center gap-1">
                        <CreditCard className="h-4 w-4" />
                        Paid Amount
                    </span>
                    <span className="font-medium">{formatCurrency(paidAmount)}</span>
                </div>
                <div
                  className={`flex justify-between font-bold ${
                    dueAmount > 0.01 ? "text-red-600" : "text-green-600"
                  }`}
                >
                  <span className="text-sm flex items-center gap-1">
                    {dueAmount > 0.01 ? (
                      <AlertCircle className="h-4 w-4" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Due Amount
                  </span>
                  <span>{formatCurrency(dueAmount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="border-b">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Supplier</CardTitle>
                <Link
                  href={`/Inventory/supplier/${order.supplier.id}`}
                  className="text-sm text-primary hover:underline"
                >
                  View Profile
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-start gap-3">
                <Building className="h-4 w-4 mt-1 text-muted-foreground" />
                <div>
                  <p className="font-medium">{order.supplier.supplier_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {order.supplier.supplier_address}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm">
                  {order.supplier.supplier_telephone_number || "Not specified"}
                </p>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  Supplier Balance
                </span>
                <span className="font-medium">
                  {formatCurrency(order.supplier.supplier_balance)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Delivery Warehouse</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-start gap-3">
                <Warehouse className="h-4 w-4 mt-1 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    {order.warehouse.warehouse_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {order.warehouse.warehouse_address}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}