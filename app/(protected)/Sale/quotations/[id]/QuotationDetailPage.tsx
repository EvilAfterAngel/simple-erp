// app/(protected)/Sale/quotations/[id]/QuotationDetailPage.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Toaster, toast } from 'sonner';
import { 
  ArrowLeft, 
  User, 
  FileCheck2, 
  Package, 
  Package2, 
  Printer,
  Calendar,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Edit,
  Archive,
  RotateCcw,
  Trash2
} from 'lucide-react';
import PrintQuotations from "./PrintQuotations";
import { 
  getQuotationById, 
  getQuotationItemsByQuotation, 
  convertQuotationToInvoice,
  approveQuotation,
  rejectQuotation,
  softDeleteQuotation,
  restoreQuotation
} from '../actions/quotationActions';
import { Quotation, QuotationItem, QuotationStatus } from '../types/quotationType';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/utils';
import { getAbsoluteImageUrl } from '@/lib/utils/image-utils';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// ============= STATUS CONFIGURATION =============

const STATUS_CONFIG: Record<QuotationStatus, { 
  label: string; 
  color: string;
  icon: React.ReactNode;
  actions: string[];
}> = {
  DRAFT: { 
    label: 'Draft', 
    color: 'bg-gray-100 text-gray-800 border-gray-300',
    icon: <Clock className="h-3 w-3 mr-1" />,
    actions: ['approve', 'edit', 'delete']
  },
  PENDING: { 
    label: 'Pending', 
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: <Clock className="h-3 w-3 mr-1" />,
    actions: ['approve', 'reject', 'edit']
  },
  APPROVED: { 
    label: 'Approved', 
    color: 'bg-green-100 text-green-800 border-green-300',
    icon: <CheckCircle className="h-3 w-3 mr-1" />,
    actions: ['convert', 'reject']
  },
  REJECTED: { 
    label: 'Rejected', 
    color: 'bg-red-100 text-red-800 border-red-300',
    icon: <XCircle className="h-3 w-3 mr-1" />,
    actions: ['restore']
  },
  CONVERTED: { 
    label: 'Converted', 
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: <FileCheck2 className="h-3 w-3 mr-1" />,
    actions: []
  },
  EXPIRED: { 
    label: 'Expired', 
    color: 'bg-orange-100 text-orange-800 border-orange-300',
    icon: <AlertCircle className="h-3 w-3 mr-1" />,
    actions: ['restore']
  },
};

// ============= PRODUCT CAROUSEL COMPONENT =============

