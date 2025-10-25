// app/v1/SOCLexchange/SOCL/create/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowLeft, Save, PlusCircle, Trash2, Search } from "lucide-react";
import { createSaleReturn } from "@/app/v1/SOCLexchange/actions/PRactions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Toaster, toast } from "sonner";
import { InvoiceForReturn } from "@/app/v1/invoice/types/invoiceType";
import { searchInvoicesForReturn } from "@/app/v1/SOCLexchange/actions/PRactions";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/utils";

// Schema for sale return creation
const saleReturnFormSchema = z.object({
  invoice: z.string().min(1, "Please select an invoice"),
  notes: z.string().optional(),
  details: z.array(z.object({
    invoice_item_id: z.number(),
    product_name: z.string(),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    unit_cost: z.string(),
    total_price: z.string(),
    return_reason: z.string().min(1, "Reason is required"),
    refund_method: z.enum(["original", "cash", "credit", "adjust_due"]),
  })).min(1, "At least one item must be returned"),
  temp_invoice_item: z.string().optional(),
  temp_quantity: z.string().optional(),
  temp_reason: z.string().optional(),
  temp_refund_method: z.enum(["original", "cash", "credit", "adjust_due"]),
});

type SaleReturnFormValues = z.infer<typeof saleReturnFormSchema>;

// Helper function to calculate invoice total safely
const calculateInvoiceTotal = (invoice: InvoiceForReturn): number => {
  if (!invoice.items || !Array.isArray(invoice.items)) {
    return 0;
  }
  return invoice.items.reduce((sum, item) => {
    const itemPrice = parseFloat(item.total_price) || 0;
    return sum + itemPrice;
  }, 0);
};

