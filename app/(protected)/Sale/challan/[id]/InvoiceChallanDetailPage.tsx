"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, Plus, FileText, Loader2, AlertCircle, X, Printer } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import Link from 'next/link';
import { cn } from "@/lib/utils";

// Assuming actions and types exist
import { getChallanItemsByChallan, updateChallanItem, createChallanItem } from '../actions/challanActions';
import { getInvoiceById } from '@/app/(protected)/Sale/invoice/actions/invoiceactions';
import { Challan, ChallanItem, ChallanItemStatus } from '../types/challanTypes';
import { Invoice, InvoiceItem } from '@/app/(protected)/Sale/invoice/types/invoiceType';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatCurrency } from '@/lib/utils/utils';

// --- Type Definitions (Kept for context, assumed correct) ---
interface InvoiceItemSummary extends InvoiceItem {
  deliveredQty: number;
  bookedQty: number;
  remainingQty: number;
  deliverableQty: number;
}

interface EditableChallanItem extends ChallanItem {
  isEditing?: boolean;
  tempQuantity?: number;
  tempStatus?: ChallanItemStatus;
  tempNotes?: string;
  isNew?: boolean;
}

const statusOptions: Array<{ value: ChallanItemStatus; label: string }> = [
  { value: 'BOOKED', label: 'Booked' },
  { value: 'PREPARED', label: 'Prepared' },
  { value: 'IN_TRANSIT', label: 'In Transit' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'BACKORDERED', label: 'Backordered' },
];

const getStatusColor = (status: ChallanItemStatus) => {
  switch (status) {
    case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
    case 'PREPARED': return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
    case 'IN_TRANSIT': return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800';
    case 'BOOKED': return 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
    case 'BACKORDERED': return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
    default: return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
  }
};

interface ChallanDetailPageProps {
  challanData: Challan;
}

