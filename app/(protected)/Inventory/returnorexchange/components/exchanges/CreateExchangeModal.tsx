// app\(protected)\Inventory\returnorexchange\components\exchanges\CreateExchangeModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, ArrowLeftRight, ShieldX } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/context/AuthContext";

// Zod schema for form validation
const formSchema = z.object({
  returned_item_return: z.number().int().positive(),
  new_purchased_item: z.string().min(1, "You must select a new replacement item."),
});

type FormData = z.infer<typeof formSchema>;

interface CreateExchangeModalProps {
  purchaseReturn: PurchaseReturn;
  onSuccess: () => void;
}

export default function CreateExchangeModal({ purchaseReturn, onSuccess }: CreateExchangeModalProps) {
  const { can } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [poDetails, setPoDetails] = useState<PurchaseOrderDetailForSelect[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  // Permission check - only users with edit permission can create exchanges
  const canCreateExchange = can('edit');

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      returned_item_return: purchaseReturn.id,
      new_purchased_item: "",
    },
  });

  const { isSubmitting } = form.formState;

  // Fetch potential replacement items when the modal is opened
  useEffect(() => {
    if (isOpen && canCreateExchange) {
      const fetchPODetails = async () => {
        setIsLoadingItems(true);
        try {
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
  }, [isOpen, canCreateExchange]);

  const onSubmit = async (values: FormData) => {
    if (!canCreateExchange) {
      toast.error("You don't have permission to create purchase exchanges.");
      return;
    }

    try {
      const payload = {
        returned_item_return: values.returned_item_return,
        new_purchased_item: parseInt(values.new_purchased_item, 10),
      };

      await createPurchaseExchange(payload);

      toast.success("Exchange recorded successfully!", {
        description: "The supplier balance has been updated.",
      });

      onSuccess();
      setIsOpen(false);
      form.reset();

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

  // Don't show trigger button if user doesn't have permission
  if (!canCreateExchange) {
    return null;
  }

  // Check if return is approved
  const isReturnApproved = purchaseReturn.status === 'approved';

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          disabled={!isReturnApproved}
          variant="outline"
        >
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

        {/* Status warning if return is not approved */}
        {!isReturnApproved && (
          <Alert variant="destructive">
            <ShieldX className="h-4 w-4" />
            <AlertDescription>
              This return claim must be approved before creating an exchange.
              Current status: {purchaseReturn.status.replace(/_/g, " ")}
            </AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                    disabled={!isReturnApproved || isLoadingItems || isSubmitting}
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
                <Button type="button" variant="ghost" disabled={isSubmitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={!isReturnApproved || isLoadingItems || isSubmitting}
              >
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