"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useForm, useFieldArray, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast, Toaster } from "sonner";
import { useRouter } from "next/navigation";
import { GoodsReceiptNote, UpdateGrnPayload, ApproveGRNResponse } from "../types/GRNTypes";
import { updateGrn, approveGRN, reviewGRN } from "../actions/GRNactions";
import { Card,CardHeader,CardTitle,CardContent,CardDescription,CardFooter,} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { Form, FormControl, FormItem, FormMessage } from "@/components/ui/form";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,} from "@/components/ui/alert-dialog";
import { ArrowLeft,Calendar,User,CheckCircle2,Save,PackageX,PackageCheck,ListChecks,} from "lucide-react";

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  try {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch (error) {
    console.error("Invalid date string for formatDate:", dateString);
    return "Invalid Date";
  }
};

interface GoodsReceiptNotesDetailPageProps {
  initialGrnData: GoodsReceiptNote;
}

// --- CHANGE 1: Create a more powerful Zod schema with superRefine ---
// This schema will now enforce that received + damaged must equal ordered.
const createGrnFormSchema = (originalItems: GoodsReceiptNote['items']) => 
  z.object({
    notes: z.string().nullish(),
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

      if (!originalItem) return; // Should not happen in a real scenario

      const totalAccountedFor = formItem.quantity_received + formItem.quantity_damaged;
      
      if (totalAccountedFor !== originalItem.ordered_quantity) {
        // Add a custom error message to the field. This will be displayed by the <FormMessage /> component.
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [`items`, index, 'quantity_received'],
          message: `Total must equal Ordered Qty (${originalItem.ordered_quantity})`,
        });
        // Also add it to the damaged field for better visibility
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [`items`, index, 'quantity_damaged'],
            message: `Total must equal Ordered Qty (${originalItem.ordered_quantity})`,
        });
      }
    });
  });

