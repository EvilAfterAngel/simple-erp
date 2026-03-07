'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { History, Clock, User, FileText, Building, AlertCircle, ArrowLeft, Download, Printer, Loader2, Eye } from "lucide-react";
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { toast } from 'sonner';
import { pdf } from '@react-pdf/renderer';

// Types & Actions
import { AccountAudit, isTransactionForAudit, isAccountTransferForAudit } from './../accountaudits/types/auditTypes';
import { getActiveOrganization } from '@/app/(protected)/Settings/organization/actions/organization';
import { Organization } from '@/app/(protected)/Settings/organization/types/organization';
import { useAuth } from '@/context/AuthContext';

// Components
import { AccountAuditPDF } from './components/AccountAuditPDF';
import { CustomCoinsIcon } from '@/components/icons/CustomCoinsIcon';

// Utils (Your Centralized Library)
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';

/**
 * HELPER FUNCTIONS
 */
const getBranchName = (audit: AccountAudit): string => {
  if (audit.changes?.branch && typeof audit.changes.branch === 'string') {
    return audit.changes.branch;
  }

  const details = audit.content_object_details;
  if (!details) return '-';

  if (isAccountTransferForAudit(details)) {
    return details.branch_name || '-';
  }

  if (isTransactionForAudit(details)) {
    return details.branch?.name || '-';
  }

  return '-';
};

const getAmountValue = (audit: AccountAudit): number | null => {
  const details = audit.content_object_details;
  if (!details) return null;

  if (isTransactionForAudit(details) || isAccountTransferForAudit(details)) {
    return details.amount ? parseFloat(details.amount) : null;
  }

  return null;
};

const getNotes = (audit: AccountAudit): string => {
  if (audit.changes?.notes && typeof audit.changes.notes === 'string') {
    return audit.changes.notes;
  }

  const details = audit.content_object_details;
  if (!details) return '-';

  if (isTransactionForAudit(details) && details.notes) return details.notes;
  if (isAccountTransferForAudit(details) && details.notes) return details.notes;

  return '-';
};

const getDetails = (audit: AccountAudit): string => {
  if (audit.changes?.details && typeof audit.changes.details === 'string') {
    return audit.changes.details;
  }

  const details = audit.content_object_details;
  if (!details) return 'System Log';

  if (isTransactionForAudit(details)) {
    return `Transaction: ${details.transaction_type} (${formatCurrency(details.amount)})`;
  }

  if (isAccountTransferForAudit(details)) {
    return `Transfer: ${details.from_account_display} to ${details.to_account_display}`;
  }

  return 'Details hidden in sub-object';
};

const getActionVariant = (action: AccountAudit['action']): "default" | "secondary" | "destructive" | "outline" => {
  switch (action) {
    case 'created': return 'default';
    case 'updated': return 'secondary';
    case 'deleted': return 'destructive';
    case 'status_changed': return 'outline';
    default: return 'secondary';
  }
};

/**
 * COMPONENT
 */
interface AccountAuditClientProps {
  initialAudits: AccountAudit[];
  initialTotalCount: number;
  initialTotalPages: number;
  initialCurrentPage: number;
  itemsPerPage: number;
  error?: string;
}

