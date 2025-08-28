// app\pos\challan\[id]\InvoiceChallanDetailPage.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Loader2, Printer } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import Link from 'next/link';
import { cn } from "@/lib/utils";

import { getChallanById, getChallanItemsByChallan } from '../actions/challanActions';
import { Challan, ChallanItem } from '../types/challanTypes';
import ChallanItemUpdateModal from '../ChallanItemUpdateModal';
import PrintChallan from './PrintChallan';

interface ChallanDetailPageProps {
    challanId: number;
}

const getItemStatusBadgeClasses = (status: ChallanItem['status']) => {
    switch (status) {
        case 'DELIVERED':
            return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
        case 'PREPARED':
        case 'IN_TRANSIT':
            return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
        case 'BOOKED':
            return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
        case 'BACKORDERED':
            return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
        case 'PENDING_TRANSFER':
            return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
        default:
            return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
    }
};

const ChallanDetailPage = ({ challanId }: ChallanDetailPageProps) => {
  //const { id } = useParams(); // Use prop instead
  const router = useRouter();
  //const challanId = Number(id);
  const [challan, setChallan] = useState<Challan | null>(null);
  const [items, setItems] = useState<ChallanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State for the update modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ChallanItem | null>(null);

  // ---> 2. ADD STATE FOR PRINT PREVIEW
  const [isPrinting, setIsPrinting] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [challanData, itemsData] = await Promise.all([
        getChallanById(challanId),
        getChallanItemsByChallan(challanId),
      ]);
      setChallan(challanData);
      setItems(itemsData);
    } catch (error) {
      toast.error('Failed to load challan details.');
    } finally {
      setIsLoading(false);
    }
  }, [challanId]);

  useEffect(() => {
      fetchData();
  }, [fetchData]);


  const handleOpenUpdateModal = (item: ChallanItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const handleUpdateSuccess = () => {
    handleModalClose();
    fetchData();
  };

  // ---> 3. UPDATE THE PRINT HANDLER
  const handlePrint = () => {
    setIsPrinting(true);
  };

  // ---> 4. ADD A HANDLER TO CLOSE THE PRINT PREVIEW
  const handleClosePrintPreview = () => {
    setIsPrinting(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (!challan) {
    return (
      <div className="text-center py-10">
        <p>Challan not found.</p>
        <Button variant="link" onClick={() => router.back()}>
            Go back to list
        </Button>
      </div>
    );
  }

  return (
    <> {/* Use a fragment to wrap the page and the modal */}
        <div className="container mx-auto py-8">
            <Toaster richColors position="top-right" />
            <div className="flex justify-between items-center mb-4">
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
                </Button>
                <Button variant="outline" onClick={handlePrint}>
                    <Printer className="mr-2 h-4 w-4" /> Print
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Challan #CH-{challan.id}</CardTitle>
                    <CardDescription>
                        Delivery details for Invoice <Link href={`/pos/invoices/${challan.invoice}`} className="text-blue-600 hover:underline">#INV-{challan.invoice}</Link>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product Name</TableHead>
                                <TableHead>Quantity</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Notes</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.product_name}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={cn("whitespace-nowrap", getItemStatusBadgeClasses(item.status))}>
                                            {item.status_display}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">{item.notes || 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm" onClick={() => handleOpenUpdateModal(item)}>
                                            <Edit className="mr-2 h-4 w-4" />
                                            Update
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <ChallanItemUpdateModal
                isOpen={isModalOpen}
                onClose={handleModalClose}
                item={selectedItem}
                onUpdateSuccess={handleUpdateSuccess}
            />
        </div>

        {/* ---> 5. CONDITIONALLY RENDER THE PRINT COMPONENT */}
        {isPrinting && (
            <PrintChallan
                params={{ challanId: String(challanId) }}
                onClose={handleClosePrintPreview}
            />
        )}
    </>
  );
};

export default ChallanDetailPage;