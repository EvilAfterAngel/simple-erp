// app/(protected)/Sale/quotations/QuotationCreatePage.tsx
"use client";

import { useState, useEffect } from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Loader2, Search, ShoppingCart, User, Package, Receipt, X, ArrowLeft, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { Customer } from "@/app/(protected)/Sale/customers/types/CustomerTypes";
import { createQuotation } from './actions/quotationActions';
import { CreateQuotationWithItemsPayload } from './types/quotationType';
import { useAuth } from '@/context/AuthContext';
import { getCustomers } from '@/app/(protected)/Sale/customers/actions/customers';
import { getProducts } from '@/app/(protected)/Inventory/product-catalogs/actions/products';
import Link from 'next/link';
import { formatDate, formatCurrency } from '@/lib/utils/utils';
import { cn } from '@/lib/utils';

// Fixed Zod schema - proper date validation and discount type
const formSchema = z.object({
  customer_id: z.number().min(1, "Customer is required."),
  date_issued: z.date().refine((date) => date instanceof Date && !isNaN(date.getTime()), {
    message: "Issue date is required.",
  }),
  valid_until: z.date().refine((date) => date instanceof Date && !isNaN(date.getTime()), {
    message: "Valid until date is required.",
  }),
  items: z.array(z.object({
    product_id: z.number().min(1, "Product is required."),
    quantity: z.number().int().positive("Quantity must be positive."),
    unit_cost: z.number().min(0, "Unit cost must be non-negative."),
    discount: z.number().min(0).max(100),
  })).min(1, "You must add at least one product."),
}).refine(data => {
  return data.valid_until >= data.date_issued;
}, {
  message: "Valid until date must be on or after the issue date.",
  path: ["valid_until"],
});

type FormData = z.infer<typeof formSchema>;

