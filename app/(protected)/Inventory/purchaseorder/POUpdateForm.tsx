//app\(protected)\Inventory\purchaseorder\POUpdateForm.tsx
"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PlusCircle, Trash2, Loader2, X, AlertTriangle, ShieldX, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "@/components/ui/alert-dialog"
import { Card } from "@/components/ui/card";
import { Product } from '../product-catalogs/ProductTypes/ProductType';
import { PurchaseOrder, UpdatePurchaseOrderPayload } from './types/POtype';
import { getPurchaseOrder } from './actions/POactions';
import { Supplier } from '../supplier/types/SupplierTypes';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';
import { formatCurrency } from "@/lib/utils/utils";
import { useAuth } from '@/context/AuthContext';

const poFormSchema = z.object({
    id: z.number(),
    status: z.string(),
    supplier_id: z.number().min(1, "Select a supplier."),
    warehouse_id: z.number().min(1, "Select a warehouse."),
    estimated_delivery_date: z.string().nullable().optional(),
    details: z.array(z.object({
        id: z.number().optional(),
        product: z.number().min(1),
        quantity: z.number().int().positive("Quantity must be positive."),
        discount: z.number().min(0),
        tax: z.number().min(0),
        vat: z.number().min(0),
    })).min(1, "Add at least one product."),
});

type POFormData = z.infer<typeof poFormSchema>;

interface POUpdateFormProps {
    suppliers: Supplier[];
    warehouses: Warehouse[];
    products: Product[];
    updatePurchaseOrderAction: (id: number, payload: UpdatePurchaseOrderPayload) => Promise<any>;
    cancelPurchaseOrderAction: (id: number) => Promise<{ status: string }>;
    onUpdateSuccess: () => void;
    onClose: () => void;
    isOpen: boolean;
    id: number;
}

