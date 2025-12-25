// app/Accounts/accountaudits/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Clock, User, FileText, Building, AlertCircle, ArrowLeft } from "lucide-react";
import { AccountAudit } from './../accountaudits/types/auditTypes';
import { getAccountAudits } from './../accountaudits/actions/accountauditsactions';
import { formatCurrency } from '@/lib/utils/utils';
import { CustomCoinsIcon } from '@/components/icons/CustomCoinsIcon';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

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

const TruncatedText = ({ text, maxLength = 50 }: { text: any, maxLength?: number }) => {
  if (!text && text !== 0) return <span className="text-muted-foreground">-</span>;

  let displayText: string;

  if (typeof text === 'string') {
    displayText = text;
  } else if (typeof text === 'object') {
    try {
      displayText = JSON.stringify(text);
    } catch {
      displayText = 'Object';
    }
  } else {
    displayText = String(text);
  }

  if (displayText.length <= maxLength) {
    return <span>{displayText}</span>;
  }

  return (
    <span title={displayText} className="truncate block">
      {displayText.substring(0, maxLength)}...
    </span>
  );
};

export default function AccountAuditList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audits, setAudits] = useState<AccountAudit[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const params = new URLSearchParams({
          page: currentPage.toString(),
          page_size: itemsPerPage.toString()
        });
        const response = await getAccountAudits(params);
        if (response && response.results) {
          setAudits([...response.results].reverse());
          setTotalCount(response.count);
          setTotalPages(Math.ceil(response.count / itemsPerPage));
        } else {
          throw new Error("Invalid data format received from the server.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch audit records');
        console.error('Error fetching audits:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getPaginationRange = () => {
    const range: (string | number)[] = [];
    const maxVisiblePages = 5;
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
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="p-4 md:p-8">
        <Card className="max-w-8xl mx-auto">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <History className="h-6 w-6" />
              <span>All Transactions</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="rounded-lg border overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {[...Array(8)].map((_, i) => (
                        <TableHead key={i}>
                          <Skeleton className="h-4 w-24" />
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...Array(5)].map((_, i) => (
                      <TableRow key={i}>
                        {[...Array(8)].map((_, j) => (
                          <TableCell key={j}>
                            <Skeleton className="h-4 w-full" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-center p-6">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Error loading audit records</h3>
              <p className="text-muted-foreground mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                Retry
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 space-y-6">
      <Toaster />

      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
          {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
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
                  {audits.length > 0 ? (
                    audits.map((audit, index) => {
                      const branch = audit.changes?.branch ||
                        (audit.content_object_details && 'branch' in audit.content_object_details
                          ? audit.content_object_details.branch
                          : '-');
                      const amount = (audit.content_object_details && 'amount' in audit.content_object_details
                        ? audit.content_object_details.amount
                        : null);
                      const details = audit.changes?.details || 'No details available';
                      const notes = audit.changes?.notes ||
                        (audit.content_object_details && 'notes' in audit.content_object_details
                          ? audit.content_object_details.notes
                          : '-');

                      return (
                        <TableRow key={audit.id} className="hover:bg-muted/50">
                          <TableCell className="px-6 py-4">
                            <FormattedDate timestamp={audit.timestamp} />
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
                              <span>{branch}</span>
                            </div>
                          </TableCell>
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

            {totalPages > 1 && (
              <div className="border-t px-6 py-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-sm text-muted-foreground">
                    Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
                    <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalCount)}</span> of{" "}
                    <span className="font-medium">{totalCount}</span> results
                  </div>

                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => { e.preventDefault(); handlePageChange(currentPage - 1); }}
                          className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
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
                              isActive={currentPage === page}
                              className={currentPage === page ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}
                            >
                              {page}
                            </PaginationLink>
                          )}
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          onClick={(e) => { e.preventDefault(); handlePageChange(currentPage + 1); }}
                          className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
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
    </div>
  );
}