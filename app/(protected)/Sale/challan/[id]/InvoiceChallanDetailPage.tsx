"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Loader2, AlertCircle, PlusCircle, ArrowLeft, Printer } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import Link from 'next/link';
import { cn } from "@/lib/utils";

import { getChallanById, getChallanItemsByChallan } from '../actions/challanActions';
import { getInvoiceById } from '@/app/(protected)/Sale/invoice/actions/invoiceactions';
import { Challan, ChallanItem } from '../types/challanTypes';
import { Invoice, InvoiceItem } from '@/app/(protected)/Sale/invoice/types/invoiceType';
import ChallanItemUpdateModal from '../ChallanItemUpdateModal';
import CreateChallanItemModal from '../CreateChallanItemModal';
import PrintChallan from './PrintChallan';

// Updated type for the summary object
interface InvoiceItemSummary extends InvoiceItem {
  deliveredQty: number;
  bookedQty: number;
  remainingQty: number;
  deliverableQty: number;
}

const getItemStatusBadgeClasses = (status: ChallanItem['status']) => {
    switch (status) {
        case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
        case 'PREPARED':
        case 'IN_TRANSIT': return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
        case 'BOOKED': return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
        case 'BACKORDERED': return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
    }
};

const ChallanDetailPage = ({ challanId }: { challanId: number }) => {
  const router = useRouter();
  const [challan, setChallan] = useState<Challan | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [challanItems, setChallanItems] = useState<ChallanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedChallanItem, setSelectedChallanItem] = useState<ChallanItem | null>(null);
  const [selectedInvoiceItem, setSelectedInvoiceItem] = useState<InvoiceItem | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [maxDeliverableQuantities, setMaxDeliverableQuantities] = useState<Record<number, number>>({});

  const calculateMaxDeliverable = useCallback((invoiceData: Invoice, currentChallanItems: ChallanItem[], paidAmount: number) => {
    let remainingPaidAmount = paidAmount;
    const maxQuantities: Record<number, number> = {};

    const dispatchedItemsValue = currentChallanItems
      .filter(ci => ['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
      .reduce((acc, ci) => {
          const invoiceItem = invoiceData.items.find((ii: InvoiceItem) => ii.id === ci.invoice_item);
          return acc + (ci.quantity * (invoiceItem?.unit_cost ? parseFloat(invoiceItem.unit_cost) : 0));
      }, 0);

    remainingPaidAmount -= dispatchedItemsValue;

    for (const item of invoiceData.items) {
        const unitCost = item.unit_cost ? parseFloat(item.unit_cost) : 0;
        
        // --- START OF FIX: Stricter Max Quantity Calculation ---
        // Calculate the actual number of items physically available for delivery
        const deliverableQty = item.quantity - item.returned_quantity;
        
        // Find how many of this item are already on the challan (booked or delivered)
        const alreadyOnChallan = currentChallanItems
            .filter(ci => ci.invoice_item === item.id)
            .reduce((sum, ci) => sum + ci.quantity, 0);

        // This is the max number that can still be added to the challan
        const remainingOnInvoice = deliverableQty - alreadyOnChallan;

        if (unitCost > 0) {
            // Calculate max quantity based on payment
            const maxQtyByPayment = Math.floor(remainingPaidAmount / unitCost);
            // The final max is the smaller of the two constraints: physical availability vs. payment
            maxQuantities[item.id] = Math.max(0, Math.min(maxQtyByPayment, remainingOnInvoice));
        } else {
            // If item is free, only physical availability matters
            maxQuantities[item.id] = Math.max(0, remainingOnInvoice);
        }
        // --- END OF FIX ---
    }
    setMaxDeliverableQuantities(maxQuantities);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const challanData = await getChallanById(challanId);
      setChallan(challanData);
      
      const [invoiceData, itemsData] = await Promise.all([
        getInvoiceById(challanData.invoice.id),
        getChallanItemsByChallan(challanId),
      ]);
      setInvoice(invoiceData);
      setChallanItems(itemsData);

      const paidAmount = parseFloat(challanData.invoice_paid_amount);
      calculateMaxDeliverable(invoiceData, itemsData, paidAmount);

    } catch (error) {
      toast.error('Failed to load challan details.');
    } finally {
      setIsLoading(false);
    }
  }, [challanId, calculateMaxDeliverable]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenUpdateModal = (item: ChallanItem) => {
    setSelectedChallanItem(item);
    setIsUpdateModalOpen(true);
  };

  const handleOpenCreateModal = (item: InvoiceItem) => {
    setSelectedInvoiceItem(item);
    setIsCreateModalOpen(true);
  };

  const handleModalClose = () => {
    setIsUpdateModalOpen(false);
    setIsCreateModalOpen(false);
    setSelectedChallanItem(null);
    setSelectedInvoiceItem(null);
  };

  const handleSuccess = () => {
    handleModalClose();
    fetchData();
  };
  
  // Using the new API fields for clarity
  const isPartiallyPaid = challan ? parseFloat(challan.invoice_due_amount) > 0 : false;
  const dueAmount = challan ? parseFloat(challan.invoice_due_amount) : 0;

  const invoiceItemSummary: InvoiceItemSummary[] = useMemo(() => {
    if (!invoice) return [];
    return invoice.items.map((item: InvoiceItem) => {
      const deliveredQty = challanItems
        .filter(ci => ci.invoice_item === item.id && ['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
        .reduce((sum, ci) => sum + ci.quantity, 0);
      const bookedQty = challanItems
        .filter(ci => ci.invoice_item === item.id && !['PREPARED', 'IN_TRANSIT', 'DELIVERED'].includes(ci.status))
        .reduce((sum, ci) => sum + ci.quantity, 0);

      const deliverableQty = item.quantity - item.returned_quantity;
      const remainingQty = deliverableQty - deliveredQty - bookedQty;
      
      return { ...item, deliveredQty, bookedQty, remainingQty, deliverableQty };
    });
  }, [invoice, challanItems]);

  if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (!challan || !invoice) return <div className="text-center py-10"><p>Challan not found.</p></div>;

  return (
    <>
      <div className="container mx-auto py-8">
        <Toaster richColors position="top-right" />
        
        <div className="flex items-center justify-between mb-4">
            <Button variant="outline" size="sm" asChild>
                <Link href="/Sale/challan">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Challan List
                </Link>
            </Button>
            <Button variant="default" size="sm" onClick={() => setIsPrinting(true)}>
                <Printer className="mr-2 h-4 w-4" /> Print Challan
            </Button>
        </div>

        {isPartiallyPaid && (
            <div className="mb-4 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 rounded-md flex items-center">
            <AlertCircle className="h-5 w-5 mr-3" />
            <div>
                <p className="font-bold">Partial Payment</p>
                <p>This invoice is partially paid. You can only dispatch items up to the value paid. Due amount: <strong>TK{dueAmount.toFixed(2)}</strong>.</p>
            </div>
            </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Challan #CH-{challan.id}</CardTitle>
            <CardDescription>Delivery details for Invoice <Link href={`/Sale/invoice/${challan.invoice.id}`} className="text-blue-600 hover:underline">#{challan.invoice.invoice_number}</Link>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-center">Deliverable</TableHead>
                  <TableHead className="text-center">Delivered / Prepared</TableHead>
                  <TableHead className="text-center">Remaining to Add</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoiceItemSummary.map((item) => (
                  <React.Fragment key={item.id}>
                    <TableRow className="bg-muted/20">
                      <TableCell className="font-medium">{item.product.product_name}</TableCell>
                      <TableCell className="text-center font-bold">{item.deliverableQty}</TableCell>
                      <TableCell className="text-center font-semibold text-green-600">{item.deliveredQty}</TableCell>
                      <TableCell className="text-center">{item.remainingQty}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenCreateModal(item)}
                          disabled={item.remainingQty <= 0 || (maxDeliverableQuantities[item.id] !== undefined && maxDeliverableQuantities[item.id] <= 0)}
                        >
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add to Delivery
                        </Button>
                      </TableCell>
                    </TableRow>
                    {challanItems.filter(ci => ci.invoice_item === item.id).map(ci => (
                        <TableRow key={ci.id} className="hover:bg-muted/50">
                            <TableCell className="pl-10 text-sm text-muted-foreground">Delivery Entry ID: {ci.id}</TableCell>
                            <TableCell colSpan={2}>
                                <Badge variant="outline" className={cn("whitespace-nowrap", getItemStatusBadgeClasses(ci.status))}>
                                    {ci.status_display}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-sm font-medium">Quantity: {ci.quantity}</TableCell>
                            <TableCell className="text-right">
                                <Button variant="ghost" size="icon" onClick={() => handleOpenUpdateModal(ci)}><Edit className="h-4 w-4" /></Button>
                            </TableCell>
                        </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {selectedChallanItem && (
        <ChallanItemUpdateModal
            isOpen={isUpdateModalOpen}
            onClose={handleModalClose}
            item={selectedChallanItem}
            onUpdateSuccess={handleSuccess}
            maxQuantity={selectedChallanItem.quantity + (maxDeliverableQuantities[selectedChallanItem.invoice_item] || 0)}
        />
      )}

      {selectedInvoiceItem && (
        <CreateChallanItemModal
            isOpen={isCreateModalOpen}
            onClose={handleModalClose}
            invoiceItem={selectedInvoiceItem}
            challanId={challanId}
            maxQuantity={maxDeliverableQuantities[selectedInvoiceItem.id] || 0}
            onSuccess={handleSuccess}
        />
      )}
      
      {isPrinting && (
        <PrintChallan
          params={{ challanId: String(challanId) }}
          onClose={() => setIsPrinting(false)}
        />
      )}
    </>
  );
};

export default ChallanDetailPage;