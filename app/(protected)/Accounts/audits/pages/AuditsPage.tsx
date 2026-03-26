// app/(protected)/Accounts/features/audits/pages/AuditsPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";
import { pdf } from "@react-pdf/renderer"; // Already present

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Search, AlertCircle, ArrowLeft, Eye, Printer, Download } from "lucide-react";

// Types
import { AccountAudit } from "../../types/account-types";

// Actions
import { getAccountAudits } from "../../actions/account-actions";
import { getActiveOrganization } from "@/app/(protected)/Settings/organization/actions/organization"; // Already present

// PDF Component
import { AuditPDF } from "../components/AuditPDF"; // Already present

const ITEMS_PER_PAGE = 10;

const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getActionVariant = (action: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (action) {
        case "created":
            return "default";
        case "updated":
            return "secondary";
        case "deleted":
            return "destructive";
        case "status_changed":
            return "outline";
        default:
            return "secondary";
    }
};

export default function AuditsPage() {
    const router = useRouter();
    const { can, user } = useAuth();
    const [audits, setAudits] = useState<AccountAudit[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [companyDetails, setCompanyDetails] = useState<any>(null); // Added state for company details
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    const canView = can("view_accountaudit");

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch company details on mount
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

    const fetchAudits = useCallback(async () => {
        if (!canView) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({
                page: currentPage.toString(),
                page_size: ITEMS_PER_PAGE.toString(),
                ...(debouncedSearchTerm && { search: debouncedSearchTerm }),
            });
            const data = await getAccountAudits(params);
            setAudits(data.results);
            setTotalCount(data.count);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load audit records");
            console.error("Error fetching audit records:", err);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, debouncedSearchTerm, canView]);

    useEffect(() => {
        fetchAudits();
    }, [fetchAudits]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchTerm]);

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startItem = totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5; // e.g., 1, 2, 3, 4, 5 or 1, ..., 4, 5, 6, ..., 10

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            // Always show first page
            pages.push(1);

            // Determine start and end for central block
            let startPage = Math.max(2, currentPage - Math.floor(maxVisiblePages / 2) + 1);
            let endPage = Math.min(totalPages - 1, currentPage + Math.floor(maxVisiblePages / 2) - 1);

            // Adjust if near beginning or end
            if (currentPage <= Math.ceil(maxVisiblePages / 2)) {
                endPage = maxVisiblePages - 1;
            } else if (currentPage > totalPages - Math.ceil(maxVisiblePages / 2)) {
                startPage = totalPages - maxVisiblePages + 2;
            }

            // Add leading ellipsis if needed
            if (startPage > 2) {
                pages.push("...");
            }

            // Add central pages
            for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
            }

            // Add trailing ellipsis if needed
            if (endPage < totalPages - 1) {
                pages.push("...");
            }

            // Always show last page if not already in central block
            if (!pages.includes(totalPages)) {
                pages.push(totalPages);
            }
        }
        return pages;
    };

    // UPDATED FUNCTION: handlePrintPreview
    const handlePrintPreview = () => {
        if (audits.length === 0 || !companyDetails) {
            toast.info("No data or company details available for print preview.");
            return;
        }

        const params = new URLSearchParams({
            data: encodeURIComponent(JSON.stringify(audits)),
            company: encodeURIComponent(JSON.stringify(companyDetails)),
            user: encodeURIComponent(JSON.stringify(user)), // Pass user for audit or display in PDF
        });
        window.open(`/Accounts/audits/print?${params.toString()}`, "_blank");
    };

    // UPDATED FUNCTION: handleExportPDF (renamed from generatePDF in snippet, kept existing name)
    const handleExportPDF = async () => {
        if (audits.length === 0 || !companyDetails) {
            toast.info("No data or company details available to export PDF.");
            return;
        }

        setIsGeneratingPDF(true);
        try {
            const blob = await pdf(
                <AuditPDF
                    reportData={audits}
                    companyDetails={companyDetails}
                    user={user} // Pass the user object to the PDF component
                />
            ).toBlob();

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `audit-trail-${format(new Date(), "yyyy-MM-dd")}.pdf`;
            document.body.appendChild(link); // Append to body to make it clickable in all browsers
            link.click();
            document.body.removeChild(link); // Clean up
            URL.revokeObjectURL(url); // Release the object URL
            toast.success("PDF downloaded successfully!");
        } catch (error) {
            console.error("PDF generation error:", error);
            toast.error("Failed to generate PDF");
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view audit records.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <Eye className="h-6 w-6 text-primary" />
                        Account Audit Trail
                    </h2>
                    <p className="text-muted-foreground text-sm">Track all changes made to accounts and transactions</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePrintPreview}
                        disabled={audits.length === 0 || isGeneratingPDF || !companyDetails} // Disable if no companyDetails
                    >
                        <Printer className="mr-2 h-4 w-4" /> Preview
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleExportPDF}
                        disabled={audits.length === 0 || isGeneratingPDF || !companyDetails} // Disable if no companyDetails
                    >
                        {isGeneratingPDF ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Download className="mr-2 h-4 w-4" />
                        )}
                        {isGeneratingPDF ? "Generating..." : "Export PDF"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative w-full md:w-72 mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search audit records..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Audit Records ({totalCount})</CardTitle>
                    <CardDescription>Chronological log of all account changes</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Timestamp</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Model</TableHead>
                                    <TableHead>Details</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-12">
                                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                            <p className="text-sm text-muted-foreground mt-2">Loading audit records...</p>
                                        </TableCell>
                                    </TableRow>
                                ) : error ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-destructive">
                                            {error}
                                        </TableCell>
                                    </TableRow>
                                ) : audits.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No audit records found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    audits.map((audit) => (
                                        <TableRow key={audit.id} className="hover:bg-muted/50">
                                            <TableCell className="whitespace-nowrap text-xs">{formatDateTime(audit.timestamp)}</TableCell>
                                            <TableCell>{audit.user || "System"}</TableCell>
                                            <TableCell>
                                                <Badge variant={getActionVariant(audit.action)} className="capitalize">
                                                    {audit.action.replace(/_/g, " ")}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="capitalize">
                                                    {audit.content_type_model}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="max-w-md truncate">
                                                {audit.changes?.details ||
                                                    (audit.content_object_details &&
                                                        (typeof audit.content_object_details === "string"
                                                            ? audit.content_object_details
                                                            : JSON.stringify(audit.content_object_details).slice(0, 100))) ||
                                                    "No details"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" onClick={() => router.push(`/Accounts/audits/${audit.id}`)}>
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t">
                            <div className="text-sm text-muted-foreground">
                                Showing {startItem}-{endItem} of {totalCount} records
                            </div>
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage > 1) setCurrentPage((p) => p - 1);
                                            }}
                                            className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>
                                    {generatePageNumbers().map((page, index) => (
                                        <PaginationItem key={index}>
                                            {page === "..." ? (
                                                <span className="px-4 py-2">...</span>
                                            ) : (
                                                <PaginationLink
                                                    href="#"
                                                    isActive={currentPage === page}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        setCurrentPage(page as number);
                                                    }}
                                                >
                                                    {page}
                                                </PaginationLink>
                                            )}
                                        </PaginationItem>
                                    ))}
                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage < totalPages) setCurrentPage((p) => p + 1);
                                            }}
                                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}