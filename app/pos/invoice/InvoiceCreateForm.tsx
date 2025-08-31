// app/pos/invoice/InvoiceCreateForm.tsx

import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PlusCircle, Loader2, Search, ShoppingCart, User, Package, Receipt, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils/utils";
import { Product } from "@/app/inventory/products/ProductTypes/ProductType";
import { Customer } from "@/app/pos/customers/types/customerTypes";
import { createInvoice, createInvoiceItem } from './actions/invoiceactions';
import { Invoice } from './types/invoiceType';
import InvoicePaymentForm from './InvoicePaymentForm';
import { useAuth } from '@/context/AuthContext';

const formSchema = z.object({
    customer_id: z.number().min(1, "Customer is required."),
    details: z.array(z.object({
        product: z.number().min(1, "Product is required."),
        quantity: z.coerce.number().int().positive("Quantity must be positive.").default(1),
        discount: z.coerce.number().min(0, "Discount cannot be negative.").max(100, "Discount cannot exceed 100%.").optional().default(0),
        tax: z.coerce.number().min(0, "Tax cannot be negative.").max(100, "Tax cannot exceed 100%.").optional().default(0),
        vat: z.coerce.number().min(0, "VAT cannot be negative.").max(100, "VAT cannot exceed 100%.").optional().default(0),
    })).min(1, "You must add at least one product."),
    note: z.string().optional().default(""),
});

// Using 'FormOutputData' is still the correct practice for clarity.
type FormOutputData = z.infer<typeof formSchema>;

type NewlyCreatedInvoice = {
    id: number;
    invoice_number: string;
}

interface InvoiceCreateFormProps {
    customers: Customer[];
    products: Product[];
    onInvoiceCreated: () => void;
}

