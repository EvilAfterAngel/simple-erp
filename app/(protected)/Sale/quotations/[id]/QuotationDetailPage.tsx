"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Toaster, toast } from 'sonner';
import { ArrowLeft, User, FileCheck2, Package, Package2, Printer } from 'lucide-react';
// Correct path assuming PrintQuotations.tsx is in the same directory
import PrintQuotations from "./PrintQuotations";
// Assuming these are the correct paths for actions and types
import { getQuotationById, getQuotationItemsByQuotation, convertQuotationToInvoice } from '../actions/quotationActions';
import { Quotation, QuotationItem, QuotationStatus } from '../types/quotationType';
import { formatCurrency, formatDate, getAbsoluteImageUrl } from '@/lib/utils/utils';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

// Assume getStatusColor is defined elsewhere or copy it here if it's not globally available
const getStatusColor = (status: QuotationStatus): string => {
  switch (status) {
    case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'APPROVED': return 'bg-green-100 text-green-800 border-green-300';
    case 'REJECTED': return 'bg-red-100 text-red-800 border-red-300';
    case 'CONVERTED': return 'bg-blue-100 text-blue-800 border-blue-300';
    default: return 'bg-orange-100 text-orange-800 border-orange-300';
  }
};

// Product Carousel Component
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
                <CardContent className="flex aspect-square items-center justify-center p-0 relative border border-black"> {/* Added border-black */}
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

interface QuotationDetailPageProps {
  quotationId: number; // Assuming this prop is passed correctly
}

const QuotationDetailPage: React.FC<QuotationDetailPageProps> = ({ quotationId }) => {
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const router = useRouter();

  // --- NEW STATE FOR PRINTING MODAL ---
  const [isPrinting, setIsPrinting] = useState(false);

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

  const handleConvertToInvoice = async () => {
    if (!quotation) return;
    const toastId = toast.loading(`Converting to Invoice...`);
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
      toast.error(`Failed to convert quotation.`, { id: toastId, description: error.message });
    }
  };

  const formatProductDate = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  // --- Skeleton Component ---
  const QuotationDetailSkeleton = () => (
    <div className="container mx-auto p-4 md:p-8 space-y-6">
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10 w-40" />
      </div>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-6 w-36 mb-4" />
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-6 w-28 mb-4" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-6 w-24 mb-4" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-6 w-32 mb-4" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-8 w-48" />
      </div>
    </div>
  );

  if (isLoading) {
    return <QuotationDetailSkeleton />;
  }

  if (!quotation) {
    return (
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
              <Link href="/Sale/quotations"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
            </Button>
            <h1 className="text-3xl font-bold">Quotation Not Found</h1>
          </div>
        </div>
        <p className="text-muted-foreground">The requested quotation could not be found.</p>
      </div>
    );
  }

  return (
    // Wrap the entire return content in a single React Fragment
    <>
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <Toaster richColors position="top-right" />
        <div className="flex items-center justify-between">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
              <Link href="/Sale/quotations"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
            </Button>
            <h1 className="text-3xl font-bold">Quotation #{quotation.quotation_number}</h1>
            <p className="text-muted-foreground">Issued on {formatDate(quotation.date_issued)} | Valid until {formatDate(quotation.valid_until)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={`px-3 py-1 text-sm capitalize border ${getStatusColor(quotation.status)}`}>
              {quotation.status.replace('_', ' ').toLowerCase()}
            </Badge>
            {quotation.status === 'APPROVED' && (
              <Button onClick={handleConvertToInvoice}>
                <FileCheck2 className="mr-2 h-4 w-4" /> Convert to Invoice
              </Button>
            )}
            {/* --- PRINT QUOTATION BUTTON --- */}
            <Button variant="default" size="sm" onClick={() => setIsPrinting(true)} disabled={isLoading}>
              <Printer className="mr-2 h-4 w-4" /> Print Quotation
            </Button>
            {/* ------------------------- */}
          </div>
        </div>

        {/* Customer and Branch Details Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Customer Details Card */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Customer Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-base">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Name</p>
                  <p className="text-base">{quotation.customer.customer_name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Main Phone</p>
                  <p className="text-base">{quotation.customer.phone_number1}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Secondary Phone</p>
                  <p className="text-base">{quotation.customer.phone_number2 || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Address</p>
                  <p className="text-base">{quotation.customer.address || 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quotation Items Table Card */}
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
                  <TableHead className="w-[250px] text-base">Product</TableHead>
                  <TableHead className="w-[120px] text-base">SKU</TableHead>
                  <TableHead className="w-[300px] text-base">Specifications</TableHead>
                  <TableHead className="text-center w-[150px] text-base">Image</TableHead>
                  <TableHead className="text-center w-[80px] text-base">Quantity</TableHead>
                  <TableHead className="w-[120px] text-base">Unit Price</TableHead>
                  <TableHead className="w-[100px] text-base">Discount</TableHead>
                  <TableHead className="text-right w-[150px] text-base">Total Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const product = item.product;
                  const mainImage = product?.images?.find(img => img.is_main) || (product?.images && product.images.length > 0 ? product.images[0] : undefined);
                  const imageUrl = mainImage?.image || product?.main_image_url || '';
                  const specifications = product?.attributes?.filter((attr: any) => attr.is_specification) || [];
                  const hasSpecifications = specifications.length > 0;

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium max-w-[250px] truncate text-base">
                        <div className="flex flex-col">
                          <div>{product?.product_name || 'N/A'}</div>
                          {product?.product_description && (
                            <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {product.product_description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm w-[120px] truncate text-base">
                        {product?.product_sku || 'N/A'}
                      </TableCell>
                      <TableCell className="max-w-[300px] text-base">
                        {hasSpecifications ? (
                          <div className="space-y-1">
                            {specifications.map((spec: any) => (
                              <div key={spec.id} className="text-sm">
                                <span className="font-medium text-primary">{spec.title}:</span>
                                <span className="mt-1 line-clamp-2 dark:text-white">
                                  {spec.content.length > 40 ? `${spec.content.substring(0, 40)}...` : spec.content}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-sm">No specifications</span>
                        )}
                      </TableCell>
                      <TableCell className="text-base">
                        {imageUrl ? (
                          <div className="flex justify-center">
                            <div className="w-64 h-64 relative border border-black rounded-lg">
                              <Image
                                src={getAbsoluteImageUrl(imageUrl)}
                                alt={product?.product_name || 'Product Image'}
                                fill
                                style={{ objectFit: "contain" }}
                                className="rounded-lg p-2"
                                onError={(e) => { console.error('Image failed to load:', imageUrl); e.currentTarget.style.display = 'none'; }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="w-32 h-32 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 mx-auto border-2">
                            <Package2 className="h-8 w-8" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-bold text-lg w-[80px] text-base">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="font-semibold w-[10px] text-base">
                        {formatCurrency(item.unit_cost)}
                      </TableCell>
                      <TableCell className="font-semibold w-[100px] text-base">
                        {formatCurrency(item.discount)}
                      </TableCell>
                      <TableCell className="text-right font-semibold w-[100px] text-base">
                        {formatCurrency(parseFloat(item.total_price))}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <div className="w-full max-w-sm space-y-2">
            <div className="flex justify-between font-bold text-lg border-t pt-2 text-base">
              <span>Total Amount</span>
              <span className="text-2xl">{formatCurrency(parseFloat(quotation.total_amount))}</span>
            </div>
          </div>
        </div>
      </div>
      {/* The PrintQuotations modal is rendered here conditionally */}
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