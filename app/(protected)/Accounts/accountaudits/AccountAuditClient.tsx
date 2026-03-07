// app/transactions/accountaudits/AccountAuditClient.tsx
'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { History, Clock, User, FileText, Building, AlertCircle, ArrowLeft } from "lucide-react";
import { AccountAudit, isTransactionForAudit, isAccountTransferForAudit } from './../accountaudits/types/auditTypes';
import { formatCurrency } from '@/lib/utils/utils';
import { CustomCoinsIcon } from '@/components/icons/CustomCoinsIcon';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Helper functions (preserved from original)
const getBranchName = (audit: AccountAudit): string => {
  if (audit.changes?.branch && typeof audit.changes.branch === 'string') {
    return audit.changes.branch;
  }

  const details = audit.content_object_details;
  if (!details) return '-';

  if (isAccountTransferForAudit(details)) {
    return details.branch || '-';
  }

  if (isTransactionForAudit(details)) {
    if (typeof details.branch === 'object' && details.branch !== null) {
      return details.branch.name;
    }
    return details.branch ? `Branch #${details.branch}` : '-';
  }

  return '-';
};

const getAmount = (audit: AccountAudit): string | number | null => {
  const details = audit.content_object_details;
  if (!details) return null;

  if (isTransactionForAudit(details) && details.amount) {
    return details.amount;
  }

  if (isAccountTransferForAudit(details) && details.amount) {
    return details.amount;
  }

  return null;
};

const getNotes = (audit: AccountAudit): string => {
  if (audit.changes?.notes && typeof audit.changes.notes === 'string') {
    return audit.changes.notes;
  }

  const details = audit.content_object_details;
  if (!details) return '-';

  if (isTransactionForAudit(details) && details.notes) {
    return details.notes;
  }

  if (isAccountTransferForAudit(details) && details.notes) {
    return details.notes;
  }

  return '-';
};

const getDetails = (audit: AccountAudit): string => {
  if (audit.changes?.details && typeof audit.changes.details === 'string') {
    return audit.changes.details;
  }

  const details = audit.content_object_details;
  if (!details) return 'No details available';

  if (isTransactionForAudit(details)) {
    return `Transaction: ${details.transaction_type}, Amount: ${details.amount}`;
  }

  if (isAccountTransferForAudit(details)) {
    return `Transfer from ${details.from_account} to ${details.to_account}`;
  }

  return 'No details available';
};

const getActionVariant = (action: AccountAudit['action']): "default" | "secondary" | "destructive" | "outline" => {
  switch (action) {
    case 'created':
      return 'default';
    case 'updated':
      return 'secondary';
    case 'deleted':
      return 'destructive';
    case 'status_changed':
      return 'outline';
    default:
      return 'secondary';
  }
};

// Memoized components
const FormattedDate = ({ timestamp }: { timestamp: string }) => {
  const date = new Date(timestamp);
  return (
    <div className="flex flex-col">
      <span className="font-medium">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
      <span className="text-xs text-muted-foreground">
        {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
      </span>
    </div>
  );
};

const Currency = ({ amount }: { amount: string | number }) => {
  return (
    <div className="font-medium">
      {formatCurrency(amount, {
        currency: 'BDT',
        showSymbol: true,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}
    </div>
  );
};

const TruncatedText = ({ text, maxLength = 50 }: { text: any; maxLength?: number }) => {
  const displayText = useMemo(() => {
    if (!text && text !== 0) return '-';

    if (typeof text === 'string') return text;
    if (typeof text === 'object') {
      try {
        return JSON.stringify(text);
      } catch {
        return 'Object';
      }
    }
    return String(text);
  }, [text]);

  if (displayText.length <= maxLength) {
    return <span>{displayText}</span>;
  }

  return (
    <span title={displayText} className="truncate block">
      {displayText.substring(0, maxLength)}...
    </span>
  );
};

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
  
  const [error] = useState<string | null>(initialError || null);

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
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Error loading audit records</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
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
                    <TableHead className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Timestamp
                      </div>
                    </TableHead>
                    <TableHead className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        User
                      </div>
                    </TableHead>
                    <TableHead className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        Branch
                      </div>
                    </TableHead>
                    <TableHead className="px-6 py-3">Action</TableHead>
                    <TableHead className="px-6 py-3">Type</TableHead>
                    <TableHead className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <CustomCoinsIcon className="h-4 w-4" />
                        Amount
                      </div>
                    </TableHead>
                    <TableHead className="px-6 py-3">Details</TableHead>
                    <TableHead className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Notes
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialAudits.length > 0 ? (
                    initialAudits.map((audit, index) => {
                      const branchName = getBranchName(audit);
                      const amount = getAmount(audit);
                      const details = getDetails(audit);
                      const notes = getNotes(audit);
                      const auditKey = audit.id || `audit-${index}-${audit.timestamp}`;

                      return (
                        <TableRow key={auditKey} className="hover:bg-muted/50">
                          <TableCell className="px-6 py-4">
                            <FormattedDate timestamp={audit.timestamp || new Date().toISOString()} />
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium text-primary">
                                  {audit.user?.charAt(0).toUpperCase() || 'S'}
                                </span>
                              </div>
                              <span className="font-medium">{audit.user || 'System'}</span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4 text-muted-foreground" />
                              <span>{branchName}</span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant={getActionVariant(audit.action)} className="capitalize">
                              {audit.action?.replace('_', ' ') || 'unknown'}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant="secondary" className="capitalize">
                              {audit.content_type_model || 'unknown'}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            {amount ? <Currency amount={amount} /> : '-'}
                          </TableCell>
                          <TableCell className="px-6 py-4 max-w-xs">
                            <div className="truncate" title={details}>
                              {details}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 max-w-xs">
                            <TruncatedText text={notes} />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <History className="h-12 w-12 text-muted-foreground/50 mb-4" />
                          <p className="text-lg font-medium">No audit records found</p>
                          <p className="text-muted-foreground mt-1">Audit trail will appear here once actions are performed</p>
                        </div>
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
                          onClick={(e) => { 
                            e.preventDefault(); 
                            handlePageChange(initialCurrentPage - 1); 
                          }}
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
                              onClick={(e) => { 
                                e.preventDefault(); 
                                handlePageChange(page as number); 
                              }}
                              isActive={initialCurrentPage === page}
                              className={initialCurrentPage === page ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}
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
                            handlePageChange(initialCurrentPage + 1); 
                          }}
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