const ChallanDetailPage = ({ challanData: initialChallan }: ChallanDetailPageProps) => {
  const router = useRouter();
  const [challan, setChallan] = useState<Challan>(initialChallan);
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  const [challanItems, setChallanItems] = useState<EditableChallanItem[]>([]);
  const [newItemsToAdd, setNewItemsToAdd] = useState<Record<number, { quantity: number, status: ChallanItemStatus, notes: string }>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [maxDeliverableQuantities, setMaxDeliverableQuantities] = useState<Record<number, number>>({});

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [invoiceData, itemsData] = await Promise.all([
        getInvoiceById(initialChallan.invoice.id),
        getChallanItemsByChallan(initialChallan.id),
      ]);
      setInvoice(invoiceData);

      const paidAmount = parseFloat(initialChallan.invoice_paid_amount);

      const { maxQuantities, initialNewItemDefaults } = calculateMaxDeliverable(invoiceData, itemsData, paidAmount);
      setMaxDeliverableQuantities(maxQuantities);
      setNewItemsToAdd(initialNewItemDefaults);

      setChallanItems(itemsData.map(item => ({
        ...item,
        isEditing: false
      })));

    } catch (error) {
      toast.error('Failed to load challan details.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [initialChallan]);

  useEffect(() => {
    if (challan) {
      fetchData();
    }
  }, [fetchData, challan]);

  // --- BUSINESS LOGIC: Calculating Limits ---
  const calculateMaxDeliverable = useCallback((invoiceData: Invoice, currentChallanItems: ChallanItem[], paidAmount: number) => {
    let remainingPaidAmount = paidAmount;
    const maxQuantities: Record<number, number> = {};
    const newItemDefaults: Record<number, { quantity: number, status: ChallanItemStatus, notes: string }> = {};

    const processedItemsValue = currentChallanItems
      .filter(ci => ['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
      .reduce((acc, ci) => {
        const invoiceItem = invoiceData.items.find((ii: InvoiceItem) => ii.id === ci.invoice_item);
        const unitCost = invoiceItem?.unit_cost ? parseFloat(invoiceItem.unit_cost) : 0;
        return acc + (ci.quantity * unitCost);
      }, 0);

    remainingPaidAmount -= processedItemsValue;

    for (const item of invoiceData.items) {
      const unitCost = item.unit_cost ? parseFloat(item.unit_cost) : 0;

      const alreadyOnChallan = currentChallanItems
        .filter(ci => ci.invoice_item === item.id)
        .reduce((sum, ci) => sum + ci.quantity, 0);

      const remainingDeliverable = (item.quantity - item.returned_quantity) - alreadyOnChallan;

      if (unitCost > 0) {
        const maxQtyByPayment = Math.floor(remainingPaidAmount / unitCost);
        maxQuantities[item.id] = Math.max(0, Math.min(maxQtyByPayment, remainingDeliverable));
      } else {
        maxQuantities[item.id] = Math.max(0, remainingDeliverable);
      }

      // Set default for new item addition if it hasn't been added yet
      if (maxQuantities[item.id] > 0 && !currentChallanItems.some(ci => ci.invoice_item === item.id)) {
        newItemDefaults[item.id] = {
          quantity: 1,
          status: 'BOOKED',
          notes: ''
        };
      }
    }

    setMaxDeliverableQuantities(maxQuantities);
    return { maxQuantities, initialNewItemDefaults: newItemDefaults };
  }, []);

  // --- BATCH OPERATIONS ---

  const isDirty = useMemo(() => {
    const existingChanges = challanItems.some(item =>
      item.isEditing ||
      item.tempQuantity !== item.quantity ||
      item.tempStatus !== item.status ||
      item.tempNotes !== item.notes
    );

    const newChanges = Object.keys(newItemsToAdd).length > 0;
    return existingChanges || newChanges;
  }, [challanItems, newItemsToAdd]);

  // --- GLOBAL SAVE HANDLER ---
  const handleGlobalSave = async () => {
    if (!isDirty) return;

    setIsSaving('global');

    try {
      const updatePromises: Promise<any>[] = [];

      // 1. Process Updates for Existing Items
      const itemsToUpdate = challanItems.filter(item =>
        item.id && (
          item.isEditing ||
          item.tempQuantity !== item.quantity ||
          item.tempStatus !== item.status ||
          item.tempNotes !== item.notes
        )
      );

      itemsToUpdate.forEach(item => {
        if (item.id) {
          const maxAllowed = item.quantity + (maxDeliverableQuantities[item.invoice_item] || 0);
          const qtyToSave = item.tempQuantity ?? item.quantity;

          if (qtyToSave <= 0 || qtyToSave > maxAllowed) {
            throw new Error(`Validation failed for item ID ${item.id}. Quantity out of bounds or zero.`);
          }

          updatePromises.push(
            updateChallanItem(item.id, {
              quantity: qtyToSave,
              status: item.tempStatus || item.status,
              notes: item.tempNotes
            })
          );
        }
      });

      // 2. Process New Items to Create
      Object.keys(newItemsToAdd).forEach(invoiceItemIdStr => {
        const invoiceItemId = parseInt(invoiceItemIdStr);
        const data = newItemsToAdd[invoiceItemId];

        if (data.quantity <= 0 || data.quantity > (maxDeliverableQuantities[invoiceItemId] || 0)) {
          throw new Error(`Validation failed for adding new item from Invoice ID ${invoiceItemId}. Quantity out of bounds.`);
        }

        updatePromises.push(
          createChallanItem({
            challan: challan.id,
            invoice_item: invoiceItemId,
            quantity: data.quantity,
            status: data.status,
            notes: data.notes
          })
        );
      });

      if (updatePromises.length === 0 && isDirty) {
        // This case should only happen if edits were made but then reverted to original values 
        // before hitting save, but the dirty state wasn't perfectly tracked.
        toast.warning("No actions queued, but form was marked dirty.");
      } else if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
        toast.success(`Successfully processed ${updatePromises.length} item change(s).`);
      }

      // 3. Finalize and Reset UI
      fetchData(); // Re-fetch everything to clear edit states and confirm database status
      setNewItemsToAdd({}); // Clear additions

    } catch (error: any) {
      console.error("Batch Save Failed:", error);
      toast.error("Batch Update Failed", { description: error.message || "An unexpected error occurred." });
    } finally {
      setIsSaving(null);
    }
  };

  // --- ITEM EDITING UTILITIES (Simplified for Global Save Model) ---

  const handleEdit = (id: number) => {
    const item = challanItems.find(i => i.id === id);
    if (item) {
      setChallanItems(prev => prev.map(i =>
        i.id === id
          ? {
            ...i,
            isEditing: true,
            tempQuantity: i.quantity,
            tempStatus: i.status,
            tempNotes: i.notes || ''
          }
          : i
      ));
    }
  };

  const handleCancelEdit = (id: number) => {
    setChallanItems(prev => prev.map(i =>
      i.id === id ? { ...i, isEditing: false } : i
    ));
  };

  const handleRemoveItem = (itemId: number) => {
    toast.warning("Item removal requires a dedicated server action and is skipped in this batch update implementation.");
  }

  // Handlers for NEW item additions (updates local staging area `newItemsToAdd`)
  const handleNewItemQtyChange = (invoiceItemId: number, qty: number) => {
    setNewItemsToAdd(prev => ({
      ...prev,
      [invoiceItemId]: {
        ...(prev[invoiceItemId] || { quantity: 1, status: 'BOOKED', notes: '' }),
        quantity: Math.max(0, qty)
      }
    }));
  };

  const handleNewItemStatusChange = (invoiceItemId: number, status: ChallanItemStatus) => {
    setNewItemsToAdd(prev => ({
      ...prev,
      [invoiceItemId]: {
        ...(prev[invoiceItemId] || { quantity: 1, status: 'BOOKED', notes: '' }),
        status: status
      }
    }));
  };

  const handleNewItemNotesChange = (invoiceItemId: number, notes: string) => {
    setNewItemsToAdd(prev => ({
      ...prev,
      [invoiceItemId]: {
        ...(prev[invoiceItemId] || { quantity: 1, status: 'BOOKED', notes: '' }),
        notes: notes
      }
    }));
  };

  // --- SUMMARY & STATUS ---
  const isPartiallyPaid = challan ? parseFloat(challan.invoice_due_amount) > 0 : false;
  const dueAmount = challan ? parseFloat(challan.invoice_due_amount) : 0;

  const invoiceItemSummary: InvoiceItemSummary[] = useMemo(() => {
    if (!invoice) return [];
    return invoice.items.map((item: InvoiceItem) => {
      // Calculate quantities tracked by existing challan items
      const existingItems = challanItems.filter(ci => ci.invoice_item === item.id);

      const deliveredQty = existingItems
        .filter(ci => ['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
        .reduce((sum, ci) => sum + ci.quantity, 0);

      const bookedQty = existingItems
        .filter(ci => !['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
        .reduce((sum, ci) => sum + ci.quantity, 0);

      const totalOnChallan = bookedQty + deliveredQty; // Total accounted for by current Challan items
      const deliverableQty = item.quantity - item.returned_quantity;

      // Remaining quantity from invoice that can still be added/edited
      const remainingQty = deliverableQty - totalOnChallan;

      return { ...item, deliveredQty, bookedQty, remainingQty, deliverableQty };
    });
  }, [invoice, challanItems]);

  // --- UI Rendering ---

  if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (!challan || !invoice) return <div className="text-center py-10"><p>Challan not found.</p></div>;

  return (
    <>
      <div className="container mx-auto py-8">
        <Toaster richColors position="top-right" />

        {/* Updated header section with Print/Save button */}
        <div className="mb-4 flex justify-between items-center">
          <Button asChild variant="outline">
            <Link href="/Sale/challan">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Challans
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/Sale/challan/${challan.id}/pdf-viewer`}>
              <FileText className="mr-2 h-4 w-4" /> Print / Save
            </Link>
          </Button>
        </div>

        <div className="mb-6">
          <div className="mb-4">
            <h1 className="text-2xl font-bold">Delivery Challan #CH-{challan.id}</h1>
            <p className="text-sm text-muted-foreground">
              For Invoice <Link href={`/Sale/invoice/${challan.invoice.id}`} className="text-blue-600 hover:underline dark:text-blue-400">#{challan.invoice.invoice_number}</Link>
            </p>
          </div>

          {isPartiallyPaid && (
            <div className="mb-6 p-4 bg-yellow-100 dark:bg-yellow-900/30 border-l-4 border-yellow-500 dark:border-yellow-600 text-yellow-700 dark:text-yellow-300 rounded-md flex items-center">
              <AlertCircle className="h-5 w-5 mr-3" />
              <div>
                <p className="font-bold">Partial Payment</p>
                <p>This invoice is partially paid. You can only dispatch items up to the value paid. Due amount: <strong>TK{dueAmount.toFixed(2)}</strong>.</p>
              </div>
            </div>
          )}
        </div>

        <Card className="border-2 dark:border-gray-800">
          <CardHeader className="bg-gray-50 dark:bg-gray-800/50 border-b dark:border-gray-700">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg dark:text-white">Delivery Items Management</CardTitle>
              <Badge variant="outline" className="bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600">
                {challanItems.length} on delivery + {Object.keys(newItemsToAdd).length} new
              </Badge>
            </div>
            <CardDescription className="text-sm dark:text-gray-400">
              Make all quantity, status, or note adjustments below. Click the global **Save Changes** button to commit all modifications at once.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table className="min-w-full">
                <TableHeader className="bg-gray-50 dark:bg-gray-800/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[250px] font-semibold text-gray-700 dark:text-gray-300">Product</TableHead>
                    <TableHead className="text-center font-semibold text-gray-700 dark:text-gray-300">Invoice Qty</TableHead>
                    <TableHead className="text-center font-semibold text-gray-700 dark:text-gray-300">Status</TableHead>
                    <TableHead className="text-center font-semibold text-gray-700 dark:text-gray-300">Qty</TableHead>
                    <TableHead className="font-semibold text-gray-700 dark:text-gray-300">Notes</TableHead>
                    <TableHead className="text-right font-semibold text-gray-700 dark:text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* EXISTING Items */}
                  {challanItems.map((item) => {
                    const invoiceItem = invoice.items.find(ii => ii.id === item.invoice_item);
                    const maxAllowed = item.quantity + (maxDeliverableQuantities[item.invoice_item] || 0);

                    return (
                      <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 border-b dark:border-gray-700">
                        <TableCell className="font-medium dark:text-gray-300">
                          <div>
                            <p className="font-semibold dark:text-white">{invoiceItem?.product.product_name}</p>
                            <p className="text-xs text-muted-foreground dark:text-gray-400">Challan Item ID: {item.id}</p>
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                            {invoiceItem?.quantity} billed
                          </Badge>
                        </TableCell>

                        <TableCell>
                          {item.isEditing ? (
                            <Select
                              value={item.tempStatus}
                              onValueChange={(value: ChallanItemStatus) =>
                                setChallanItems(prev => prev.map(ci =>
                                  ci.id === item.id ? { ...ci, tempStatus: value } : ci
                                ))
                              }
                            >
                              <SelectTrigger className="w-full dark:bg-gray-800 dark:border-gray-700 dark:text-white">
                                <SelectValue className="dark:text-white" />
                              </SelectTrigger>
                              <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                                {statusOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value} className="dark:text-white dark:focus:bg-gray-700">
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge
                              variant="outline"
                              className={cn("whitespace-nowrap", getStatusColor(item.status))}
                            >
                              {item.status_display}
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell>
                          {item.isEditing ? (
                            <Input
                              type="number"
                              min="0"
                              max={maxAllowed}
                              value={item.tempQuantity}
                              onChange={(e) =>
                                setChallanItems(prev => prev.map(ci =>
                                  ci.id === item.id ? { ...ci, tempQuantity: parseInt(e.target.value) || 0 } : ci
                                ))
                              }
                              className="w-24 text-center dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                            />
                          ) : (
                            <div className="text-center font-medium dark:text-gray-300">{item.quantity}</div>
                          )}
                        </TableCell>

                        <TableCell>
                          {item.isEditing ? (
                            <Textarea
                              value={item.tempNotes || ''}
                              onChange={(e) =>
                                setChallanItems(prev => prev.map(ci =>
                                  ci.id === item.id ? { ...ci, tempNotes: e.target.value } : ci
                                ))
                              }
                              placeholder="Add notes..."
                              className="min-h-[40px] dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                              rows={1}
                            />
                          ) : (
                            <div className="text-sm text-muted-foreground dark:text-gray-400 min-h-[40px] flex items-center">
                              {item.notes || '-'}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          {item.isEditing ? (
                            <div className="flex gap-2 justify-end">
                              <Button size="sm" variant="outline" onClick={() => handleCancelEdit(item.id)} disabled={isSaving === 'global'}>
                                <X className="h-4 w-4" />
                              </Button>
                              <Button size="sm" onClick={() => handleEdit(item.id)} disabled={isSaving === 'global'} variant="secondary">
                                Queued for Save
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => handleEdit(item.id)} disabled={isSaving === 'global'}>
                              Edit
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* NEW Items to Add */}
                  {invoiceItemSummary
                    .filter(item => item.remainingQty > 0 && !challanItems.some(ci => ci.invoice_item === item.id))
                    .map((item) => {
                      const currentNewItem = newItemsToAdd[item.id] || { quantity: 1, status: 'BOOKED', notes: '' };
                      const canAdd = maxDeliverableQuantities[item.id] > 0 && !isSaving;

                      return (
                        <TableRow key={`new-${item.id}`} className="bg-green-50/30 dark:bg-green-900/10 hover:bg-green-50/50 dark:hover:bg-green-900/20 border-b dark:border-gray-700">
                          <TableCell className="font-medium dark:text-gray-300">
                            <div className="flex items-center gap-2">
                              <Plus className="h-4 w-4 text-green-600 dark:text-green-400" />
                              <span>{item.product.product_name}</span>
                            </div>
                            <p className="text-xs text-muted-foreground dark:text-gray-400">Invoice Item ID: {item.id}</p>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant="outline" className="bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 dark:border-green-800">
                              {item.quantity} billed
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Select
                              value={currentNewItem.status}
                              onValueChange={(value: ChallanItemStatus) =>
                                handleNewItemStatusChange(item.id, value)
                              }
                              disabled={isSaving === 'global'}
                            >
                              <SelectTrigger className="w-full dark:bg-gray-800 dark:border-gray-700 dark:text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                                {statusOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value} className="dark:text-white dark:focus:bg-gray-700">
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col items-center gap-1">
                              <Input
                                type="number"
                                min="1"
                                max={maxDeliverableQuantities[item.id] || 1}
                                value={currentNewItem.quantity}
                                onChange={(e) =>
                                  handleNewItemQtyChange(item.id, parseInt(e.target.value) || 1)
                                }
                                className="w-24 text-center dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                                disabled={isSaving === 'global'}
                              />
                              <span className="text-xs text-muted-foreground dark:text-gray-400">
                                max: {maxDeliverableQuantities[item.id] || 0}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <Textarea
                              value={currentNewItem.notes || ''}
                              onChange={(e) =>
                                handleNewItemNotesChange(item.id, e.target.value)
                              }
                              placeholder="Add notes..."
                              className="min-h-[40px] dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                              rows={1}
                              disabled={isSaving === 'global'}
                            />
                          </TableCell>

                          <TableCell className="text-right">
                            <Button
                              disabled={!canAdd}
                              className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
                              onClick={() => toast("Item added to queue. Click 'Save All Changes' to commit.")}
                            >
                              Queue for Save
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                </TableBody>
              </Table>
            </div>
          </CardContent>

          {/* --- BATCH SAVE FOOTER --- */}
          <CardFooter className="flex justify-end p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
            <Button
              onClick={handleGlobalSave}
              disabled={!isDirty || isSaving === 'global'}
              className="px-6 py-2 min-w-[150px] dark:bg-primary dark:hover:bg-primary/90"
            >
              {isSaving === 'global' ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Committing Changes...</>
              ) : (
                <><Save className="mr-2 h-4 w-4" /> Save All Changes ({challanItems.filter(i => i.isEditing).length + Object.keys(newItemsToAdd).length})</>
              )}
            </Button>
          </CardFooter>

          {/* Summary Section (Moved to below the table/save area) */}
          <div className="p-4 bg-gray-100 dark:bg-gray-800/30 border-t dark:border-gray-700">
            <h4 className="font-bold mb-2 dark:text-white">Invoice Summary</h4>
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div>
                <Label className="text-muted-foreground dark:text-gray-400">Delivery Charge</Label>
                <p className="font-semibold text-green-600 dark:text-green-400">
                  {invoice?.delivery_charge ? formatCurrency(invoice.delivery_charge) : "TK 0.00"}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground dark:text-gray-400">Challan Items</Label>
                <p className="font-semibold dark:text-white">
                  {challanItems.length} (existing) + {Object.keys(newItemsToAdd).length} (new)
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default ChallanDetailPage;