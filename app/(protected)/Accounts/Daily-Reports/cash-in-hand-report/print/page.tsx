"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PDFViewer } from '@react-pdf/renderer';
import { CashInHandPDF } from "../../../components/CashInHandPDF";
import { CashInHandEntry } from "../../types/ReportTypes";
import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

// Separate component to use useSearchParams()
function CashInHandPreviewContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  
  const [reportData, setReportData] = useState<CashInHandEntry[]>([]);
  const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [totals, setTotals] = useState({ opening: 0, received: 0, deposited: 0, closing: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Parse data from URL parameters (passed from CashInHand.tsx)
    const dataParam = searchParams.get('data');
    const companyParam = searchParams.get('company');
    const dateParam = searchParams.get('date');
    const totalsParam = searchParams.get('totals');

    if (dataParam && companyParam && dateParam && totalsParam) {
      try {
        setReportData(JSON.parse(decodeURIComponent(dataParam)));
        setCompanyDetails(JSON.parse(decodeURIComponent(companyParam)));
        setSelectedDate(new Date(decodeURIComponent(dateParam)));
        setTotals(JSON.parse(decodeURIComponent(totalsParam)));
      } catch (error) {
        console.error('Error parsing preview data:', error);
      }
    }
    setLoading(false);
  }, [searchParams]);

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Generating PDF Preview...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!reportData.length || !selectedDate) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-destructive font-semibold">Error: No report data found to preview.</p>
      </div>
    );
  }

  return (
    <div className="h-screen w-full">
      <PDFViewer className="w-full h-full" showToolbar={true}>
        <CashInHandPDF 
          reportData={reportData}
          companyDetails={companyDetails}
          selectedDate={selectedDate}
          totals={totals}
          user={user}
        />
      </PDFViewer>
    </div>
  );
}

// Main Page Component with Suspense boundary for useSearchParams
export default function PrintCashHandPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    }>
      <CashInHandPreviewContent />
    </Suspense>
  );
}