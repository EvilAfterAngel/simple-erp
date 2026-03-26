// app/(protected)/Accounts/audits/print/page.tsx
"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PDFViewer } from "@react-pdf/renderer";
import { AuditPDF } from "../components/AuditPDF";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

function AuditPrintContent() {
    const searchParams = useSearchParams();
    const { user } = useAuth();

    const [reportData, setReportData] = useState<any[]>([]);
    const [companyDetails, setCompanyDetails] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const dataParam = searchParams.get("data");
        const companyParam = searchParams.get("company");

        if (dataParam && companyParam) {
            try {
                setReportData(JSON.parse(decodeURIComponent(dataParam)));
                setCompanyDetails(JSON.parse(decodeURIComponent(companyParam)));
            } catch (error) {
                console.error("Error parsing preview data:", error);
            }
        }
        setLoading(false);
    }, [searchParams]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="animate-spin h-8 w-8" />
            </div>
        );
    }

    if (!reportData.length || !companyDetails) {
        return (
            <div className="flex h-screen items-center justify-center">
                <p className="text-destructive">Error: No report data found to preview.</p>
            </div>
        );
    }

    return (
        <div className="h-screen w-full">
            <PDFViewer className="w-full h-full" showToolbar={true}>
                <AuditPDF
                    reportData={reportData}
                    companyDetails={companyDetails}
                    user={user}
                />
            </PDFViewer>
        </div>
    );
}

export default function AuditPrintPage() {
    return (
        <Suspense
            fallback={
                <div className="flex h-screen items-center justify-center">
                    <Loader2 className="animate-spin h-8 w-8" />
                </div>
            }
        >
            <AuditPrintContent />
        </Suspense>
    );
}