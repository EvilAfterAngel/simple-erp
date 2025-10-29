//app/v1/returnorexchange/components/exchanges/CreateExchangeModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowLeftRight, Search, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { createSaleExchange, searchInvoiceItemsForExchange } from "../../actions/PRactions";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger,DialogFooter,DialogClose,} from "@/components/ui/dialog";
import { Form,FormControl,FormField,FormItem,FormLabel,FormMessage,} from "@/components/ui/form";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SaleReturn } from "../../types/PRtype";
import { InvoiceItemForExchange } from "@/app/(protected)/v1/invoice/types/invoiceType";
 
const formSchema = z.object({
  returned_item_return: z.number().int().positive(),
  new_purchased_item: z.string().min(1, "You must select a new replacement item."),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CreateExchangeModalProps {
  saleReturn: SaleReturn;
  onSuccess: () => void;
}

export default function CreateExchangeModal({ saleReturn, onSuccess }: CreateExchangeModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItemForExchange[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      returned_item_return: saleReturn.id,
      new_purchased_item: "",
      notes: "",
    },
  });

  const { isSubmitting } = form.formState;
  const canCreateExchange = saleReturn.status === 'processed';

  useEffect(() => {
    if (isOpen && canCreateExchange) {
      const searchItems = async () => {
        setIsLoadingItems(true);
        try {
          const items = await searchInvoiceItemsForExchange(searchTerm);
          const filteredItems = items.filter(
            (item) => item.invoice.customer.id === saleReturn.invoice_item.invoice.customer.id
          );
          setInvoiceItems(filteredItems);
        } catch (err: any) {
          toast.error("Failed to load invoice items", { description: err.message });
        } finally {
          setIsLoadingItems(false);
        }
      };

      const debounceTimer = setTimeout(searchItems, 300);
      return () => clearTimeout(debounceTimer);
    }
  }, [isOpen, searchTerm, saleReturn.invoice_item.invoice.customer.id, canCreateExchange]);

  const onSubmit = async (values: FormData) => {
    try {
      const payload = {
        returned_item_return: values.returned_item_return,
        new_purchased_item: parseInt(values.new_purchased_item, 10),
        notes: values.notes || undefined,
      };

      const result = await createSaleExchange(payload);
      
      toast.success("Exchange created successfully!", {
        description: "The exchange has been created and is pending approval.",
      });

      onSuccess();
      setIsOpen(false);
      form.reset();
      setSearchTerm("");
      
      setTimeout(() => {
        router.push('/v1/returnorexchange/exchanges');
      }, 1500);

    } catch (err: any) {
      toast.error("Failed to create exchange", { description: err.message });
    }
  };

  const returnedItemValue = parseFloat(saleReturn.total_returned_value);
  const selectedNewItem = form.watch("new_purchased_item");
  const newItem = invoiceItems.find(item => item.id.toString() === selectedNewItem);
  const priceDifference = newItem ? parseFloat(newItem.total_price) - returnedItemValue : 0;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          disabled={!canCreateExchange}
          variant="outline"
          size="sm"
        >
          <ArrowLeftRight className="mr-2 h-4 w-4" />
          Create Exchange
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Customer Exchange</DialogTitle>
          <DialogDescription>
            Exchange the returned item for a new item. The system will automatically handle price differences.
          </DialogDescription>
        </DialogHeader>

        {!canCreateExchange && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {saleReturn.status === 'pending_approval' && 
                "Cannot create exchange - return is pending approval"}
              {saleReturn.status === 'approved' && 
                "Cannot create exchange - return is approved but not yet processed"}
              {saleReturn.status === 'rejected' && 
                "Cannot create exchange - return was rejected"}
            </AlertDescription>
          </Alert>
        )}

        {canCreateExchange && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="returned_item_return"
                render={({ field }) => <input type="hidden" {...field} />}
              />
              
              <Card className="bg-muted/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Item Being Returned</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{saleReturn.product_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Invoice: {saleReturn.invoice_number}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Customer: {saleReturn.customer_name}
                      </p>
                    </div>
                    <Badge variant="outline" className="ml-2">
                      ${saleReturn.total_returned_value}
                    </Badge>
                  </div>
                  <p className="text-sm">
                    <span className="font-medium">Reason:</span> {saleReturn.return_reason}
                  </p>
                  <Badge variant="secondary" className="mt-2">
                    Status: {saleReturn.status.replace('_', ' ')}
                  </Badge>
                </CardContent>
              </Card>

              <Separator />

              <Alert className="bg-blue-50 border-blue-200">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-700">
                  This exchange will be created in <strong>Pending Approval</strong> status and will require manager approval before processing.
                </AlertDescription>
              </Alert>

              <FormField
                control={form.control}
                name="new_purchased_item"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Replacement Item</FormLabel>
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search invoice items by product name..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-8"
                        />
                      </div>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isLoadingItems || isSubmitting}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select the new item for exchange" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {isLoadingItems ? (
                            <div className="flex justify-center p-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                          ) : invoiceItems.length > 0 ? (
                            invoiceItems.map((item) => (
                              <SelectItem key={item.id} value={item.id.toString()}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{item.product.product_name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    Invoice: {item.invoice.invoice_number} • 
                                    Qty: {item.quantity} • 
                                    ${item.total_price}
                                  </span>
                                </div>
                              </SelectItem>
                            ))
                          ) : (
                            <div className="p-2 text-center text-sm text-muted-foreground">
                              No invoice items found. Try a different search term.
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {newItem && (
                <Card className={
                  priceDifference > 0 
                    ? "border-amber-200 bg-amber-50" 
                    : priceDifference < 0 
                    ? "border-green-200 bg-green-50" 
                    : "border-blue-200 bg-blue-50"
                }>
                  <CardContent className="pt-4">
                    <div className="text-sm">
                      <div className="flex justify-between mb-1">
                        <span>Returned Item Value:</span>
                        <span>${saleReturn.total_returned_value}</span>
                      </div>
                      <div className="flex justify-between mb-1">
                        <span>New Item Value:</span>
                        <span>${newItem.total_price}</span>
                      </div>
                      <Separator className="my-2" />
                      <div className="flex justify-between font-semibold">
                        <span>Price Difference:</span>
                        <span className={
                          priceDifference > 0 
                            ? "text-amber-600" 
                            : priceDifference < 0 
                            ? "text-green-600" 
                            : "text-blue-600"
                        }>
                          {priceDifference > 0 ? `+$${priceDifference.toFixed(2)}` : 
                           priceDifference < 0 ? `-$${Math.abs(priceDifference).toFixed(2)}` : 
                           "Even Exchange"}
                        </span>
                      </div>
                      {priceDifference > 0 && (
                        <p className="text-xs text-amber-600 mt-1">
                          Customer needs to pay additional ${priceDifference.toFixed(2)}
                        </p>
                      )}
                      {priceDifference < 0 && (
                        <p className="text-xs text-green-600 mt-1">
                          Customer will receive ${Math.abs(priceDifference).toFixed(2)} credit
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Add any notes about this exchange for the approval process..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <DialogClose asChild>
                  <Button type="button" variant="outline">Cancel</Button>
                </DialogClose>
                <Button 
                  type="submit" 
                  disabled={isLoadingItems || isSubmitting || !form.watch("new_purchased_item")}
                >
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowLeftRight className="mr-2 h-4 w-4" />
                  )}
                  {isSubmitting ? "Creating..." : "Create Exchange"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}