export default function AccountAuditClient({
  initialAudits,
  initialTotalCount,
  initialTotalPages,
  initialCurrentPage,
  itemsPerPage,
  error: initialError,
}: AccountAuditClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
  const [error] = useState<string | null>(initialError || null);

  // Load Org details for PDF generation
  useEffect(() => {
    getActiveOrganization().then(setCompanyDetails).catch(console.error);
  }, []);

  const handlePrintPreview = () => {
    if (!initialAudits.length || !companyDetails) return;
    const params = new URLSearchParams({
      data: encodeURIComponent(JSON.stringify(initialAudits)),
      company: encodeURIComponent(JSON.stringify(companyDetails)),
    });
    window.open(`${pathname}/print?${params.toString()}`, '_blank');
  };

  const generatePDF = async () => {
    if (!initialAudits.length) return;
    setIsGeneratingPDF(true);
    try {
      const blob = await pdf(
        <AccountAuditPDF
          reportData={initialAudits}
          companyDetails={companyDetails}
          user={user}
        />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-trail-${new Date().getTime()}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Audit trail downloaded!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePageChange = useCallback((page: number) => {
    if (page >= 1 && page <= initialTotalPages) {
      const params = new URLSearchParams(window.location.search);
      params.set('page', page.toString());
      router.push(`${pathname}?${params.toString()}`);
    }
  }, [initialTotalPages, pathname, router]);

  const getPaginationRange = useCallback(() => {
    const range: (string | number)[] = [];
    const maxVisiblePages = 5;
    const currentPage = initialCurrentPage;
    const totalPages = initialTotalPages;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) { range.push(i); }
    } else {
      const leftBound = Math.max(1, currentPage - 2);
      const rightBound = Math.min(totalPages, currentPage + 2);
      if (leftBound > 1) { range.push(1); if (leftBound > 2) { range.push('...'); } }
      for (let i = leftBound; i <= rightBound; i++) { range.push(i); }
      if (rightBound < totalPages) { if (rightBound < totalPages - 1) { range.push('...'); } range.push(totalPages); }
    }
    return range;
  }, [initialCurrentPage, initialTotalPages]);

  if (error) {
    return (
      <Card className="max-w-8xl mx-auto">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center text-center p-6">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-xl font-semibold mb-2">Error loading audit records</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Toaster />
      
      <div className="flex items-center justify-between mb-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/Accounts">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Link>
        </Button>

        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrintPreview} disabled={!initialAudits.length}>
                <Printer className="mr-2 h-4 w-4" /> Preview
            </Button>
            <Button size="sm" onClick={generatePDF} disabled={isGeneratingPDF || !initialAudits.length}>
                {isGeneratingPDF ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Download PDF
            </Button>
        </div>
      </div>

      <Card className="max-w-8xl mx-auto">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6" />
            <span>Account Audit Trail</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-lg border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-6 py-3">Timestamp</TableHead>
                    <TableHead className="px-6 py-3">User</TableHead>
                    <TableHead className="px-6 py-3">Branch</TableHead>
                    <TableHead className="px-6 py-3">Action</TableHead>
                    <TableHead className="px-6 py-3">Type</TableHead>
                    <TableHead className="px-6 py-3">Amount</TableHead>
                    <TableHead className="px-6 py-3">Details</TableHead>
                    <TableHead className="px-6 py-3">Notes</TableHead>
                    <TableHead className="px-6 py-3">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialAudits.length > 0 ? (
                    initialAudits.map((audit, index) => {
                      const amount = getAmountValue(audit);
                      return (
                        <TableRow key={audit.id || index} className="hover:bg-muted/50">
                          <TableCell className="px-6 py-4 text-xs whitespace-nowrap">
                            {formatDateTime(audit.timestamp)}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className="font-medium">{audit.user || 'System'}</span>
                          </TableCell>
                          <TableCell className="px-6 py-4">{getBranchName(audit)}</TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant={getActionVariant(audit.action)} className="capitalize">
                              {audit.action.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant="secondary" className="capitalize">
                              {audit.content_type_model}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4 whitespace-nowrap">
                            {amount !== null ? formatCurrency(amount) : '-'}
                          </TableCell>
                          <TableCell className="px-6 py-4 max-w-xs">
                            <div className="truncate text-xs" title={getDetails(audit)}>
                              {getDetails(audit)}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 max-w-xs text-xs italic text-muted-foreground">
                            {getNotes(audit)}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Button variant="ghost" size="icon" asChild>
                                <Link href={`${pathname}/${audit.id}`}>
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="px-6 py-12 text-center text-muted-foreground italic">
                        No audit records found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {initialTotalPages > 1 && (
              <div className="border-t px-6 py-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-sm text-muted-foreground">
                    Showing <span className="font-medium">{(initialCurrentPage - 1) * itemsPerPage + 1}</span> to{" "}
                    <span className="font-medium">{Math.min(initialCurrentPage * itemsPerPage, initialTotalCount)}</span> of{" "}
                    <span className="font-medium">{initialTotalCount}</span> results
                  </div>

                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => { e.preventDefault(); handlePageChange(initialCurrentPage - 1); }}
                          className={initialCurrentPage === 1 ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>
                      {getPaginationRange().map((page, index) => (
                        <PaginationItem key={index}>
                          {page === '...' ? (
                            <span className="px-3 py-1 text-muted-foreground">...</span>
                          ) : (
                            <PaginationLink
                              href="#"
                              onClick={(e) => { e.preventDefault(); handlePageChange(page as number); }}
                              isActive={initialCurrentPage === page}
                            >
                              {page}
                            </PaginationLink>
                          )}
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          onClick={(e) => { e.preventDefault(); handlePageChange(initialCurrentPage + 1); }}
                          className={initialCurrentPage === initialTotalPages ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}