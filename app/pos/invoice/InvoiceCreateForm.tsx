import React, { useState, useMemo } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PlusCircle, X, Loader2, Search, ShoppingCart, User, Package, Receipt, Edit } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// Utilities, Actions, and Types
import { formatCurrency } from "@/lib/utils/utils";
import { Product } from "@/app/inventory/products/ProductType";
import { Customer } from "@/app/pos/customers/types/customerTypes";
import { createInvoice, createInvoiceItem } from './actions/invoiceactions';
import { Invoice } from './types/invoiceType';
import InvoicePaymentForm from './InvoicePaymentForm';
import { useAuth } from '@/context/AuthContext';

// The Zod schema already enforces the rule: a customer must be present and at least one product must be added.
const formSchema = z.object({
    customer_id: z.number().min(1, "Customer is required."),
    details: z.array(z.object({
        product: z.number().min(1, "Product is required."),
        quantity: z.coerce.number().int().positive("Quantity must be positive.").default(1),
        discount: z.coerce.number().min(0, "Discount cannot be negative.").optional().default(0),
        tax: z.coerce.number().min(0, "Tax cannot be negative.").optional().default(0),
        vat: z.coerce.number().min(0, "VAT cannot be negative.").optional().default(0),
    })).min(1, "You must add at least one product."),
    note: z.string().optional().default(""), // Invoice Note
});
type FormData = z.infer<typeof formSchema>;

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
    
    // --- CHANGE 1: Add `mode: 'onChange'` to the useForm hook ---
    // This enables real-time validation, allowing us to disable the submit button until the form is valid.
    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        mode: 'onChange', // This will re-validate the form on every change
        defaultValues: {
            customer_id: undefined,
            details: [],
            note: "", // Initialize invoice note
        }
    });

    const { fields, append, remove, update } = useFieldArray({
        control: form.control,
        name: "details",
    });

    const watchedDetails = form.watch("details");

    const getProductPrice = (productId: number): number => {
        const product = products.find(p => p.id === productId);
        return parseFloat(product?.current_selling_price || '0');
    };

    const finalTotals = useMemo(() => {
        return watchedDetails.reduce((acc, detail) => {
            const price = getProductPrice(detail.product);
            
            const quantity = Number(detail.quantity || 1);
            const discount = Number(detail.discount || 0);
            const tax = Number(detail.tax || 0);
            const vat = Number(detail.vat || 0);

            const lineSubtotal = price * quantity;
            const lineTotal = (lineSubtotal - discount) + tax + vat;

            acc.subtotal += lineSubtotal;
            acc.discount += discount;
            acc.tax += tax;
            acc.vat += vat;
            acc.grandTotal += lineTotal;
            return acc;
        }, { subtotal: 0, discount: 0, tax: 0, vat: 0, grandTotal: 0 });
    }, [watchedDetails, products]);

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
        
        const existingIndex = fields.findIndex(field => field.product === selectedProduct.id);
        
        if (existingIndex > -1) {
            const existingItem = fields[existingIndex];
            update(existingIndex, { ...existingItem, quantity: (existingItem.quantity || 0) + 1 });
            toast.info(`Updated quantity for ${selectedProduct.product_name}.`);
        } else {
            append({
                product: selectedProduct.id,
                quantity: 1,
                discount: 0,
                tax: 0,
                vat: 0,
            });
        }
        setSelectedProduct(null);
        setProductSearch('');
    };

    const onSubmit: SubmitHandler<FormData> = async (data) => {
        if (!user?.branch?.id) {
            toast.error("Action Prohibited", { description: "Your account is not assigned to a branch." });
            return;
        }

        const toastId = toast.loading("Creating invoice...");
        try {
            const newInvoice: Invoice = await createInvoice({
                customer_id: data.customer_id,
                branch_id: user.branch.id,
                note: data.note,
            });
            
            toast.loading(`Invoice #${newInvoice.invoice_number} created. Adding items...`, { id: toastId });

            for (const detail of data.details) {
                await createInvoiceItem({
                    invoice: newInvoice.id,
                    product: detail.product,
                    quantity: detail.quantity,
                    discount: detail.discount?.toString(),
                    tax: detail.tax?.toString(),
                    vat: detail.vat?.toString(),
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
                        <div className="flex items-center justify-between">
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
                            <Button 
                                type="button" 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleFormOpenChange(false)}
                                className="h-8 w-8 p-0"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </DialogHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-grow flex flex-col gap-4 overflow-hidden p-6 pt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Customer Selection */}
                              <div className="bg-white rounded-md shadow-sm p-3">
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
                                            <div className="absolute z-20 w-full bg-white border rounded-md shadow-md max-h-40 overflow-auto mt-1 text-sm">
                                                {filteredCustomers.length > 0 ? (
                                                filteredCustomers.map((c) => (
                                                    <div
                                                    key={c.id}
                                                    className="p-2 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                                                    onClick={() => handleCustomerSelect(c)}
                                                    >
                                                    <p className="font-medium">{c.customer_name}</p>
                                                    <p className="text-xs text-gray-500">{c.phone_number1}</p>
                                                    </div>
                                                ))
                                                ) : (
                                                <p className="p-2 text-gray-500 text-center">No customers found.</p>
                                                )}
                                            </div>
                                            )}
                                            <FormMessage className="mt-1 text-xs" />
                                        </FormItem>
                                    )}
                                  />
                                </div>
                                {selectedCustomer && (
                                  <div className="mt-2 p-2 bg-gray-50 rounded-md text-sm">
                                    <p className="font-medium">{selectedCustomer.customer_name}</p>
                                    <p className="text-xs text-gray-500">{selectedCustomer.phone_number1}</p>
                                    <p className="text-xs text-gray-500">{selectedCustomer.address}</p>
                                  </div>
                                )}
                              </div>

                              {/* Product Selection */}
                              <div className="bg-white rounded-md shadow-sm p-3">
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
                                      <div className="absolute z-20 w-full bg-white border rounded-md shadow-md max-h-40 overflow-auto mt-1 text-sm">
                                        {filteredProducts.length > 0 ? (
                                          filteredProducts.map((p) => (
                                            <div
                                              key={p.id}
                                              className="p-2 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                                              onClick={() => {
                                                setSelectedProduct(p);
                                                setProductSearch('');
                                              }}
                                            >
                                              <p className="font-medium">{p.product_name}</p>
                                              <div className="flex justify-between items-center">
                                                <p className="text-xs text-gray-500">SKU: {p.product_sku}</p>
                                                <p className="font-medium text-xs">
                                                  {formatCurrency(parseFloat(p.current_selling_price || '0'))}
                                                </p>
                                              </div>
                                            </div>
                                          ))
                                        ) : (
                                          <p className="p-2 text-gray-500 text-center">No products found.</p>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {selectedProduct && (
                                    <div className="p-2 bg-gray-50 rounded-md text-sm">
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <p className="font-medium">{selectedProduct.product_name}</p>
                                          <p className="text-xs text-gray-500">SKU: {selectedProduct.product_sku}</p>
                                        </div>
                                        <p className="font-medium text-xs">
                                          {formatCurrency(parseFloat(selectedProduct.current_selling_price || '0'))}
                                        </p>
                                      </div>
                                      <Button
                                        type="button"
                                        onClick={addProductToInvoice}
                                        className="w-full mt-2 text-xs py-1.5"
                                        disabled={!selectedProduct}
                                      >
                                        <ShoppingCart className="mr-2 h-4 w-4" />
                                        Add to Invoice
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Invoice Items Table */}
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
                                                <TableHead>Discount</TableHead>
                                                <TableHead>Tax</TableHead>
                                                <TableHead>VAT</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                                <TableHead className="w-[50px]">Action</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {fields.length > 0 ? fields.map((item, index) => {
                                                const product = products.find(p => p.id === item.product);
                                                if (!product) return null;
                                                
                                                // ...continuing from the previous code block

                                                const price = getProductPrice(item.product);
                                                const quantity = Number(item.quantity || 1);
                                                const discount = Number(item.discount || 0);
                                                const tax = Number(item.tax || 0);
                                                const vat = Number(item.vat || 0);

                                                const lineSubtotal = price * quantity;
                                                const total = (lineSubtotal - discount) + tax + vat;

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
                                                        <TableCell>
                                                            <FormField 
                                                                control={form.control} 
                                                                name={`details.${index}.discount`} 
                                                                render={({ field }) => (
                                                                    <Input 
                                                                        type="number" 
                                                                        {...field} 
                                                                        className="w-20 h-8" 
                                                                        placeholder="0.00"
                                                                        min="0"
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
                                                                        className="w-20 h-8" 
                                                                        placeholder="0.00"
                                                                        min="0"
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
                                                                        className="w-20 h-8" 
                                                                        placeholder="0.00"
                                                                        min="0"
                                                                        step="0.01"
                                                                    />
                                                                )} 
                                                            />
                                                        </TableCell>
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

                            {/* Invoice Note */}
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

                            {/* Invoice Summary */}
                            <div className="border rounded-md p-4 bg-muted">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <h3 className="font-medium text-lg">Invoice Summary</h3>
                                        <p className="text-sm text-muted-foreground">
                                            {fields.length} {fields.length === 1 ? 'item' : 'items'} in this invoice
                                        </p>
                                    </div>
                                    <div className="w-full md:w-auto">
                                        <div className="space-y-1">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Subtotal:</span>
                                                <span className="font-medium">{formatCurrency(finalTotals.subtotal)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Discount:</span>
                                                <span className="font-medium">{formatCurrency(finalTotals.discount)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Tax:</span>
                                                <span className="font-medium">{formatCurrency(finalTotals.tax)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">VAT:</span>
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

                            {/* Action Buttons */}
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
                                {/* --- CHANGE 2: Update the disabled condition --- */}
                                {/* This button is now disabled if the form is not valid (missing customer or products) or if it's currently submitting. */}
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