const POUpdateForm: React.FC<POUpdateFormProps> = ({
    suppliers,
    warehouses,
    products,
    updatePurchaseOrderAction,
    cancelPurchaseOrderAction,
    onUpdateSuccess,
    onClose,
    isOpen,
    id
}) => {
    const { can, loading: authLoading } = useAuth();
    const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isCancelling, setIsCancelling] = useState(false);
    const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
    const [productSearchQuery, setProductSearchQuery] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [quantity, setQuantity] = useState('1');
    const [discount, setDiscount] = useState('0');
    const [vat, setVat] = useState('0');
    const [tax, setTax] = useState('0');
    const searchRef = useRef<HTMLDivElement>(null);
    const [supplierPhone, setSupplierPhone] = useState<string>("");
    const [supplierAddress, setSupplierAddress] = useState<string>("");
    const [warehousePhone, setWarehousePhone] = useState<string>("N/A");
    const [warehouseAddress, setWarehouseAddress] = useState<string>("");

    // Permission checks
    const canEdit = can('edit');
    const canDelete = can('delete');
    const canView = can('view');

    const form = useForm<POFormData>({
        resolver: zodResolver(poFormSchema),
        defaultValues: {
            id: 0,
            status: 'draft',
            supplier_id: 0,
            warehouse_id: 0,
            estimated_delivery_date: null,
            details: []
        }
    });

    const { fields, append, remove, update } = useFieldArray({ control: form.control, name: "details", keyName: "fieldId" });
    const orderStatus = form.watch("status");
    const watchedDetails = form.watch("details");

    // Check if user can edit based on status and permissions
    const isLocked = orderStatus === "ordered" || orderStatus === "cancelled" || !canEdit;
    const canCancelOrder = canDelete && orderStatus === 'ordered';

    const getProductPrice = useCallback((productId: number): number => {
        const product = products.find(p => p.id === productId);
        return parseFloat(product?.current_buying_price || '0');
    }, [products]);

    const getProductById = useCallback((productId: number) => products.find(p => p.id === productId), [products]);

    const fetchPurchaseOrderData = useCallback(async () => {
        if (!isOpen || !id) return;
        if (!canView) {
            toast.error("You don't have permission to view purchase orders.");
            onClose();
            return;
        }

        setIsLoading(true);
        try {
            const data = await getPurchaseOrder(id);
            setPurchaseOrder(data);

            const selectedSupplier = suppliers.find(s => s.id === data.supplier.id);
            setSupplierPhone(selectedSupplier?.supplier_telephone_number || "N/A");
            setSupplierAddress(selectedSupplier?.supplier_address || "N/A");

            const selectedWarehouse = warehouses.find(w => w.id === data.warehouse.id);
            setWarehousePhone(selectedWarehouse?.warehouse_telephone_number || "N/A");
            setWarehouseAddress(selectedWarehouse?.warehouse_address || "N/A");

            form.reset({
                id: data.id,
                status: data.status,
                supplier_id: data.supplier.id,
                warehouse_id: data.warehouse.id,
                estimated_delivery_date: data.estimated_delivery_date || null,
                // FIX: Add null check for data.details
                details: (data.details || []).map((detail: any) => ({
                    id: detail.id,
                    product: typeof detail.product === 'number' ? detail.product : detail.product.id,
                    quantity: detail.quantity,
                    discount: Number(detail.discount) || 0,
                    tax: Number(detail.tax) || 0,
                    vat: Number(detail.vat) || 0
                }))
            });
        } catch (error) {
            toast.error("Failed to load purchase order data.");
        } finally {
            setIsLoading(false);
        }
    }, [isOpen, id, form, suppliers, warehouses, canView, onClose]);

    useEffect(() => {
        if (isOpen) {
            fetchPurchaseOrderData();
        }
    }, [fetchPurchaseOrderData, isOpen]);

    const finalTotals = useMemo(() => {
        let subtotal = 0;
        let totalDiscountValue = 0;
        let totalTaxValue = 0;
        let totalVatValue = 0;

        (watchedDetails || []).forEach(detail => {
            const price = getProductPrice(detail.product);
            const lineSubtotal = price * detail.quantity;
            const discountAmount = lineSubtotal * (detail.discount / 100);
            const taxableAmount = lineSubtotal - discountAmount;
            const taxAmount = taxableAmount * (detail.tax / 100);
            const vatAmount = taxableAmount * (detail.vat / 100);

            subtotal += lineSubtotal;
            totalDiscountValue += discountAmount;
            totalTaxValue += taxAmount;
            totalVatValue += vatAmount;
        });

        const grandTotal = subtotal - totalDiscountValue + totalTaxValue + totalVatValue;
        return { subtotal, grandTotal };
    }, [watchedDetails, products, getProductPrice]);

    const filteredProducts = useMemo(() =>
        products.filter(p => `${p.product_sku} ${p.product_name}`.toLowerCase().includes(productSearchQuery.toLowerCase())),
        [products, productSearchQuery]
    );

    const handleSupplierChange = (value: string) => {
        const newSupplierId = Number(value);
        const selected = suppliers.find(s => s.id === newSupplierId);
        setSupplierPhone(selected?.supplier_telephone_number || "N/A");
        setSupplierAddress(selected?.supplier_address || "N/A");
    };

    const handleWarehouseChange = (value: string) => {
        const newWarehouseId = Number(value);
        const selected = warehouses.find(w => w.id === newWarehouseId);
        setWarehousePhone(selected?.warehouse_telephone_number || "N/A");
        setWarehouseAddress(selected?.warehouse_address || "N/A");
    };

    const addProductToOrder = () => {
        if (!canEdit) {
            toast.error("You don't have permission to edit purchase orders.");
            return;
        }
        if (!selectedProduct) return;
        const selectedQuantity = parseInt(quantity, 10) || 1;
        const selectedDiscount = parseFloat(discount) || 0;
        const selectedTax = parseFloat(tax) || 0;
        const selectedVat = parseFloat(vat) || 0;

        const existingDetailIndex = (watchedDetails || []).findIndex(d => d.product === selectedProduct.id);

        if (existingDetailIndex !== -1) {
            const existingDetail = watchedDetails[existingDetailIndex];
            const newQuantity = Number(existingDetail.quantity) + selectedQuantity;

            update(existingDetailIndex, {
                ...existingDetail,
                quantity: newQuantity,
                discount: selectedDiscount,
                tax: selectedTax,
                vat: selectedVat,
            });
            toast.info(`Updated quantity for ${selectedProduct.product_name}.`);
        } else {
            append({
                product: selectedProduct.id,
                quantity: selectedQuantity,
                discount: selectedDiscount,
                tax: selectedTax,
                vat: selectedVat,
            });
        }

        setSelectedProduct(null);
        setProductSearchQuery('');
        setQuantity('1');
        setDiscount('0');
        setVat('0');
        setTax('0');
    };

    const removeItem = (index: number) => {
        if (!canEdit) {
            toast.error("You don't have permission to remove items.");
            return;
        }
        remove(index);
    };

    const onSubmit: SubmitHandler<POFormData> = async (data) => {
        if (!purchaseOrder) return;
        if (!canEdit) {
            toast.error("You don't have permission to update purchase orders.");
            return;
        }

        if (data.status === 'ordered' && purchaseOrder.status === 'draft') {
            toast.info("Changing status to 'Ordered' will lock the product list. This is your final chance to make changes.");
        }

        const payload: UpdatePurchaseOrderPayload = {
            status: data.status as any,
            supplier_id: data.supplier_id,
            warehouse_id: data.warehouse_id,
            estimated_delivery_date: data.estimated_delivery_date || null,
            details: data.details.map(d => ({
                id: d.id,
                product: d.product,
                quantity: d.quantity,
                discount: d.discount,
                tax: d.tax,
                vat: d.vat,
            }))
        };

        const toastId = toast.loading("Updating purchase order...");
        try {
            await updatePurchaseOrderAction(purchaseOrder.id, payload);
            toast.success("Purchase order updated successfully!", { id: toastId });
            onClose();
            onUpdateSuccess();
        } catch (error: any) {
            toast.error("Failed to update order.", { id: toastId, description: error.message || "Please try again" });
        }
    };

    const handleCancelOrder = async () => {
        if (!purchaseOrder || purchaseOrder.status !== 'ordered') return;
        if (!canDelete) {
            toast.error("You don't have permission to cancel purchase orders.");
            return;
        }

        setIsCancelling(true);
        const toastId = toast.loading("Cancelling purchase order...");
        try {
            await cancelPurchaseOrderAction(purchaseOrder.id);
            toast.success("Purchase order cancelled successfully!", { id: toastId });
            onClose();
            onUpdateSuccess();
        } catch (error: any) {
            toast.error("Failed to cancel order.", { id: toastId, description: error.message || "Please try again." });
        } finally {
            setIsCancelling(false);
            setIsCancelAlertOpen(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setProductSearchQuery('');
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!isOpen) return null;

    // Check view permission
    if (!canView && !authLoading) {
        return (
            <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
                <div className="container mx-auto px-4 py-8">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-3xl font-bold">Purchase Order #{id}</h1>
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                            <X className="h-6 w-6" />
                        </Button>
                    </div>
                    <Card className="p-8 text-center border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
                        <div className="flex flex-col items-center gap-4">
                            <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
                            <h2 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h2>
                            <p className="text-red-600 dark:text-red-400">
                                You do not have permission to view purchase orders.
                            </p>
                            <Button variant="outline" onClick={onClose}>Close</Button>
                        </div>
                    </Card>
                </div>
            </div>
        );
    }

    // Show permission warning if user can view but not edit
    const showReadOnlyWarning = !canEdit && purchaseOrder && purchaseOrder.status !== 'cancelled';

    return (
        <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
            <div className="container mx-auto px-4 py-8">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-3xl font-bold">Purchase Order #{purchaseOrder?.order_number || id}</h1>
                        {showReadOnlyWarning && (
                            <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
                                <ShieldX className="h-4 w-4" />
                                View Only Mode - You don't have permission to edit
                            </p>
                        )}
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="rounded-full"
                    >
                        <X className="h-6 w-6" />
                    </Button>
                </div>

                {isLoading || !purchaseOrder ? (
                    <div className="flex-grow flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold">Purchase Order Details</h2>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-muted-foreground">Total Due</p>
                                    <p className="text-3xl font-bold">{formatCurrency(finalTotals.grandTotal)}</p>
                                </div>
                            </div>

                            <div className="pt-2">
                                <FormField
                                    control={form.control}
                                    name="estimated_delivery_date"
                                    render={({ field }) => (
                                        <FormItem className="max-w-xs">
                                            <FormLabel>Estimated Delivery Date</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="date"
                                                    placeholder="dd/mm/yyyy"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    disabled={isLocked}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="status"
                                    render={({ field }) => (
                                        <FormItem className="space-y-2">
                                            <FormLabel>Status</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value} disabled={isLocked}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="draft">Draft</SelectItem>
                                                    <SelectItem value="ordered">Ordered</SelectItem>
                                                    <SelectItem value="cancelled">Cancelled</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <FormField
                                        control={form.control}
                                        name="supplier_id"
                                        render={({ field }) => (
                                            <FormItem className="space-y-2">
                                                <FormLabel>Supplier *</FormLabel>
                                                <Select
                                                    onValueChange={(value) => {
                                                        field.onChange(Number(value));
                                                        handleSupplierChange(value);
                                                    }}
                                                    value={field.value?.toString() || ""}
                                                    disabled={isLocked}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a supplier">
                                                                {field.value ? suppliers.find(s => s.id === field.value)?.supplier_name : "Select a supplier"}
                                                            </SelectValue>
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {suppliers.map((supplier) => (
                                                            <SelectItem key={supplier.id} value={supplier.id.toString()}>
                                                                {supplier.supplier_name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-sm text-muted-foreground pt-1">Phone: {supplierPhone}</p>
                                                <p className="text-sm text-muted-foreground">Address: {supplierAddress}</p>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <div>
                                    <FormField
                                        control={form.control}
                                        name="warehouse_id"
                                        render={({ field }) => (
                                            <FormItem className="space-y-2">
                                                <FormLabel>Warehouse *</FormLabel>
                                                <Select
                                                    onValueChange={(value) => {
                                                        field.onChange(Number(value));
                                                        handleWarehouseChange(value);
                                                    }}
                                                    value={field.value?.toString() || ""}
                                                    disabled={isLocked}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a warehouse">
                                                                {field.value ? warehouses.find(w => w.id === field.value)?.warehouse_name : "Select a warehouse"}
                                                            </SelectValue>
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {warehouses.map((warehouse) => (
                                                            <SelectItem key={warehouse.id} value={warehouse.id.toString()}>
                                                                {warehouse.warehouse_name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-sm text-muted-foreground pt-1">Phone: {warehousePhone}</p>
                                                <p className="text-sm text-muted-foreground">Address: {warehouseAddress}</p>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Add Products Section - Only show if user can edit */}
                            {orderStatus === "draft" && canEdit && (
                                <>
                                    <div className="relative pt-2">
                                        <Input
                                            type="text"
                                            placeholder="Search by SKU, name..."
                                            value={productSearchQuery}
                                            onChange={(e) => setProductSearchQuery(e.target.value)}
                                        />
                                        {productSearchQuery && (
                                            <div ref={searchRef} className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                                                {filteredProducts.length > 0 ? filteredProducts.map(product => (
                                                    <div
                                                        key={product.id}
                                                        className="p-3 hover:bg-accent cursor-pointer border-b last:border-b-0"
                                                        onClick={() => {
                                                            setSelectedProduct(product);
                                                            setProductSearchQuery('');
                                                        }}
                                                    >
                                                        <div className="font-medium">{product.product_name} ({product.product_sku})</div>
                                                        <div className="text-sm text-muted-foreground">
                                                            Price: {formatCurrency(Number(product.current_buying_price))}
                                                        </div>
                                                    </div>
                                                )) : <div className='p-3 text-sm text-muted-foreground'>No product found</div>}
                                            </div>
                                        )}
                                    </div>

                                    {selectedProduct && (
                                        <div className="space-y-4 pt-4 border-t">
                                            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-sm font-medium">
                                                <div className="md:col-span-2">Product</div>
                                                <div>Qty</div>
                                                <div>Discount %</div>
                                                <div>Tax%</div>
                                                <div>VAT%</div>
                                            </div>

                                            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                                                <div className="md:col-span-2">
                                                    <Input
                                                        value={`${selectedProduct.product_sku} - ${selectedProduct.product_name}`}
                                                        disabled
                                                        className="bg-muted"
                                                    />
                                                </div>
                                                <Input
                                                    type="number"
                                                    placeholder="Qty"
                                                    value={quantity}
                                                    onChange={(e) => setQuantity(e.target.value)}
                                                    min="1"
                                                />
                                                <Input
                                                    type="number"
                                                    placeholder="Discount %"
                                                    value={discount}
                                                    onChange={(e) => setDiscount(e.target.value)}
                                                    min="0"
                                                    max="100"
                                                />
                                                <Input
                                                    type="number"
                                                    placeholder="Tax %"
                                                    value={tax}
                                                    onChange={(e) => setTax(e.target.value)}
                                                    min="0"
                                                    max="100"
                                                />
                                                <Input
                                                    type="number"
                                                    placeholder="VAT %"
                                                    value={vat}
                                                    onChange={(e) => setVat(e.target.value)}
                                                    min="0"
                                                    max="100"
                                                />
                                            </div>

                                            <Button
                                                type="button"
                                                onClick={addProductToOrder}
                                                className="w-full"
                                            >
                                                <PlusCircle className="w-4 h-4 mr-2" />
                                                Add to Order
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}

                            {/* Read-only notice for non-edit users */}
                            {!canEdit && orderStatus === "draft" && (
                                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700">
                                    <div className="flex items-center gap-2">
                                        <ShieldX className="h-5 w-5" />
                                        <p className="text-sm">This order is in draft mode but you don't have permission to edit it. Contact your administrator.</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                {form.formState.errors.details?.root && (
                                    <p className="text-sm font-medium text-destructive mb-2">
                                        {form.formState.errors.details.root?.message}
                                    </p>
                                )}
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[25%]">Product</TableHead>
                                            <TableHead>Qty</TableHead>
                                            <TableHead>Price</TableHead>
                                            <TableHead>Dis%</TableHead>
                                            <TableHead>Tax%</TableHead>
                                            <TableHead>VAT%</TableHead>
                                            <TableHead>Subtotal</TableHead>
                                            <TableHead>Net Total</TableHead>
                                            {(orderStatus === "draft" && canEdit) && <TableHead>Action</TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {fields.length > 0 ? fields.map((item, index) => {
                                            const product = getProductById(form.watch(`details.${index}.product`));
                                            const quantity = form.watch(`details.${index}.quantity`) || 0;
                                            const price = getProductPrice(form.watch(`details.${index}.product`));
                                            const discountPercent = form.watch(`details.${index}.discount`) || 0;
                                            const taxPercent = form.watch(`details.${index}.tax`) || 0;
                                            const vatPercent = form.watch(`details.${index}.vat`) || 0;

                                            const subtotal = price * quantity;
                                            const discountAmount = subtotal * (discountPercent / 100);
                                            const taxableAmount = subtotal - discountAmount;
                                            const taxAmount = taxableAmount * (taxPercent / 100);
                                            const vatAmount = taxableAmount * (vatPercent / 100);
                                            const netTotal = taxableAmount + taxAmount + vatAmount;

                                            return (
                                                <TableRow key={item.fieldId}>
                                                    <TableCell className='font-medium'>{product?.product_name}</TableCell>
                                                    <TableCell>
                                                        <FormField
                                                            control={form.control}
                                                            name={`details.${index}.quantity`}
                                                            render={({ field }) => (
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                                    min="1"
                                                                    className="w-16 h-8"
                                                                    disabled={isLocked}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell>{formatCurrency(price)}</TableCell>
                                                    <TableCell>
                                                        <FormField
                                                            control={form.control}
                                                            name={`details.${index}.discount`}
                                                            render={({ field }) => (
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                                    min="0"
                                                                    max="100"
                                                                    className="w-16 h-8"
                                                                    disabled={isLocked}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <FormField
                                                            control={form.control}
                                                            name={`details.${index}.tax`}
                                                            render={({ field }) => (
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                                    min="0"
                                                                    className="w-16 h-8"
                                                                    disabled={isLocked}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <FormField
                                                            control={form.control}
                                                            name={`details.${index}.vat`}
                                                            render={({ field }) => (
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                                    min="0"
                                                                    className="w-16 h-8"
                                                                    disabled={isLocked}
                                                                />
                                                            )}
                                                        />
                                                    </TableCell>
                                                    <TableCell>{formatCurrency(subtotal)}</TableCell>
                                                    <TableCell>{formatCurrency(netTotal)}</TableCell>
                                                    {(orderStatus === "draft" && canEdit) && (
                                                        <TableCell>
                                                            <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            );
                                        }) : (
                                            <TableRow>
                                                <TableCell colSpan={9} className="text-center h-24 text-muted-foreground">
                                                    Search for a product to add it to the order
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className='space-y-4'>
                                <div className='flex justify-end'>
                                    <div className='w-full max-w-xs grid grid-cols-2 gap-x-4 gap-y-2'>
                                        <p className="text-muted-foreground">Subtotal</p>
                                        <p className="text-right font-medium">{formatCurrency(finalTotals.subtotal)}</p>
                                    </div>
                                </div>
                                <div className="border-t-2 border-slate-200" />
                                <div className='flex justify-end'>
                                    <div className='w-full max-w-xs grid grid-cols-2 gap-x-4'>
                                        <p className="text-lg font-bold">Total</p>
                                        <p className="text-lg font-bold text-right">{formatCurrency(finalTotals.grandTotal)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                {canCancelOrder && (
                                    <Button type="button" variant="destructive" onClick={() => setIsCancelAlertOpen(true)} disabled={isCancelling}>
                                        {isCancelling ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <AlertTriangle className="mr-2 h-4 w-4" />}
                                        Cancel This Order
                                    </Button>
                                )}
                                <Button type="button" variant="outline" onClick={onClose} disabled={form.formState.isSubmitting}>
                                    Close
                                </Button>
                                {canEdit && (
                                    <Button type="submit" disabled={form.formState.isSubmitting || finalTotals.grandTotal <= 0} className="bg-black text-white hover:bg-gray-800">
                                        {form.formState.isSubmitting ? "Updating..." : "Update Order"}
                                    </Button>
                                )}
                            </div>
                        </form>
                    </Form>
                )}
            </div>

            <AlertDialog open={isCancelAlertOpen} onOpenChange={setIsCancelAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently cancel the purchase order
                            and reverse any associated financial entries.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Close</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCancelOrder} className='bg-destructive text-destructive-foreground hover:bg-destructive/90'>
                            Yes, Cancel Order
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

export default POUpdateForm;