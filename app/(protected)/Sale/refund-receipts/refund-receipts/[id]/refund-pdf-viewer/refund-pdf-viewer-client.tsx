// app/(protected)/Sale/refund-receipts/refund-receipts/[id]/refund-pdf-viewer/refund-pdf-viewer-client.tsx
"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast, Toaster } from "sonner";

import { pdf, PDFViewer } from '@react-pdf/renderer';
import { LogoData } from '@/app/(protected)/PrintData/types';
import { HydratedRefundReceipt } from "../../actions/refundreceiptsactions";
import { RefundReceiptPDF } from "../../components/RefundReceiptPDF";


interface RefundPdfViewerClientProps {
  receipt: HydratedRefundReceipt | null;
  logoData: LogoData | null;
}

export default function RefundPdfViewerClient({ receipt, logoData }: RefundPdfViewerClientProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleDownloadPDF = async () => {
    if (!receipt) {
      toast.error("Refund receipt data not available.");
      return;
    }

    setIsGeneratingPDF(true);
    try {
      const blob = await pdf(<RefundReceiptPDF receipt={receipt} logoData={logoData} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `refund-receipt-${receipt.receipt_number}.pdf`;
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

  if (!receipt) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500">Could not load refund receipt data.</p>
      </div>
    );
  }
  
  const backToDetailsPath = `/Sale/refund-receipts/refund-receipts/${receipt.id}`;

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
            Refund Receipt Preview #{receipt.receipt_number}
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
        <PDFViewer className='w-full h-full'>
          <RefundReceiptPDF receipt={receipt} logoData={logoData} />
        </PDFViewer>
      </div>
    </div>
  );
}