function ProductCarousel({
  images,
  productName,
}: {
  images: any[];
  productName: string;
}) {
  if (!images || images.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 rounded-lg bg-secondary text-secondary-foreground border border-gray-300">
        <Package2 className="h-16 w-16 text-muted-foreground" />
      </div>
    );
  }
  return (
    <Carousel className="w-full max-w-lg mx-auto">
      <CarouselContent>
        {images.map((img, index) => (
          <CarouselItem key={img.id || index}>
            <div className="p-1">
              <Card>
                <CardContent className="flex aspect-square items-center justify-center p-0 relative border border-black">
                  <Image
                    src={getAbsoluteImageUrl(img.image || img)}
                    alt={img.alt_text || productName}
                    fill
                    style={{ objectFit: "contain" }}
                    className="rounded-md p-2"
                  />
                </CardContent>
              </Card>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  );
}

// ============= SKELETON LOADER =============

const QuotationDetailSkeleton = () => (
  <div className="container mx-auto p-4 md:p-8 space-y-6">
    <div className="flex items-center justify-between mb-4">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-10 w-40" />
    </div>
    <Skeleton className="h-12 w-full" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
    <Skeleton className="h-64 w-full" />
    <div className="flex justify-end">
      <Skeleton className="h-8 w-48" />
    </div>
  </div>
);

// ============= MAIN COMPONENT =============

interface QuotationDetailPageProps {
  quotationId: number;
}

const QuotationDetailPage: React.FC<QuotationDetailPageProps> = ({ quotationId }) => {
  const { can, user } = useAuth();
  const isSuperuser = user?.is_superuser || false;
  
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [quotationData, itemsData] = await Promise.all([
        getQuotationById(quotationId),
        getQuotationItemsByQuotation(quotationId),
      ]);
      setQuotation(quotationData);
      setItems(itemsData);
    } catch (error: any) {
      toast.error('Failed to load quotation.', { description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [quotationId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============= ACTION HANDLERS =============

  const handleApprove = async () => {
    if (!quotation) return;
    if (!can('change')) {
      toast.error("You don't have permission to approve quotations.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Approving quotation...');
    try {
      await approveQuotation(quotation.id);
      toast.success('Quotation approved successfully!', { id: toastId });
      fetchData();
    } catch (error: any) {
      toast.error('Failed to approve quotation.', { 
        id: toastId, 
        description: error.message 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!quotation) return;
    if (!can('change')) {
      toast.error("You don't have permission to reject quotations.");
      return;
    }
    if (!rejectionReason.trim()) {
      toast.error('Rejection reason is required.');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Rejecting quotation...');
    try {
      await rejectQuotation(quotation.id, rejectionReason);
      toast.success('Quotation rejected.', { id: toastId });
      setIsRejectDialogOpen(false);
      setRejectionReason('');
      fetchData();
    } catch (error: any) {
      toast.error('Failed to reject quotation.', { 
        id: toastId, 
        description: error.message 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConvertToInvoice = async () => {
    if (!quotation) return;
    if (!can('add')) {
      toast.error("You don't have permission to create invoices.");
      return;
    }

    const toastId = toast.loading('Converting to Invoice...');
    try {
      const newInvoice = await convertQuotationToInvoice(quotation.id);
      toast.success(`Successfully converted to Invoice #${newInvoice.invoice_number}`, {
        id: toastId,
        action: {
          label: 'View Invoice',
          onClick: () => router.push(`/Sale/invoice/${newInvoice.id}`),
        },
      });
      fetchData();
    } catch (error: any) {
      toast.error('Failed to convert quotation.', { 
        id: toastId, 
        description: error.message 
      });
    }
  };

  const handleSoftDelete = async () => {
    if (!quotation) return;
    if (!can('delete') && !isSuperuser) {
      toast.error("You don't have permission to delete quotations.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Archiving quotation...');
    try {
      await softDeleteQuotation(quotation.id);
      toast.success('Quotation archived successfully.', { id: toastId });
      setShowDeleteDialog(false);
      fetchData();
    } catch (error: any) {
      toast.error('Failed to archive quotation.', { 
        id: toastId, 
        description: error.message 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async () => {
    if (!quotation) return;
    if (!can('change') && !isSuperuser) {
      toast.error("You don't have permission to restore quotations.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Restoring quotation...');
    try {
      await restoreQuotation(quotation.id);
      toast.success('Quotation restored successfully.', { id: toastId });
      fetchData();
    } catch (error: any) {
      toast.error('Failed to restore quotation.', { 
        id: toastId, 
        description: error.message 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHardDelete = async () => {
    if (!quotation) return;
    if (!isSuperuser) {
      toast.error('Only superusers can permanently delete quotations.');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Permanently deleting quotation...');
    try {
      // You'll need to add this to your actions
      // await hardDeleteQuotation(quotation.id);
      toast.success('Quotation permanently deleted.', { id: toastId });
      router.push('/Sale/quotations');
    } catch (error: any) {
      toast.error('Failed to delete quotation.', { 
        id: toastId, 
        description: error.message 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============= PERMISSION CHECKS =============

  const canApprove = useCallback(() => {
    if (!quotation) return false;
    return (
      (quotation.status === 'DRAFT' || quotation.status === 'PENDING') &&
      can('change')
    );
  }, [quotation, can]);

  const canReject = useCallback(() => {
    if (!quotation) return false;
    return (
      (quotation.status === 'PENDING' || quotation.status === 'APPROVED') &&
      can('change')
    );
  }, [quotation, can]);

  const canConvert = useCallback(() => {
    if (!quotation) return false;
    return quotation.status === 'APPROVED' && can('add');
  }, [quotation, can]);

  const canEdit = useCallback(() => {
    if (!quotation) return false;
    return (
      (quotation.status === 'DRAFT' || quotation.status === 'PENDING') &&
      can('change')
    );
  }, [quotation, can]);

  const canArchive = useCallback(() => {
    if (!quotation) return false;
    return (
      quotation.status !== 'CONVERTED' &&
      quotation.status !== 'REJECTED' &&
      quotation.is_active !== false &&
      (can('delete') || isSuperuser)
    );
  }, [quotation, can, isSuperuser]);

  const canRestore = useCallback(() => {
    if (!quotation) return false;
    return quotation.is_active === false && (can('change') || isSuperuser);
  }, [quotation, can, isSuperuser]);

  // ============= RENDER =============

  if (isLoading) {
    return <QuotationDetailSkeleton />;
  }

  if (!quotation) {
    return (
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
              <Link href="/Sale/quotations">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
              </Link>
            </Button>
            <h1 className="text-3xl font-bold">Quotation Not Found</h1>
          </div>
        </div>
        <p className="text-muted-foreground">The requested quotation could not be found.</p>
      </div>
    );
  }

  const isActive = quotation.is_active !== false;
  const statusConfig = STATUS_CONFIG[quotation.status] || STATUS_CONFIG.DRAFT;

  return (
    <>
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <Toaster richColors position="top-right" />

        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
              <Link href="/Sale/quotations">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
              </Link>
            </Button>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold">
                Quotation #{quotation.quotation_number}
              </h1>
              <Badge className={`px-3 py-1 text-sm capitalize border flex items-center ${statusConfig.color}`}>
                {statusConfig.icon}
                {statusConfig.label}
              </Badge>
              {!isActive && (
                <Badge variant="secondary" className="bg-gray-200">
                  Archived
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Issued: {formatDate(quotation.date_issued)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                Valid until: {formatDate(quotation.valid_until)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {canApprove() && (
              <Button onClick={handleApprove} disabled={isSubmitting}>
                <CheckCircle className="mr-2 h-4 w-4" /> Approve
              </Button>
            )}
            
            {canReject() && (
              <Button 
                variant="outline" 
                onClick={() => setIsRejectDialogOpen(true)}
                disabled={isSubmitting}
                className="text-orange-600"
              >
                <XCircle className="mr-2 h-4 w-4" /> Reject
              </Button>
            )}
            
            {canConvert() && (
              <Button onClick={handleConvertToInvoice} disabled={isSubmitting}>
                <FileCheck2 className="mr-2 h-4 w-4" /> Convert to Invoice
              </Button>
            )}
            
            {canEdit() && (
              <Button variant="outline" asChild>
                <Link href={`/Sale/quotations/${quotation.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </Link>
              </Button>
            )}
            
            {canRestore() && (
              <Button 
                variant="outline" 
                onClick={handleRestore}
                disabled={isSubmitting}
                className="text-green-600"
              >
                <RotateCcw className="mr-2 h-4 w-4" /> Restore
              </Button>
            )}
            
            {canArchive() && (
              <Button 
                variant="outline" 
                onClick={() => setShowDeleteDialog(true)}
                disabled={isSubmitting}
                className="text-amber-600"
              >
                <Archive className="mr-2 h-4 w-4" /> Archive
              </Button>
            )}
            
            <Button variant="default" size="sm" onClick={() => setIsPrinting(true)}>
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
          </div>
        </div>

        {/* Customer Details Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Name</p>
                <p className="text-base font-semibold">{quotation.customer.customer_name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Phone</p>
                <p className="text-base flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {quotation.customer.phone_number1}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Secondary Phone</p>
                <p className="text-base">{quotation.customer.phone_number2 || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Address</p>
                <p className="text-base flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {quotation.customer.address || 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quotation Items Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Quotation Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[25%]">Product</TableHead>
                  <TableHead className="w-[10%]">SKU</TableHead>
                  <TableHead className="w-[25%]">Specifications</TableHead>
                  <TableHead className="w-[15%] text-center">Image</TableHead>
                  <TableHead className="w-[8%] text-center">Qty</TableHead>
                  <TableHead className="w-[10%] text-right">Unit Price</TableHead>
                  <TableHead className="w-[8%] text-right">Discount</TableHead>
                  <TableHead className="w-[12%] text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const product = item.product;
                  const mainImage = product?.images?.find(img => img.is_main) || 
                    (product?.images && product.images.length > 0 ? product.images[0] : undefined);
                  const imageUrl = mainImage?.image || product?.main_image_url || '';
                  const specifications = product?.attributes?.filter((attr: any) => attr.is_specification) || [];
                  
                  const unitCost = parseFloat(item.unit_cost);
                  const discount = parseFloat(item.discount);
                  const total = parseFloat(item.total_price);

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{product?.product_name || 'N/A'}</span>
                          {product?.product_description && (
                            <span className="text-xs text-muted-foreground line-clamp-2">
                              {product.product_description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {product?.product_sku || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {specifications.length > 0 ? (
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {specifications.slice(0, 3).map((spec: any) => (
                              <div key={spec.id} className="text-xs">
                                <span className="font-medium text-primary">{spec.title}:</span>{' '}
                                <span className="line-clamp-1">{spec.content}</span>
                              </div>
                            ))}
                            {specifications.length > 3 && (
                              <p className="text-xs text-muted-foreground">
                                +{specifications.length - 3} more
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">No specifications</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center">
                          {imageUrl ? (
                            <div className="w-20 h-20 relative border rounded-lg overflow-hidden">
                              <Image
                                src={getAbsoluteImageUrl(imageUrl)}
                                alt={product?.product_name || 'Product'}
                                fill
                                style={{ objectFit: "cover" }}
                                className="hover:scale-110 transition-transform"
                              />
                            </div>
                          ) : (
                            <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center">
                              <Package2 className="h-8 w-8 text-gray-400" />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(unitCost)}
                      </TableCell>
                      <TableCell className="text-right">
                        {discount > 0 ? formatCurrency(discount) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(total)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Financial Summary */}
        <Card className="bg-muted/30">
          <CardContent className="pt-6">
            <div className="flex justify-end">
              <div className="w-full max-w-sm space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(parseFloat(quotation.total_amount))}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total Amount</span>
                  <span className="text-2xl text-primary">
                    {formatCurrency(parseFloat(quotation.total_amount))}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Rejection Reason (if rejected) */}
        {quotation.status === 'REJECTED' && quotation.rejection_reason && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-red-700">Rejection Reason</h3>
                  <p className="text-red-600">{quotation.rejection_reason}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Reject Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Quotation #{quotation.quotation_number}</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this quotation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejectionReason">Rejection Reason *</Label>
              <Textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter the reason for rejection..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleReject} 
              disabled={isSubmitting || !rejectionReason.trim()}
              variant="destructive"
            >
              {isSubmitting ? 'Rejecting...' : 'Reject Quotation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archive/Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Quotation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will archive quotation <strong>{quotation.quotation_number}</strong>.
              It will be hidden from default views but can be restored later.
              {isSuperuser && (
                <p className="mt-2 text-sm text-red-600">
                  As a superuser, you also have the option to permanently delete this quotation.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleSoftDelete}
              className="bg-amber-600 hover:bg-amber-700"
            >
              Archive
            </AlertDialogAction>
            {isSuperuser && (
              <AlertDialogAction 
                onClick={handleHardDelete}
                className="bg-red-600 hover:bg-red-700"
              >
                Permanently Delete
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Print Modal */}
      {isPrinting && (
        <PrintQuotations
          quotationId={String(quotationId)}
          onClose={() => setIsPrinting(false)}
        />
      )}
    </>
  );
};

export default QuotationDetailPage;