"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PlusCircle, Loader2, Search, Package, Truck, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils/utils";

// --- Import your specific types and actions ---
import { Supplier } from '../supplier/types/SupplierTypes';
import { Warehouse } from '../warehouse/types/WarehouseTypes';
import { Product } from '../product-catalogs/ProductTypes/ProductType';
import { CreatePurchaseOrderPayload } from './types/POtype';
// import { createPurchaseOrderAction } from './actions/purchaseOrderActions'; // Assuming this path for your action

// --- Zod Schema for Purchase Order ---
const formSchema = z.object({
    supplier_id: z.coerce.number().min(1, "Supplier is required."),
    warehouse_id: z.coerce.number().min(1, "Warehouse is required."),
    estimated_delivery_date: z.string().nullable().optional(),
    details: z.array(z.object({
        product: z.number().min(1, "Product is required."),
        quantity: z.coerce.number().int().positive("Quantity must be positive.").default(1),
        discount: z.coerce.number().min(0).max(100, "Discount cannot exceed 100%.").optional().default(0),
        tax: z.coerce.number().min(0).max(100, "Tax cannot exceed 100%.").optional().default(0),
        vat: z.coerce.number().min(0).max(100, "VAT cannot exceed 100%.").optional().default(0),
    })).min(1, "You must add at least one product."),
    note: z.string().optional().default(""),
});
type FormData = z.infer<typeof formSchema>;

// --- Component Props ---
interface POCreateFormProps {
    suppliers: Supplier[];
    warehouses: Warehouse[];
    products: Product[];
    createPurchaseOrderAction: (payload: CreatePurchaseOrderPayload) => Promise<any>;
    onPurchaseOrderCreated?: () => void;
}

