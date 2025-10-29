// app/v1/invoice/create/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Search, ShoppingCart, User, Package, Receipt, X, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils/utils";
import { Product } from "@/app/(protected)/v2/product-catalogs/ProductTypes/ProductType";
import { Customer } from "@/app/(protected)/v1/customers/types/CustomerTypes";
import { createInvoice } from '../actions/invoiceactions';
import { Invoice, CreateInvoiceWithItemsPayload } from '../types/invoiceType';
import InvoicePaymentForm from '../InvoicePaymentForm';
import { useAuth } from '@/context/AuthContext';
import { getCustomers } from '@/app/(protected)/v1/customers/actions/customers';
import { getProducts } from '@/app/(protected)/v2/product-catalogs/actions/products';
import Link from 'next/link';

// ✅ FIXED: Updated schema to use number only (no string union)
const formSchema = z.object({
    customer_id: z.number().min(1, "Customer is required."),
    details: z.array(z.object({
        product: z.number().min(1, "Product is required."),
        quantity: z.number().int().positive("Quantity must be positive."),
        discount: z.number().min(0).max(100).default(0),
        tax: z.number().min(0).max(100).default(0),
        vat: z.number().min(0).max(100).default(0),
    })).min(1, "You must add at least one product."),
    note: z.string(),
});

type FormData = z.infer<typeof formSchema>;

type NewlyCreatedInvoice = {
    id: number;
    invoice_number: string;
}

