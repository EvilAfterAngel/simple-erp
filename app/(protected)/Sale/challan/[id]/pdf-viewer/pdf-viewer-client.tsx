"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react'; // Added useEffect
import { toast, Toaster } from "sonner";
import { ChallanPDF } from '../../components/ChallanPDF';
import { pdf } from '@react-pdf/renderer'; // Removed PDFViewer from import
import { HydratedChallanForPrint } from '../../types/challanTypes';


// Dynamically import PDFViewer with no SSR
import dynamic from 'next/dynamic';
import { CompanyLogoData } from "@/app/(protected)/PrintData/actions";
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

interface PdfViewerClientProps {
    challanData: HydratedChallanForPrint | null;
    logoData: CompanyLogoData | null;
}

export default function PdfViewerClient({ challanData, logoData }: PdfViewerClientProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isClient, setIsClient] = useState(false); // Added client check state

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDownloadPDF = async () => {
    if (!challanData) {
      toast.error("Challan data not available.");
      return;
    }

    setIsGeneratingPDF(true);
    try {
      const blob = await pdf(<ChallanPDF data={challanData} logoData={logoData} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `challan-${challanData.id}.pdf`;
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

  if (!challanData) {
    return (
        <div className="flex items-center justify-center h-screen">
            <p className="text-red-500">Could not load challan data.</p>
        </div>
    );
  }
  
  const backToDetailsPath = `/Sale/challan/${challanData.id}`;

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
            Challan Preview #{challanData.id}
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
            <ChallanPDF data={challanData} logoData={logoData} />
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