export default function SaleReturnCreatePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [invoices, setInvoices] = useState<InvoiceForReturn[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceForReturn | null>(null);
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const form = useForm<SaleReturnFormValues>({
    resolver: zodResolver(saleReturnFormSchema),
    defaultValues: {
      invoice: "",
      notes: "",
      details: [],
      temp_invoice_item: "",
      temp_quantity: "",
      temp_reason: "",
      temp_refund_method: "original",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "details",
  });

  // Check for returnId in URL params (for creating return from exchange flow)
  const returnId = searchParams.get('returnId');

  useEffect(() => {
    const fetchInvoices = async () => {
      setIsLoadingInvoices(true);
      try {
        const invoicesData = await searchInvoicesForReturn(searchTerm);
        setInvoices(invoicesData || []);
        
        // If returnId is provided, pre-select that return's invoice
        if (returnId) {
          const returnInvoice = invoicesData.find(inv => 
            inv?.items?.some(item => item.id.toString() === returnId)
          );
          if (returnInvoice) {
            form.setValue("invoice", returnInvoice.id.toString());
            handleInvoiceChange(returnInvoice.id.toString());
          }
        }
      } catch (err: any) {
        toast.error("Failed to load invoices", { description: err.message });
        setInvoices([]);
      } finally {
        setIsLoadingInvoices(false);
      }
    };

    fetchInvoices();
  }, [searchTerm, returnId, form]);

  const handleInvoiceChange = async (invoiceId: string) => {
    form.setValue("invoice", invoiceId);
    form.setValue("details", []);
    setSelectedInvoice(null);
    if (!invoiceId) return;

    const invoice = invoices.find(inv => inv?.id?.toString() === invoiceId);
    if (invoice) {
      setSelectedInvoice(invoice);
    }
  };

  const addItemToReturn = () => {
    const invoiceItemId = form.getValues("temp_invoice_item");
    const quantity = parseInt(form.getValues("temp_quantity") || "0", 10);
    const reason = form.getValues("temp_reason");
    const refundMethod = form.getValues("temp_refund_method");

    if (!invoiceItemId || !quantity || !reason) {
      toast.warning("Please select a product, quantity, and reason.");
      return;
    }

    const invoiceItem = selectedInvoice?.items?.find(item => item?.id?.toString() === invoiceItemId);
    if (!invoiceItem) return;
    
    if (quantity > invoiceItem.quantity) {
      toast.error("Validation Error", { 
        description: `Return quantity (${quantity}) cannot exceed purchased quantity (${invoiceItem.quantity}).` 
      });
      return;
    }

    const isAlreadyAdded = fields.some(field => field.invoice_item_id.toString() === invoiceItemId);
    if (isAlreadyAdded) {
      toast.warning("This product has already been added to the return list.");
      return;
    }

    // Calculate total price for the returned quantity
    const unitPrice = parseFloat(invoiceItem.unit_cost) || 0;
    const totalPrice = (unitPrice * quantity).toFixed(2);

    append({
      invoice_item_id: invoiceItem.id,
      product_name: invoiceItem.product?.product_name || "Unknown Product",
      quantity: quantity,
      unit_cost: invoiceItem.unit_cost,
      total_price: totalPrice,
      return_reason: reason,
      refund_method: refundMethod,
    });
    
    form.setValue("temp_invoice_item", "");
    form.setValue("temp_quantity", "");
    form.setValue("temp_reason", "");
    form.setValue("temp_refund_method", "original");
  };

  const onSubmit = async (values: SaleReturnFormValues) => {
    setIsSubmitting(true);
    try {
      const payload = {
        invoice_item_id: values.details[0].invoice_item_id, // For single item returns
        return_reason: values.details[0].return_reason,
        refund_method: values.details[0].refund_method,
        notes: values.notes,
      };

      const newReturn = await createSaleReturn([payload]);

      toast.success("Sale Return created successfully!", {
        description: `Return #${newReturn[0]?.id} has been created and is pending approval.`,
      });

      router.push(`/v1/SOCLexchange`);
      
    } catch (err: any) {
      const errorMsg = err.message || "An unknown error occurred.";
      toast.error("Creation Failed", { description: errorMsg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRefundMethodDescription = (method: string) => {
    switch (method) {
      case "original":
        return "Refund through original payment method";
      case "cash":
        return "Immediate cash refund";
      case "credit":
        return "Convert to store credit";
      case "adjust_due":
        return "Adjust against customer's due amount";
      default:
        return "";
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster />
      <div className="flex items-center gap-4">
        <Button 
          onClick={() => router.push('/v1/SOCLexchange')} 
          variant="outline" 
          size="icon"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create Customer Return</h1>
          <p className="text-muted-foreground">Process a product return for a customer.</p>
        </div>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Step 1: Select Invoice */}
          <Card>
            <CardHeader>
              <CardTitle>1. Select Invoice</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search invoices by customer, product, or invoice number..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <FormField
                control={form.control}
                name="invoice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice</FormLabel>
                    <Select 
                      onValueChange={handleInvoiceChange} 
                      defaultValue={field.value} 
                      disabled={isLoadingInvoices || isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingInvoices ? "Loading invoices..." : "Select a completed invoice"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {invoices.map((invoice) => (
                          <SelectItem key={invoice.id} value={invoice.id.toString()}>
                            <div className="flex flex-col">
                              <span className="font-medium">{invoice.invoice_number}</span>
                              <span className="text-sm text-muted-foreground">
                                {invoice.customer?.customer_name || "Unknown Customer"} • {formatCurrency(calculateInvoiceTotal(invoice))}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Invoice Details */}
          {selectedInvoice && (
            <Card>
              <CardHeader>
                <CardTitle>Invoice Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p><span className="font-medium">Customer:</span> {selectedInvoice.customer?.customer_name || "Unknown Customer"}</p>
                    <p><span className="font-medium">Invoice #:</span> {selectedInvoice.invoice_number}</p>
                  </div>
                  <div>
                    <p><span className="font-medium">Branch:</span> {selectedInvoice.branch?.name || "Unknown Branch"}</p>
                    <p><span className="font-medium">Status:</span> 
                      <Badge variant={selectedInvoice.status === 'completed' ? 'default' : 'secondary'} className="ml-2">
                        {selectedInvoice.status || "unknown"}
                      </Badge>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Add Items to Return */}
          {selectedInvoice && (
            <Card>
              <CardHeader>
                <CardTitle>2. Add Items to Return</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                  <FormField
                    control={form.control}
                    name="temp_invoice_item"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Product</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select product to return" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {selectedInvoice.items
                              ?.filter(item => item?.can_be_returned)
                              ?.map(item => (
                              <SelectItem key={item.id} value={item.id.toString()}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{item.product?.product_name || "Unknown Product"}</span>
                                  <span className="text-sm text-muted-foreground">
                                    Qty: {item.quantity} • {formatCurrency(parseFloat(item.total_price) || 0)}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="temp_quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Return Quantity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="0" 
                            min="1"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="temp_refund_method"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Refund Method</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="original">Original Method</SelectItem>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="credit">Store Credit</SelectItem>
                            <SelectItem value="adjust_due">Adjust Due</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          {getRefundMethodDescription(field.value)}
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="temp_reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Return Reason</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select reason for return" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="defective">Defective Product</SelectItem>
                          <SelectItem value="wrong_item">Wrong Item Received</SelectItem>
                          <SelectItem value="damaged">Damaged on Delivery</SelectItem>
                          <SelectItem value="changed_mind">Customer Changed Mind</SelectItem>
                          <SelectItem value="size_issue">Size/Color Doesn't Fit</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <div className="flex justify-end">
                  <Button type="button" variant="outline" onClick={addItemToReturn}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Item to Return
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Return Items Summary */}
          {fields.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>3. Return Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total Refund</TableHead>
                      <TableHead>Refund Method</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.product_name}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{formatCurrency(parseFloat(item.unit_cost) || 0)}</TableCell>
                        <TableCell className="font-semibold text-green-600">
                          {formatCurrency(parseFloat(item.total_price) || 0)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {item.refund_method.replace(/_/g, " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize">{item.return_reason?.replace(/_/g, " ")}</TableCell>
                        <TableCell className="text-right">
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => remove(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <FormField 
                  control={form.control} 
                  name="details" 
                  render={() => <FormMessage className="mt-2" />} 
                />
              </CardContent>
            </Card>
          )}

          {/* Step 4: Final Details */}
          <Card>
            <CardHeader>
              <CardTitle>4. Final Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Add any additional notes about this return..."
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-between items-center pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                  {fields.length > 0 && (
                    <p>
                      Total refund amount:{" "}
                      <span className="font-semibold text-green-600">
                        {formatCurrency(fields.reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0))}
                      </span>
                    </p>
                  )}
                </div>
                <Button type="submit" disabled={isSubmitting || fields.length === 0}>
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {isSubmitting ? "Creating Return..." : "Create Return Request"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}