// app/transactions/accountaudits/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { History, Eye } from "lucide-react";
import { AccountAudit } from '@/app/transactions/accountaudits/types/auditTypes';
import { getAccountAudits } from '@/app/transactions/accountaudits/actions/accountauditsactions';
// CHANGED: Import formatDateTime instead of formatDate
import { formatDateTime } from '@/lib/utils/utils';

// Helper to give actions a color
const getActionVariant = (action: AccountAudit['action']): "default" | "secondary" | "destructive" | "outline" => {
  switch (action) {
    case 'created':
      return 'default'; // Greenish in shadcn
    case 'updated':
      return 'secondary'; // Bluish/Grayish
    case 'deleted':
      return 'destructive'; // Red
    case 'status_changed':
      return 'outline'; // Yellowish/Orange
    default:
      return 'secondary';
  }
};

export default function AccountAuditList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audits, setAudits] = useState<AccountAudit[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 10; // Audits can have more items per page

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
        // Reverse the array to show oldest first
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4">Loading audit trail...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="text-center text-red-600 bg-red-100 p-4 rounded-lg">
          <p className="font-bold">Error loading audit records</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6" />
            <span>Account Audit Trail</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {/* START: Added SL# column */}
                  <TableHead className="w-[50px]">SL#</TableHead>
                  {/* END: Added SL# column */}
                  <TableHead>Date & Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Audited Object</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audits.length > 0 ? (
                  audits.map((audit, index) => (
                    <TableRow key={audit.id}>
                      {/* START: SL# Cell */}
                      <TableCell className="font-medium">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </TableCell>
                      {/* END: SL# Cell */}
                      {/* CHANGED: Use formatDateTime here */}
                      <TableCell>{formatDateTime(audit.timestamp)}</TableCell>
                      <TableCell>{audit.user || 'System'}</TableCell>
                      <TableCell>
                        <Badge variant={getActionVariant(audit.action)} className="capitalize">
                          {audit.action.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm capitalize">{audit.content_type_model}</span>
                        <span className="text-xs text-muted-foreground ml-2">(ID: {audit.object_id})</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/transactions/accountaudits/${audit.id}`} className="text-blue-600 hover:text-blue-800 flex items-center justify-end gap-1">
                          <Eye className="h-4 w-4" />
                          <span>View</span>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    {/* ColSpan updated to 6 (5 original columns + 1 SL# column) */}
                    <TableCell colSpan={6} className="text-center">No audit records found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
             <div className="mt-6 flex flex-col items-center gap-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage - 1); }} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                  {getPaginationRange().map((page, index) => (
                    <PaginationItem key={index}>
                      {page === '...' ? (
                        <span>...</span>
                      ) : (
                        <PaginationLink href="#" onClick={(e) => { e.preventDefault(); handlePageChange(page as number); }} isActive={currentPage === page}>
                          {page}
                        </PaginationLink>
                      )}
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage + 1); }} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
              <div className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} records
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}