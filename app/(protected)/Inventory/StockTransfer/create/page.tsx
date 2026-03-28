// app\(protected)\Inventory\StockTransfer\create\page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Search, Package, Warehouse as WarehouseIcon, X, ArrowLeft, ArrowRight, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Product, Warehouse } from '@/app/(protected)/Inventory/stock/types/stock';
import { createStockTransfer } from '@/app/(protected)/Inventory/stock/actions/stock';
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { getProducts } from '@/app/(protected)/Inventory/product-catalogs/actions/products';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Card } from "@/components/ui/card";

const formSchema = z.object({
    from_warehouse_id: z.number().min(1, "Source warehouse is required."),
    to_warehouse_id: z.number().min(1, "Destination warehouse is required."),
    items: z.array(z.object({
        product_id: z.number().min(1, "Product is required."),
        quantity: z.number().int().positive("Quantity must be a positive number."),
    })).min(1, "You must add at least one product to transfer."),
}).refine(data => data.from_warehouse_id !== data.to_warehouse_id, {
    message: "Source and destination warehouses cannot be the same.",
    path: ["to_warehouse_id"],
});

type FormData = z.infer<typeof formSchema>;

export default function StockTransferCreatePage() {
    const { can, loading: authLoading } = useAuth();
    const router = useRouter();
    const [selectedFromWarehouse, setSelectedFromWarehouse] = useState<Warehouse | null>(null);
    const [selectedToWarehouse, setSelectedToWarehouse] = useState<Warehouse | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [addQuantity, setAddQuantity] = useState(1);

    const [fromWarehouseSearch, setFromWarehouseSearch] = useState('');
    const [toWarehouseSearch, setToWarehouseSearch] = useState('');
    const [productSearch, setProductSearch] = useState('');

    const [warehouseResults, setWarehouseResults] = useState<Warehouse[]>([]);
    const [productResults, setProductResults] = useState<Product[]>([]);
    const [isWarehouseLoading, setIsWarehouseLoading] = useState(false);
    const [isProductLoading, setIsProductLoading] = useState(false);

    const [allProducts, setAllProducts] = useState<Product[]>([]);

    // Permission checks
    const canView = can('view');
    const canCreate = can('add');

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange',
        defaultValues: {
            from_warehouse_id: 0,
            to_warehouse_id: 0,
            items: [],
        }
    });

    const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });

    // Debounced search for warehouses
    useEffect(() => {
        const fetchWarehouses = async (searchTerm: string) => {
            if (!canView) return;

            if (searchTerm.trim().length < 1) {
                setWarehouseResults([]);
                return;
            }
            setIsWarehouseLoading(true);
            try {
                const response = await getWarehouses({ search: searchTerm, page_size: 10 });
                setWarehouseResults(response.results);
            } catch (error) {
                toast.error("Could not fetch warehouses.");
            } finally {
                setIsWarehouseLoading(false);
            }
        };

        const activeSearch = fromWarehouseSearch || toWarehouseSearch;
        const debounceTimer = setTimeout(() => {
            if (activeSearch) fetchWarehouses(activeSearch);
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [fromWarehouseSearch, toWarehouseSearch, canView]);

    // Debounced search for products
    useEffect(() => {
        const fetchProducts = async () => {
            if (!canView) return;

            if (productSearch.trim().length < 2) {
                setProductResults([]);
                return;
            }
            setIsProductLoading(true);
            try {
                const response = await getProducts({ search: productSearch, page_size: 10 });
                setProductResults(response.results);
                setAllProducts(prev => {
                    const existingIds = new Set(prev.map(p => p.id));
                    const newProducts = response.results.filter(p => !existingIds.has(p.id));
                    return [...prev, ...newProducts];
                });
            } catch (error) {
                toast.error("Could not fetch products.");
            } finally {
                setIsProductLoading(false);
            }
        };

        const debounceTimer = setTimeout(() => {
            fetchProducts();
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [productSearch, canView]);

    const handleFromWarehouseSelect = (warehouse: Warehouse) => {
        if (!canCreate) {
            toast.error("You don't have permission to create stock transfers.");
            return;
        }
        setSelectedFromWarehouse(warehouse);
        form.setValue('from_warehouse_id', warehouse.id, { shouldValidate: true });
        setFromWarehouseSearch('');
        setWarehouseResults([]);
    };

    const handleToWarehouseSelect = (warehouse: Warehouse) => {
        if (!canCreate) {
            toast.error("You don't have permission to create stock transfers.");
            return;
        }
        setSelectedToWarehouse(warehouse);
        form.setValue('to_warehouse_id', warehouse.id, { shouldValidate: true });
        setToWarehouseSearch('');
        setWarehouseResults([]);
    };

    const handleProductSelect = (product: Product) => {
        if (!canCreate) {
            toast.error("You don't have permission to add items to stock transfer.");
            return;
        }
        setSelectedProduct(product);
        setProductSearch('');
        setProductResults([]);
        setAddQuantity(1);
    }

    const addItemToTransfer = () => {
        if (!canCreate) {
            toast.error("You don't have permission to add items to stock transfer.");
            return;
        }
        if (!selectedProduct || addQuantity <= 0) return;

        append({
            product_id: selectedProduct.id,
            quantity: addQuantity,
        });
        setSelectedProduct(null);
        setAddQuantity(1);
    };

    const onSubmit: SubmitHandler<FormData> = async (data) => {
        if (!canCreate) {
            toast.error("You don't have permission to create stock transfers.");
            return;
        }

        const toastId = toast.loading("Processing stock transfer...");

        try {
            await createStockTransfer({
                from_warehouse_id: data.from_warehouse_id,
                to_warehouse_id: data.to_warehouse_id,
                items: data.items.map(item => ({
                    product_id: item.product_id,
                    quantity: item.quantity,
                }))
            });

            toast.success("Stock transfer created successfully!", { id: toastId, duration: 2000 });
            router.push('/Inventory/StockTransfer');

        } catch (error: any) {
            toast.error("Failed to create stock transfer.", { id: toastId, description: error.message });
        }
    };

    // Loading state
    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    // Check view permission for lookup data
    if (!canView) {
        return (
            <div className="container mx-auto p-6 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
                        <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
                        <p className="text-red-600 dark:text-red-400">
                            You do not have permission to view stock transfer data.
                        </p>
                        <Link href="/Inventory/dashboard">
                            <Button variant="outline">Go to Dashboard</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    // Check create permission
    if (!canCreate) {
        return (
            <div className="container mx-auto p-6 text-center">
                <Card className="inline-block p-8 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-900/20">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-amber-600 dark:text-amber-400" />
                        <h1 className="text-2xl font-bold text-amber-700 dark:text-amber-300">Permission Required</h1>
                        <p className="text-amber-600 dark:text-amber-400">
                            You have view-only access. You do not have permission to create stock transfers.
                        </p>
                        <Link href="/Inventory/StockTransfer">
                            <Button variant="outline">Back to Stock Transfers</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex items-center space-x-4">
                <Link href="/Inventory/StockTransfer">
                    <Button variant="outline" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <ArrowRight className="h-8 w-8 text-primary" />
                        Create Stock Transfer
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Move stock between your warehouses.
                    </p>
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Transfer Items</h3>
                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-muted">
                                            <TableRow>
                                                <TableHead className="w-[60%]">Product</TableHead>
                                                <TableHead>SKU</TableHead>
                                                <TableHead className="text-right">Quantity</TableHead>
                                                <TableHead className="w-[50px]"> </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {fields.length > 0 ? fields.map((item, index) => {
                                                const product = allProducts.find(p => p.id === item.product_id);
                                                return (
                                                    <TableRow key={item.id}>
                                                        <TableCell className="font-medium">{product?.product_name || 'Loading...'}</TableCell>
                                                        <TableCell className="text-muted-foreground">{product?.product_sku}</TableCell>
                                                        <TableCell className="text-right">{item.quantity}</TableCell>
                                                        <TableCell>
                                                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                                                <X className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            }) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center h-32 text-muted-foreground">
                                                        No products added yet.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Controls */}
                        <div className="space-y-6">
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Transfer Details</h3>
                                <div className="space-y-4">
                                    {/* From Warehouse */}
                                    <FormField
                                        control={form.control}
                                        name="from_warehouse_id"
                                        render={() => (
                                            <FormItem>
                                                <FormLabel>From Warehouse *</FormLabel>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <FormControl>
                                                        <Input
                                                            placeholder="Search source warehouse..."
                                                            value={fromWarehouseSearch}
                                                            onChange={(e) => { setFromWarehouseSearch(e.target.value); setToWarehouseSearch(''); }}
                                                            autoComplete="off"
                                                            className="pl-10"
                                                        />
                                                    </FormControl>
                                                </div>
                                                {fromWarehouseSearch && (
                                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                        {isWarehouseLoading ? <p className="p-2 text-center">Loading...</p> : warehouseResults.map((w) => (
                                                            <div key={w.id} className="p-3 hover:bg-muted cursor-pointer" onClick={() => handleFromWarehouseSelect(w)}>
                                                                <p className="font-medium">{w.warehouse_name}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {selectedFromWarehouse && <p className="text-sm p-2 bg-muted rounded-md mt-2">{selectedFromWarehouse.warehouse_name}</p>}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    {/* To Warehouse */}
                                    <FormField
                                        control={form.control}
                                        name="to_warehouse_id"
                                        render={() => (
                                            <FormItem>
                                                <FormLabel>To Warehouse *</FormLabel>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <FormControl>
                                                        <Input
                                                            placeholder="Search destination warehouse..."
                                                            value={toWarehouseSearch}
                                                            onChange={(e) => { setToWarehouseSearch(e.target.value); setFromWarehouseSearch(''); }}
                                                            autoComplete="off"
                                                            className="pl-10"
                                                        />
                                                    </FormControl>
                                                </div>
                                                {toWarehouseSearch && (
                                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                        {isWarehouseLoading ? <p className="p-2 text-center">Loading...</p> : warehouseResults.map((w) => (
                                                            <div key={w.id} className="p-3 hover:bg-muted cursor-pointer" onClick={() => handleToWarehouseSelect(w)}>
                                                                <p className="font-medium">{w.warehouse_name}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {selectedToWarehouse && <p className="text-sm p-2 bg-muted rounded-md mt-2">{selectedToWarehouse.warehouse_name}</p>}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Add Products</h3>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Product Search</Label>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search by name or SKU..."
                                                value={productSearch}
                                                onChange={(e) => setProductSearch(e.target.value)}
                                                autoComplete="off"
                                                className="pl-10"
                                            />
                                        </div>
                                        {productSearch && (
                                            <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                {isProductLoading ? <p className="p-2 text-center">Loading...</p> : productResults.map((p) => (
                                                    <div key={p.id} className="p-3 hover:bg-muted cursor-pointer" onClick={() => handleProductSelect(p)}>
                                                        <p className="font-medium">{p.product_name}</p>
                                                        <p className="text-sm text-muted-foreground">SKU: {p.product_sku}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {selectedProduct && (
                                        <div className="p-4 rounded-lg bg-muted/50 space-y-4">
                                            <p className="font-medium">{selectedProduct.product_name}</p>
                                            <div className="grid grid-cols-2 gap-3 items-end">
                                                <div>
                                                    <Label htmlFor="addQty" className="text-sm">Quantity</Label>
                                                    <Input
                                                        id="addQty"
                                                        type="number"
                                                        value={addQuantity}
                                                        onChange={e => setAddQuantity(Number(e.target.value) || 1)}
                                                        min="1"
                                                    />
                                                </div>
                                                <Button
                                                    type="button"
                                                    onClick={addItemToTransfer}
                                                    disabled={!selectedProduct || addQuantity < 1}
                                                >
                                                    <Package className="mr-2 h-4 w-4" /> Add Item
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4 justify-end">
                        <Link href="/Inventory/StockTransfer">
                            <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>
                                Cancel
                            </Button>
                        </Link>
                        <Button
                            type="submit"
                            disabled={!form.formState.isValid || form.formState.isSubmitting}
                        >
                            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Stock Transfer
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}