// app\(protected)\Inventory\StockTransfer\StockTransferClient.tsx
'use client';
import StockTransferList from './StockTransferlist';
import StockTransferForm from './StockTransfer';
import { useState, useEffect } from 'react';
import { Product, Warehouse } from '@/app/(protected)/Inventory/stock/types/stock';
import { getProducts } from '../product-catalogs/actions/products';
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Skeleton } from "@/components/ui/skeleton"

export default function StockTransferClient() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const openForm = () => setIsFormOpen(true);
  const closeForm = () => setIsFormOpen(false);

  useEffect(() => {
    const fetchData = async () => {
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

    fetchData();
  }, []);

  const handleCreateTransfer = async () => {
    closeForm();
  };

  if (isLoading) {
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

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
        <div className="min-h-screen bg-background p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <StockTransferList openForm={openForm} />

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