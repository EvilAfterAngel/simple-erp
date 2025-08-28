//app\inventory\returnorexchange\returns\create\page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowLeft, Save } from "lucide-react";
import { createPurchaseReturn } from "../../actions/PRactions";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Toaster, toast } from "sonner";


// A simplified type for the Purchase Order dropdown
interface PurchaseOrder {
  id: number;
  order_number: string;
  supplier: {
    supplier_name: string;
  };
}

// Zod schema for form validation
const formSchema = z.object({
  purchase_order: z.string().min(1, "A Purchase Order must be selected."),
  notes: z.string().optional(),
});

export default function PurchaseReturnCreatePage() {
  const router = useRouter();
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [isLoadingPOs, setIsLoadingPOs] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      purchase_order: "",
      notes: "",
    },
  });

  // Fetch eligible Purchase Orders for the dropdown
  useEffect(() => {
    const fetchPurchaseOrders = async () => {
      setIsLoadingPOs(true);
      setError(null);
      try {
        const accessToken = await getValidAccessToken();
        if (!accessToken) throw new Error("Authentication failed.");
        
        // Fetch only 'completed' orders, as they are the most likely candidates for returns.
        const url = `${API_BASE_URL}inventory/purchase-orders/?status=completed&page_size=1000`; // Fetch a large number
        
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          cache: 'no-store',
        });
        
        if (!response.ok) {
            throw new Error(`Failed to fetch Purchase Orders: ${response.statusText}`);
        }
        
        const data = await response.json();
        setPurchaseOrders(data.results || []);

      } catch (err: any) {
        console.error("Failed to load purchase orders:", err);
        setError("Could not load Purchase Orders. Please try again later.");
        toast.error("Failed to load Purchase Orders", { description: err.message });
      } finally {
        setIsLoadingPOs(false);
      }
    };
    
    fetchPurchaseOrders();
  }, []);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      const payload = {
        purchase_order: parseInt(values.purchase_order, 10),
        notes: values.notes,
      };

      const newReturn = await createPurchaseReturn(payload);

      toast.success("Purchase Return created successfully!", {
        description: `You will now be redirected to add items to Return #${newReturn.id}.`,
      });

      // Redirect to the detail page to add items
      router.push(`/inventory/returnorexchange/PurchaseReturn/${newReturn.id}`);
      
    } catch (err: any) {
      console.error("Failed to create purchase return:", err);
      toast.error("Creation Failed", { description: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4 bg-background text-foreground">
      <Toaster />
      <div className="flex items-center gap-4 mb-6">
        <Button onClick={() => router.back()} variant="outline" size="icon">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
            <h1 className="text-3xl font-bold">Create New Purchase Return</h1>
            <p className="text-muted-foreground">
                Start a claim for a received Purchase Order.
            </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Return Information</CardTitle>
          <CardDescription>
            Select the Purchase Order you are creating a return claim for. You can add specific items after creation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="purchase_order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purchase Order</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingPOs || isSubmitting}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingPOs ? "Loading orders..." : "Select a completed Purchase Order"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {isLoadingPOs ? (
                          <div className="flex items-center justify-center p-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                          </div>
                        ) : purchaseOrders.length > 0 ? (
                          purchaseOrders.map((po) => (
                            <SelectItem key={po.id} value={po.id.toString()}>
                              {po.order_number} - {po.supplier.supplier_name}
                            </SelectItem>
                          ))
                        ) : (
                          <div className="p-2 text-center text-sm text-muted-foreground">
                            No completed Purchase Orders found.
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add any general notes about this return claim, e.g., 'Box was damaged upon arrival'."
                        className="resize-none"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {error && <p className="text-sm font-medium text-destructive">{error}</p>}

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={isSubmitting || isLoadingPOs}>
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {isSubmitting ? "Creating..." : "Create and Continue"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}