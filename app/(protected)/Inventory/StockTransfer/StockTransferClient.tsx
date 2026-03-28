// app\(protected)\Inventory\StockTransfer\StockTransferClient.tsx
'use client';
import StockTransferList from './StockTransferlist';
import StockTransferForm from './StockTransfer';
import { useState, useEffect } from 'react';
import { Product, Warehouse } from '@/app/(protected)/Inventory/stock/types/stock';
import { getProducts } from '../product-catalogs/actions/products';
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from '@/context/AuthContext';
import { ShieldX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function StockTransferClient() {
  const { can, loading: authLoading } = useAuth();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Permission checks
  const canView = can('view');
  const canCreate = can('add');

  const openForm = () => {
    if (!canCreate) {
      console.error("You don't have permission to create stock transfers.");
      return;
    }
    setIsFormOpen(true);
  };

  const closeForm = () => setIsFormOpen(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!canView) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const [productsData, warehousesData] = await Promise.all([
          getProducts(),
          getWarehouses(),
        ]);
        setProducts(productsData.results || []);
        setWarehouses(warehousesData.results || []);
      } catch (e: any) {
        console.error("Error fetching data:", e);
        setError(e.message || "Failed to load data.");
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) {
      fetchData();
    }
  }, [canView, authLoading]);

  const handleCreateTransfer = async () => {
    closeForm();
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="w-full h-10 rounded-xl animate-pulse" />
          <div className="space-y-4 mt-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-1/4 animate-pulse" />
              <Skeleton className="h-4 w-1/2 animate-pulse" />
              <Skeleton className="h-4 w-1/4 animate-pulse" />
            </div>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-1/4 animate-pulse" />
              <Skeleton className="h-4 w-1/2 animate-pulse" />
              <Skeleton className="h-4 w-1/4 animate-pulse" />
            </div>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-1/4 animate-pulse" />
              <Skeleton className="h-4 w-1/2 animate-pulse" />
              <Skeleton className="h-4 w-1/4 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Access denied for view
  if (!canView) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto mt-8 text-center">
          <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
            <div className="flex flex-col items-center gap-4">
              <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
              <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
              <p className="text-red-600 dark:text-red-400">
                You do not have permission to view stock transfers.
              </p>
              <Link href="/Inventory/dashboard">
                <Button variant="outline">Go to Inventory Dashboard</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto text-center text-destructive">
          <p>Error: {error}</p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <StockTransferList openForm={openForm} canCreate={canCreate} />

        {isFormOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={closeForm}>
            <div className="rounded-lg p-4 w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
              <StockTransferForm
                closeForm={closeForm}
                onCreateTransfer={handleCreateTransfer}
                products={products}
                warehouses={warehouses}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}