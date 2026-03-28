// app/(protected)/Inventory/stock/stock-list.tsx
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Search, ShieldX } from 'lucide-react';
import { Stock, StockFilters } from '@/app/(protected)/Inventory/stock/types/stock';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { getStocks } from './actions/stock';
import { getAllWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Toaster, toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebounce } from 'use-debounce';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

const ITEMS_PER_PAGE = 10;

function StockStatusBadge({ status }: { status: string }) {
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    in_stock: 'outline',
    low_stock: 'secondary',
    out_of_stock: 'destructive'
  };

  const labels: Record<string, string> = {
    in_stock: 'In Stock',
    low_stock: 'Low Stock',
    out_of_stock: 'Out of Stock'
  };

  return (
    <Badge variant={variants[status] || 'default'}>
      {labels[status] || status}
    </Badge>
  );
}

export default function StockList() {
  const { can, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pagination, setPagination] = useState({
    count: 0,
    next: null as string | null,
    previous: null as string | null,
  });
  const [totalPages, setTotalPages] = useState(1);

  // Permission check
  const canView = can('view');

  // Filter states
  const currentPage = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams]);
  const currentSearch = useMemo(() => searchParams.get('search') || '', [searchParams]);
  const currentWarehouse = useMemo(() => searchParams.get('warehouse') || '', [searchParams]);
  const currentMinQty = useMemo(() => searchParams.get('min_quantity') || '', [searchParams]);
  const currentMaxQty = useMemo(() => searchParams.get('max_quantity') || '', [searchParams]);
  const currentOrdering = useMemo(() => searchParams.get('ordering') || '', [searchParams]);

  const [searchTerm, setSearchTerm] = useState(currentSearch);
  const [warehouseFilter, setWarehouseFilter] = useState(currentWarehouse);
  const [minQty, setMinQty] = useState(currentMinQty);
  const [maxQty, setMaxQty] = useState(currentMaxQty);
  const [ordering, setOrdering] = useState(currentOrdering);

  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [debouncedMinQty] = useDebounce(minQty, 500);
  const [debouncedMaxQty] = useDebounce(maxQty, 500);

  // Fetch warehouses on component mount
  useEffect(() => {
    const fetchWarehouses = async () => {
      if (!canView) {
        setIsLoadingWarehouses(false);
        return;
      }

      setIsLoadingWarehouses(true);
      try {
        const data = await getAllWarehouses({ is_active: true });
        setWarehouses(data);
      } catch (err) {
        console.error('Failed to fetch warehouses:', err);
        toast.error('Failed to load warehouse list');
      } finally {
        setIsLoadingWarehouses(false);
      }
    };

    if (!authLoading) {
      fetchWarehouses();
    }
  }, [canView, authLoading]);

  // Fetch stocks with filters
  useEffect(() => {
    const fetchStocks = async () => {
      if (!canView) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const filters: StockFilters = {
          page: currentPage,
          page_size: ITEMS_PER_PAGE,
        };

        if (currentSearch) filters.search = currentSearch;
        if (currentWarehouse) filters.warehouse = currentWarehouse;
        if (currentMinQty) filters.min_quantity = currentMinQty;
        if (currentMaxQty) filters.max_quantity = currentMaxQty;
        if (currentOrdering) filters.ordering = currentOrdering;

        const data = await getStocks(filters);
        setStocks(data.results);
        setPagination({
          count: data.count,
          next: data.next,
          previous: data.previous,
        });
        setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stocks';
        setError(errorMessage);
        toast.error('Failed to load stock items', { description: errorMessage });
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && canView) {
      fetchStocks();
    }
  }, [currentPage, currentSearch, currentWarehouse, currentMinQty, currentMaxQty, currentOrdering, canView, authLoading]);

  // Update URL when filters change
  useEffect(() => {
    if (!canView) return;

    const updateUrl = () => {
      const newSearchParams = new URLSearchParams();

      if (debouncedSearchTerm) newSearchParams.set('search', debouncedSearchTerm);
      if (warehouseFilter && warehouseFilter !== 'all') newSearchParams.set('warehouse', warehouseFilter);
      if (debouncedMinQty) newSearchParams.set('min_quantity', debouncedMinQty);
      if (debouncedMaxQty) newSearchParams.set('max_quantity', debouncedMaxQty);
      if (ordering) newSearchParams.set('ordering', ordering);

      newSearchParams.set('page', '1');

      const queryString = newSearchParams.toString();
      router.push(queryString ? `?${queryString}` : '', { scroll: false });
    };

    updateUrl();
  }, [debouncedSearchTerm, warehouseFilter, debouncedMinQty, debouncedMaxQty, ordering, router, canView]);

  const clearFilters = () => {
    setSearchTerm('');
    setWarehouseFilter('');
    setMinQty('');
    setMaxQty('');
    setOrdering('');
  };

  const updatePageInUrl = useCallback((page: number) => {
    if (!canView) return;
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.set('page', String(page));
    router.push(`?${currentParams.toString()}`, { scroll: false });
  }, [searchParams, router, canView]);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      updatePageInUrl(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      updatePageInUrl(currentPage - 1);
    }
  };

  const handlePageClick = (page: number) => {
    updatePageInUrl(page);
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 2) end = 4;
      if (currentPage >= totalPages - 1) start = totalPages - 3;

      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  const handleOrderingChange = (field: string) => {
    let newOrdering = field;
    if (ordering === field) {
      newOrdering = `-${field}`;
    } else if (ordering === `-${field}`) {
      newOrdering = '';
    }
    setOrdering(newOrdering);
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
              You do not have permission to view inventory stock.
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
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster richColors position="top-right" />

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Inventory Stock
          </h1>
          <p className="text-muted-foreground">
            View current stock levels across warehouses
          </p>
        </div>
      </div>

      <Card className="bg-card text-card-foreground shadow-sm">
        <CardHeader>
          <div className="flex flex-col gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by product name or SKU..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Warehouse Filter - Dynamic from API */}
              <Select
                value={warehouseFilter || "all"}
                onValueChange={(value) => setWarehouseFilter(value === "all" ? "" : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Warehouses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Warehouses</SelectItem>
                  {isLoadingWarehouses ? (
                    <SelectItem value="loading" disabled>Loading warehouses...</SelectItem>
                  ) : (
                    warehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={String(warehouse.id)}>
                        {warehouse.warehouse_name} {warehouse.branch_name ? `(${warehouse.branch_name})` : ''}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              {/* Min Quantity Filter */}
              <Input
                type="number"
                placeholder="Min Quantity"
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                min="0"
              />

              {/* Max Quantity Filter */}
              <Input
                type="number"
                placeholder="Max Quantity"
                value={maxQty}
                onChange={(e) => setMaxQty(e.target.value)}
                min="0"
              />

              {/* Sort/Ordering dropdown */}
              <Select
                value={ordering || "none"}
                onValueChange={(value) => setOrdering(value === "none" ? "" : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Default</SelectItem>
                  <SelectItem value="quantity">Quantity (Low to High)</SelectItem>
                  <SelectItem value="-quantity">Quantity (High to Low)</SelectItem>
                  <SelectItem value="product__product_name">Product Name (A-Z)</SelectItem>
                  <SelectItem value="-product__product_name">Product Name (Z-A)</SelectItem>
                  <SelectItem value="updated_at">Recently Updated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Active Filters */}
            {(searchTerm || warehouseFilter || minQty || maxQty) && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isLoading && stocks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-muted-foreground">
                Loading stock items...
              </p>
            </div>
          ) : error && stocks.length === 0 ? (
            <div className="text-center h-64 flex flex-col justify-center items-center text-destructive">
              <CardTitle className="text-destructive">
                An Error Occurred
              </CardTitle>
              <CardDescription className="text-destructive/80 mt-2">
                {error}
              </CardDescription>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer hover:text-primary" onClick={() => handleOrderingChange('product__product_name')}>
                      Product
                      {ordering === 'product__product_name' && ' ↑'}
                      {ordering === '-product__product_name' && ' ↓'}
                    </TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Warehouse</TableHead>
                    <TableHead className="text-right cursor-pointer hover:text-primary" onClick={() => handleOrderingChange('quantity')}>
                      On Hand
                      {ordering === 'quantity' && ' ↑'}
                      {ordering === '-quantity' && ' ↓'}
                    </TableHead>
                    <TableHead className="text-right">Incoming</TableHead>
                    <TableHead className="text-right">Pre-sold</TableHead>
                    <TableHead className="text-right">Available</TableHead>
                    <TableHead className="text-right">Min Qty</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                      <TableRow key={`skeleton-${i}`}>
                        <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      </TableRow>
                    ))
                  ) : stocks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center">
                        No stock items found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stocks.map((stock) => (
                      <TableRow key={stock.id}>
                        <TableCell className="font-medium">{stock.product_name}</TableCell>
                        <TableCell>{stock.product_sku}</TableCell>
                        <TableCell>{stock.warehouse_name}</TableCell>
                        <TableCell className="text-right">{stock.quantity}</TableCell>
                        <TableCell className="text-right">{stock.incoming_stock}</TableCell>
                        <TableCell className="text-right">{stock.pre_sold_stock}</TableCell>
                        <TableCell className="text-right font-semibold">
                          {stock.available_for_sale}
                        </TableCell>
                        <TableCell className="text-right">{stock.minimum_quantity}</TableCell>
                        <TableCell>
                          <StockStatusBadge status={stock.stock_status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing{" "}
              <strong>
                {pagination.count > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                {Math.min(currentPage * ITEMS_PER_PAGE, pagination.count)}
              </strong>{" "}
              of <strong>{pagination.count}</strong> items
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); handlePrevPage(); }}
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
    </div>
  );
}