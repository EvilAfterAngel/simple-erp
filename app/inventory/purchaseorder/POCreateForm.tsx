"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PlusCircle, X, Trash2 } from "lucide-react"; // FIX: Import Trash2
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Supplier } from '../supplier/types/SupplierTypes';
import { Warehouse } from '../warehouse/types/WarehouseTypes';
import { Product } from '../products/ProductTypes/ProductType';
import { CreatePurchaseOrderPayload } from './types/POtype';
import { formatCurrency } from "@/lib/utils/utils";

const formSchema = z.object({
    supplier_id: z.coerce.number().min(1, "Supplier is required."),
    warehouse_id: z.coerce.number().min(1, "Warehouse is required."),
    estimated_delivery_date: z.string().nullable().optional(),
    details: z.array(z.object({
        product: z.coerce.number().min(1, "Product is required."),
        quantity: z.coerce.number().int().positive("Quantity must be positive.").default(1),
        discount: z.coerce.number().min(0, "Discount must be non-negative.").optional().default(0),
        tax: z.coerce.number().min(0, "Tax must be non-negative.").optional().default(0),
        vat: z.coerce.number().min(0, "VAT must be non-negative.").optional().default(0),
    })).min(1, "You must add at least one product."),
});

type FormData = z.infer<typeof formSchema>;

type ItemEntry = {
    quantity: string;
    discount: string;
    tax: string;
    vat: string;
};

interface POCreateFormProps {
    suppliers: Supplier[];
    warehouses: Warehouse[];
    products: Product[];
    createPurchaseOrderAction: (payload: CreatePurchaseOrderPayload) => Promise<any>;
}