const InvoiceCreateForm: React.FC<InvoiceCreateFormProps> = ({ customers, products, onInvoiceCreated }) => {
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [newlyCreatedInvoice, setNewlyCreatedInvoice] = useState<NewlyCreatedInvoice | null>(null);
    const [customerSearch, setCustomerSearch] = useState('');
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [productSearch, setProductSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [addQuantity, setAddQuantity] = useState(1);
    const [addDiscount, setAddDiscount] = useState(0);
    const [addTax, setAddTax] = useState(0);
    const [addVat, setAddVat] = useState(0);

    const form = useForm<FormOutputData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange',
        // --- THIS IS THE CRITICAL FIX ---
        // By explicitly typing defaultValues, we help TypeScript correctly infer the form's shape.
        defaultValues: {
            customer_id: undefined,
            details: [],
            note: "",
        } satisfies FormOutputData,
    });
    
    // The rest of the code from here is IDENTICAL and CORRECT.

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

    const getProductPrice = (productId: number): number => {
        const product = products.find(p => p.id === productId);
        return parseFloat(product?.current_selling_price || '0');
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


    const filteredCustomers = useMemo(() =>
        customerSearch ? customers.filter(c =>
            `${c.customer_name} ${c.phone_number1}`.toLowerCase().includes(customerSearch.toLowerCase())
        ) : [],
    [customers, customerSearch]);

    const filteredProducts = useMemo(() =>
        productSearch ? products.filter(p =>
            `${p.product_sku} ${p.product_name}`.toLowerCase().includes(productSearch.toLowerCase())
        ) : [],
    [products, productSearch]);


    const resetForm = () => {
        form.reset({ customer_id: undefined, details: [], note: "" });
        setCustomerSearch('');
        setSelectedCustomer(null);
        setProductSearch('');
        setSelectedProduct(null);
    };

    const handleFormOpenChange = (open: boolean) => {
        if (!open) resetForm();
        setIsFormOpen(open);
    };

    const handleCustomerSelect = (customer: Customer) => {
        setSelectedCustomer(customer);
        form.setValue('customer_id', customer.id, { shouldValidate: true });
        setCustomerSearch('');
    };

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
            const newQuantity = currentQuantity + addQuantity;
            form.setValue(`details.${existingItemIndex}.quantity`, newQuantity, { shouldValidate: true });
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

    const onSubmit: SubmitHandler<FormOutputData> = async (data) => {
        if (!user?.branch?.id) {
            toast.error("Action Prohibited", { description: "Your account is not assigned to a branch." });
            return;
        }

        const toastId = toast.loading("Creating invoice...");
        try {
            const newInvoice: Invoice = await createInvoice({
                customer_id: data.customer_id,
                branch_id: user.branch.id,
                // note: data.note, // Will add later
            } as any);
            
            toast.loading(`Invoice #${newInvoice.invoice_number} created. Adding items...`, { id: toastId });

            for (const detail of data.details) {
                const unitPrice = getProductPrice(detail.product);
                const discountPercent = detail.discount || 0;
                const taxPercent = detail.tax || 0;
                const vatPercent = detail.vat || 0;

                const unitDiscountAmount = unitPrice * (discountPercent / 100);
                const priceAfterDiscount = unitPrice - unitDiscountAmount;
                const unitTaxAmount = priceAfterDiscount * (taxPercent / 100);
                const unitVatAmount = priceAfterDiscount * (vatPercent / 100);

                await createInvoiceItem({
                    invoice: newInvoice.id,
                    product_id: detail.product,
                    quantity: detail.quantity,
                    discount: unitDiscountAmount.toString(),
                    tax: unitTaxAmount.toString(),
                    vat: unitVatAmount.toString(),
                });
            }

            toast.success("Invoice created successfully!", { id: toastId, duration: 2000 });
            handleFormOpenChange(false);
            setNewlyCreatedInvoice({ id: newInvoice.id, invoice_number: newInvoice.invoice_number });
            setIsPaymentModalOpen(true);

        } catch (error: any) {
            toast.error("Failed to create invoice.", { id: toastId, description: error.message });
        }
    };
    
    const handlePaymentFlowComplete = () => {
        setIsPaymentModalOpen(false);
        setNewlyCreatedInvoice(null);
        onInvoiceCreated();
    };

    return (
        <>
            <Dialog open={isFormOpen} onOpenChange={handleFormOpenChange}>
            <DialogTrigger asChild>
                <Button disabled={!user?.branch}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Invoice
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-7xl h-[95vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-4 border-b">
                    <div>
                        <DialogTitle className="text-2xl flex items-center gap-2">
                            <Receipt className="h-6 w-6 text-primary" />
                            Create New Invoice
                        </DialogTitle>
                        {user?.branch?.name && (
                            <p className="text-sm text-muted-foreground mt-1">
                                Creating invoice for branch: {user.branch.name}
                            </p>
                        )}
                    </div>
                </DialogHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-grow flex flex-col gap-4 overflow-hidden p-6 pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                
                              <div className="border rounded-md p-4 bg-muted">
                                <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                  <User className="h-4 w-4 text-primary" />
                                  Customer Information
                                </div>
                                <div className="relative">
                                  <FormField
                                    control={form.control}
                                    name="customer_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Customer *</FormLabel>
                                            <div className="relative">
                                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                            <FormControl>
                                                <Input
                                                placeholder="Search by name or phone..."
                                                value={customerSearch}
                                                onChange={(e) => setCustomerSearch(e.target.value)}
                                                autoComplete="off"
                                                className="pl-8 py-1.5 text-sm"
                                                />
                                            </FormControl>
                                            </div>
                                            {customerSearch && (
                                            <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-40 overflow-auto mt-1 text-sm">
                                                {filteredCustomers.length > 0 ? (
                                                filteredCustomers.map((c) => (
                                                    <div
                                                    key={c.id}
                                                    className="p-2 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                    onClick={() => handleCustomerSelect(c)}
                                                    >
                                                    <p className="font-medium">{c.customer_name}</p>
                                                    <p className="text-xs text-muted-foreground">{c.phone_number1}</p>
                                                    </div>
                                                ))
                                                ) : (
                                                <p className="p-2 text-muted-foreground text-center">No customers found.</p>
                                                )}
                                            </div>
                                            )}
                                            <FormMessage className="mt-1 text-xs" />
                                        </FormItem>
                                    )}
                                  />
                                </div>
                                {selectedCustomer && (
                                  <div className="mt-2 p-2 rounded-md text-sm bg-background/50">
                                    <p className="font-medium">{selectedCustomer.customer_name}</p>
                                    <p className="text-xs text-primary">{selectedCustomer.phone_number1}</p>
                                    <p className="text-xs text-muted-foreground">{selectedCustomer.address}</p>
                                  </div>
                                )}
                              </div>
                              
                          <div className="border rounded-md p-4 bg-muted">
                            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                              <Package className="h-4 w-4 text-primary" />
                              Add Products
                            </div>
                            <div className="space-y-2">
                              <div className="relative">
                                <FormLabel className="text-xs">Product Search</FormLabel>
                                <div className="relative">
                                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                  <Input
                                    placeholder="Search by name or SKU..."
                                    value={productSearch}
                                    onChange={(e) => setProductSearch(e.target.value)}
                                    autoComplete="off"
                                    className="pl-8 py-1.5 text-sm"
                                  />
                                    </div>
                                    {productSearch && (
                                      <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-40 overflow-auto mt-1 text-sm">
                                        {filteredProducts.length > 0 ? (
                                          filteredProducts.map((p) => (
                                            <div
                                              key={p.id}
                                              className="p-2 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                              onClick={() => {
                                                setSelectedProduct(p);
                                                setProductSearch('');
                                              }}
                                            >
                                              <p className="font-medium">{p.product_name}</p>
                                              <div className="flex justify-between items-center">
                                                <p className="text-xs text-muted-foreground">SKU: {p.product_sku}</p>
                                                <p className="font-medium text-xs">
                                                  {formatCurrency(parseFloat(p.current_selling_price || '0'))}
                                                </p>
                                              </div>
                                            </div>
                                          ))
                                        ) : (
                                          <p className="p-2 text-muted-foreground text-center">No products found.</p>
                                        )}
                                      </div>
                                    )}
                                  </div>

                              {selectedProduct && (
                                <div className="p-2 rounded-md bg-background/50 text-sm space-y-2">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <p className="font-medium">{selectedProduct.product_name}</p>
                                      <p className="text-xs text-muted-foreground">SKU: {selectedProduct.product_sku}</p>
                                    </div>
                                    <p className="font-medium text-xs">
                                      {formatCurrency(parseFloat(selectedProduct.current_selling_price || '0'))}
                                    </p>
                                  </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <div>
                                      <Label htmlFor="addQty" className="text-xs">Qty</Label>
                                      <Input id="addQty" type="number" value={addQuantity} onChange={e => setAddQuantity(Number(e.target.value) || 1)} className="h-8 text-xs" min="1" />
                                    </div>
                                    <div>
                                      <Label htmlFor="addDiscount" className="text-xs">Discount (%)</Label>
                                      <Input id="addDiscount" type="number" value={addDiscount} onChange={e => setAddDiscount(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0" />
                                    </div>
                                    <div>
                                      <Label htmlFor="addTax" className="text-xs">Tax (%)</Label>
                                      <Input id="addTax" type="number" value={addTax} onChange={e => setAddTax(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0"/>
                                    </div>
                                    <div>
                                      <Label htmlFor="addVat" className="text-xs">VAT (%)</Label>
                                      <Input id="addVat" type="number" value={addVat} onChange={e => setAddVat(Number(e.target.value) || 0)} className="h-8 text-xs" min="0" max="100" placeholder="0"/>
                                    </div>
                                  </div>
                                  <Button
                                    type="button"
                                    onClick={addProductToInvoice}
                                    className="w-full mt-2 text-xs py-1.5"
                                    disabled={!selectedProduct || addQuantity < 1}
                                  >
                                        <ShoppingCart className="mr-2 h-4 w-4" />
                                        Add to Invoice
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex-grow border rounded-md overflow-hidden flex flex-col">
                                <div className="bg-muted px-4 py-2 border-b">
                                    <h3 className="font-medium flex items-center gap-2">
                                        <ShoppingCart className="h-4 w-4" />
                                        Invoice Items
                                    </h3>
                                </div>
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

                                                const price = getProductPrice(currentItem.product);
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
                                                            <div>
                                                                <p className="font-medium">{product.product_name}</p>
                                                                <p className="text-xs text-muted-foreground">SKU: {product.product_sku}</p>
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
                                                                        className="w-20 h-8" 
                                                                        min="1"
                                                                    />
                                                                )} 
                                                            />
                                                        </TableCell>
                                                        <TableCell>{discountPercent}%</TableCell>
                                                        <TableCell>{taxPercent}%</TableCell>
                                                        <TableCell>{vatPercent}%</TableCell>
                                                        <TableCell className="text-right font-medium">{formatCurrency(total)}</TableCell>
                                                        <TableCell>
                                                            <Button 
                                                                type="button" 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                onClick={() => remove(index)}
                                                                className="h-8 w-8"
                                                            >
                                                                <X className="h-4 w-4 text-destructive" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            }) : (
                                                <TableRow>
                                                    <TableCell colSpan={8} className="text-center h-24 text-muted-foreground">
                                                        No products added yet. Search and add products to create an invoice.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>

                            <div className="border rounded-md p-4 bg-muted">
                                <FormField
                                    control={form.control}
                                    name="note"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Invoice Note</FormLabel>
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

                            <div className="border rounded-md p-4 bg-muted">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <h3 className="font-medium text-lg">Invoice Summary</h3>
                                        <p className="text-sm text-muted-foreground">
                                            {fields.length} {fields.length === 1 ? 'item' : 'items'} in this invoice
                                        </p>
                                    </div>
                                    <div className="w-full md:w-auto min-w-[250px]">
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

                            <DialogFooter className="flex gap-2 sm:gap-0">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => handleFormOpenChange(false)} 
                                    disabled={form.formState.isSubmitting}
                                    className="w-full sm:w-auto"
                                >
                                    Cancel
                                </Button>
                                <Button 
                                    type="submit" 
                                    disabled={!form.formState.isValid || form.formState.isSubmitting}
                                    className="w-full sm:w-auto"
                                >
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create & Proceed to Payment
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
            {newlyCreatedInvoice && (
                <InvoicePaymentForm
                    key={`payment-modal-${newlyCreatedInvoice.id}`} 
                    isOpen={isPaymentModalOpen}
                    onClose={handlePaymentFlowComplete}
                    onPaymentSuccess={handlePaymentFlowComplete}
                    invoiceId={newlyCreatedInvoice.id}
                />
            )}
        </>
    )
};

export default InvoiceCreateForm;