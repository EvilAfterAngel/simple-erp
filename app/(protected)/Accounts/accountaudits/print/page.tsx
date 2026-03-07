"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PDFViewer } from '@react-pdf/renderer';
import { AccountAuditPDF } from "../components/AccountAuditPDF";
import { AccountAudit } from "../types/auditTypes";
import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

function AuditPrintContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  
  const [reportData, setReportData] = useState<AccountAudit[]>([]);
  const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const dataParam = searchParams.get('data');
    const companyParam = searchParams.get('company');

    if (dataParam && companyParam) {
      try {
        setReportData(JSON.parse(decodeURIComponent(dataParam)));
        setCompanyDetails(JSON.parse(decodeURIComponent(companyParam)));
      } catch (error) {
        console.error('Error parsing preview data:', error);
      }
    }
    setLoading(false);
  }, [searchParams]);

  if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>;

  return (
    <div className="h-screen w-full">
      <PDFViewer className="w-full h-full">
        <AccountAuditPDF 
          reportData={reportData}
          companyDetails={companyDetails}
          user={user}
        />
      </PDFViewer>
    </div>
  );
}

export default function PrintAuditPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <AuditPrintContent />
    </Suspense>
  );
}