// We infer the type from the base schema, not the function.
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

  const poNumber = grn.purchase_order_details.order_number;
  
  // --- CHANGE 2: Generate the schema dynamically with the initial data ---
  const grnFormSchema = useMemo(() => createGrnFormSchema(initialGrnData.items), [initialGrnData.items]);

  const form = useForm<FormData>({
    // Use the new dynamic schema for validation
    resolver: zodResolver(grnFormSchema),
    defaultValues: {
      notes: grn.notes || null,
      items: grn.items.map((item) => ({
        id: item.id,
        quantity_received: item.quantity_received,
        quantity_damaged: item.quantity_damaged,
      })),
    },
    mode: "onChange", // Important for live feedback
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "items",
    keyName: "rhfId",
  });

  const handleSaveChanges: SubmitHandler<FormData> = async (data) => {
    // ... handler logic remains the same
    if (!isPending) {
      toast.error("Cannot save changes", {
        description: "GRN is not in pending status.",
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
      setGrn(updatedGrn);
      form.reset({
        notes: updatedGrn.notes || null,
        items: updatedGrn.items.map((item) => ({
          id: item.id,
          quantity_received: item.quantity_received,
          quantity_damaged: item.quantity_damaged,
        })),
      });
      toast.success("Changes saved successfully!", { id: toastId });
    } catch (error: any) {
      console.error("Failed to save changes:", error);
      // The backend error message will now be very specific
      toast.error("Failed to save changes.", {
        id: toastId,
        description: error.message,
      });
    }
  };

  const handleReview = async () => {
    // ... handler logic remains the same
    setIsReviewAlertOpen(false);

    const isValid = await form.trigger();
    if (!isValid) {
      toast.error("Validation Errors", {
        description:
          "Please correct all form errors before marking as reviewed.",
      });
      return;
    }

    const toastId = toast.loading("Marking GRN as reviewed...");
    try {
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
      setGrn((prev) => ({ ...prev, status: "reviewed" }));
      toast.success("GRN marked as reviewed successfully!", { id: toastId });
      router.refresh();
    } catch (error: any) {
      console.error("Failed to mark GRN as reviewed:", error);
      toast.error("Failed to mark GRN as reviewed.", {
        id: toastId,
        description: error.message,
      });
    }
  };

  const handleApprove = async (createReturn: boolean) => {
    // ... handler logic remains the same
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

      setGrn((prev) => ({ ...prev, status: "approved" }));

      let successMessage = "Receipt approved successfully!";
      if (approveResponse.return_claim_created) {
        successMessage = "Receipt approved and return claim created!";
        if (approveResponse.discrepancy_details && approveResponse.discrepancy_details.length > 0) {
          successMessage += `\nDetails:\n- ${approveResponse.discrepancy_details.join('\n- ')}`;
        }
      } else if (approveResponse.discrepancies_found && !approveResponse.return_claim_created) {
         successMessage = "Receipt approved. Discrepancies were noted but no return claim was created.";
         if (approveResponse.discrepancy_details && approveResponse.discrepancy_details.length > 0) {
            successMessage += `\nDetails:\n- ${approveResponse.discrepancy_details.join('\n- ')}`;
         }
      }

      toast.success(successMessage, { id: toastId, duration: 5000 });
      router.refresh();
    } catch (error: any) {
      console.error("Failed to approve receipt:", error);
      toast.error("Failed to approve receipt.", {
        id: toastId,
        description: error.message,
      });
    }
  };
  
  const watchedItems = form.watch("items");
  const totalReceived = watchedItems.reduce(
    (acc, item) => acc + (item.quantity_received || 0),
    0
  );
  const totalDamaged = watchedItems.reduce(
    (acc, item) => acc + (item.quantity_damaged || 0),
    0
  );
  const totalOrdered = grn.items.reduce(
    (acc, item) => acc + (item.ordered_quantity || 0),
    0
  );

  const hasDiscrepancies = useMemo(() => {
    return watchedItems.some((formItem) => {
      const originalItem = grn.items.find((item) => item.id === formItem.id);
      if (!originalItem) return false;
      
      const totalAccountedFor = formItem.quantity_received + formItem.quantity_damaged;

      // A business "discrepancy" means items are missing OR damaged.
      // This is different from our validation rule, which just ensures all items are accounted for.
      return (
        totalAccountedFor !== originalItem.ordered_quantity || // Should be caught by validation, but good to have
        formItem.quantity_damaged > 0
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
    <div className="w-full max-w-6xl mx-auto mt-8 bg-background text-foreground">
      <Toaster richColors position="top-right" />
      <div className="flex justify-between items-center mb-6">
        <div>
          <Button asChild variant="outline" size="sm" className="mb-4">
            <Link href="/inventory/grn">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to All GRNs
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Goods Receipt Note #{grn.id}</h1>
          <p className="text-muted-foreground mt-1">
            For PO{" "}
            <Link
              href={`/purchasing/orders/${grn.purchase_order_details.id}`}
              className="font-semibold text-primary hover:underline"
            >
              {poNumber}
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isPending && (
            // --- CHANGE 3: Update the disabled logic for the "Mark as Reviewed" button ---
            <Button
              onClick={() => setIsReviewAlertOpen(true)}
              disabled={
                form.formState.isSubmitting || // Disabled during submission
                !form.formState.isDirty ||   // Disabled if no changes are made
                !form.formState.isValid     // Disabled if form is invalid (quantities don't match)
              }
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
          {/* GRN Summary Card (No changes here) */}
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
                Status
              </div>
              <div className="flex items-center">
                <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Received At:</span>{" "}
                {formatDate(grn.received_at)}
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
                {grn.purchase_order_details?.supplier_name || "N/A"}
              </div>
              <div className="flex items-center">
                <span className="font-medium">Estimated Delivery:</span>{" "}
                {formatDate(
                  grn.purchase_order_details?.estimated_delivery_date
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Notes Card (No changes here) */}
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
                    disabled={isApproved}
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </CardContent>
          </Card>
          
          {/* Items Card (The visual part has changes to handle validation errors) */}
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
                    if (!originalItem) return null; // Should not happen

                    const watchedItem = watchedItems[index];
                    const totalAccountedFor = (watchedItem?.quantity_received || 0) + (watchedItem?.quantity_damaged || 0);
                    
                    // A row is invalid if the form state has an error for this specific item
                    const isRowInvalid = form.formState.errors.items?.[index];

                    return (
                      <TableRow
                        key={field.rhfId}
                        // The row will have a red ring if it's invalid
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
                                disabled={!isPending}
                                className="text-center"
                                min={0}
                              />
                            </FormControl>
                            {/* FormMessage will now display our custom error from Zod */}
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
                                disabled={!isPending}
                                className="text-center"
                                min={0}
                              />
                            </FormControl>
                            {/* It will also display the same error here if present */}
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
              {/* Totals Section (No changes) */}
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
              {isPending && form.formState.isDirty && (
                <Button
                  type="submit"
                  disabled={
                    form.formState.isSubmitting || !form.formState.isValid
                  }
                >
                  <Save className="mr-2 h-4 w-4" /> Save Changes
                </Button>
              )}
            </CardFooter>
          </Card>
        </form>
      </Form>
      
      {/* Alert Dialogs (No changes here) */}
      <AlertDialog
        open={isApproveAlertOpen}
        onOpenChange={setIsApproveAlertOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this Goods Receipt?</AlertDialogTitle>
            <AlertDialogDescription>
              This will finalize the receipt and update stock levels.{" "}
              {hasDiscrepancies && (
                <span className="font-medium text-red-600 dark:text-red-400">
                  There are currently discrepancies (damaged items)
                  in the quantities.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button onClick={() => handleApprove(false)}>Approve</Button>
            </AlertDialogAction>
            {hasDiscrepancies && (
              <AlertDialogAction asChild>
                <Button onClick={() => handleApprove(true)}>
                  Approve & Create Return
                </Button>
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={isReviewAlertOpen} onOpenChange={setIsReviewAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Mark this Goods Receipt as Reviewed?
            </AlertDialogTitle>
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