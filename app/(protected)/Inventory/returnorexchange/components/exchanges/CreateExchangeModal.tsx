// app\(protected)\Inventory\returnorexchange\components\exchanges\CreateExchangeModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";

// Server Actions & Types
import { createPurchaseExchange } from "../../actions/PRactions";
import { getPurchaseOrderDetailsForSelect } from "@/app/(protected)/Inventory/purchaseorder/actions/POactions";
import { PurchaseReturn } from "../../types/PRtype";
import { PurchaseOrderDetailForSelect } from "@/app/(protected)/Inventory/purchaseorder/types/POtype";

// UI Components
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// Zod schema for form validation
const formSchema = z.object({
  // This will be a hidden field, but we keep it for validation consistency
  returned_item_return: z.number().int().positive(),
  // The new item is selected from a dropdown, so its value will be a string
  new_purchased_item: z.string().min(1, "You must select a new replacement item."),
});

type FormData = z.infer<typeof formSchema>;

interface CreateExchangeModalProps {
  purchaseReturn: PurchaseReturn;
  // Callback to the parent page to trigger data re-fetching
  onSuccess: () => void;
}

export default function CreateExchangeModal({ purchaseReturn, onSuccess }: CreateExchangeModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [poDetails, setPoDetails] = useState<PurchaseOrderDetailForSelect[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      returned_item_return: purchaseReturn.id,
      new_purchased_item: "",
    },
  });

  const { isSubmitting } = form.formState;

  // Fetch potential replacement items (all PO details) when the modal is opened
  useEffect(() => {
    if (isOpen) {
      const fetchPODetails = async () => {
        setIsLoadingItems(true);
        try {
          // Fetching a generic list of PO details for the user to select from
          const details = await getPurchaseOrderDetailsForSelect();
          setPoDetails(details);
        } catch (err: any) {
          toast.error("Failed to load replacement items", { description: err.message });
        } finally {
          setIsLoadingItems(false);
        }
      };
      fetchPODetails();
    }
  }, [isOpen]);

  const onSubmit = async (values: FormData) => {
    try {
      const payload = {
        returned_item_return: values.returned_item_return,
        new_purchased_item: parseInt(values.new_purchased_item, 10),
      };

      await createPurchaseExchange(payload);
      
      toast.success("Exchange recorded successfully!", {
        description: "The supplier balance has been updated.",
      });

      onSuccess(); // Trigger re-fetch on the parent (detail) page
      setIsOpen(false); // Close the modal
      form.reset(); // Reset form for next use
      
      // Optionally, redirect to the main exchanges list to see the new entry
      setTimeout(() => {
        router.push('/Inventory/returnorexchange/exchanges');
      }, 1500);

    } catch (err: any) {
      toast.error("Failed to record exchange", { description: err.message });
    }
  };

  const totalReturnValue = purchaseReturn.details.reduce(
    (sum, item) => sum + parseFloat(item.total_value),
    0
  ).toFixed(2);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={purchaseReturn.status !== 'approved'}>
          <ArrowLeftRight className="mr-2 h-4 w-4" />
          Record Exchange
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Purchase Exchange</DialogTitle>
          <DialogDescription>
            Link the returned items to a new item received from the supplier. The system will handle any price difference.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Hidden field to pass the return ID */}
            <FormField
              control={form.control}
              name="returned_item_return"
              render={({ field }) => <input type="hidden" {...field} />}
            />

            <Card className="bg-muted/50 border-dashed">
              <CardHeader className="pb-2">
                <CardDescription>Item(s) Being Returned</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-semibold">
                  {purchaseReturn.details.map((d) => `${d.quantity}x ${d.product_name}`).join(', ')}
                </p>
                <p className="text-sm text-muted-foreground">From PO: {purchaseReturn.order_number}</p>
                <p className="text-sm text-muted-foreground">Total Value: ${totalReturnValue}</p>
              </CardContent>
            </Card>

            <Separator />

            <FormField
              control={form.control}
              name="new_purchased_item"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Replacement Item</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={isLoadingItems || isSubmitting}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={isLoadingItems ? "Loading items..." : "Select the new item received"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {isLoadingItems ? (
                        <div className="flex justify-center p-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      ) : poDetails.length > 0 ? (
                        poDetails.map((detail) => (
                          <SelectItem key={detail.id} value={detail.id.toString()}>
                            {detail.product_name} (PO: {detail.order_number})
                          </SelectItem>
                        ))
                      ) : (
                        <div className="p-2 text-center text-sm text-muted-foreground">
                          No purchase order items found.
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter className="pt-4">
               <DialogClose asChild>
                  <Button type="button" variant="ghost">Cancel</Button>
               </DialogClose>
               <Button type="submit" disabled={isLoadingItems || isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isSubmitting ? "Recording..." : "Record Exchange"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}