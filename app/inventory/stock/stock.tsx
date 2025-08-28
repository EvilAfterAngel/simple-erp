"use client";

import {
    useState, useEffect, useCallback
} from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useRouter } from 'next/navigation';
import { SkeletonCard } from "@/components/ui/skeleton-card"

interface Stock {
    id: number;
    product: number;
    warehouse: number;
    quantity: number;
    minimum_quantity: number;
    reorder_quantity: number;
    product_name: string;
    warehouse_name: string;
    get_incoming_stock: number;
    get_pre_sold_stock: number;
    get_available_for_sale: number;
}



type FormData = {
    quantity: number | string;
    minimum_quantity: number | string;
    reorder_quantity: number | string;
};

function LoadingSkeleton() {
    return (
        <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} />
            ))}
        </div>
    );
}


async function getStocks(params: URLSearchParams): Promise<{ count: number; next: string | null; previous: string | null; results: Stock[] }> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const search = params.get('search') || '';
    const page = Number(params.get('page') || 1);

    const allStocks: Stock[] = [
        { id: 1, product: 1, warehouse: 1, quantity: 25, minimum_quantity: 10, reorder_quantity: 20, product_name: "Product A", warehouse_name: "Warehouse X", get_incoming_stock: 5, get_pre_sold_stock: 2, get_available_for_sale: 28 },
        { id: 2, product: 2, warehouse: 1, quantity: 5, minimum_quantity: 5, reorder_quantity: 10, product_name: "Product B", warehouse_name: "Warehouse X", get_incoming_stock: 0, get_pre_sold_stock: 1, get_available_for_sale: 4 },
        { id: 3, product: 1, warehouse: 2, quantity: 50, minimum_quantity: 15, reorder_quantity: 30, product_name: "Product A", warehouse_name: "Warehouse Y", get_incoming_stock: 10, get_pre_sold_stock: 5, get_available_for_sale: 55 },
    ];

    const filteredStocks = allStocks.filter(stock =>
        stock.product_name.toLowerCase().includes(search.toLowerCase()) ||
        stock.warehouse_name.toLowerCase().includes(search.toLowerCase())
    );

    const pageSize = 10; // Adjust as needed
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedStocks = filteredStocks.slice(startIndex, endIndex);

    return {
        count: filteredStocks.length,
        next: endIndex < filteredStocks.length ? `/stocks?page=${page + 1}` : null,
        previous: page > 1 ? `/stocks?page=${page - 1}` : null,
        results: paginatedStocks,
    };
}


async function updateStock(id: number, data: FormData): Promise<Stock> {
    // Simulate API call to update a stock
    await new Promise(resolve => setTimeout(resolve, 500));
    return { id, product: 1, warehouse: 1, quantity: Number(data.quantity), minimum_quantity: Number(data.minimum_quantity), reorder_quantity: Number(data.reorder_quantity), product_name: "Updated Product", warehouse_name: "Updated Warehouse", get_incoming_stock: 0, get_pre_sold_stock: 0, get_available_for_sale: 0 }; // Mock return
}



