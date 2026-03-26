// app\(protected)\Inventory\grn\[id]\grn-detail-client.tsx

"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useForm, useFieldArray, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast, Toaster } from "sonner";
import { useRouter } from "next/navigation";
import { GoodsReceiptNote, UpdateGrnPayload, ApproveGRNResponse } from "../types/GRNTypes";
import { updateGrn, approveGRN, reviewGRN } from "../actions/GRNactions";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormItem, FormMessage } from "@/components/ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowLeft, Calendar, User, CheckCircle2, Save, PackageX, PackageCheck, ListChecks, Clock } from "lucide-react";

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  try {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (error) {
    console.error("Invalid date string for formatDate:", dateString);
    return "Invalid Date";
  }
};

interface GoodsReceiptNotesDetailPageProps {
  initialGrnData: GoodsReceiptNote;
}

// Validation schema
const createGrnFormSchema = (originalItems: GoodsReceiptNote['items']) => 
  z.object({
    notes: z.string().nullable().optional(),
    items: z.array(
      z.object({
        id: z.number(),
        quantity_received: z.number().int().min(0, "Cannot be negative"),
        quantity_damaged: z.number().int().min(0, "Cannot be negative"),
      })
    ),
  }).superRefine((data, ctx) => {
    data.items.forEach((formItem, index) => {
      const originalItem = originalItems.find(item => item.id === formItem.id);
      if (!originalItem) return;

      const totalAccountedFor = formItem.quantity_received + formItem.quantity_damaged;
      
      if (totalAccountedFor > originalItem.ordered_quantity) {
        const message = `Total cannot exceed Ordered Qty (${originalItem.ordered_quantity})`;
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [`items`, index, 'quantity_received'],
          message: message,
        });
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [`items`, index, 'quantity_damaged'],
            message: message,
        });
      }
    });
  });

type FormData = z.infer<ReturnType<typeof createGrnFormSchema>>;