const QuotationCreatePage: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [productResults, setProductResults] = useState<Product[]>([]);
  const [isCustomerLoading, setIsCustomerLoading] = useState(false);
  const [isProductLoading, setIsProductLoading] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  // State for the product adding form
  const [addQuantity, setAddQuantity] = useState(1);
  const [addUnitCost, setAddUnitCost] = useState(0);
  const [addDiscount, setAddDiscount] = useState(0);

  // Fixed form initialization with explicit type
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      customer_id: 0,
      items: [],
      date_issued: new Date(),
      valid_until: new Date(new Date().setDate(new Date().getDate() + 30)),
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      if (customerSearch.trim().length < 2) {
        setCustomerResults([]); return;
      }
      setIsCustomerLoading(true);
      try {
        const response = await getCustomers({ search: customerSearch, page_size: 10 });
        setCustomerResults(response.results);
      } catch (error) { toast.error("Could not fetch customers."); }
      finally { setIsCustomerLoading(false); }
    };
    const debounceTimer = setTimeout(() => fetchCustomers(), 300);
    return () => clearTimeout(debounceTimer);
  }, [customerSearch]);

  useEffect(() => {
    const fetchProducts = async () => {
      if (productSearch.trim().length < 2) {
        setProductResults([]); return;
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
      } catch (error) { toast.error("Could not fetch products."); }
      finally { setIsProductLoading(false); }
    };
    const debounceTimer = setTimeout(() => fetchProducts(), 300);
    return () => clearTimeout(debounceTimer);
  }, [productSearch]);

  const resetForm = () => {
    form.reset({
      customer_id: 0,
      items: [],
      date_issued: new Date(),
      valid_until: new Date(new Date().setDate(new Date().getDate() + 30))
    });
    setSelectedCustomer(null);
    setSelectedProduct(null);
    setCustomerSearch('');
    setProductSearch('');
  };

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    form.setValue('customer_id', customer.id, { shouldValidate: true });
    setCustomerSearch('');
    setCustomerResults([]);
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    const price = parseFloat(product.current_selling_price || '0');
    setAddUnitCost(price);
    setAddQuantity(1);
    setAddDiscount(0);
    if (!allProducts.find(p => p.id === product.id)) {
      setAllProducts(prev => [...prev, product]);
    }
    setProductSearch('');
    setProductResults([]);
  };

  const addProductToQuotation = () => {
    if (!selectedProduct) return;
    append({
      product_id: selectedProduct.id,
      quantity: addQuantity,
      unit_cost: addUnitCost,
      discount: addDiscount,
    });
    setSelectedProduct(null);
    setProductSearch('');
  };

  const watchedItems = form.watch("items");
  const finalTotal = watchedItems.reduce((acc, item) => {
    const lineSubtotal = item.unit_cost * item.quantity;
    const discountAmount = lineSubtotal * (item.discount / 100);
    return acc + (lineSubtotal - discountAmount);
  }, 0);

  // Fixed onSubmit with proper form submission and type conversion
  const onSubmit: SubmitHandler<FormData> = async (data) => {
    if (!user?.branch?.id) {
      toast.error("Your account is not assigned to a branch.");
      return;
    }

    // Additional validation
    if (!data.date_issued || !data.valid_until) {
      toast.error("Please select both issue date and valid until date.");
      return;
    }

    if (data.valid_until < data.date_issued) {
      toast.error("Valid until date must be on or after the issue date.");
      return;
    }

    const toastId = toast.loading("Creating quotation...");
    try {
      // ✅ FIX: Convert numbers to strings with .toFixed(2) to match the expected type
      const itemsPayload = data.items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_cost: item.unit_cost.toFixed(2), // Convert number to string
        discount: ((item.unit_cost * item.quantity) * (item.discount / 100)).toFixed(2) // Convert number to string
      }));

      const finalPayload: CreateQuotationWithItemsPayload = {
        customer_id: data.customer_id,
        branch_id: user.branch.id,
        date_issued: formatDate(data.date_issued, "yyyy-MM-dd"),
        valid_until: formatDate(data.valid_until, "yyyy-MM-dd"),
        items: itemsPayload, // Now matches the expected type (string[])
      };

      const newQuotation = await createQuotation(finalPayload);
      toast.success(`Quotation #${newQuotation.quotation_number} created successfully!`, { id: toastId });
      router.push(`/Sale/quotations/${newQuotation.id}`);

    } catch (error: any) {
      // Better error reporting for 400 errors
      let errorMessage = "Failed to create quotation.";
      if (error.response && error.response.data) {
        const errors = error.response.data;
        // Format DRF errors for readability
        errorMessage = Object.keys(errors).map(key => `${key}: ${errors[key]}`).join('; ');
      }
      toast.error(errorMessage, { id: toastId, description: error.message });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/Sale/quotations">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Receipt className="h-8 w-8 text-primary" />
              Create New Quotation
            </h1>
          </div>
        </div>
        <Button variant="outline" onClick={resetForm} disabled={form.formState.isSubmitting}>
          Reset Form
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="border rounded-lg p-6 bg-background">
                <h3 className="text-lg font-semibold mb-4">Quotation Items</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Unit Cost</TableHead>
                      <TableHead>Discount (%)</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.length > 0 ? fields.map((item, index) => {
                      const product = allProducts.find(p => p.id === watchedItems[index]?.product_id);
                      const total = (watchedItems[index].unit_cost * watchedItems[index].quantity) * (1 - (watchedItems[index].discount / 100));
                      return (
                        <TableRow key={item.id}>
                          <TableCell>{product?.product_name || 'Loading...'}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              {...form.register(`items.${index}.quantity`, { valueAsNumber: true })}
                              className="w-20"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              {...form.register(`items.${index}.unit_cost`, { valueAsNumber: true })}
                              className="w-24"
                              step="0.01"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              {...form.register(`items.${index}.discount`, { valueAsNumber: true })}
                              className="w-20"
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
                        <TableCell colSpan={6} className="text-center h-24">
                          No products added.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="space-y-6">
              <div className="border rounded-lg p-6 bg-background">
                <h3 className="text-lg font-semibold mb-4">Details</h3>
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="customer_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer *</FormLabel>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search name/phone..."
                            value={customerSearch}
                            onChange={(e) => setCustomerSearch(e.target.value)}
                            className="pl-10"
                          />
                          {customerSearch && (
                            <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                              {isCustomerLoading ? (
                                <p className="p-4 text-center">Searching...</p>
                              ) : customerResults.length > 0 ? (
                                customerResults.map(c => (
                                  <div
                                    key={c.id}
                                    className="p-3 hover:bg-muted cursor-pointer"
                                    onClick={() => handleCustomerSelect(c)}
                                  >
                                    <p className="font-medium">{c.customer_name}</p>
                                    <p className="text-sm text-muted-foreground">{c.phone_number1}</p>
                                  </div>
                                ))
                              ) : (
                                <p className="p-4 text-center">No customers found.</p>
                              )}
                            </div>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )} />

                  {selectedCustomer && (
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="font-medium">{selectedCustomer.customer_name}</p>
                      <p className="text-sm text-primary">{selectedCustomer.phone_number1}</p>
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="date_issued"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date Issued</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? formatDate(field.value, "PPP") : <span>Pick a date</span>}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={(date) => date && field.onChange(date)}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )} />

                  <FormField
                    control={form.control}
                    name="valid_until"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valid Until</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? formatDate(field.value, "PPP") : <span>Pick a date</span>}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={(date) => date && field.onChange(date)}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )} />
                </div>
              </div>

              <div className="border rounded-lg p-6 bg-background">
                <h3 className="text-lg font-semibold mb-4">Add Product</h3>
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search name/SKU..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="pl-10"
                    />
                    {productSearch && (
                      <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                        {isProductLoading ? (
                          <p className="p-4 text-center">Searching...</p>
                        ) : productResults.length > 0 ? (
                          productResults.map(p => (
                            <div
                              key={p.id}
                              className="p-3 hover:bg-muted cursor-pointer"
                              onClick={() => handleProductSelect(p)}
                            >
                              <p className="font-medium">{p.product_name}</p>
                              <p className="text-sm text-muted-foreground">SKU: {p.product_sku}</p>
                            </div>
                          ))
                        ) : (
                          <p className="p-4 text-center">No products found.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedProduct && (
                    <div className="p-4 rounded-lg bg-muted/50 space-y-4">
                      <p className="font-medium">{selectedProduct.product_name}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Qty</Label>
                          <Input
                            type="number"
                            value={addQuantity}
                            onChange={e => setAddQuantity(Number(e.target.value))}
                            min="1"
                          />
                        </div>
                        <div>
                          <Label>Unit Cost</Label>
                          <Input
                            type="number"
                            value={addUnitCost}
                            onChange={e => setAddUnitCost(Number(e.target.value))}
                            step="0.01"
                          />
                        </div>
                        <div>
                          <Label>Discount (%)</Label>
                          <Input
                            type="number"
                            value={addDiscount}
                            onChange={e => setAddDiscount(Number(e.target.value))}
                            min="0"
                            max="100"
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        onClick={addProductToQuotation}
                        className="w-full"
                      >
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Add to Quotation
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border rounded-lg p-6 bg-background mt-6">
            <h3 className="text-lg font-semibold mb-4">Quotation Summary</h3>
            <div className="flex justify-end font-bold text-xl pt-2 border-t">
              <span>Grand Total: {formatCurrency(finalTotal)}</span>
            </div>
          </div>

          <div className="flex gap-4 justify-end">
            <Link href="/Sale/quotations">
              <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={!form.formState.isValid || form.formState.isSubmitting}
              className="min-w-[160px]"
            >
              {form.formState.isSubmitting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</>
              ) : (
                'Create Quotation'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default QuotationCreatePage;