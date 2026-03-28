// app\(protected)\Inventory\purchaseorder\create\POCreatePage.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Search, Package, X, ArrowLeft, ShieldX, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/utils";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Supplier } from '../../supplier/types/SupplierTypes';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { Product } from '../../product-catalogs/ProductTypes/ProductType';
import { CreatePurchaseOrderPayload } from '../types/POtype';
import { getSuppliers } from '../../supplier/actions/Supplieractions';
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { getProducts } from '../../product-catalogs/actions/products';
import { createPurchaseOrder } from '../actions/POactions';
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

const formSchema = z.object({
    supplier_id: z.number().min(1, "Supplier is required."),
    warehouse_id: z.number().min(1, "Warehouse is required."),
    details: z.array(z.object({
        product: z.number().min(1, "Product is required."),
        quantity: z.number().int().positive("Quantity must be positive."),
        discount: z.number().min(0).max(100),
        tax: z.number().min(0).max(100),
        vat: z.number().min(0).max(100),
    })).min(1, "You must add at least one product."),
    note: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const POCreatePage: React.FC = () => {
    const router = useRouter();
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
    const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [addQuantity, setAddQuantity] = useState(1);
    const [addDiscount, setAddDiscount] = useState(0);
    const [addTax, setAddTax] = useState(0);
    const [addVat, setAddVat] = useState(0);
    const [supplierSearch, setSupplierSearch] = useState('');
    const [warehouseSearch, setWarehouseSearch] = useState('');
    const [productSearch, setProductSearch] = useState('');
    const [supplierResults, setSupplierResults] = useState<Supplier[]>([]);
    const [warehouseResults, setWarehouseResults] = useState<Warehouse[]>([]);
    const [productResults, setProductResults] = useState<Product[]>([]);
    const [isSupplierLoading, setIsSupplierLoading] = useState(false);
    const [isWarehouseLoading, setIsWarehouseLoading] = useState(false);
    const [isProductLoading, setIsProductLoading] = useState(false);
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const { can, loading: authLoading } = useAuth();

    // Permission checks
    const canCreate = can('add');
    const canView = can('view');

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange',
        defaultValues: {
            supplier_id: 0,
            warehouse_id: 0,
            details: [],
            note: "",
        }
    });

    const { fields, append, remove } = useFieldArray({ control: form.control, name: "details" });

    // Fetch suppliers - only if user has view permission
    useEffect(() => {
        const fetchSuppliers = async () => {
            if (!canView) return;
            if (supplierSearch.trim().length < 2) { setSupplierResults([]); return; }
            setIsSupplierLoading(true);
            try {
                const response = await getSuppliers({ search: supplierSearch, page_size: 10 });
                setSupplierResults(response.results);
            } catch (error) {
                toast.error("Could not fetch suppliers.");
            } finally {
                setIsSupplierLoading(false);
            }
        };
        const debounceTimer = setTimeout(() => fetchSuppliers(), 300);
        return () => clearTimeout(debounceTimer);
    }, [supplierSearch, canView]);

    // Fetch warehouses - only if user has view permission
    useEffect(() => {
        const fetchWarehouses = async () => {
            if (!canView) return;
            if (warehouseSearch.trim().length < 2) { setWarehouseResults([]); return; }
            setIsWarehouseLoading(true);
            try {
                const response = await getWarehouses({ search: warehouseSearch, page_size: 10 });
                setWarehouseResults(response.results);
            } catch (error) {
                toast.error("Could not fetch warehouses.");
            } finally {
                setIsWarehouseLoading(false);
            }
        };
        const debounceTimer = setTimeout(() => fetchWarehouses(), 300);
        return () => clearTimeout(debounceTimer);
    }, [warehouseSearch, canView]);

    // Fetch products - only if user has view permission
    useEffect(() => {
        const fetchProducts = async () => {
            if (!canView) return;
            if (productSearch.trim().length < 2) {
                setProductResults([]);
                return;
            }
            setIsProductLoading(true);
            try {
                const params = { search: productSearch, page_size: 10 };
                const response = await getProducts(params);
                setProductResults(response.results || []);
            } catch (error) {
                toast.error("Could not fetch products.");
            } finally {
                setIsProductLoading(false);
            }
        };
        const debounceTimer = setTimeout(() => fetchProducts(), 300);
        return () => clearTimeout(debounceTimer);
    }, [productSearch, canView]);

    useEffect(() => {
        if (selectedProduct) {
            setAddQuantity(1);
            setAddDiscount(0);
            setAddTax(0);
            setAddVat(0);
        }
    }, [selectedProduct]);

    const watchedDetails = form.watch("details");

    const getProductBuyingPrice = (productId: number): number => {
        const product = allProducts.find(p => p.id === productId);
        return parseFloat(product?.current_buying_price || '0');
    };

    const finalTotals = watchedDetails.reduce((acc, detail) => {
        if (!detail || !detail.product) return acc;
        const price = getProductBuyingPrice(detail.product);
        const quantity = Number(detail.quantity || 1);
        const discountPercent = Number(detail.discount || 0);
        const taxPercent = Number(detail.tax || 0);
        const vatPercent = Number(detail.vat || 0);
        const lineSubtotal = price * quantity;
        const lineDiscountAmount = lineSubtotal * (discountPercent / 100);
        const priceAfterDiscount = lineSubtotal - lineDiscountAmount;
        const lineTaxAmount = priceAfterDiscount * (taxPercent / 100);
        const lineVatAmount = priceAfterDiscount * (vatPercent / 100);
        const lineTotal = priceAfterDiscount + lineTaxAmount + lineVatAmount;

        acc.subtotal += lineSubtotal;
        acc.discount += lineDiscountAmount;
        acc.tax += lineTaxAmount;
        acc.vat += lineVatAmount;
        acc.grandTotal += lineTotal;
        return acc;
    }, { subtotal: 0, discount: 0, tax: 0, vat: 0, grandTotal: 0 });

    const handleSupplierSelect = (supplier: Supplier) => {
        if (!canCreate) {
            toast.error("You don't have permission to create purchase orders.");
            return;
        }
        setSelectedSupplier(supplier);
        form.setValue('supplier_id', supplier.id, { shouldValidate: true });
        setSupplierSearch('');
        setSupplierResults([]);
    };

    const handleWarehouseSelect = (warehouse: Warehouse) => {
        if (!canCreate) {
            toast.error("You don't have permission to create purchase orders.");
            return;
        }
        setSelectedWarehouse(warehouse);
        form.setValue('warehouse_id', warehouse.id, { shouldValidate: true });
        setWarehouseSearch('');
        setWarehouseResults([]);
    };

    const handleProductSelect = (product: Product) => {
        if (!canCreate) {
            toast.error("You don't have permission to create purchase orders.");
            return;
        }
        setSelectedProduct(product);
        if (!allProducts.find(p => p.id === product.id)) {
            setAllProducts(prev => [...prev, product]);
        }
        setProductSearch('');
        setProductResults([]);
    }

    const addProductToOrder = () => {
        if (!canCreate) {
            toast.error("You don't have permission to add products to purchase order.");
            return;
        }
        if (!selectedProduct) return;
        append({
            product: selectedProduct.id,
            quantity: addQuantity,
            discount: addDiscount,
            tax: addTax,
            vat: addVat
        });
        setSelectedProduct(null);
    };

    const onSubmit: SubmitHandler<FormData> = async (data) => {
        if (!canCreate) {
            toast.error("You don't have permission to create purchase orders.");
            return;
        }

        const payload: CreatePurchaseOrderPayload = {
            supplier_id: data.supplier_id,
            warehouse_id: data.warehouse_id,
            details: data.details.map(d => ({
                product: d.product,
                quantity: d.quantity,
                discount: d.discount,
                tax: d.tax,
                vat: d.vat,
            }))
        };

        const toastId = toast.loading("Creating purchase order...");
        try {
            await createPurchaseOrder(payload);
            toast.success("Purchase Order created successfully!", { id: toastId, duration: 2000 });
            router.push('/Inventory/purchaseorder');
        } catch (error: any) {
            toast.error("Failed to create purchase order.", { id: toastId, description: error.message });
        }
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-2 text-muted-foreground">Verifying permissions...</p>
            </div>
        );
    }

    // Check create permission
    if (!canCreate) {
        return (
            <div className="container mx-auto p-6 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
                        <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
                        <p className="text-red-600 dark:text-red-400">
                            You do not have permission to create a new Purchase Order.
                        </p>
                        <Link href="/Inventory/purchaseorder">
                            <Button variant="outline">Back to Purchase Orders</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    // Check view permission for lookup data
    if (!canView) {
        return (
            <div className="container mx-auto p-6 text-center">
                <Card className="inline-block p-8 border-dashed border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
                    <div className="flex flex-col items-center gap-4">
                        <EyeOff className="h-12 w-12 text-yellow-600 dark:text-yellow-400" />
                        <h1 className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">Limited Access</h1>
                        <p className="text-yellow-600 dark:text-yellow-400">
                            You have permission to create purchase orders but cannot view suppliers, warehouses, or products.
                            Please contact your administrator.
                        </p>
                        <Link href="/Inventory/dashboard">
                            <Button variant="outline">Go to Dashboard</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex items-center space-x-4">
                <Link href="/Inventory/purchaseorder">
                    <Button variant="outline" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <h1 className="text-3xl font-bold flex items-center gap-2">
                    <Package className="h-8 w-8 text-primary" />
                    Create Purchase Order
                </h1>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Column - Order Items Table */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Order Items</h3>
                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-muted">
                                            <TableRow>
                                                <TableHead className="w-[30%]">Product</TableHead>
                                                <TableHead>Price</TableHead>
                                                <TableHead>Qty</TableHead>
                                                <TableHead>Discount (%)</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                                <TableHead className="w-[50px]">Action</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {fields.length > 0 ? (
                                                fields.map((item, index) => {
                                                    const product = allProducts.find(p => p.id === watchedDetails[index]?.product);
                                                    if (!product) return null;
                                                    const price = getProductBuyingPrice(watchedDetails[index].product);
                                                    const quantity = Number(watchedDetails[index].quantity || 1);
                                                    const discountPercent = Number(watchedDetails[index].discount || 0);
                                                    const total = (price * quantity) * (1 - (discountPercent / 100));
                                                    return (
                                                        <TableRow key={item.id}>
                                                            <TableCell>{product.product_name}</TableCell>
                                                            <TableCell>{formatCurrency(price)}</TableCell>
                                                            <TableCell>
                                                                <Input
                                                                    type="number"
                                                                    {...form.register(`details.${index}.quantity`, { valueAsNumber: true })}
                                                                    className="w-20"
                                                                    min="1"
                                                                    disabled={!canCreate}
                                                                />
                                                            </TableCell>
                                                            <TableCell>{discountPercent}%</TableCell>
                                                            <TableCell className="text-right font-medium">
                                                                {formatCurrency(total)}
                                                            </TableCell>
                                                            <TableCell>
                                                                {canCreate && (
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        onClick={() => remove(index)}
                                                                    >
                                                                        <X className="h-4 w-4 text-destructive" />
                                                                    </Button>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center h-32">
                                                        No products added yet.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Forms and Summary */}
                        <div className="space-y-6">
                            {/* Supplier & Warehouse Selection */}
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Supplier & Warehouse</h3>
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="supplier_id"
                                        render={() => (
                                            <FormItem>
                                                <FormLabel>Supplier *</FormLabel>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <Input
                                                        placeholder="Search supplier..."
                                                        value={supplierSearch}
                                                        onChange={(e) => setSupplierSearch(e.target.value)}
                                                        className="pl-10"
                                                        disabled={!canCreate}
                                                    />
                                                </div>
                                                {supplierSearch && (
                                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                        {isSupplierLoading ? (
                                                            <div className="p-4 text-center">Loading...</div>
                                                        ) : (
                                                            supplierResults.map((s) => (
                                                                <div
                                                                    key={s.id}
                                                                    className="p-3 hover:bg-muted cursor-pointer"
                                                                    onClick={() => handleSupplierSelect(s)}
                                                                >
                                                                    {s.supplier_name}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                )}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {selectedSupplier && (
                                        <div className="p-4 rounded-lg bg-muted/50">
                                            <p className="font-medium">{selectedSupplier.supplier_name}</p>
                                            <p className="text-sm text-primary">{selectedSupplier.supplier_telephone_number}</p>
                                        </div>
                                    )}

                                    <FormField
                                        control={form.control}
                                        name="warehouse_id"
                                        render={() => (
                                            <FormItem>
                                                <FormLabel>Deliver to Warehouse *</FormLabel>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <Input
                                                        placeholder="Search warehouse..."
                                                        value={warehouseSearch}
                                                        onChange={(e) => setWarehouseSearch(e.target.value)}
                                                        className="pl-10"
                                                        disabled={!canCreate}
                                                    />
                                                </div>
                                                {warehouseSearch && (
                                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                        {isWarehouseLoading ? (
                                                            <div className="p-4 text-center">Loading...</div>
                                                        ) : (
                                                            warehouseResults.map((w) => (
                                                                <div
                                                                    key={w.id}
                                                                    className="p-3 hover:bg-muted cursor-pointer"
                                                                    onClick={() => handleWarehouseSelect(w)}
                                                                >
                                                                    {w.warehouse_name}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                )}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {selectedWarehouse && (
                                        <div className="p-4 rounded-lg bg-muted/50">
                                            <p className="font-medium">{selectedWarehouse.warehouse_name}</p>
                                            <p className="text-sm text-primary">{selectedWarehouse.warehouse_telephone_number}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Add Products Section - Only show if user can create */}
                            {canCreate && (
                                <div className="border rounded-lg p-6 bg-background">
                                    <h3 className="text-lg font-semibold mb-4">Add Products</h3>
                                    <div className="space-y-4">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search product..."
                                                value={productSearch}
                                                onChange={(e) => setProductSearch(e.target.value)}
                                                className="pl-10"
                                            />
                                        </div>

                                        {productSearch && (
                                            <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                                {isProductLoading ? (
                                                    <div className="p-4 text-center">Loading...</div>
                                                ) : (
                                                    productResults.map((p) => (
                                                        <div
                                                            key={p.id}
                                                            className="p-3 hover:bg-muted cursor-pointer"
                                                            onClick={() => handleProductSelect(p)}
                                                        >
                                                            {p.product_name}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        )}

                                        {selectedProduct && (
                                            <div className="p-4 rounded-lg bg-muted/50 space-y-4">
                                                <p className="font-medium">{selectedProduct.product_name}</p>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <Label>Qty</Label>
                                                        <Input
                                                            type="number"
                                                            value={addQuantity}
                                                            onChange={e => setAddQuantity(Number(e.target.value) || 1)}
                                                            min="1"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label>Discount (%)</Label>
                                                        <Input
                                                            type="number"
                                                            value={addDiscount}
                                                            onChange={e => setAddDiscount(Number(e.target.value) || 0)}
                                                            min="0"
                                                            max="100"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label>Tax (%)</Label>
                                                        <Input
                                                            type="number"
                                                            value={addTax}
                                                            onChange={e => setAddTax(Number(e.target.value) || 0)}
                                                            min="0"
                                                            max="100"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label>VAT (%)</Label>
                                                        <Input
                                                            type="number"
                                                            value={addVat}
                                                            onChange={e => setAddVat(Number(e.target.value) || 0)}
                                                            min="0"
                                                            max="100"
                                                        />
                                                    </div>
                                                </div>
                                                <Button
                                                    type="button"
                                                    onClick={addProductToOrder}
                                                    className="w-full"
                                                >
                                                    Add to Order
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Order Summary */}
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
                                <div className="space-y-1">
                                    <div className="flex justify-between">
                                        <span>Subtotal:</span>
                                        <span className="font-medium">{formatCurrency(finalTotals.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Total Discount:</span>
                                        <span className="font-medium text-destructive">{formatCurrency(finalTotals.discount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Tax:</span>
                                        <span className="font-medium">{formatCurrency(finalTotals.tax)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>VAT:</span>
                                        <span className="font-medium">{formatCurrency(finalTotals.vat)}</span>
                                    </div>
                                    <div className="flex justify-between font-bold text-lg pt-2 border-t">
                                        <span>Grand Total:</span>
                                        <span>{formatCurrency(finalTotals.grandTotal)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Form Actions */}
                    <div className="flex gap-4 justify-end">
                        <Link href="/Inventory/purchaseorder">
                            <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>
                                Cancel
                            </Button>
                        </Link>
                        <Button type="submit" disabled={!form.formState.isValid || form.formState.isSubmitting}>
                            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Purchase Order
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
};

export default POCreatePage;