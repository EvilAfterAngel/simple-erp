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
import { Handshake, MapPin, Phone, Calendar, User, Package, ArrowLeft, RefreshCw, Eye, Building, Archive } from "lucide-react";
import Link from "next/link";
import { Supplier, PurchaseOrderHistoryItem, SupplierPaymentDetail } from "../types/SupplierTypes";
import { getSupplier, getSupplierPurchaseOrders, getSupplierTransactionHistory } from "../actions/Supplieractions";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import { CustomCoinsIcon } from "@/components/icons/CustomCoinsIcon";

const ITEMS_PER_PAGE = 10;

interface InfoItemProps {
    label: string;
    value?: string | number | React.ReactNode;
    children?: React.ReactNode;
    icon?: React.ReactNode;
    isBold?: boolean;
}

const InfoItem: FC<InfoItemProps> = ({ label, value, children, icon, isBold = false }) => (
    <div className="space-y-1">
        <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            {icon}{label}
        </label>
        {value && <p className={`text-sm ${isBold ? 'font-semibold' : ''}`}>{value}</p>}
        {children}
    </div>
);

interface PurchaseHistoryTabProps {
  supplierId: number;
}

const PurchaseHistoryTab: FC<PurchaseHistoryTabProps> = ({ supplierId }) => {
    const router = useRouter();
    const [orders, setOrders] = useState<PurchaseOrderHistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalOrders, setTotalOrders] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalOrders / ITEMS_PER_PAGE);

    useEffect(() => {
        const fetchOrders = async () => {
            setIsLoading(true);
            try {
                const data = await getSupplierPurchaseOrders(supplierId, { page: currentPage, page_size: ITEMS_PER_PAGE });
                setOrders(data.results);
                setTotalOrders(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch purchase history", { description: error.message });
            } finally {
                setIsLoading(false);
            }
        };
        fetchOrders();
    }, [supplierId, currentPage]);

    const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1) };
    const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1) };
    const handlePageClick = (page: number) => setCurrentPage(page);
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Purchase History
                </CardTitle>
                <CardDescription>
                    All purchase orders associated with this supplier.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order Number</TableHead>
                            <TableHead>Order Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Total Value</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={5}>
                                        <Skeleton className="h-6 w-full" />
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : orders.length > 0 ? (
                            orders.map((order) => {
                                const totalOrderValue = order.details.reduce((sum, item) => {
                                    return sum + (parseFloat(item.subtotal) || 0);
                                }, 0);
                                return (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">{order.order_number}</TableCell>
                                        <TableCell>{new Date(order.order_date).toLocaleDateString('en-CA')}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{order.status}</Badge>
                                        </TableCell>
                                        <TableCell className="text-right">{formatCurrency(totalOrderValue.toString())}</TableCell>
                                        <TableCell>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                onClick={() => router.push(`/Inventory/purchaseorder/${order.id}`)}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                                    <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                    No purchase orders found for this supplier.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">
                        Showing <strong>
                            {(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalOrders)}
                        </strong> of <strong>{totalOrders}</strong> orders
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
                            <PaginationItem>
                                <PaginationLink>{currentPage}</PaginationLink>
                            </PaginationItem>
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
    );
};

interface TransactionHistoryTabProps {
  supplierId: number;
}

const TransactionHistoryTab: FC<TransactionHistoryTabProps> = ({ supplierId }) => {
    const [transactions, setTransactions] = useState<SupplierPaymentDetail[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalTransactions, setTotalTransactions] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(totalTransactions / ITEMS_PER_PAGE);
    
    useEffect(() => {
        const fetchTransactions = async () => {
            setIsLoading(true);
            try {
                const data = await getSupplierTransactionHistory(supplierId, { page: currentPage, page_size: ITEMS_PER_PAGE });
                setTransactions(data.results);
                setTotalTransactions(data.count);
            } catch (error: any) {
                toast.error("Failed to fetch transaction history", { description: error.message });
            } finally {
                setIsLoading(false);
            }
        };
        fetchTransactions();
    }, [supplierId, currentPage]);

    const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1) };
    const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1) };

    const getTransactionTypeBadge = (type: string) => {
        switch(type) {
            case 'payment': return <Badge variant="default" className="bg-green-500 hover:bg-green-600">Payment</Badge>;
            case 'purchased': return <Badge variant="destructive">Purchased</Badge>;
            case 'returned': return <Badge variant="default" className="bg-yellow-500 hover:bg-yellow-600">Returned</Badge>;
            case 'refund': return <Badge variant="default" className="bg-blue-500 hover:bg-blue-600">Refund</Badge>;
            case 'exchanged': return <Badge variant="secondary">Exchanged</Badge>;
            case 'cancelled': return <Badge variant="outline" className="bg-gray-500">Cancelled</Badge>;
            default: return <Badge variant="outline">{type}</Badge>
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <CustomCoinsIcon className="h-5 w-5" />
                    Transaction History
                </CardTitle>
                <CardDescription>
                    Payment and transaction records with this supplier.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>PO Number</TableHead>
                            <TableHead className="text-right">Amount Paid</TableHead>
                            <TableHead className="text-right">Amount Due (After Tx)</TableHead>
                            <TableHead>Details</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={6}>
                                        <Skeleton className="h-6 w-full" />
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : transactions.length > 0 ? (
                            transactions.map((tx) => (
                                <TableRow key={tx.id}>
                                    <TableCell>{formatDateTime(tx.created_at)}</TableCell> {/* Changed from payment_date */}
                                    <TableCell>{getTransactionTypeBadge(tx.transaction_type)}</TableCell>
                                    <TableCell>
                                        {tx.purchase_order ? (
                                            <Link 
                                                href={`/purchasing/purchase-orders/${tx.purchase_order.id}`} 
                                                className="hover:underline text-blue-600"
                                            >
                                                {tx.purchase_order.order_number}
                                            </Link>
                                        ) : 'N/A'}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {formatCurrency(tx.amount_paid)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {formatCurrency(tx.amount_due)}
                                    </TableCell>
                                    <TableCell>
                                        {tx.return_reason || 
                                         (tx.created_by_email ? `By: ${tx.created_by_email}` : 'N/A')}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                                    <CustomCoinsIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                    No financial transactions found for this supplier.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
            {totalPages > 1 && (
                <CardFooter className="flex items-center justify-between border-t py-4">
                    <div className="text-xs text-muted-foreground">
                        Showing <strong>
                            {(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalTransactions)}
                        </strong> of <strong>{totalTransactions}</strong> transactions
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
                            <PaginationItem>
                                <PaginationLink>{currentPage}</PaginationLink>
                            </PaginationItem>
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
    );
}

export default function SupplierDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchSupplier = async (showRefresh = false) => {
    if (showRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    
    try {
      const data = await getSupplier(id);
      setSupplier(data);
    } catch (error: any) {
      toast.error("Error fetching supplier details", {
        description: error.message || "Failed to load supplier information"
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchSupplier();
    }
  }, [id]);

  const handleRefresh = () => {
    fetchSupplier(true);
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-6xl mx-auto mt-8 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-96" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="w-full max-w-6xl mx-auto mt-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/Inventory/supplier">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Suppliers
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Supplier not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 space-y-6">
      <Toaster />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/Inventory/supplier">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Suppliers
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Handshake className="h-8 w-8" />
              {supplier.supplier_name}
              {!supplier.is_active && (
                <Badge variant="secondary" className="ml-2">Archived</Badge>
              )}
            </h1>
            <p className="text-muted-foreground mt-1">Supplier Details</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="purchases">Purchase History</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Basic Information
              </CardTitle>
              <CardDescription>
                Supplier contact and identification details
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem label="Supplier Name" value={supplier.supplier_name} isBold />
                <InfoItem label="Status">
                    <Badge variant={supplier.is_active ? "default" : "secondary"}>
                      {supplier.is_active ? "Active" : "Archived"}
                    </Badge>
                </InfoItem>
                
                {/* Branch Information - if available */}
                {supplier.branch_details && (
                  <InfoItem label="Branch" icon={<Building className="h-4 w-4" />}>
                    <div>
                      <p>{supplier.branch_details.name}</p>
                      {supplier.branch_details.code && (
                        <p className="text-xs text-muted-foreground">Code: {supplier.branch_details.code}</p>
                      )}
                    </div>
                  </InfoItem>
                )}
                
                <InfoItem label="Address" value={supplier.supplier_address} icon={<MapPin className="h-4 w-4" />} />
                <InfoItem label="Telephone" value={supplier.supplier_telephone_number} icon={<Phone className="h-4 w-4" />} />
            </CardContent>
          </Card>

          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CustomCoinsIcon className="h-5 w-5" />
                Financial Summary
              </CardTitle>
              <CardDescription>
                Current financial standing with this supplier
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <InfoItem label="Current Balance" value={formatCurrency(supplier.supplier_balance || '0')} isBold />
                <InfoItem label="Total Purchased" value={formatCurrency(supplier.total_purchased)} />
                <InfoItem label="Total Paid" value={formatCurrency(supplier.total_paid)} />
                <InfoItem label="Total Due" value={formatCurrency(supplier.total_due)} />
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                System Information
              </CardTitle>
              <CardDescription>
                Administrative and tracking information
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem label="Created By" value={supplier.created_by_email || 'N/A'} />
                <InfoItem label="Created At" value={formatDateTime(supplier.created_at)} /> {/* Changed */}
                <InfoItem label="Last Updated" value={formatDateTime(supplier.updated_at)} /> {/* Changed */}
                
                {/* Deleted At - if archived */}
                {supplier.deleted_at && (
                  <InfoItem label="Archived At" value={formatDateTime(supplier.deleted_at)} />
                )}
                
                <InfoItem label="Supplier ID" value={<span className="font-mono">{supplier.id}</span>} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases">
          <PurchaseHistoryTab supplierId={id} />
        </TabsContent>

        <TabsContent value="transactions">
          <TransactionHistoryTab supplierId={id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}