"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react'; // Added useEffect
import { Skeleton } from '@/components/ui/skeleton';
import { toast, Toaster } from "sonner";
import { ReceiptPDF } from '../../payment-receipts/components/ReceiptPDF';
import { pdf } from '@react-pdf/renderer'; // Removed PDFViewer from import
import { Card, CardHeader, CardContent } from '@/components/ui/card'; 
import type { HydratedReceipt } from '../../payment-receipts/actions/paymentreceiptsactions';

// Dynamically import PDFViewer with no SSR
import dynamic from 'next/dynamic';
import { CompanyLogoData } from '@/app/(protected)/PrintData/actions';
const PDFViewer = dynamic(
  () => import('@react-pdf/renderer').then((mod) => mod.PDFViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading PDF viewer...</p>
        </div>
      </div>
    )
  }
);

// This skeleton is now only visible during initial page load if the server component is slow
const PdfReciptDetailSkeleton = () => (
    <div className="container mx-auto py-8 animate-pulse">
        <div className="mb-4 flex justify-between items-center">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-32" />
        </div>
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-6 w-1/4" />
                </div>
            </CardHeader>
            <CardContent>
                <Skeleton className="h-[70vh] w-full" /> 
            </CardContent>
        </Card>
    </div>
);

// CHANGED: Props are now the full data objects
interface PdfViewerClientProps {
    receipt: HydratedReceipt | null;
    logoData: CompanyLogoData | null;
}

export default function PdfViewerClient({ receipt, logoData }: PdfViewerClientProps) {
  // REMOVED: All client-side data fetching logic (useState for receipt, isLoading, useEffect)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isClient, setIsClient] = useState(false); // Added client check state

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDownloadPDF = async () => {
    if (!receipt) {
      toast.error("Receipt data not available.");
      return;
    }

    setIsGeneratingPDF(true);
    try {
      // The `receipt` prop is now correctly typed as HydratedReceipt
      const blob = await pdf(<ReceiptPDF receipt={receipt} logoData={logoData} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payment-receipt-${receipt.receipt_number}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error("Failed to generate PDF. Please try again.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // If the server-side fetch failed, the receipt will be null
  if (!receipt) {
    // You can show a specific error message or redirect
    return (
        <div className="flex items-center justify-center h-screen">
            <p className="text-red-500">Could not load receipt data.</p>
        </div>
    );
  }
  
  const backToDetailsPath = `/Sale/invoice-receipts/${receipt.id}`;

  return (
    <div className="flex flex-col h-screen w-full"> 
      <Toaster />
      
      <div className="flex justify-between items-center p-4 bg-background border-b z-10">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline">
            <Link href={backToDetailsPath}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Details
            </Link>
          </Button>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Payment Receipt Preview #{receipt.receipt_number}
          </h1>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="default" 
            onClick={handleDownloadPDF}
            disabled={isGeneratingPDF}
          >
            <Download className="mr-2 h-4 w-4" /> 
            {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
          </Button>
        </div>
      </div>

      <div className="flex-grow"> 
        {/* Only render PDFViewer on client side */}
        {isClient ? (
          <PDFViewer className='w-full h-full'>
            {/* This now passes the correctly typed `receipt` prop */}
            <ReceiptPDF receipt={receipt} logoData={logoData} />
          </PDFViewer>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-600">Initializing PDF viewer...</p>
          </div>
        )}
      </div>
    </div>
  );
}