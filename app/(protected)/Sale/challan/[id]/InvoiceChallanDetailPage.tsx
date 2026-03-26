// app/(protected)/Sale/challan/[id]/InvoiceChallanDetailPage.tsx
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

import { getChallanItemsByChallan, updateChallanItem, createChallanItem, getChallanById } from '../actions/challanActions';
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
import { useAuth } from "@/context/AuthContext";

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
  { value: 'BOOKED', label: 'Booked (Ready for Picking)' },
  { value: 'PREPARED', label: 'Prepared for Delivery' },
  { value: 'IN_TRANSIT', label: 'In Transit' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'PENDING_TRANSFER', label: 'Pending Internal Transfer' },
  { value: 'BACKORDERED', label: 'Backordered' },
];

const getStatusColor = (status: ChallanItemStatus) => {
  switch (status) {
    case 'DELIVERED':
      return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
    case 'PREPARED':
      return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
    case 'IN_TRANSIT':
      return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800';
    case 'BOOKED':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
    case 'BACKORDERED':
      return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
    case 'PENDING_TRANSFER':
      return 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
  }
};

interface ChallanDetailPageProps {
  challanId: number;
}

const ChallanDetailPage = ({ challanId }: ChallanDetailPageProps) => {
  const router = useRouter();
  const { can } = useAuth();

  const [challan, setChallan] = useState<Challan | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [challanItems, setChallanItems] = useState<EditableChallanItem[]>([]);
  const [newItemsToAdd, setNewItemsToAdd] = useState<Record<number, { quantity: number, status: ChallanItemStatus, notes: string }>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [maxDeliverableQuantities, setMaxDeliverableQuantities] = useState<Record<number, number>>({});

  const canEdit = can('change');

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [challanData, itemsData] = await Promise.all([
        getChallanById(challanId),
        getChallanItemsByChallan(challanId),
      ]);

      setChallan(challanData);

      // Fetch invoice details
      if (challanData.invoice?.id) {
        const invoiceData = await getInvoiceById(challanData.invoice.id);
        setInvoice(invoiceData);

        const paidAmount = parseFloat(invoiceData.paid_amount || '0');
        const { maxQuantities, initialNewItemDefaults } = calculateMaxDeliverable(
          invoiceData,
          itemsData,
          paidAmount
        );
        setMaxDeliverableQuantities(maxQuantities);
        setNewItemsToAdd(initialNewItemDefaults);
      }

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
  }, [challanId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const calculateMaxDeliverable = useCallback((
    invoiceData: Invoice,
    currentChallanItems: ChallanItem[],
    paidAmount: number
  ) => {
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
      if (item.quantity <= 0) continue;

      const unitCost = item.unit_cost ? parseFloat(item.unit_cost) : 0;

      const alreadyOnChallan = currentChallanItems
        .filter(ci => ci.invoice_item === item.id)
        .reduce((sum, ci) => sum + ci.quantity, 0);
      const remainingDeliverable = (item.quantity - item.returnable_quantity) - alreadyOnChallan;

      if (unitCost > 0) {
        const maxQtyByPayment = Math.floor(remainingPaidAmount / unitCost);
        maxQuantities[item.id] = Math.max(0, Math.min(maxQtyByPayment, remainingDeliverable));
      } else {
        maxQuantities[item.id] = Math.max(0, remainingDeliverable);
      }
      if (maxQuantities[item.id] > 0 && !currentChallanItems.some(ci => ci.invoice_item === item.id)) {
        newItemDefaults[item.id] = {
          quantity: 1,
          status: 'BOOKED',
          notes: ''
        };
      }
    }

    return { maxQuantities, initialNewItemDefaults: newItemDefaults };
  }, []);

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

  const handleGlobalSave = async () => {
    if (!isDirty || !canEdit) return;

    setIsSaving('global');

    try {
      const updatePromises: Promise<any>[] = [];

      // Process Updates for Existing Items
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
            throw new Error(`Validation failed for item ID ${item.id}. Quantity out of bounds.`);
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

      // Process New Items to Create
      Object.entries(newItemsToAdd).forEach(([invoiceItemIdStr, data]) => {
        const invoiceItemId = parseInt(invoiceItemIdStr);

        if (data.quantity <= 0 || data.quantity > (maxDeliverableQuantities[invoiceItemId] || 0)) {
          throw new Error(`Validation failed for adding new item. Quantity out of bounds.`);
        }

        updatePromises.push(
          createChallanItem({
            challan: challanId,
            invoice_item: invoiceItemId,
            quantity: data.quantity,
            status: data.status,
            notes: data.notes
          })
        );
      });

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
        toast.success(`Successfully processed ${updatePromises.length} item change(s).`);
      }

      // Refresh data
      fetchData();
      setNewItemsToAdd({});

    } catch (error: any) {
      console.error("Batch Save Failed:", error);
      toast.error("Batch Update Failed", { description: error.message || "An unexpected error occurred." });
    } finally {
      setIsSaving(null);
    }
  };

  const handleEdit = (id: number) => {
    if (!canEdit) {
      toast.error("You don't have permission to edit.");
      return;
    }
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

  const invoiceItemSummary: InvoiceItemSummary[] = useMemo(() => {
    if (!invoice) return [];
    return invoice.items
      .filter(item => item.quantity > 0)
      .map((item: InvoiceItem) => {
        const existingItems = challanItems.filter(ci => ci.invoice_item === item.id);

        const deliveredQty = existingItems
          .filter(ci => ['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
          .reduce((sum, ci) => sum + ci.quantity, 0);

        const bookedQty = existingItems
          .filter(ci => !['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
          .reduce((sum, ci) => sum + ci.quantity, 0);

        const totalOnChallan = bookedQty + deliveredQty;
        const deliverableQty = item.quantity - item.returnable_quantity;
        const remainingQty = deliverableQty - totalOnChallan;

        return { ...item, deliveredQty, bookedQty, remainingQty, deliverableQty };
      });
  }, [invoice, challanItems]);

  const isPartiallyPaid = challan ? parseFloat(challan.invoice_due_amount || '0') > 0 : false;
  const dueAmount = challan ? parseFloat(challan.invoice_due_amount || '0') : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (!challan || !invoice) {
    return (
      <div className="text-center py-10">
        <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
        <p className="text-lg font-medium">Challan not found.</p>
        <Button asChild className="mt-4">
          <Link href="/Sale/challan">Back to Challans</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="container mx-auto py-8">
        <Toaster richColors position="top-right" />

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
            <h1 className="text-2xl font-bold">Delivery Challan #{challan.id}</h1>
            <p className="text-sm text-muted-foreground">
              For Invoice <Link href={`/Sale/invoice/${challan.invoice.id}`} className="text-blue-600 hover:underline">
                #{challan.invoice.invoice_number}
              </Link>
            </p>
          </div>

          {isPartiallyPaid && (
            <div className="mb-6 p-4 bg-yellow-100 dark:bg-yellow-900/30 border-l-4 border-yellow-500 rounded-md flex items-center">
              <AlertCircle className="h-5 w-5 mr-3 text-yellow-600" />
              <div>
                <p className="font-bold">Partial Payment</p>
                <p>This invoice is partially paid. You can only dispatch items up to the value paid. Due amount: <strong>{formatCurrency(dueAmount)}</strong>.</p>
              </div>
            </div>
          )}
        </div>

        <Card className="border-2">
          <CardHeader className="bg-muted/50 border-b">
            <div className="flex justify-between items-center">
              <CardTitle>Delivery Items Management</CardTitle>
              <Badge variant="outline">
                {challanItems.length} on delivery + {Object.keys(newItemsToAdd).length} new
              </Badge>
            </div>
            <CardDescription>
              Make all adjustments below. Click **Save All Changes** to commit modifications at once.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[250px]">Product</TableHead>
                    <TableHead className="text-center">Invoice Qty</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Existing Items */}
                  {challanItems.map((item) => {
                    const invoiceItem = invoice.items.find(ii => ii.id === item.invoice_item);
                    const maxAllowed = item.quantity + (maxDeliverableQuantities[item.invoice_item] || 0);

                    return (
                      <TableRow key={item.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">
                          <div>
                            <p className="font-semibold">{invoiceItem?.product.product_name}</p>
                            <p className="text-xs text-muted-foreground">SKU: {item.product_sku}</p>
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge variant="outline" className="bg-blue-50">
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
                              disabled={!canEdit}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {statusOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value}>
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
                              className="w-24 text-center"
                              disabled={!canEdit}
                            />
                          ) : (
                            <div className="text-center font-medium">{item.quantity}</div>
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
                              className="min-h-[40px]"
                              rows={1}
                              disabled={!canEdit}
                            />
                          ) : (
                            <div className="text-sm text-muted-foreground min-h-[40px] flex items-center">
                              {item.notes || '-'}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          {item.isEditing ? (
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCancelEdit(item.id)}
                                disabled={isSaving === 'global' || !canEdit}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(item.id)}
                              disabled={isSaving === 'global' || !canEdit}
                            >
                              Edit
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* New Items to Add */}
                  {invoiceItemSummary
                    .filter(item => item.remainingQty > 0 && !challanItems.some(ci => ci.invoice_item === item.id))
                    .map((item) => {
                      const currentNewItem = newItemsToAdd[item.id] || { quantity: 1, status: 'BOOKED', notes: '' };
                      const canAdd = maxDeliverableQuantities[item.id] > 0 && !isSaving && canEdit;

                      return (
                        <TableRow key={`new-${item.id}`} className="bg-green-50/30 hover:bg-green-50/50">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <Plus className="h-4 w-4 text-green-600" />
                              <span>{item.product.product_name}</span>
                            </div>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge variant="outline" className="bg-green-50 text-green-700">
                              {item.quantity} billed
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Select
                              value={currentNewItem.status}
                              onValueChange={(value: ChallanItemStatus) =>
                                handleNewItemStatusChange(item.id, value)
                              }
                              disabled={!canAdd}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {statusOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value}>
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
                                className="w-24 text-center"
                                disabled={!canAdd}
                              />
                              <span className="text-xs text-muted-foreground">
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
                              className="min-h-[40px]"
                              rows={1}
                              disabled={!canAdd}
                            />
                          </TableCell>

                          <TableCell className="text-right">
                            <span className="text-xs text-green-600">Queued</span>
                          </TableCell>
                        </TableRow>
                      );
                    })}

                  {challanItems.length === 0 && Object.keys(newItemsToAdd).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No items found for this challan.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>

          <CardFooter className="flex justify-between items-center p-4 border-t bg-muted/50">
            <div className="text-sm">
              <span className="font-medium">Changes to save: </span>
              {challanItems.filter(i => i.isEditing).length + Object.keys(newItemsToAdd).length}
            </div>
            <Button
              onClick={handleGlobalSave}
              disabled={!isDirty || isSaving === 'global' || !canEdit}
              className="min-w-[150px]"
            >
              {isSaving === 'global' ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...</>
              ) : (
                <><Save className="mr-2 h-4 w-4" /> Save All Changes</>
              )}
            </Button>
          </CardFooter>

          {/* Summary Section */}
          <div className="p-4 bg-gray-100 dark:bg-gray-800/30 border-t">
            <h4 className="font-bold mb-2">Invoice Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Grand Total</span>
                <p className="font-semibold">{formatCurrency(parseFloat(invoice.grand_total || invoice.total_amount || '0'))}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Paid Amount</span>
                <p className="font-semibold text-green-600">{formatCurrency(parseFloat(invoice.paid_amount || '0'))}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Due Amount</span>
                <p className="font-semibold text-red-600">{formatCurrency(parseFloat(invoice.due_amount || '0'))}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Delivery Charge</span>
                <p className="font-semibold">{formatCurrency(parseFloat(invoice.delivery_charge || '0'))}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default ChallanDetailPage;