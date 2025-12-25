// app/(protected)/Sale/invoice/[id]/invoice-pdf-viewer/invoice-pdf-viewer-client.tsx
"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, Suspense } from 'react';
import { toast, Toaster } from "sonner";

import dynamic from 'next/dynamic';
import { pdf } from '@react-pdf/renderer';
import { CompanyLogoData } from '@/app/(protected)/PrintData/actions';
import { HydratedInvoice } from '../../actions/invoiceactions';
import { InvoicePDF } from '../../components/InvoicePDF';

// Dynamically import PDFViewer with no SSR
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

// Alternatively, if you're not using Next.js dynamic import:
// const PDFViewer = dynamic(() => import('@react-pdf/renderer').then((mod) => mod.PDFViewer), { ssr: false });

interface InvoicePdfViewerClientProps {
  invoice: HydratedInvoice | null;
  logoData: CompanyLogoData | null;
}

export default function InvoicePdfViewerClient({ invoice, logoData }: InvoicePdfViewerClientProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDownloadPDF = async () => {
    if (!invoice) {
      toast.error("Invoice data not available.");
      return;
    }

    setIsGeneratingPDF(true);
    try {
      const blob = await pdf(<InvoicePDF invoice={invoice} logoData={logoData} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${invoice.invoice_number}.pdf`;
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

  if (!invoice) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500">Could not load invoice data.</p>
      </div>
    );
  }

  const backToDetailsPath = `/Sale/invoice/${invoice.id}`;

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
            <FileText className="h-5 w-5" />
            Invoice Preview #{invoice.invoice_number}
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
          <Suspense fallback={
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading PDF preview...</p>
              </div>
            </div>
          }>
            <PDFViewer className='w-full h-full'>
              <InvoicePDF invoice={invoice} logoData={logoData} />
            </PDFViewer>
          </Suspense>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-600">Initializing PDF viewer...</p>
          </div>
        )}
      </div>
    </div>
  );
}