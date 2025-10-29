// app/v1/returnorexchange/exchanges/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Filter, ArrowUpDown, Loader2, DollarSign, ArrowLeftRight, CheckCircle, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";

// Server Actions & Types
import { SaleExchange, ExchangeFilters, ExchangeStatus, PaymentStatus } from "@/app/(protected)/v1/SOCLexchange/types/PRtype";
import { getSaleExchanges,getPendingApprovalExchanges,getApprovedExchanges,getPendingExchanges,getProcessedExchanges,getExchangesPendingPayment } from "@/app/(protected)/v1/SOCLexchange/actions/PRactions";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime, formatCurrency } from "@/lib/utils/utils";

export default function ExchangesPage() {
  const router = useRouter();
  const [exchanges, setExchanges] = useState<SaleExchange[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<ExchangeFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<string>("all");

  const pageSize = 10;

  const loadExchanges = async (page: number = 1, tab: string = "all") => {
    setIsLoading(true);
    try {
      let response;
      
      switch (tab) {
        case "pending_approval":
          response = await getPendingApprovalExchanges(page, pageSize);
          break;
        case "approved":
          response = await getApprovedExchanges(page, pageSize);
          break;
        case "pending":
          response = await getPendingExchanges(page, pageSize);
          break;
        case "processed":
          response = await getProcessedExchanges(page, pageSize);
          break;
        case "pending_payment":
          response = await getExchangesPendingPayment(page, pageSize);
          break;
        case "all":
        default:
          response = await getSaleExchanges(
            page, 
            pageSize, 
            searchTerm, 
            'all', // exchanged filter
            filters.status as ExchangeStatus | 'all', 
            filters.payment_status as PaymentStatus | 'all'
          );
          break;
      }
      
      setExchanges(response.results || []);
      setTotalPages(Math.ceil(response.count / pageSize));
      setCurrentPage(page);
    } catch (err: any) {
      toast.error("Failed to load exchanges", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExchanges(1, activeTab);
  }, [searchTerm, filters, activeTab]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadExchanges(1, activeTab);
  };

  const handleFilterChange = (key: keyof ExchangeFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const getStatusBadge = (exchange: SaleExchange) => {
    const statusConfig = {
      pending_approval: { 
        variant: "secondary" as const, 
        icon: Clock, 
        label: "Pending Approval",
        className: "bg-yellow-100 text-yellow-800 border-yellow-200"
      },
      approved: { 
        variant: "default" as const, 
        icon: CheckCircle, 
        label: "Approved",
        className: "bg-blue-100 text-blue-800 border-blue-200"
      },
      rejected: { 
        variant: "destructive" as const, 
        icon: XCircle, 
        label: "Rejected",
        className: "bg-red-100 text-red-800 border-red-200"
      },
      processed: { 
        variant: "default" as const, // Changed from "success" to "default"
        icon: CheckCircle, 
        label: "Processed",
        className: "bg-green-100 text-green-800 border-green-200"
      }
    };

    const config = statusConfig[exchange.status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className={`flex items-center gap-1 ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getPaymentStatusBadge = (exchange: SaleExchange) => {
    const paymentConfig = {
      pending: { 
        variant: "secondary" as const, 
        label: "Pending Payment",
        className: "bg-gray-100 text-gray-800 border-gray-200"
      },
      partial: { 
        variant: "outline" as const, 
        label: "Partially Paid",
        className: "bg-orange-100 text-orange-800 border-orange-200"
      },
      paid: { 
        variant: "default" as const, // Changed from "success" to "default"
        label: "Fully Paid",
        className: "bg-green-100 text-green-800 border-green-200"
      },
      overpaid: { 
        variant: "default" as const, 
        label: "Overpaid",
        className: "bg-purple-100 text-purple-800 border-purple-200"
      }
    };

    const config = paymentConfig[exchange.payment_status];

    return (
      <Badge variant={config.variant} className={`text-xs ${config.className}`}>
        {config.label}
      </Badge>
    );
  };

  const getPriceDifferenceVariant = (priceDifference: string): "default" | "secondary" | "destructive" | "outline" => {
    const value = parseFloat(priceDifference);
    if (value > 0) return "destructive";
    if (value < 0) return "default";
    return "outline";
  };

  const formatPriceDifference = (priceDifference: string): string => {
    const value = parseFloat(priceDifference);
    if (value > 0) return `+${formatCurrency(value)}`;
    if (value < 0) return `-${formatCurrency(Math.abs(value))}`;
    return "Even";
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Exchanges</h1>
          <p className="text-muted-foreground">
            Manage customer product exchanges with approval workflow and payment tracking
          </p>
        </div>
        <Button onClick={() => router.push('/v1/returnorexchange/exchanges/create')}>
          <Plus className="mr-2 h-4 w-4" />
          Create Exchange
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-6 w-full">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending_approval">Pending Approval</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="processed">Processed</TabsTrigger>
          <TabsTrigger value="pending_payment">Pending Payment</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filters & Search</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by product name, invoice number, or customer..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <div className="flex gap-2">
                  {activeTab === "all" && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Filter className="mr-2 h-4 w-4" />
                          Status
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuCheckboxItem
                          checked={filters.status === undefined}
                          onCheckedChange={() => handleFilterChange('status', undefined)}
                        >
                          All Statuses
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={filters.status === 'pending_approval'}
                          onCheckedChange={() => handleFilterChange('status', 'pending_approval')}
                        >
                          Pending Approval
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={filters.status === 'approved'}
                          onCheckedChange={() => handleFilterChange('status', 'approved')}
                        >
                          Approved
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={filters.status === 'processed'}
                          onCheckedChange={() => handleFilterChange('status', 'processed')}
                        >
                          Processed
                        </DropdownMenuCheckboxItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  
                  <Button type="submit" size="sm">
                    <Search className="mr-2 h-4 w-4" />
                    Search
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Exchange Records</CardTitle>
              <CardDescription>
                {exchanges.length} exchange(s) found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : exchanges.length === 0 ? (
                <div className="text-center py-8">
                  <ArrowLeftRight className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No exchanges found</h3>
                  <p className="text-muted-foreground mt-2">
                    {searchTerm || activeTab !== "all"
                      ? "Try adjusting your search or try a different tab"
                      : "No customer exchanges have been created yet"}
                  </p>
                  <Button 
                    onClick={() => router.push('/v1/returnorexchange/exchanges/create')}
                    className="mt-4"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Exchange
                  </Button>
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Returned Product</TableHead>
                        <TableHead>New Product</TableHead>
                        <TableHead>Price Difference</TableHead>
                        <TableHead>Exchange Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {exchanges.map((exchange) => (
                        <TableRow key={exchange.id}>
                          <TableCell className="font-medium">
                            #{exchange.id}
                          </TableCell>
                          <TableCell className="font-medium">
                            {exchange.customer_name}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{exchange.returned_product}</div>
                              <div className="text-xs text-muted-foreground">
                                Invoice: {exchange.returned_item_return.invoice_item.invoice.invoice_number}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{exchange.new_product}</div>
                              <div className="text-xs text-muted-foreground">
                                Invoice: {exchange.new_purchased_item.invoice.invoice_number}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <Badge variant={getPriceDifferenceVariant(exchange.price_difference)}>
                                {formatPriceDifference(exchange.price_difference)}
                              </Badge>
                              {exchange.requires_additional_payment && exchange.status === 'processed' && (
                                <div className="text-xs text-destructive font-medium">
                                  {formatCurrency(parseFloat(exchange.remaining_payment))} due
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {formatDateTime(exchange.exchange_date)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(exchange)}
                          </TableCell>
                          <TableCell>
                            {getPaymentStatusBadge(exchange)}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <ArrowUpDown className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => router.push(`/v1/returnorexchange/exchanges/${exchange.id}`)}
                                >
                                  View Details
                                </DropdownMenuItem>
                                
                                {exchange.status === 'approved' && (
                                  <DropdownMenuItem
                                    onClick={() => router.push(`/v1/returnorexchange/exchanges/${exchange.id}/process`)}
                                  >
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Process Exchange
                                  </DropdownMenuItem>
                                )}

                                {exchange.requires_additional_payment && exchange.status === 'processed' && exchange.payment_status !== 'paid' && (
                                  <DropdownMenuItem
                                    onClick={() => router.push(`/v1/returnorexchange/exchanges/${exchange.id}/payment`)}
                                  >
                                    <DollarSign className="mr-2 h-4 w-4" />
                                    Process Payment
                                  </DropdownMenuItem>
                                )}

                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => {
                                    if (confirm(`Are you sure you want to delete exchange #${exchange.id}?`)) {
                                      // Add delete handler here
                                      toast.info("Delete functionality to be implemented");
                                    }
                                  }}
                                >
                                  Delete Exchange
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-6">
                      <Pagination>
                        <PaginationContent>
                          <PaginationItem>
                            <PaginationPrevious
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                if (currentPage > 1) loadExchanges(currentPage - 1, activeTab);
                              }}
                              className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            />
                          </PaginationItem>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <PaginationItem key={page}>
                              <PaginationLink
                                href="#"
                                onClick={(e) => {
                                  e.preventDefault();
                                  loadExchanges(page, activeTab);
                                }}
                                isActive={currentPage === page}
                                className="cursor-pointer"
                              >
                                {page}
                              </PaginationLink>
                            </PaginationItem>
                          ))}
                          <PaginationItem>
                            <PaginationNext
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                if (currentPage < totalPages) loadExchanges(currentPage + 1, activeTab);
                              }}
                              className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            />
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}