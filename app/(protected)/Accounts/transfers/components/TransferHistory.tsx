// pp\(protected)\Accounts\transfers\components\TransferHistory.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

// NEW IMPORTS FOR PDF GENERATION
import { pdf } from "@react-pdf/renderer";
import { TransferPDF } from "./TransferPDF"; // Ensure this file exists
import { getActiveOrganization } from "@/app/(protected)/Settings/organization/actions/organization"; // Ensure this action exists

// UI Components
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Printer, Download } from "lucide-react";

// Types
import { AccountTransfer, PaginatedResponse } from "../../types/account-types";
// Actions
import { getAccountTransfers } from "../../actions/account-actions";


const ITEMS_PER_PAGE = 10;

export default function TransferHistory() {
    const { user } = useAuth();
    const [data, setData] = useState<PaginatedResponse<AccountTransfer> | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    // NEW STATE: Add state for company details
    const [companyDetails, setCompanyDetails] = useState<any>(null);


    const fetchTransfers = useCallback(async (pageNum: number) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: pageNum.toString(),
                page_size: ITEMS_PER_PAGE.toString(),
                ordering: "-date",
            });
            const transfers = await getAccountTransfers(params);
            setData(transfers);
        } catch (error) {
            toast.error("Failed to load transfer history");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTransfers(page);
    }, [page, fetchTransfers]);

    // NEW EFFECT: Fetch company details on mount
    useEffect(() => {
        const fetchCompany = async () => {
            try {
                const org = await getActiveOrganization();
                setCompanyDetails(org);
            } catch (error) {
                console.error("Failed to fetch company details:", error);
                toast.error("Failed to load company details for PDF/Print");
            }
        };
        fetchCompany();
    }, []); // Empty dependency array means it runs once on mount

    const formatCurrency = (amount: string) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 2,
        }).format(parseFloat(amount));
    };

    // UPDATED FUNCTION: handlePrintPreview to open in new tab
    const handlePrintPreview = () => {
        if (!data || data.results.length === 0 || !companyDetails) {
            toast.info("No data or company details available for print preview.");
            return;
        }

        // Encode data and company details to be passed as URL parameters
        // This is useful if your print route is a separate page component that renders the PDF
        const params = new URLSearchParams({
            data: encodeURIComponent(JSON.stringify(data.results)),
            company: encodeURIComponent(JSON.stringify(companyDetails)),
            user: encodeURIComponent(JSON.stringify(user)), // Pass user for audit or display in PDF
        });
        window.open(`/Accounts/transfers/print?${params.toString()}`, "_blank");
    };

    // UPDATED FUNCTION: generatePDF function
    const generatePDF = async () => {
        if (!data || data.results.length === 0 || !companyDetails) {
            toast.info("No data or company details available to generate PDF.");
            return;
        }
        setIsGeneratingPDF(true);
        try {
            const blob = await pdf(
                <TransferPDF
                    reportData={data.results}
                    companyDetails={companyDetails}
                    user={user} // Pass the user object to the PDF component
                />
            ).toBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `transfer-history-${format(new Date(), "yyyy-MM-dd")}.pdf`;
            document.body.appendChild(link); // Append to body to make it clickable in all browsers
            link.click();
            document.body.removeChild(link); // Clean up
            URL.revokeObjectURL(url); // Release the object URL
            toast.success("PDF downloaded!");
        } catch (error) {
            toast.error("Failed to generate PDF");
            console.error("PDF generation error:", error);
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    if (loading && !data) {
        return (
            <div className="flex justify-center p-8">
                <Loader2 className="animate-spin h-8 w-8" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-end gap-2 mb-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrintPreview}
                    disabled={loading || !data?.results.length || !companyDetails} // Disable if no companyDetails
                >
                    <Printer className="mr-2 h-4 w-4" /> Preview PDF
                </Button>
                <Button
                    size="sm"
                    onClick={generatePDF}
                    disabled={loading || !data?.results.length || isGeneratingPDF || !companyDetails} // Disable if no companyDetails
                >
                    {isGeneratingPDF ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Download className="mr-2 h-4 w-4" />
                    )}
                    Download PDF
                </Button>
            </div>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>From</TableHead>
                                <TableHead>To</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead>User</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data?.results.map((transfer) => (
                                <TableRow key={transfer.id}>
                                    <TableCell className="whitespace-nowrap text-xs">
                                        {format(new Date(transfer.date), "dd MMM yyyy HH:mm")}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-sm">{transfer.from_account_display}</span>
                                            <span className="text-[10px] text-muted-foreground uppercase">
                                                {transfer.from_account_type}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-sm">{transfer.to_account_display}</span>
                                            <span className="text-[10px] text-muted-foreground uppercase">
                                                {transfer.to_account_type}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right font-bold text-sm">
                                        {formatCurrency(transfer.amount)}
                                    </TableCell>
                                    <TableCell className="text-[10px] text-muted-foreground">
                                        {transfer.user}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!data?.results || data.results.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No transfers found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {data && data.count > ITEMS_PER_PAGE && (
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                        Showing {data.results.length} of {data.count} transfers
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => p - 1)}
                            disabled={!data?.previous}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => p + 1)}
                            disabled={!data?.next}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}