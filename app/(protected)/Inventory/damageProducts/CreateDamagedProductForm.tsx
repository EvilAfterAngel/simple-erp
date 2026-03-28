// app\(protected)\Inventory\damageProducts\CreateDamagedProductForm.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast, Toaster } from 'sonner';
import { Loader2, Search, Trash2, ShieldX } from 'lucide-react';
import Link from 'next/link';

import * as DamagedProductApi from './actions/DamageProductsactions';
import * as T from './types/DamageProductsTypes';
import { Product } from '@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType';
import { getProducts } from '@/app/(protected)/Inventory/product-catalogs/actions/products';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { useAuth } from '@/context/AuthContext';

// Define the form values type explicitly
type FormValues = {
    reason: string;
    warehouse?: number | null;
    items: Array<{
        product: number;
        quantity: number;
    }>;
};

export default function CreateMultipleDamagedProductsForm() {
    const router = useRouter();
    const { can } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [productSearch, setProductSearch] = useState('');
    const [productResults, setProductResults] = useState<Product[]>([]);
    const [isProductLoading, setIsProductLoading] = useState(false);
    const [allProducts, setAllProducts] = useState<Product[]>([]);

    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [isWarehouseLoading, setIsWarehouseLoading] = useState(true);

    // Check 'add' permission
    if (!can('add')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to report damaged products.</p>
                        <Link href="/Inventory/damageProducts">
                            <Button variant="outline">Back to List</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    const form = useForm<FormValues>({
        resolver: zodResolver(T.createMultipleDamagedProductsPayloadSchema),
        defaultValues: {
            reason: "",
            warehouse: null,
            items: [],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    useEffect(() => {
        const fetchProducts = async () => {
            if (productSearch.trim().length < 2) {
                setProductResults([]);
                return;
            }
            setIsProductLoading(true);
            try {
                const response = await getProducts({ search: productSearch, page_size: 10 });
                setProductResults(response.results);
            } finally {
                setIsProductLoading(false);
            }
        };
        const debounceTimer = setTimeout(() => fetchProducts(), 300);
        return () => clearTimeout(debounceTimer);
    }, [productSearch]);

    useEffect(() => {
        const loadWarehouses = async () => {
            try {
                const data = await getWarehouses({ page_size: 1000 });
                setWarehouses(data.results.filter(w => w.is_active));
            } catch (error) {
                console.error("Failed to load warehouses:", error);
                toast.error("Could not load warehouses for selection.");
            } finally {
                setIsWarehouseLoading(false);
            }
        };
        loadWarehouses();
    }, []);

    const handleProductSelect = (product: Product) => {
        if (fields.some(item => item.product === product.id)) {
            toast.warning("Product already added");
            setProductSearch(''); setProductResults([]); return;
        }
        append({ product: product.id, quantity: 1 });
        if (!allProducts.find(p => p.id === product.id)) {
            setAllProducts(prev => [...prev, product]);
        }
        setProductSearch(''); setProductResults([]);
    };

    // Fix the quantity change handler
    const handleQuantityChange = (index: number, value: string) => {
        const numValue = parseInt(value, 10);
        if (!isNaN(numValue) && numValue > 0) {
            form.setValue(`items.${index}.quantity`, numValue);
        }
    };

    const onSubmit: SubmitHandler<FormValues> = async (values) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Reporting damaged products...");
        try {
            await DamagedProductApi.createMultipleDamagedProducts(values);
            toast.success("Damaged products reported successfully!", { id: toastId });
            router.push('/Inventory/damageProducts');
        } catch (error: any) {
            toast.error("Failed to report products.", { id: toastId, description: error?.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="container mx-auto py-8">
            <Toaster richColors position="top-right" />
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Report Multiple Damaged Products</CardTitle>
                            <CardDescription>
                                The reason and warehouse will apply to all items listed.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <FormField
                                    control={form.control}
                                    name="warehouse"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Warehouse (Optional)</FormLabel>
                                            <Select
                                                onValueChange={(value) => field.onChange(value === "none" ? null : parseInt(value, 10))}
                                                value={field.value?.toString() ?? ''}
                                                disabled={isWarehouseLoading}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={isWarehouseLoading ? "Loading..." : "Select a warehouse"} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="none">
                                                        <span className="text-muted-foreground">No Warehouse</span>
                                                    </SelectItem>
                                                    {warehouses.map((warehouse) => (
                                                        <SelectItem key={warehouse.id} value={String(warehouse.id)}>
                                                            {warehouse.warehouse_name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="reason"
                                    render={({ field }) => (
                                        <FormItem className="md:col-span-2">
                                            <FormLabel>Common Reason *</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Describe the reason for the damage..." {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="space-y-2">
                                <FormLabel>Add Products</FormLabel>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search by name or SKU..."
                                        value={productSearch}
                                        onChange={(e) => setProductSearch(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                                {productSearch && (
                                    <div className="relative">
                                        <div className="absolute z-10 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                            {isProductLoading ? <div className="p-4 text-center">Loading...</div> :
                                                productResults.length > 0 ? productResults.map(p => (
                                                    <div key={p.id} onClick={() => handleProductSelect(p)} className="p-3 hover:bg-muted cursor-pointer">
                                                        <p className="font-medium">{p.product_name}</p>
                                                        <p className="text-sm text-muted-foreground">SKU: {p.product_sku}</p>
                                                    </div>
                                                )) : <div className="p-4 text-center">No products found.</div>
                                            }
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="border rounded-lg overflow-hidden">
                                <Table>
                                    <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-[150px]">Quantity</TableHead><TableHead className="w-[50px] text-right">Action</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {fields.length > 0 ? fields.map((item, index) => {
                                            const productInfo = allProducts.find(p => p.id === item.product);
                                            return (
                                                <TableRow key={item.id}>
                                                    <TableCell>
                                                        <p className="font-medium">{productInfo?.product_name || `ID: ${item.product}`}</p>
                                                        <p className="text-sm text-muted-foreground">{productInfo?.product_sku}</p>
                                                    </TableCell>
                                                    <TableCell>
                                                        <FormField
                                                            control={form.control}
                                                            name={`items.${index}.quantity`}
                                                            render={({ field }) => (
                                                                <FormItem>
                                                                    <FormControl>
                                                                        <Input
                                                                            type="number"
                                                                            value={field.value}
                                                                            onChange={(e) => handleQuantityChange(index, e.target.value)}
                                                                            min="1"
                                                                        />
                                                                    </FormControl>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                                            <Trash2 className="h-4 w-4 text-destructive" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        }) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                                    No products added.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-4">
                            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
                            <Button type="submit" disabled={isSubmitting || fields.length === 0}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Submit Report
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </Form>
        </div>
    );
}