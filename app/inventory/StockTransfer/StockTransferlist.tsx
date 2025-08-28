import { Table,TableBody,TableCaption,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { StockTransfer, PaginatedResponse } from "@/app/inventory/stock/types/stock";
import { useEffect, useState, useCallback, useMemo } from "react";
import { getStockTransfers } from "@/app/inventory/stock/actions/stock";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter, useSearchParams } from 'next/navigation';
import { Pagination,PaginationContent,PaginationItem,PaginationPrevious,PaginationNext,} from "@/components/ui/pagination";

interface StockTransferListProps {
    openForm: () => void;
}

export default function StockTransferList({ openForm }: StockTransferListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [stockTransfers, setStockTransfers] = useState<StockTransfer[]>([]);
  const [filteredTransfers, setFilteredTransfers] = useState<StockTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [pagination, setPagination] = useState({
    count: 0,
    next: null as string | null,
    previous: null as string | null,
  });

  const currentPage = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams]);
  const currentSearchTerm = useMemo(() => searchParams.get('search') || '', [searchParams]);



  const fetchStockTransfers = useCallback(async (
        page: number = 1,
        search: string = ''
    ) => {
        setIsLoading(true);
        setError(null);

        try {
          const params = new URLSearchParams();
          if (search) params.set('search', search);
          if (page && page > 1) params.set('page', page.toString());

          const data: PaginatedResponse<StockTransfer> = await getStockTransfers(params);
          setStockTransfers(data.results);
          setFilteredTransfers(data.results);
          setPagination({
              count: data.count,
              next: data.next,
              previous: data.previous,
          });
        } catch (e: any) {
            console.error("Error fetching stock transfers:", e);
            setError(e.message || "Failed to load stock transfers.");
        } finally {
            setIsLoading(false);
        }
    }, []);


  useEffect(() => {
    setSearchTerm(currentSearchTerm);
    fetchStockTransfers(currentPage, currentSearchTerm);
  }, [currentPage, currentSearchTerm, fetchStockTransfers]);


  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredTransfers(stockTransfers);
      return;
    }

    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    const filtered = stockTransfers.filter((transfer) => {
      return (
        transfer.product.product_name.toLowerCase().includes(lowerCaseSearchTerm) ||
        transfer.product.product_sku.toLowerCase().includes(lowerCaseSearchTerm) ||
        transfer.from_warehouse.warehouse_name.toLowerCase().includes(lowerCaseSearchTerm) ||
        transfer.to_warehouse.warehouse_name.toLowerCase().includes(lowerCaseSearchTerm) ||
        new Date(transfer.transfer_date)
          .toLocaleDateString()
          .toLowerCase()
          .includes(lowerCaseSearchTerm) ||
        (transfer.created_by_email ?? '').toLowerCase().includes(lowerCaseSearchTerm)
      );
    });

    setFilteredTransfers(filtered);
  }, [searchTerm, stockTransfers]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSearchParams = new URLSearchParams(searchParams.toString());
    if (searchTerm) {
        newSearchParams.set('search', searchTerm);
    } else {
        newSearchParams.delete('search');
    }
    newSearchParams.delete('page');
    router.push(`?${newSearchParams.toString()}`);
  };


  const updatePageInUrl = useCallback((pageUrl: string | null) => {
    if (pageUrl) {
        const url = new URL(pageUrl);
        const pageParam = url.searchParams.get('page');
        const currentParams = new URLSearchParams(searchParams.toString());
        if (pageParam) {
            currentParams.set('page', pageParam);
        } else {
            currentParams.delete('page');
        }
        router.push(`?${currentParams.toString()}`);
    }
  }, [searchParams, router]);

  const handleNextPage = () => updatePageInUrl(pagination.next);
  const handlePrevPage = () => updatePageInUrl(pagination.previous);


  if (isLoading) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">
            <Skeleton className="h-6 w-1/2" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableCaption>
                 <Skeleton className="h-4 w-1/4" />
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]"><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                  <TableHead><Skeleton /></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium"><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">
            Stock Transfers (Error)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-red-500">{error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border rounded-lg overflow-hidden">
      <CardHeader className="bg-muted/50">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <CardTitle className="text-lg font-semibold">
            Stock Transfers ({pagination.count})
          </CardTitle>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transfers..."
                className="pl-9 w-full sm:w-[300px]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button type="submit" className="sr-only">Search</button>
            </div>
            <Button
              className="whitespace-nowrap"
              onClick={openForm}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Transfer
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredTransfers.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            {searchTerm
              ? "No matching stock transfers found"
              : "No stock transfers found"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableCaption>
                {searchTerm
                  ? `Showing ${filteredTransfers.length} of ${pagination.count} stock transfers`
                  : "list of recent stock transfers"}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">ID</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>From Warehouse</TableHead>
                  <TableHead>To Warehouse</TableHead>
                  <TableHead>Transfer Date</TableHead>
                  <TableHead>Transfer By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-medium">#{transfer.id}</TableCell>
                    <TableCell>{transfer.product.product_name}</TableCell>
                    <TableCell>{transfer.product.product_sku}</TableCell>
                    <TableCell>{transfer.quantity}</TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {transfer.from_warehouse.warehouse_name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {transfer.from_warehouse.warehouse_address || "N/A"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {transfer.to_warehouse.warehouse_name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {transfer.to_warehouse.warehouse_address || "N/A"}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(transfer.transfer_date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell>{transfer.created_by_email}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
         {!isLoading && filteredTransfers.length > 0 && (
            <div className="mt-4 flex justify-between items-center">
                <div className="text-sm text-gray-600">
                    Showing {filteredTransfers.length} of {pagination.count} items
                </div>
                <Pagination>
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious
                                onClick={handlePrevPage}
                                className={!pagination.previous ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
                            />
                        </PaginationItem>
                        <PaginationItem>
                            <PaginationNext
                                onClick={handleNextPage}
                                className={!pagination.next ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
            </div>
        )}
      </CardContent>
    </Card>
  );
}