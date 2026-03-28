//app\(protected)\Inventory\returnorexchange\returns\create\page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft, Save, PlusCircle, Trash2, ShieldX } from "lucide-react";
import { createPurchaseReturn } from "../../actions/PRactions";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Toaster, toast } from "sonner";
import { purchaseReturnFormSchema, PurchaseReturnFormValues } from "../../types/PRtype";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

interface PODetail {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
}

interface FullPurchaseOrder {
  id: number;
  order_number: string;
  supplier: { supplier_name: string };
  details: PODetail[];
}

export default function PurchaseReturnCreatePage() {
  const router = useRouter();
  const { can, loading: authLoading } = useAuth();
  const [purchaseOrders, setPurchaseOrders] = useState<FullPurchaseOrder[]>([]);
  const [selectedPO, setSelectedPO] = useState<FullPurchaseOrder | null>(null);
  const [isLoadingPOs, setIsLoadingPOs] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Permission checks
  const canCreate = can('add');
  const canView = can('view');

  const form = useForm<PurchaseReturnFormValues>({
    resolver: zodResolver(purchaseReturnFormSchema),
    defaultValues: {
      purchase_order: "",
      notes: "",
      details: [],
      temp_product: "",
      temp_quantity: "",
      temp_reason: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "details",
  });

  useEffect(() => {
    const fetchPurchaseOrders = async () => {
      if (!canView) {
        setIsLoadingPOs(false);
        return;
      }

      setIsLoadingPOs(true);
      try {
        const accessToken = await getValidAccessToken();
        if (!accessToken) throw new Error("Authentication failed.");
        const url = `${API_BASE_URL}v2/purchase-orders/?status=completed&page_size=1000`;
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`Failed to fetch POs: ${response.statusText}`);
        const data = await response.json();
        setPurchaseOrders(data.results || []);
      } catch (err: any) {
        toast.error("Failed to load Purchase Orders", { description: err.message });
      } finally {
        setIsLoadingPOs(false);
      }
    };

    if (!authLoading) {
      fetchPurchaseOrders();
    }
  }, [canView, authLoading]);

  const handlePOChange = async (poId: string) => {
    if (!canCreate) {
      toast.error("You don't have permission to create purchase returns.");
      return;
    }

    form.setValue("purchase_order", poId);
    form.setValue("details", []);
    setSelectedPO(null);
    if (!poId) return;

    try {
      const accessToken = await getValidAccessToken();
      const url = `${API_BASE_URL}v2/purchase-orders/${poId}/`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(`Failed to fetch PO details`);
      const data: FullPurchaseOrder = await response.json();
      setSelectedPO(data);
    } catch (err: any) {
      toast.error("Failed to load PO details", { description: err.message });
    }
  };

  const addItemToReturn = () => {
    if (!canCreate) {
      toast.error("You don't have permission to add items to return.");
      return;
    }

    const productId = form.getValues("temp_product");
    const quantity = parseInt(form.getValues("temp_quantity") || "0", 10);
    const reason = form.getValues("temp_reason");

    if (!productId || !quantity || !reason) {
      toast.warning("Please select a product, quantity, and reason.");
      return;
    }

    const productDetail = selectedPO?.details.find(d => d.product.toString() === productId);
    if (!productDetail) return;

    if (quantity > productDetail.quantity) {
      toast.error("Validation Error", {
        description: `Return quantity (${quantity}) cannot exceed ordered quantity (${productDetail.quantity}).`
      });
      return;
    }

    const isAlreadyAdded = fields.some(field => field.product.toString() === productId);
    if (isAlreadyAdded) {
      toast.warning("This product has already been added to the return list.");
      return;
    }

    append({
      product: productDetail.product,
      product_name: productDetail.product_name,
      quantity: quantity,
      reason: reason,
      max_quantity: productDetail.quantity,
    });

    form.setValue("temp_product", "");
    form.setValue("temp_quantity", "");
    form.setValue("temp_reason", "");
  };

  const onSubmit = async (values: PurchaseReturnFormValues) => {
    // Check create permission
    if (!canCreate) {
      toast.error("You don't have permission to create purchase returns.");
      return;
    }

    setIsSubmitting(true);
    try {
      const purchaseOrderId = parseInt(values.purchase_order, 10);
      if (isNaN(purchaseOrderId)) {
        throw new Error("Invalid purchase order ID");
      }

      const payload = {
        purchase_order: purchaseOrderId,
        notes: values.notes,
        details: values.details.map(item => ({
          product: item.product,
          quantity: item.quantity,
          reason: item.reason,
        })),
      };

      const newReturn = await createPurchaseReturn(payload);

      toast.success("Purchase Return created successfully!", {
        description: `Return claim #${newReturn.id} has been created.`,
      });

      router.push(`/Inventory/returnorexchange/returns/${newReturn.id}`);

    } catch (err: any) {
      const errorMsg = err.message || "An unknown error occurred.";
      toast.error("Creation Failed", { description: errorMsg });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Access denied for create
  if (!canCreate) {
    return (
      <div className="w-full max-w-4xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
            <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
            <p className="text-red-600 dark:text-red-400">
              You do not have permission to create purchase returns.
            </p>
            <Link href="/Inventory/returnorexchange">
              <Button variant="outline">Back to Returns</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4">
      <Toaster />
      <div className="flex items-center gap-4 mb-6">
        <Button onClick={() => router.back()} variant="outline" size="icon">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create New Purchase Return</h1>
          <p className="text-muted-foreground">Start a claim for a received Purchase Order.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader><CardTitle>1. Select Purchase Order</CardTitle></CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="purchase_order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purchase Order</FormLabel>
                    <Select
                      onValueChange={handlePOChange}
                      defaultValue={field.value}
                      disabled={isLoadingPOs || isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingPOs ? "Loading orders..." : "Select a completed PO"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {purchaseOrders.map((po) => (
                          <SelectItem key={po.id} value={po.id.toString()}>
                            {po.order_number} - {po.supplier.supplier_name}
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

          {selectedPO && (
            <Card>
              <CardHeader><CardTitle>2. Add Items to Return</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <FormField
                    control={form.control}
                    name="temp_product"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Product</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a product from the PO" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {selectedPO.details.map(d => (
                              <SelectItem key={d.product} value={d.product.toString()}>
                                {d.product_name} (Ordered: {d.quantity})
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
                            {...field}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="temp_reason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reason</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select reason" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="damaged">Damaged on Arrival</SelectItem>
                            <SelectItem value="short_shipped">Short Shipped</SelectItem>
                            <SelectItem value="wrong_item">Wrong Item Received</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex justify-end mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addItemToReturn}
                    disabled={!canCreate}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Item
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {fields.length > 0 && (
            <Card>
              <CardHeader><CardTitle>3. Items to be Returned</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.product_name}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell className="capitalize">{item.reason?.replace(/_/g, " ")}</TableCell>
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

          <Card>
            <CardHeader><CardTitle>4. Final Details</CardTitle></CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add any general notes about this return claim..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end pt-6">
                <Button type="submit" disabled={isSubmitting || isLoadingPOs}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {isSubmitting ? "Saving..." : "Save Return Claim"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}