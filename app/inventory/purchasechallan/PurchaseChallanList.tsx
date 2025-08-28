// app/inventory/purchasechallan/PurchaseChallanList.tsx

"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2 } from "lucide-react";

import { getPurchaseChallans } from "./actions/PCactions";
import { PurchaseChallan as BasePurchaseChallan, PurchaseChallanStatus,} from "./types/PCtype";

type PurchaseChallan = BasePurchaseChallan & {
  totalItems: number;
  created_by?: { full_name?: string };
};

import { Card,CardContent,CardDescription,CardHeader,CardTitle,} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuTrigger,} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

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
    case "delivered":
      return "default";
    case "in_progress":
      return "secondary";
    case "returned":
      return "destructive";
    case "exchanged":
      return "outline";
    default:
      return "secondary";
  }
};

export default function PurchaseChallanList() {
  const [challans, setChallans] = useState<PurchaseChallan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for filtering
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    PurchaseChallanStatus | "all"
  >("all");

  const fetchChallans = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getPurchaseChallans();
      const processedChallans =
        response.results?.map((challan) => ({
          ...challan,
          totalItems: challan.items.reduce(
            (sum, item) => sum + item.quantity,
            0
          ),
        })) || [];
      setChallans(processedChallans);
    } catch (err) {
      console.error("Failed to fetch purchase challans:", err);
      setError(
        "Failed to load Purchase Challans. Please try refreshing the page."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChallans();
  }, [fetchChallans]);

  const filteredChallans = useMemo(() => {
    return challans.filter((challan) => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        searchLower === "" ||
        challan.order_number.toLowerCase().includes(searchLower) ||
        challan.warehouse_name.toLowerCase().includes(searchLower);

      const matchesStatus =
        statusFilter === "all" || challan.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [challans, searchTerm, statusFilter]);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <div className="flex items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Purchase Challans
          </h1>
          <p className="text-muted-foreground">
            View posted internal stock transfers and deliveries to warehouses.
          </p>
        </div>
      </div>
      <Card className="bg-card text-card-foreground shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by PC# or Warehouse..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter(value as PurchaseChallanStatus | "all")
              }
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
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-muted-foreground">Loading challans...</p>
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
                  <TableHead>Challan #</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Delivery Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead className="text-center">Total Items</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredChallans.length > 0 ? (
                  filteredChallans.map((challan) => (
                    <TableRow key={challan.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/inventory/purchasechallan/${challan.id}`}
                          className="hover:underline text-blue-600 dark:text-blue-400"
                        >
                          {challan.order_number}
                        </Link>
                      </TableCell>
                      <TableCell>{challan.warehouse_name}</TableCell>
                      <TableCell>{formatDate(challan.delivery_date)}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={getStatusBadgeVariant(challan.status)}
                          className="capitalize"
                        >
                          {challan.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {challan.created_by?.full_name ||
                          challan.created_by_email ||
                          "N/A"}
                      </TableCell>
                      <TableCell className="text-center">
                        {challan.totalItems}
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
                              <Link
                                href={`/inventory/purchasechallan/${challan.id}`}
                              >
                                View Details
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No Purchase Challans match your filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}