const InvoiceCreatePage: React.FC = () => {
    const { user } = useAuth();
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [newlyCreatedInvoice, setNewlyCreatedInvoice] = useState<NewlyCreatedInvoice | null>(null);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [addQuantity, setAddQuantity] = useState(1);
    const [addDiscount, setAddDiscount] = useState(0);
    const [addTax, setAddTax] = useState(0);
    const [addVat, setAddVat] = useState(0);
    const [customerSearch, setCustomerSearch] = useState('');
    const [productSearch, setProductSearch] = useState('');
    const [customerResults, setCustomerResults] = useState<Customer[]>([]);
    const [productResults, setProductResults] = useState<Product[]>([]);
    const [isCustomerLoading, setIsCustomerLoading] = useState(false);
    const [isProductLoading, setIsProductLoading] = useState(false);
    const [allProducts, setAllProducts] = useState<Product[]>([]);

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange',
        defaultValues: {
            customer_id: 0,
            details: [],
            note: "",
        }
    });
    
    const { fields, append, remove } = useFieldArray({ 
        control: form.control, 
        name: "details" 
    });

    useEffect(() => {
        const fetchCustomers = async () => {
            if (customerSearch.trim().length < 2) {
                setCustomerResults([]);
                return;
            }
            setIsCustomerLoading(true);
            try {
                const response = await getCustomers({ search: customerSearch, page_size: 10 });
                setCustomerResults(response.results);
            } catch (error) {
                console.error("Failed to search customers:", error);
                toast.error("Could not fetch customers.");
            } finally {
                setIsCustomerLoading(false);
            }
        };

        const debounceTimer = setTimeout(() => {
            fetchCustomers();
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [customerSearch]);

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
                setAllProducts(prev => {
                    const existingIds = new Set(prev.map(p => p.id));
                    const newProducts = response.results.filter(p => !existingIds.has(p.id));
                    return [...prev, ...newProducts];
                });
            } catch (error) {
                console.error("Failed to search products:", error);
                toast.error("Could not fetch products.");
            } finally {
                setIsProductLoading(false);
            }
        };

        const debounceTimer = setTimeout(() => {
            fetchProducts();
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [productSearch]);

    useEffect(() => {
        if (selectedProduct) {
            setAddQuantity(1); 
            setAddDiscount(0); 
            setAddTax(0); 
            setAddVat(0);
        }
    }, [selectedProduct]);

    const watchedDetails = form.watch("details");

    const getProductPrice = (productId: number): number => {
        const product = allProducts.find(p => p.id === productId);
        return parseFloat(product?.current_selling_price) || 0;
    };

    const finalTotals = watchedDetails.reduce((acc, detail) => {
        if (!detail || !detail.product) return acc;
        const price = getProductPrice(detail.product);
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

    const resetForm = () => {
        form.reset({ 
            customer_id: 0,
            details: [], 
            note: "" 
        });
        setCustomerSearch('');
        setCustomerResults([]);
        setSelectedCustomer(null);
        setProductSearch('');
        setProductResults([]);
        setSelectedProduct(null);
    };

    const handleCustomerSelect = (customer: Customer) => {
        setSelectedCustomer(customer);
        form.setValue('customer_id', customer.id, { shouldValidate: true });
        setCustomerSearch('');
        setCustomerResults([]);
    };
    
    const handleProductSelect = (product: Product) => {
        setSelectedProduct(product);
        if (!allProducts.find(p => p.id === product.id)) {
            setAllProducts(prev => [...prev, product]);
        }
        setProductSearch('');
        setProductResults([]);
    }

    // ✅ FIXED: Add product function with proper number handling
    const addProductToInvoice = () => {
        if (!selectedProduct) return;
        
        const currentDetails = form.getValues('details');
        const existingItemIndex = currentDetails.findIndex(item =>
            item.product === selectedProduct.id &&
            item.discount === addDiscount &&
            item.tax === addTax &&
            item.vat === addVat
        );

        if (existingItemIndex !== -1) {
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
    };

    // ✅ FIXED: Properly handle form submission with number values
    const onSubmit: SubmitHandler<FormData> = async (data) => {
        if (!user?.branch?.id) {
            toast.error("Action Prohibited", { description: "Your account is not assigned to a branch." });
            return;
        }

        const toastId = toast.loading("Creating invoice...");
        try {
            const itemsPayload = data.details.map(detail => {
                const unitPrice = getProductPrice(detail.product);
                const quantity = detail.quantity;

                const lineSubtotal = unitPrice * quantity;
                const discountPercent = Number(detail.discount || 0);
                const taxPercent = Number(detail.tax || 0);
                const vatPercent = Number(detail.vat || 0);
                
                const totalDiscountAmount = lineSubtotal * (discountPercent / 100);
                const priceAfterDiscount = lineSubtotal - totalDiscountAmount;
                const totalTaxAmount = priceAfterDiscount * (taxPercent / 100);
                const totalVatAmount = priceAfterDiscount * (vatPercent / 100);
                
                // ✅ EXTRA SAFETY: Ensure valid decimal strings
                const safeDecimal = (value: number): string => {
                    const num = Number(value.toFixed(2));
                    return isNaN(num) ? "0.00" : num.toFixed(2);
                };

                return {
                    product_id: detail.product,
                    quantity: quantity,
                    discount: safeDecimal(totalDiscountAmount),
                    tax: safeDecimal(totalTaxAmount),
                    vat: safeDecimal(totalVatAmount),
                };
            });

            const finalInvoicePayload: CreateInvoiceWithItemsPayload = {
                customer_id: data.customer_id,
                branch_id: user.branch.id,
                notes: data.note,
                items: itemsPayload,
            };

            console.log("Sending payload:", JSON.stringify(finalInvoicePayload, null, 2));
            const newInvoice: Invoice = await createInvoice(finalInvoicePayload);
            
            toast.success(`Invoice #${newInvoice.invoice_number} created successfully!`, { id: toastId, duration: 2000 });
            setNewlyCreatedInvoice({ id: newInvoice.id, invoice_number: newInvoice.invoice_number });
            setIsPaymentModalOpen(true);

        } catch (error: any) {
            console.error("Invoice creation error:", error);
            toast.error("Failed to create invoice.", { 
                id: toastId, 
                description: error.message || "An unknown error occurred" 
            });
        }
    };

    const handlePaymentFlowComplete = () => {
        setIsPaymentModalOpen(false);
        setNewlyCreatedInvoice(null);
        resetForm();
    };

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/v1/invoice">
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <Receipt className="h-8 w-8 text-primary" />
                            Create New Invoice
                        </h1>
                        {user?.branch?.name && (
                            <p className="text-sm text-muted-foreground mt-1">
                                Creating invoice for branch: {user.branch.name}
                            </p>
                        )}
                    </div>
                </div>
                <Button 
                    variant="outline" 
                    onClick={resetForm}
                    disabled={form.formState.isSubmitting}
                >
                    Reset Form
                </Button>
            </div>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="border rounded-lg p-6 bg-background">
                                <div className="flex items-center gap-2 mb-4">
                                    <ShoppingCart className="h-5 w-5 text-primary" />
                                    <h3 className="text-lg font-semibold">Invoice Items</h3>
                                </div>
                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-muted">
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
                                                const product = allProducts.find(p => p.id === watchedDetails[index]?.product);
                                                if (!product) return null;
                                                const price = getProductPrice(watchedDetails[index].product);
                                                const quantity = Number(watchedDetails[index].quantity || 1);
                                                const discountPercent = Number(watchedDetails[index].discount || 0);
                                                const taxPercent = Number(watchedDetails[index].tax || 0);
                                                const vatPercent = Number(watchedDetails[index].vat || 0);
                                                const lineSubtotal = price * quantity;
                                                const lineDiscountAmount = lineSubtotal * (discountPercent / 100);
                                                const priceAfterDiscount = lineSubtotal - lineDiscountAmount;
                                                const lineTaxAmount = priceAfterDiscount * (taxPercent / 100);
                                                const lineVatAmount = priceAfterDiscount * (vatPercent / 100);
                                                const total = priceAfterDiscount + lineTaxAmount + lineVatAmount;

                                                return (
                                                    <TableRow key={item.id}>
                                                        <TableCell>
                                                            <div>
                                                                <p className="font-medium">{product.product_name}</p>
                                                                <p className="text-sm text-muted-foreground">SKU: {product.product_sku}</p>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>{formatCurrency(price)}</TableCell>
                                                        <TableCell>
                                                            <FormField 
                                                                control={form.control}
                                                                name={`details.${index}.quantity`}
                                                                render={({ field }) => (
                                                                    <Input 
                                                                        type="number" 
                                                                        {...field} 
                                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                                        className="w-20" 
                                                                        min="1"
                                                                    />
                                                                )}
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <FormField 
                                                                control={form.control}
                                                                name={`details.${index}.discount`}
                                                                render={({ field }) => (
                                                                    <Input 
                                                                        type="number" 
                                                                        {...field} 
                                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                                        className="w-20" 
                                                                        min="0"
                                                                        max="100"
                                                                        step="0.01"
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
                                                                        className="w-20" 
                                                                        min="0"
                                                                        max="100"
                                                                        step="0.01"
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
                                                                        className="w-20" 
                                                                        min="0"
                                                                        max="100"
                                                                        step="0.01"
                                                                    />
                                                                )}
                                                            />
                                                        </TableCell>
                                                        <TableCell className="text-right font-medium">
                                                            {formatCurrency(total)}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Button 
                                                                type="button" 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                onClick={() => remove(index)}
                                                            >
                                                                <X className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            }) : (
                                                <TableRow>
                                                    <TableCell colSpan={8} className="text-center h-32 text-muted-foreground">
                                                        No products added yet. Search and add products to create an invoice.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="border rounded-lg p-6 bg-background">
                                <div className="flex items-center gap-2 mb-4">
                                    <User className="h-5 w-5 text-primary" />
                                    <h3 className="text-lg font-semibold">Customer Information</h3>
                                </div>
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="customer_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Customer *</FormLabel>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <FormControl>
                                                        <Input 
                                                            placeholder="Search by name or phone..." 
                                                            value={customerSearch} 
                                                            onChange={(e) => setCustomerSearch(e.target.value)} 
                                                            autoComplete="off" 
                                                            className="pl-10" 
                                                        />
                                                    </FormControl>
                                                    {customerSearch && (
                                                        <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                                                            {isCustomerLoading ? (
                                                                <div className="p-4 flex items-center justify-center text-muted-foreground">
                                                                    <Loader2 className="h-4 w-4 animate-spin mr-2" /> 
                                                                    Searching...
                                                                </div>
                                                            ) : customerResults.length > 0 ? (
                                                                customerResults.map((c) => (
                                                                    <div 
                                                                        key={c.id} 
                                                                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0" 
                                                                        onClick={() => handleCustomerSelect(c)}
                                                                    >
                                                                        <p className="font-medium">{c.customer_name}</p>
                                                                        <p className="text-sm text-muted-foreground">{c.phone_number1}</p>
                                                                        {/* ✅ FIXED: Handle null/undefined safely */}
                                                                        {c.address && (
                                                                            <p className="text-sm text-muted-foreground">{c.address}</p>
                                                                        )}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <p className="p-4 text-muted-foreground text-center">No customers found.</p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    
                                    {selectedCustomer && (
                                        <div className="p-4 rounded-lg bg-muted/50">
                                            <p className="font-medium">{selectedCustomer.customer_name}</p>
                                            <p className="text-sm text-primary">{selectedCustomer.phone_number1}</p>
                                            {/* ✅ FIXED: Handle null/undefined safely */}
                                            {selectedCustomer.address && (
                                                <p className="text-sm text-muted-foreground">{selectedCustomer.address}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="border rounded-lg p-6 bg-background">
                                <div className="flex items-center gap-2 mb-4">
                                    <Package className="h-5 w-5 text-primary" />
                                    <h3 className="text-lg font-semibold">Add Products</h3>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Product Search</Label>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                placeholder="Search by name or SKU..." 
                                                value={productSearch} 
                                                onChange={(e) => setProductSearch(e.target.value)} 
                                                autoComplete="off" 
                                                className="pl-10" 
                                            />
                                            {productSearch && (
                                                <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                                                    {isProductLoading ? (
                                                        <div className="p-4 flex items-center justify-center text-muted-foreground">
                                                            <Loader2 className="h-4 w-4 animate-spin mr-2" /> 
                                                            Searching...
                                                        </div>
                                                    ) : productResults.length > 0 ? (
                                                        productResults.map((p) => (
                                                            <div 
                                                                key={p.id} 
                                                                className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0" 
                                                                onClick={() => handleProductSelect(p)}
                                                            >
                                                                <p className="font-medium">{p.product_name}</p>
                                                                <div className="flex justify-between items-center">
                                                                    <p className="text-sm text-muted-foreground">SKU: {p.product_sku}</p>
                                                                    <p className="font-medium">{formatCurrency(parseFloat(p.current_selling_price || '0'))}</p>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <p className="p-4 text-muted-foreground text-center">No products found.</p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {selectedProduct && (
                                        <div className="p-4 rounded-lg bg-muted/50 space-y-4">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <p className="font-medium">{selectedProduct.product_name}</p>
                                                    <p className="text-sm text-muted-foreground">SKU: {selectedProduct.product_sku}</p>
                                                </div>
                                                <p className="font-medium text-lg">{formatCurrency(parseFloat(selectedProduct.current_selling_price || '0'))}</p>
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <Label htmlFor="addQty" className="text-sm">Qty</Label>
                                                    <Input 
                                                        id="addQty" 
                                                        type="number" 
                                                        value={addQuantity} 
                                                        onChange={e => setAddQuantity(Number(e.target.value) || 1)} 
                                                        min="1" 
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="addDiscount" className="text-sm">Discount (%)</Label>
                                                    <Input 
                                                        id="addDiscount" 
                                                        type="number" 
                                                        value={addDiscount} 
                                                        onChange={e => setAddDiscount(Number(e.target.value) || 0)} 
                                                        min="0" 
                                                        max="100" 
                                                        placeholder="0" 
                                                        step="0.01"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="addTax" className="text-sm">Tax (%)</Label>
                                                    <Input 
                                                        id="addTax" 
                                                        type="number" 
                                                        value={addTax} 
                                                        onChange={e => setAddTax(Number(e.target.value) || 0)} 
                                                        min="0" 
                                                        max="100" 
                                                        placeholder="0"
                                                        step="0.01"
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="addVat" className="text-sm">VAT (%)</Label>
                                                    <Input 
                                                        id="addVat" 
                                                        type="number" 
                                                        value={addVat} 
                                                        onChange={e => setAddVat(Number(e.target.value) || 0)} 
                                                        min="0" 
                                                        max="100" 
                                                        placeholder="0"
                                                        step="0.01"
                                                    />
                                                </div>
                                            </div>
                                            <Button 
                                                type="button" 
                                                onClick={addProductToInvoice} 
                                                className="w-full" 
                                                disabled={!selectedProduct || addQuantity < 1}
                                            >
                                                <ShoppingCart className="mr-2 h-4 w-4" />
                                                Add to Invoice
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Invoice Note</h3>
                                <FormField 
                                    control={form.control}
                                    name="note"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Textarea 
                                                    placeholder="Add any specific notes or instructions for this invoice." 
                                                    className="resize-none" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="border rounded-lg p-6 bg-background">
                                <h3 className="text-lg font-semibold mb-4">Invoice Summary</h3>
                                <p className="text-sm text-muted-foreground mb-4">
                                    {fields.length} {fields.length === 1 ? 'item' : 'items'} in this invoice
                                </p>
                                <div className="space-y-1">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal:</span>
                                        <span className="font-medium">{formatCurrency(finalTotals.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Total Discount:</span>
                                        <span className="font-medium text-destructive">{formatCurrency(finalTotals.discount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Total Tax:</span>
                                        <span className="font-medium">{formatCurrency(finalTotals.tax)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Total VAT:</span>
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
                    <div className="flex gap-4 justify-end">
                        <Link href="/v1/invoice">
                            <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>
                                Cancel
                            </Button>
                        </Link>
                        <Button 
                            type="submit" 
                            disabled={!form.formState.isValid || form.formState.isSubmitting}
                            className="min-w-[200px]"
                        >
                            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create & Proceed to Payment
                        </Button>
                    </div>
                </form>
            </Form>
            {newlyCreatedInvoice && (
                <InvoicePaymentForm 
                    key={`payment-modal-${newlyCreatedInvoice.id}`}
                    isOpen={isPaymentModalOpen} 
                    onClose={handlePaymentFlowComplete} 
                    onPaymentSuccess={handlePaymentFlowComplete} 
                    invoiceId={newlyCreatedInvoice.id}
                />
            )}
        </div>
    );
};

export default InvoiceCreatePage;