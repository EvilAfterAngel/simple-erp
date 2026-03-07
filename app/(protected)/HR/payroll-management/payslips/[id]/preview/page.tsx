"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { PDFViewer } from '@react-pdf/renderer';
import { PayslipPDF } from "../../../components/PayslipPDF";
import { getPayslipById } from "../../../actions/payroll-actions";
import { getActiveOrganization } from "@/app/(protected)/Settings/organization/actions/organization";
import { Loader2 } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PayslipPreviewPage({ params }: PageProps) {
  const [payslip, setPayslip] = useState<any>(null);
  const [companyDetails, setCompanyDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const unwrappedParams = use(params);
  const payslipId = unwrappedParams.id;

  useEffect(() => {
    fetchData();
  }, [payslipId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [payslipData, companyData] = await Promise.all([
        getPayslipById(parseInt(payslipId)),
        getActiveOrganization()
      ]);
      
      setPayslip(payslipData);
      setCompanyDetails(companyData);
      
      console.log("Company details fetched for PDF:", {
        name: companyData?.name,
        hasLogo: !!companyData?.logo,
        logo: companyData?.logo
      });
      
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Loading PDF preview...</p>
          </div>
        </div>
      </div>
    );
  }
  
  if (!payslip) {
    return <div>Payslip not found</div>;
  }

  return (
    <div className="h-screen w-full">
      <PDFViewer className="w-full h-full">
        <PayslipPDF 
          payslip={payslip}
          companyDetails={companyDetails}
          user={null}
        />
      </PDFViewer>
    </div>
  );
}