// --- Purchase Order Create Form Component ---
const POCreateForm: React.FC<POCreateFormProps> = ({
    suppliers,
    warehouses,
    products,
    createPurchaseOrderAction,
    onPurchaseOrderCreated
}) => {
    const [isFormOpen, setIsFormOpen] = useState(false);

    // Supplier State
    const [supplierSearch, setSupplierSearch] = useState('');
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

    // Warehouse State
    const [warehouseSearch, setWarehouseSearch] = useState('');
    const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);

    // Product Adding State
    const [productSearch, setProductSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [addQuantity, setAddQuantity] = useState(1);
    const [addDiscount, setAddDiscount] = useState(0);
    const [addTax, setAddTax] = useState(0);
    const [addVat, setAddVat] = useState(0);

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange',
        defaultValues: {
            supplier_id: undefined,
            warehouse_id: undefined,
            estimated_delivery_date: "",
            details: [],
            note: "",
        }
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "details",
    });
    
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
        const product = products.find(p => p.id === productId);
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

    const filteredSuppliers = useMemo(() =>
        supplierSearch ? suppliers.filter(s => `${s.supplier_name} ${s.supplier_telephone_number}`.toLowerCase().includes(supplierSearch.toLowerCase())) : [],
        [suppliers, supplierSearch]
    );

    const filteredWarehouses = useMemo(() =>
        warehouseSearch ? warehouses.filter(w => `${w.warehouse_name} ${w.warehouse_telephone_number}`.toLowerCase().includes(warehouseSearch.toLowerCase())) : [],
        [warehouses, warehouseSearch]
    );

    const filteredProducts = useMemo(() =>
        productSearch ? products.filter(p => `${p.product_sku} ${p.product_name}`.toLowerCase().includes(productSearch.toLowerCase())) : [],
        [products, productSearch]
    );

    const resetForm = () => {
        form.reset();
        setSupplierSearch('');
        setSelectedSupplier(null);
        setWarehouseSearch('');
        setSelectedWarehouse(null);
        setProductSearch('');
        setSelectedProduct(null);
    };

    const handleFormOpenChange = (open: boolean) => {
        if (!open) resetForm();
        setIsFormOpen(open);
    };

    const handleSupplierSelect = (supplier: Supplier) => {
        setSelectedSupplier(supplier);
        form.setValue('supplier_id', supplier.id, { shouldValidate: true });
        setSupplierSearch('');
    };

    const handleWarehouseSelect = (warehouse: Warehouse) => {
        setSelectedWarehouse(warehouse);
        form.setValue('warehouse_id', warehouse.id, { shouldValidate: true });
        setWarehouseSearch('');
    };

    const addProductToOrder = () => {
        if (!selectedProduct) return;

        const currentDetails = form.getValues('details');
        const existingItemIndex = currentDetails.findIndex(item =>
            item.product === selectedProduct.id &&
            item.discount === addDiscount &&
            item.tax === addTax &&
            item.vat === addVat
        );

        if (existingItemIndex !== -1) {
            // --- THE FIX IS HERE ---
            // Explicitly convert the current quantity to a number to prevent string concatenation.
            const currentQuantity = Number(currentDetails[existingItemIndex].quantity);
            form.setValue(`details.${existingItemIndex}.quantity`, currentQuantity + addQuantity, { shouldValidate: true });
        } else {
            append({
                product: selectedProduct.id,
                quantity: addQuantity,
                discount: addDiscount,
                tax: addTax,
                vat: addVat,
            });
        }
        setSelectedProduct(null);
        setProductSearch('');
    };

    const onSubmit: SubmitHandler<FormData> = async (data) => {
        const payload = {
            ...data,
            details: data.details.map(d => {
                const unitPrice = getProductBuyingPrice(d.product);
                const discountAmount = unitPrice * (d.discount! / 100);
                const priceAfterDiscount = unitPrice - discountAmount;
                const taxAmount = priceAfterDiscount * (d.tax! / 100);
                const vatAmount = priceAfterDiscount * (d.vat! / 100);

                return {
                    product_id: d.product,
                    quantity: d.quantity,
                    discount: discountAmount,
                    tax: taxAmount,
                    vat: vatAmount,
                };
            })
        };

        const toastId = toast.loading("Creating purchase order...");
        try {
            await createPurchaseOrderAction(payload as any);
            toast.success("Purchase Order created successfully!", { id: toastId, duration: 2000 });
            handleFormOpenChange(false);
            onPurchaseOrderCreated?.();
        } catch (error: any) {
            toast.error("Failed to create purchase order.", { id: toastId, description: error.message });
        }
    };

    return (
        <>
            <Dialog open={isFormOpen} onOpenChange={handleFormOpenChange}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Purchase Order
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-7xl h-[95vh] flex flex-col p-0">
                    <DialogHeader className="p-6 pb-4 border-b">
                        <DialogTitle className="text-2xl flex items-center gap-2">
                            <Package className="h-6 w-6 text-primary" />
                            Create New Purchase Order
                        </DialogTitle>
                    </DialogHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-grow flex flex-col gap-4 overflow-hidden p-6 pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* --- Supplier Section --- */}
                                <div className="border rounded-md p-4 bg-muted">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                        <Truck className="h-4 w-4 text-primary" />
                                        Supplier Information
                                    </div>
                                    <FormField
                                        control={form.control} name="supplier_id" render={() => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Supplier *</FormLabel>
                                            <div className="relative">
                                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                                <Input placeholder="Search by name or phone..." value={supplierSearch} onChange={(e) => setSupplierSearch(e.target.value)} autoComplete="off" className="pl-8 py-1.5 text-sm"/>
                                            </div>
                                            {supplierSearch && (
                                                <div className="absolute z-20 w-full bg-white border rounded-md shadow-md max-h-40 overflow-auto mt-1 text-sm">
                                                    {filteredSuppliers.length > 0 ? (
                                                        filteredSuppliers.map((s) => (
                                                            <div key={s.id} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => handleSupplierSelect(s)}>
                                                                <p className="font-medium">{s.supplier_name}</p>
                                                                <p className="text-xs text-gray-500">{s.supplier_telephone_number}</p>
                                                            </div>
                                                        ))
                                                    ) : <p className="p-2 text-gray-500 text-center">No suppliers found.</p>}
                                                </div>
                                            )}
                                            <FormMessage className="mt-1 text-xs" />
                                        </FormItem>
                                    )}/>
                                    {selectedSupplier && (
                                        <div className="mt-2 p-2 bg-gray-50 rounded-md text-sm">
                                            <p className="font-medium">{selectedSupplier.supplier_name}</p>
                                            <p className="text-xs text-gray-500">Phone: {selectedSupplier.supplier_telephone_number}</p>
                                            <p className="text-xs text-gray-500">Address: {selectedSupplier.supplier_address}</p>
                                        </div>
                                    )}
                                </div>
                                {/* --- Warehouse Section --- */}
                                <div className="border rounded-md p-4 bg-muted">
                                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                        <Package className="h-4 w-4 text-primary" />
                                        Warehouse Information
                                    </div>
                                     <FormField
                                        control={form.control} name="warehouse_id" render={() => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Warehouse *</FormLabel>
                                            <div className="relative">
                                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                                <Input placeholder="Search by name or phone..." value={warehouseSearch} onChange={(e) => setWarehouseSearch(e.target.value)} autoComplete="off" className="pl-8 py-1.5 text-sm"/>
                                            </div>
                                            {warehouseSearch && (
                                                <div className="absolute z-20 w-full bg-white border rounded-md shadow-md max-h-40 overflow-auto mt-1 text-sm">
                                                    {filteredWarehouses.length > 0 ? (
                                                        filteredWarehouses.map((w) => (
                                                            <div key={w.id} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => handleWarehouseSelect(w)}>
                                                                <p className="font-medium">{w.warehouse_name}</p>
                                                                <p className="text-xs text-gray-500">{w.warehouse_telephone_number}</p>
                                                            </div>
                                                        ))
                                                    ) : <p className="p-2 text-gray-500 text-center">No warehouses found.</p>}
                                                </div>
                                            )}
                                            <FormMessage className="mt-1 text-xs" />
                                        </FormItem>
                                    )}/>
                                    {selectedWarehouse && (
                                        <div className="mt-2 p-2 bg-gray-50 rounded-md text-sm">
                                            <p className="font-medium">{selectedWarehouse.warehouse_name}</p>
                                            <p className="text-xs text-gray-500">Phone: {selectedWarehouse.warehouse_telephone_number}</p>
                                            <p className="text-xs text-gray-500">Address: {selectedWarehouse.warehouse_address}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {/* --- Add Products Section --- */}
                            <div className="border rounded-md p-4 bg-muted">
                                <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                    <Package className="h-4 w-4 text-primary" />
                                    Add Products
                                </div>
                                <div className="space-y-2">
                                    <div className="relative">
                                        <FormLabel className="text-xs">Product Search</FormLabel>
                                        <div className="relative">
                                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                            <Input placeholder="Search by name or SKU..." value={productSearch} onChange={(e) => setProductSearch(e.target.value)} autoComplete="off" className="pl-8 py-1.5 text-sm"/>
                                        </div>
                                        {productSearch && (
                                            <div className="absolute z-20 w-full bg-white border rounded-md shadow-md max-h-40 overflow-auto mt-1 text-sm">
                                                {filteredProducts.length > 0 ? (
                                                    filteredProducts.map((p) => (
                                                        <div key={p.id} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => { setSelectedProduct(p); setProductSearch(''); }}>
                                                            <p className="font-medium">{p.product_name}</p>
                                                            <div className="flex justify-between items-center">
                                                                <p className="text-xs text-gray-500">SKU: {p.product_sku}</p>
                                                                <p className="font-medium text-xs">{formatCurrency(parseFloat(p.current_buying_price || '0'))}</p>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : <p className="p-2 text-gray-500 text-center">No products found.</p>}
                                            </div>
                                        )}
                                    </div>
                                    {selectedProduct && (
                                        <div className="p-2 bg-gray-50 rounded-md text-sm space-y-2">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <p className="font-medium">{selectedProduct.product_name}</p>
                                                    <p className="text-xs text-gray-500">SKU: {selectedProduct.product_sku}</p>
                                                </div>
                                                <p className="font-medium text-xs">{formatCurrency(parseFloat(selectedProduct.current_buying_price || '0'))}</p>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                                <div><Label htmlFor="addQty" className="text-xs">Qty</Label><Input id="addQty" type="number" value={addQuantity} onChange={e => setAddQuantity(Number(e.target.value) || 1)} className="h-8 text-xs" min="1" /></div>
                                                <div><Label htmlFor="addDiscount" className="text-xs">Discount (%)</Label><Input id="addDiscount" type="number" value={addDiscount} onChange={e => setAddDiscount(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0" /></div>
                                                <div><Label htmlFor="addTax" className="text-xs">Tax (%)</Label><Input id="addTax" type="number" value={addTax} onChange={e => setAddTax(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0"/></div>
                                                <div><Label htmlFor="addVat" className="text-xs">VAT (%)</Label><Input id="addVat" type="number" value={addVat} onChange={e => setAddVat(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0"/></div>
                                            </div>
                                            <Button type="button" onClick={addProductToOrder} className="w-full mt-2 text-xs py-1.5" disabled={!selectedProduct || addQuantity < 1}>
                                                <Package className="mr-2 h-4 w-4" />
                                                Add to Order
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex-grow border rounded-md overflow-hidden flex flex-col">
                                <div className="bg-muted px-4 py-2 border-b"><h3 className="font-medium flex items-center gap-2"><Package className="h-4 w-4" /> Order Items</h3></div>
                                <div className="flex-grow overflow-y-auto">
                                    <Table>
                                        <TableHeader className="bg-background sticky top-0">
                                            <TableRow>
                                                <TableHead className="w-[30%]">Product</TableHead>
                                                <TableHead>Price</TableHead>
                                                <TableHead>Qty</TableHead>
                                                <TableHead>Discount (%)</TableHead>
                                                <TableHead>Tax (%)</TableHead>
                                                <TableHead>VAT (%)</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                                <TableHead className="w-[50px]">Action</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {fields.length > 0 ? fields.map((item, index) => {
                                                const currentItem = watchedDetails[index];
                                                if (!currentItem) return null;
                                                const product = products.find(p => p.id === currentItem.product);
                                                if (!product) return null;

                                                const price = getProductBuyingPrice(currentItem.product);
                                                const quantity = Number(currentItem.quantity || 1);
                                                const discountPercent = Number(currentItem.discount || 0);
                                                const taxPercent = Number(currentItem.tax || 0);
                                                const vatPercent = Number(currentItem.vat || 0);
                                                
                                                const lineSubtotal = price * quantity;
                                                const lineDiscountAmount = lineSubtotal * (discountPercent / 100);
                                                const priceAfterDiscount = lineSubtotal - lineDiscountAmount;
                                                const lineTaxAmount = priceAfterDiscount * (taxPercent / 100);
                                                const lineVatAmount = priceAfterDiscount * (vatPercent / 100);
                                                const total = priceAfterDiscount + lineTaxAmount + lineVatAmount;

                                                return (
                                                    <TableRow key={item.id}>
                                                        <TableCell>
                                                            <p className="font-medium">{product.product_name}</p>
                                                            <p className="text-xs text-muted-foreground">SKU: {product.product_sku}</p>
                                                        </TableCell>
                                                        <TableCell>{formatCurrency(price)}</TableCell>
                                                        <TableCell>
                                                            <FormField control={form.control} name={`details.${index}.quantity`} render={({ field }) => (
                                                                <Input type="number" {...field} className="w-20 h-8" min="1"/>
                                                            )}/>
                                                        </TableCell>
                                                        <TableCell>{discountPercent}%</TableCell>
                                                        <TableCell>{taxPercent}%</TableCell>
                                                        <TableCell>{vatPercent}%</TableCell>
                                                        <TableCell className="text-right font-medium">{formatCurrency(total)}</TableCell>
                                                        <TableCell>
                                                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-8 w-8">
                                                                <Trash2 className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            }) : (
                                                <TableRow><TableCell colSpan={8} className="text-center h-24 text-muted-foreground">No products added yet.</TableCell></TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                            <div className="border rounded-md p-4 bg-muted">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <h3 className="font-medium text-lg">Order Summary</h3>
                                        <p className="text-sm text-muted-foreground">{fields.length} {fields.length === 1 ? 'item' : 'items'} in order</p>
                                    </div>
                                    <div className="w-full md:w-auto min-w-[250px]">
                                        <div className="space-y-1">
                                            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal:</span><span className="font-medium">{formatCurrency(finalTotals.subtotal)}</span></div>
                                            <div className="flex justify-between"><span className="text-muted-foreground">Total Discount:</span><span className="font-medium text-destructive">{formatCurrency(finalTotals.discount)}</span></div>
                                            <div className="flex justify-between"><span className="text-muted-foreground">Total Tax:</span><span className="font-medium">{formatCurrency(finalTotals.tax)}</span></div>
                                            <div className="flex justify-between"><span className="text-muted-foreground">Total VAT:</span><span className="font-medium">{formatCurrency(finalTotals.vat)}</span></div>
                                            <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>Grand Total:</span><span>{formatCurrency(finalTotals.grandTotal)}</span></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <DialogFooter className="flex gap-2 sm:gap-0">
                                <Button type="button" variant="outline" onClick={() => handleFormOpenChange(false)} disabled={form.formState.isSubmitting} className="w-full sm:w-auto">Cancel</Button>
                                <Button type="submit" disabled={!form.formState.isValid || form.formState.isSubmitting} className="w-full sm:w-auto">
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create Purchase Order
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default POCreateForm;