const POCreateForm: React.FC<POCreateFormProps> = ({
    suppliers,
    warehouses,
    products,
    createPurchaseOrderAction
}) => {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [supplierPhone, setSupplierPhone] = useState<string>("");
    const [supplierAddress, setSupplierAddress] = useState<string>("");
    const [warehousePhone, setWarehousePhone] = useState<string>("N/A");
    const [warehouseAddress, setWarehouseAddress] = useState<string>("");
    const [productSearchQuery, setProductSearchQuery] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const searchRef = useRef<HTMLDivElement>(null);

    const [itemEntry, setItemEntry] = useState<ItemEntry>({
        quantity: '1',
        discount: '0',
        tax: '0',
        vat: '0',
    });

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            supplier_id: undefined,
            warehouse_id: undefined,
            estimated_delivery_date: "",
            details: [],
        }
    });

    const { fields, append, remove, update } = useFieldArray({
        control: form.control,
        name: "details",
        keyName: "fieldId" // Good practice to name the key
    });

    const watchedDetails = form.watch("details");

    const getProductPrice = (productId: number | undefined): number => {
        if (!productId) return 0;
        const product = products.find(p => p.id === productId);
        return parseFloat(product?.current_buying_price || '0');
    };

    const getProductById = (productId: number): Product | undefined => {
        return products.find(p => p.id === productId);
    };

    const handleReset = () => {
        form.reset();
        setSupplierPhone("");
        setSupplierAddress("");
        setWarehouseAddress("");
        setWarehousePhone("N/A");
        setProductSearchQuery('');
        setSelectedProduct(null);
        setItemEntry({ quantity: '1', discount: '0', tax: '0', vat: '0' });
    };

    const handleDialogChange = (open: boolean) => {
        if (!open) {
            handleReset();
        }
        setIsDialogOpen(open);
    };

    const finalTotals = useMemo(() => {
        let subtotal = 0;
        let totalDiscountValue = 0;
        let totalTaxValue = 0;
        let totalVatValue = 0;

        watchedDetails.forEach(detail => {
            const price = getProductPrice(detail.product);
            const lineSubtotal = price * detail.quantity;
            const discountAmount = lineSubtotal * ((detail.discount || 0) / 100);
            const taxableAmount = lineSubtotal - discountAmount;
            const taxAmount = taxableAmount * ((detail.tax || 0) / 100);
            const vatAmount = taxableAmount * ((detail.vat || 0) / 100);

            subtotal += lineSubtotal;
            totalDiscountValue += discountAmount;
            totalTaxValue += taxAmount;
            totalVatValue += vatAmount;
        });

        const grandTotal = subtotal - totalDiscountValue + totalTaxValue + totalVatValue;

        return {
            subtotal,
            grandTotal,
            totalDiscountValue,
            totalTaxValue,
            totalVatValue
        };
    }, [watchedDetails, products]);

    const filteredProducts = useMemo(() =>
        products.filter(product =>
            `${product.product_sku} ${product.product_name}`.toLowerCase().includes(productSearchQuery.toLowerCase())
        ), [products, productSearchQuery]);

    const onSubmit: SubmitHandler<FormData> = async (data) => {
        const payload: CreatePurchaseOrderPayload = {
            supplier_id: data.supplier_id,
            warehouse_id: data.warehouse_id,
            estimated_delivery_date: data.estimated_delivery_date || null,
            // FIX: Send the percentage values, not the calculated monetary values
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
            await createPurchaseOrderAction(payload);
            toast.success("Purchase order created successfully!", { id: toastId });
            handleDialogChange(false);
        } catch (error: any) {
            toast.error("Failed to create order.", {
                id: toastId,
                description: error.message || "Please try again"
            });
        }
    };

    const handleSupplierChange = (value: string, fieldOnChange: (v: number) => void) => {
        const newSupplierId = Number(value);
        fieldOnChange(newSupplierId);
        const selected = suppliers.find(s => s.id === newSupplierId);
        setSupplierPhone(selected?.supplier_telephone_number || "N/A");
        setSupplierAddress(selected?.supplier_address || "N/A");
    };

    const handleWarehouseChange = (value: string, fieldOnChange: (v: number) => void) => {
        const newWarehouseId = Number(value);
        fieldOnChange(newWarehouseId);
        const selected = warehouses.find(w => w.id === newWarehouseId);
        setWarehousePhone(selected?.warehouse_telephone_number || "N/A");
        setWarehouseAddress(selected?.warehouse_address || "N/A");
    };

    const addProductToOrder = () => {
        if (!selectedProduct) return;
        const selectedQuantity = parseInt(itemEntry.quantity, 10) || 1;
        const selectedDiscount = parseFloat(itemEntry.discount) || 0;
        const selectedTax = parseFloat(itemEntry.tax) || 0;
        const selectedVat = parseFloat(itemEntry.vat) || 0;

        const existingDetailIndex = watchedDetails.findIndex(d => d.product === selectedProduct.id);

        if (existingDetailIndex !== -1) {
            const existingDetail = watchedDetails[existingDetailIndex];
            update(existingDetailIndex, {
                ...existingDetail,
                quantity: Number(existingDetail.quantity) + selectedQuantity,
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
        setItemEntry({ quantity: '1', discount: '0', tax: '0', vat: '0' });
    };

    const removeItem = (index: number) => {
        remove(index);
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

    return (
        <>
            <Button onClick={() => setIsDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                New Purchase Order
            </Button>

            {isDialogOpen && (
                <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
                    <div className="container mx-auto px-4 py-8">
                        {/* Form content remains the same, except for the TableRow key and remove icon */}
                        <div className="flex justify-between items-center mb-6">
                            <h1 className="text-3xl font-bold">Create New Purchase Order</h1>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDialogChange(false)}
                                className="rounded-full"
                            >
                                <X className="h-6 w-6" />
                            </Button>
                        </div>

                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                {/* ... form header, supplier, warehouse sections ... */}
                                {/* ... All sections are correct and can stay as they are ... */}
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
                                                    />
                                                </FormControl>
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
                                                        onValueChange={(value) => handleSupplierChange(value, field.onChange)}
                                                        value={String(field.value || "")}
                                                    >
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select a supplier" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {suppliers.map(s => (
                                                                <SelectItem key={s.id} value={String(s.id)}>
                                                                    {s.supplier_name}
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
                                                        onValueChange={(value) => handleWarehouseChange(value, field.onChange)}
                                                        value={String(field.value || "")}
                                                    >
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select a warehouse" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {warehouses.map(w => (
                                                                <SelectItem key={w.id} value={String(w.id)}>
                                                                    {w.warehouse_name}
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
                                                value={itemEntry.quantity}
                                                onChange={(e) => setItemEntry({ ...itemEntry, quantity: e.target.value })}
                                                min="1"
                                            />
                                            <Input
                                                type="number"
                                                placeholder="Discount %"
                                                value={itemEntry.discount}
                                                onChange={(e) => setItemEntry({ ...itemEntry, discount: e.target.value })}
                                                min="0"
                                                max="100"
                                            />
                                            <Input
                                                type="number"
                                                placeholder="Tax %"
                                                value={itemEntry.tax}
                                                onChange={(e) => setItemEntry({ ...itemEntry, tax: e.target.value })}
                                                min="0"
                                                max="100"
                                            />
                                            <Input
                                                type="number"
                                                placeholder="VAT %"
                                                value={itemEntry.vat}
                                                onChange={(e) => setItemEntry({ ...itemEntry, vat: e.target.value })}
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
                                <Table>
                                    {/* ... Table Header ... */}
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
                                                <TableHead>Action</TableHead>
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
                                                // FIX: Use item.fieldId as the key
                                                <TableRow key={item.fieldId}>
                                                    {/* ... TableCells ... */}
                                                    <TableCell className='font-medium'>{product?.product_name}</TableCell>
                                                    <TableCell><FormField control={form.control} name={`details.${index}.quantity`} render={({ field }) => (<Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} min="1" className="w-16 h-8" />)} /></TableCell>
                                                    <TableCell>{formatCurrency(price)}</TableCell>
                                                    <TableCell><FormField control={form.control} name={`details.${index}.discount`} render={({ field }) => (<Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} min="0" max="100" className="w-16 h-8" />)} /></TableCell>
                                                    <TableCell><FormField control={form.control} name={`details.${index}.tax`} render={({ field }) => (<Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} min="0" className="w-16 h-8" />)} /></TableCell>
                                                    <TableCell><FormField control={form.control} name={`details.${index}.vat`} render={({ field }) => (<Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} min="0" className="w-16 h-8" />)} /></TableCell>
                                                    <TableCell>{formatCurrency(subtotal)}</TableCell>
                                                    <TableCell>{formatCurrency(netTotal)}</TableCell>
                                                    <TableCell>
                                                        {/* FIX: Use Trash2 icon for consistency */}
                                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)}>
                                                            <Trash2 className="h-4 w-4 text-red-500" />
                                                        </Button>
                                                    </TableCell>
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
                                 <div className='space-y-4'>
                                    <div className='flex justify-end'>
                                        <div className='w-full max-w-sm grid grid-cols-2 gap-x-4 gap-y-2'>
                                            <p className="text-muted-foreground">Subtotal</p>
                                            <p className="text-right font-medium">{formatCurrency(finalTotals.subtotal)}</p>

                                            <p className="text-muted-foreground">Discount</p>
                                            <p className="text-right font-medium text-red-500">- {formatCurrency(finalTotals.totalDiscountValue)}</p>

                                            <p className="text-muted-foreground">Tax</p>
                                            <p className="text-right font-medium">+ {formatCurrency(finalTotals.totalTaxValue)}</p>

                                            <p className="text-muted-foreground">VAT</p>
                                            <p className="text-right font-medium">+ {formatCurrency(finalTotals.totalVatValue)}</p>
                                        </div>
                                    </div>
                                    <div className="border-t-2 border-slate-200" />
                                    <div className='flex justify-end'>
                                        <div className='w-full max-w-sm grid grid-cols-2 gap-x-4'>
                                            <p className="text-lg font-bold">Total</p>
                                            <p className="text-lg font-bold text-right">{formatCurrency(finalTotals.grandTotal)}</p>
                                        </div>
                                    </div>
                                </div>
                                 <div className="flex justify-end gap-3 pt-4">
                                    <Button type="button" variant="outline" onClick={() => handleDialogChange(false)} disabled={form.formState.isSubmitting}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={form.formState.isSubmitting || fields.length === 0} className="bg-black text-white hover:bg-gray-800">
                                        {form.formState.isSubmitting ? "Creating..." : "Create Order"}
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    </div>
                </div>
            )}
        </>
    );
};

export default POCreateForm;