export default function GoodsReceiptNotesDetailPage({
  initialGrnData,
}: GoodsReceiptNotesDetailPageProps) {
  const router = useRouter();
  const [grn, setGrn] = useState<GoodsReceiptNote>(initialGrnData);
  const [isApproveAlertOpen, setIsApproveAlertOpen] = useState(false);
  const [isReviewAlertOpen, setIsReviewAlertOpen] = useState(false);

  const isPending = grn.status === "pending";
  const isReviewed = grn.status === "reviewed";
  const isApproved = grn.status === "approved";
  
  // Allow editing if status is pending OR reviewed, but NOT approved
  const isEditable = isPending || isReviewed; 

  // Get PO number from either direct property or serializer field
  const poNumber = grn.purchase_order?.order_number || grn.purchase_order_number || "N/A";
  const poId = grn.purchase_order?.id;
  
  const grnFormSchema = useMemo(() => createGrnFormSchema(initialGrnData.items), [initialGrnData.items]);

  const form = useForm<FormData>({
    resolver: zodResolver(grnFormSchema),
    defaultValues: {
      notes: grn.notes || null,
      items: grn.items.map((item) => ({
        id: item.id,
        quantity_received: item.quantity_received,
        quantity_damaged: item.quantity_damaged,
      })),
    },
    mode: "onChange",
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "items",
    keyName: "rhfId",
  });

  // Reset form when initial data changes
  useEffect(() => {
    form.reset({
      notes: grn.notes || null,
      items: grn.items.map((item) => ({
        id: item.id,
        quantity_received: item.quantity_received,
        quantity_damaged: item.quantity_damaged,
      })),
    });
  }, [grn, form]);

  const handleSaveChanges: SubmitHandler<FormData> = async (data) => {
    if (!isEditable) {
      toast.error("Cannot save changes", {
        description: "GRN must be in 'pending' or 'reviewed' status to edit.",
      });
      return;
    }

    const payload: UpdateGrnPayload = {
      notes: data.notes || null,
      items: data.items.map((formItem) => ({
        id: formItem.id,
        quantity_received: formItem.quantity_received,
        quantity_damaged: formItem.quantity_damaged,
      })),
    };

    const toastId = toast.loading("Saving changes...");
    try {
      const updatedGrn = await updateGrn(grn.id, payload);
      
      // If we saved changes while status was 'reviewed', the backend might keep it as reviewed
      // or revert to pending based on your business logic
      // Your backend doesn't auto-revert, so we just update with the response
      setGrn(updatedGrn);
      
      toast.success("Changes saved successfully!", { id: toastId });
      
      // Refresh to update any server-side data
      router.refresh();

    } catch (error: any) {
      console.error("Failed to save changes:", error);
      toast.error("Failed to save changes.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    }
  };

  const handleReview = async () => {
    setIsReviewAlertOpen(false);

    const isValid = await form.trigger();
    if (!isValid) {
      toast.error("Validation Errors", {
        description: "Please correct all form errors before marking as reviewed.",
      });
      return;
    }

    const toastId = toast.loading("Marking GRN as reviewed...");
    try {
      // Save any pending changes first
      if (form.formState.isDirty) {
        const currentData = form.getValues();
        const payload: UpdateGrnPayload = {
          notes: currentData.notes || null,
          items: currentData.items.map((formItem) => ({
            id: formItem.id,
            quantity_received: formItem.quantity_received,
            quantity_damaged: formItem.quantity_damaged,
          })),
        };
        await updateGrn(grn.id, payload);
      }

      await reviewGRN(grn.id);
      
      // Update local state with reviewed status
      setGrn((prev) => ({ 
        ...prev, 
        status: "reviewed",
        reviewed_by: { id: 0, full_name: "You" } as any, // You might want to fetch the actual user
        reviewed_at: new Date().toISOString(),
      }));
      
      toast.success("GRN marked as reviewed successfully!", { id: toastId });
      router.refresh();
    } catch (error: any) {
      console.error("Failed to mark GRN as reviewed:", error);
      toast.error("Failed to mark GRN as reviewed.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    }
  };

  const handleApprove = async (createReturn: boolean) => {
    setIsApproveAlertOpen(false);
    
    const isValid = await form.trigger();
    if (!isValid) {
      toast.error("Validation Errors", {
        description: "Please correct all form errors before approving.",
      });
      return;
    }

    const toastId = toast.loading("Saving and approving receipt...");
    try {
      // Save any pending changes first
      if (form.formState.isDirty) {
        const currentData = form.getValues();
        const payload: UpdateGrnPayload = {
          notes: currentData.notes || null,
          items: currentData.items.map((formItem) => ({
              id: formItem.id,
              quantity_received: formItem.quantity_received,
              quantity_damaged: formItem.quantity_damaged,
            })),
        };
        await updateGrn(grn.id, payload);
      }

      const approveResponse: ApproveGRNResponse = await approveGRN(grn.id, {
        createReturnForDiscrepancies: createReturn,
      });

      // Update local state
      setGrn((prev) => ({ 
        ...prev, 
        status: "approved",
        approved_at: new Date().toISOString(),
      }));

      // Construct success message based on response
      let successMessage = "Receipt approved successfully!";
      if (approveResponse.return_claim_created) {
        successMessage = "Receipt approved and return claim created!";
        if (approveResponse.discrepancy_details && approveResponse.discrepancy_details.length > 0) {
          successMessage = `Receipt approved and return claim created for: ${approveResponse.discrepancy_details.join(', ')}`;
        }
      } else if (approveResponse.discrepancies_found) {
         successMessage = "Receipt approved. Discrepancies were noted but no return claim was created.";
         if (approveResponse.discrepancy_details && approveResponse.discrepancy_details.length > 0) {
            successMessage = `Receipt approved. Discrepancies noted: ${approveResponse.discrepancy_details.join(', ')}`;
         }
      }

      toast.success(successMessage, { id: toastId, duration: 5000 });
      router.refresh();
    } catch (error: any) {
      console.error("Failed to approve receipt:", error);
      toast.error("Failed to approve receipt.", {
        id: toastId,
        description: error.message || "Please try again.",
      });
    }
  };
  
  const watchedItems = form.watch("items");
  const totalReceived = watchedItems?.reduce(
    (acc, item) => acc + (item?.quantity_received || 0),
    0
  ) || 0;
  
  const totalDamaged = watchedItems?.reduce(
    (acc, item) => acc + (item?.quantity_damaged || 0),
    0
  ) || 0;
  
  const totalOrdered = grn.items?.reduce(
    (acc, item) => acc + (item.ordered_quantity || 0),
    0
  ) || 0;

  const hasDiscrepancies = useMemo(() => {
    if (!watchedItems || !grn.items) return false;
    
    return watchedItems.some((formItem) => {
      const originalItem = grn.items.find((item) => item.id === formItem?.id);
      if (!originalItem) return false;
      
      const totalAccountedFor = (formItem?.quantity_received || 0) + (formItem?.quantity_damaged || 0);
      return (
        totalAccountedFor !== originalItem.ordered_quantity ||
        (formItem?.quantity_damaged || 0) > 0
      );
    });
  }, [grn.items, watchedItems]);

  const getStatusBadgeVariant = (
    status: GoodsReceiptNote["status"]
  ): "default" | "secondary" | "destructive" | "outline" | null | undefined => {
    switch (status) {
      case "pending": return "default";
      case "reviewed": return "secondary";
      case "approved": return "outline";
      default: return "secondary";
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />
      <div className="flex justify-between items-center mb-6">
        <div>
          <Button asChild variant="outline" size="sm" className="mb-4">
            <Link href="/Inventory/grn">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to All GRNs
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Goods Receipt Note #{grn.id}</h1>
          <p className="text-muted-foreground mt-1">
            For PO{" "}
            {poId ? (
              <Link
                href={`/purchasing/orders/${poId}`}
                className="font-semibold text-primary hover:underline"
              >
                {poNumber}
              </Link>
            ) : (
              <span className="font-semibold">{poNumber}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isPending && (
            <Button
              onClick={() => setIsReviewAlertOpen(true)}
              disabled={form.formState.isSubmitting || !form.formState.isValid}
            >
              <ListChecks className="mr-2 h-4 w-4" /> Mark as Reviewed
            </Button>
          )}
          {isReviewed && (
            <Button
              onClick={() => setIsApproveAlertOpen(true)}
              disabled={form.formState.isSubmitting || !form.formState.isValid}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" /> Approve
            </Button>
          )}
        </div>
      </div>
      
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSaveChanges)}
          className="space-y-6"
        >
          <Card>
            <CardHeader>
              <CardTitle>GRN Summary</CardTitle>
              <CardDescription>
                Overview of the Goods Receipt Note.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center">
                <Badge
                  variant={getStatusBadgeVariant(grn.status)}
                  className="capitalize mr-2"
                >
                  {grn.status}
                </Badge>
                <span>Status</span>
              </div>
              
              {/* Updated to use created_at instead of received_at */}
              <div className="flex items-center">
                <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Created At:</span>{" "}
                {formatDate(grn.created_at)}
              </div>
              
              <div className="flex items-center">
                <User className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Received By:</span>{" "}
                {grn.received_by?.full_name || "N/A"}
              </div>
              
              <div className="flex items-center">
                <User className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Reviewed By:</span>{" "}
                {grn.reviewed_by?.full_name || "N/A"}
              </div>
              
              <div className="flex items-center">
                <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Reviewed At:</span>{" "}
                {formatDate(grn.reviewed_at)}
              </div>
              
              <div className="flex items-center">
                <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Approved At:</span>{" "}
                {formatDate(grn.approved_at)}
              </div>
              
              <div className="flex items-center">
                <span className="font-medium">Supplier:</span>{" "}
                {grn.supplier_name || grn.purchase_order?.supplier?.supplier_name || "N/A"}
              </div>
              
              <div className="flex items-center">
                <span className="font-medium">Warehouse:</span>{" "}
                {grn.warehouse_name || grn.purchase_order?.warehouse?.warehouse_name || "N/A"}
              </div>
              
              {/* Add updated_at if needed */}
              <div className="flex items-center text-muted-foreground text-xs">
                <span className="font-medium">Last Updated:</span>{" "}
                {formatDate(grn.updated_at)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
              <CardDescription>
                Any remarks or comments for this GRN.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormItem>
                <FormControl>
                  <Textarea
                    {...form.register("notes")}
                    placeholder="Add notes..."
                    disabled={isApproved} // Notes can only be edited if NOT approved (Pending/Reviewed)
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items Received</CardTitle>
              <CardDescription>
                Account for all ordered items by entering quantities received and damaged.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="w-[120px] text-center">
                      Ordered
                    </TableHead>
                    <TableHead className="w-[120px] text-center">
                      Received
                    </TableHead>
                    <TableHead className="w-[120px] text-center">
                      Damaged
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((field, index) => {
                    const originalItem = grn.items.find((item) => item.id === field.id);
                    if (!originalItem) return null;

                    const isRowInvalid = !!form.formState.errors.items?.[index];

                    return (
                      <TableRow
                        key={field.rhfId}
                        className={
                          isRowInvalid
                            ? "bg-red-50 ring-1 ring-red-200 dark:bg-red-950 dark:ring-red-800"
                            : ""
                        }
                      >
                        <TableCell className="font-medium">
                          {originalItem.product_name}
                        </TableCell>
                        <TableCell>{originalItem.product_sku}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">
                            {originalItem.ordered_quantity}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                {...form.register(
                                  `items.${index}.quantity_received`,
                                  { valueAsNumber: true }
                                )}
                                disabled={!isEditable || isApproved}
                                className="text-center"
                                min={0}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        </TableCell>
                        <TableCell>
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                {...form.register(
                                  `items.${index}.quantity_damaged`,
                                  { valueAsNumber: true }
                                )}
                                disabled={!isEditable || isApproved}
                                className="text-center"
                                min={0}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-t pt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full sm:w-auto">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-blue-500" />
                  <span className="font-semibold">Total Ordered:</span>{" "}
                  {totalOrdered}
                </div>
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-green-500" />
                  <span className="font-semibold">Total Received:</span>{" "}
                  {totalReceived}
                </div>
                <div className="flex items-center gap-2">
                  <PackageX className="h-4 w-4 text-red-500" />
                  <span className="font-semibold">Total Damaged:</span>{" "}
                  {totalDamaged}
                </div>
              </div>
              
              {/* Only show Save button if we are in an editable state AND the form has changes */}
              {isEditable && form.formState.isDirty && (
                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting || !form.formState.isValid}
                >
                  <Save className="mr-2 h-4 w-4" /> Save Changes
                </Button>
              )}
            </CardFooter>
          </Card>
        </form>
      </Form>

      {/* Approval Modal */}
      <AlertDialog open={isApproveAlertOpen} onOpenChange={setIsApproveAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this Goods Receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              This will finalize the receipt and update stock levels.{" "}
              {hasDiscrepancies && (
                <span className="font-medium text-red-600 dark:text-red-400 block mt-2">
                  ⚠️ There are currently discrepancies (damaged or missing items) in the quantities.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
            <AlertDialogCancel asChild>
              <Button variant="outline" className="w-full sm:w-auto">Cancel</Button>
            </AlertDialogCancel>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <AlertDialogAction asChild>
                <Button onClick={() => handleApprove(false)} className="w-full sm:w-auto">
                  Approve Only
                </Button>
              </AlertDialogAction>
              {hasDiscrepancies && (
                <AlertDialogAction asChild>
                  <Button onClick={() => handleApprove(true)} variant="default" className="w-full sm:w-auto">
                    Approve & Create Return
                  </Button>
                </AlertDialogAction>
              )}
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Review Modal */}
      <AlertDialog open={isReviewAlertOpen} onOpenChange={setIsReviewAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this Goods Receipt as Reviewed?</AlertDialogTitle>
            <AlertDialogDescription>
              This action confirms that goods have been physically checked and
              quantities are accurate. The GRN will then be ready for final
              approval.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReview}>
              Mark as Reviewed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}