export default function Stock({
    searchParams,
}: {
    searchParams: { [key: string]: string | undefined };
}) {
    const page = Number(searchParams.page) || 1;
    const search = searchParams.search || '';

    const [stocks, setStocks] = useState<Stock[]>([]);
    const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [stockData, setStockData] = useState<{ count: number; next: string | null; previous: string | null; results: Stock[] } | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState<FormData>({
        quantity: '',
        minimum_quantity: '',
        reorder_quantity: '',
    });


    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set('page', String(page));
            if (search) {
                params.set('search', search);
            }

            const data = await getStocks(params);
            setStockData(data);
            setStocks(data.results);
        } catch (error: any) {
            console.error("Error fetching stocks:", error);
            toast.error("Error fetching stocks", {
                description: error.message || "Something went wrong.",
            });
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);


    useEffect(() => {
        if (selectedStock) {
            setFormData({
                quantity: String(selectedStock.quantity),
                minimum_quantity: String(selectedStock.minimum_quantity),
                reorder_quantity: String(selectedStock.reorder_quantity),
            });
        } else {
            setFormData({ quantity: '', minimum_quantity: '', reorder_quantity: '' });
        }
    }, [selectedStock]);


    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };


    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStock) return;

        try {
            const updatedStock = await updateStock(selectedStock.id, formData);
            setStocks(prev =>
                prev.map(stock =>
                    stock.id === selectedStock.id ? updatedStock : stock
                )
            );

            setSelectedStock(updatedStock);
            setIsEditMode(false);
            toast.success("Stock updated successfully!");
            fetchData()

        } catch (error: any) {
            console.error("Error updating stock:", error);
            toast.error("Error updating stock", {
                description: error.message || "Something went wrong.",
            });
        }
    };

    const handleCancelEdit = () => {
        setIsEditMode(false);
        if (selectedStock) {
            setFormData({
                quantity: String(selectedStock.quantity),
                minimum_quantity: String(selectedStock.minimum_quantity),
                reorder_quantity: String(selectedStock.reorder_quantity),
            });
        }
    };

    const handleEditClick = () => {
        setIsEditMode(true);
    };

    const handleStockClick = (stock: Stock) => {
        if (selectedStock && selectedStock.id === stock.id) {
            setSelectedStock(null);
        } else {
            setSelectedStock(stock);
        }
    };



    return (
        <div className="min-h-screen bg-background p-4 md:p-8">
            <Toaster />
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-foreground">Stock Management</h1>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-4">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-semibold text-foreground">Stocks</h2>
                        </div>

                        {loading ? (
                            <LoadingSkeleton />
                        ) : (
                            <div className="space-y-2">
                                {stocks?.map(stock => (
                                    <Card
                                        key={stock.id}
                                        className={`cursor-pointer hover:bg-accent transition-colors duration-150 ${selectedStock?.id === stock.id ? 'border-2 border-primary' : ''}`}
                                        onClick={() => handleStockClick(stock)}
                                    >
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Package2 className="mr-2 h-4 w-4 text-muted-foreground" />
                                                    {stock.product_name} - {stock.warehouse_name}
                                                </div>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            Quantity: {stock.quantity}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-2">
                        {selectedStock ? (
                            <Card>
                                <CardHeader className="flex items-center justify-between">
                                    <CardTitle className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Package2 className="mr-2 h-4 w-4 text-muted-foreground" />
                                            <span>{selectedStock.product_name} in {selectedStock.warehouse_name}</span>
                                        </div>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {isEditMode ? (
                                        <form onSubmit={handleUpdate}>
                                            <div className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="quantity">Quantity</Label>
                                                    <Input
                                                        id="quantity"
                                                        name="quantity"
                                                        type="number"
                                                        value={formData.quantity}
                                                        onChange={handleInputChange}
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="minimum_quantity">Minimum Quantity</Label>
                                                    <Input
                                                        id="minimum_quantity"
                                                        name="minimum_quantity"
                                                        type="number"
                                                        value={formData.minimum_quantity}
                                                        onChange={handleInputChange}
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="reorder_quantity">Reorder Quantity</Label>
                                                    <Input
                                                        id="reorder_quantity"
                                                        name="reorder_quantity"
                                                        type="number"
                                                        value={formData.reorder_quantity}
                                                        onChange={handleInputChange}
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <CardFooter className="flex justify-end gap-2">
                                                <Button variant="outline" type="button" onClick={handleCancelEdit}>
                                                    Cancel
                                                </Button>
                                                <Button type="submit">Update</Button>
                                            </CardFooter>
                                        </form>
                                    ) : (
                                        <>
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                                                    <div className="space-y-0.5">
                                                        <h1 className="font-bold text-xs text-muted-foreground">Quantity</h1>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.quantity}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">Minimum Quantity</h3>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.minimum_quantity}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">Reorder Quantity</h3>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.reorder_quantity}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">Incoming Stock</h3>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.get_incoming_stock}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">Pre-Sold Stock</h3>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.get_pre_sold_stock}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">Available for Sale</h3>
                                                        <div className="flex items-center gap-1">
                                                            <p className="text-muted-foreground text-xs">
                                                                {selectedStock.get_available_for_sale}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <div></div>
                                                <Button onClick={handleEditClick}>Edit Stock</Button>
                                            </div>
                                        </>
                                    )}
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <Package2 className="mx-auto h-12 w-12 text-muted-foreground" />
                                    <h3 className="mt-2 text-lg font-medium text-foreground">No stock selected</h3>
                                    <p className="mt-1 text-muted-foreground">Select a stock from the list to view details</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}