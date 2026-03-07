// app/HR-Department/Holidays/LeaveandHolidayApproval/LeaveandHolidayApproval.tsx

"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { 
  ThumbsUp, 
  ThumbsDown, 
  User, 
  MessageSquare, 
  CheckCircle, 
  XCircle, 
  FileText, 
  Gift, 
  Loader2, 
  ShieldX,
  ArrowLeft,
  Search,
  XCircle as XCircleIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import {
  fetchLeaveRequests,
  setLeaveRequestStatus,
  fetchHolidayRequests,
  setHolidayRequestStatus,
  fetchApprovalStatistics
} from './actions/LeaveandHolidayApprovalActions';
import { ApprovalRequest, ApprovalStatistics } from './types/LeaveandHolidayApprovalTypes';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';

type RequestType = 'Leave' | 'Holiday';
type Status = 'Pending' | 'Approved' | 'Rejected';

const ITEMS_PER_PAGE = 20;

const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
  if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function LeaveandHolidayApproval() {
  const [activeRequestType, setActiveRequestType] = useState<RequestType>('Leave');
  const [activeStatus, setActiveStatus] = useState<Status>('Pending');
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [statistics, setStatistics] = useState<ApprovalStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState("");
  const { can, loading: authLoading } = useAuth();

  const loadRequests = useCallback(async (reqType: RequestType, status: Status, page: number, searchTerm?: string) => {
  setLoading(true);
  try {
    let response;
    let normalizedResults: ApprovalRequest[] = [];
    
    if (reqType === 'Leave') {
      response = await fetchLeaveRequests(status, page);
      normalizedResults = response.results.map(r => ({ ...r, request_type: 'Leave' as const }));
      setTotalCount(response.count);
    } else {
      response = await fetchHolidayRequests(status, page);
      normalizedResults = response.results.map(r => ({
        ...r,
        request_type: 'Holiday' as const,
        employee_email: r.user_email
      }));
      setTotalCount(response.count);
    }
    
    // Apply client-side search filter if search term is provided
    if (searchTerm) {
      const filtered = normalizedResults.filter((request: ApprovalRequest) => {
        const searchLower = searchTerm.toLowerCase();
        
        // Check employee_email (common to both types)
        if (request.employee_email?.toLowerCase().includes(searchLower)) {
          return true;
        }
        
        // Type-specific properties
        if (request.request_type === 'Leave') {
          // For Leave requests
          return (
            (request as any).leave_type?.toLowerCase().includes(searchLower) ||
            (request as any).reason?.toLowerCase().includes(searchLower)
          );
        } else {
          // For Holiday requests
          return (
            (request as any).name?.toLowerCase().includes(searchLower) ||
            (request as any).description?.toLowerCase().includes(searchLower)
          );
        }
      });
      setRequests(filtered);
    } else {
      setRequests(normalizedResults);
    }
  } catch (error: any) {
    toast.error(`Failed to load ${status.toLowerCase()} ${reqType.toLowerCase()} requests: ${error.message}`);
    setRequests([]);
    setTotalCount(0);
  } finally {
    setLoading(false);
  }
}, []);

  const loadStatistics = useCallback(async () => {
    try {
      const stats = await fetchApprovalStatistics();
      setStatistics(stats);
    } catch (error: any) {
      toast.error(`Failed to load statistics: ${error.message}`);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadRequests(activeRequestType, activeStatus, currentPage, search);
    }
  }, [activeRequestType, activeStatus, currentPage, loadRequests, authLoading]);

  useEffect(() => {
    if (!authLoading) {
      loadStatistics();
    }
  }, [loadStatistics, authLoading]);

  // Separate effect for search to avoid double fetching
  useEffect(() => {
    if (!authLoading) {
      const timer = setTimeout(() => {
        loadRequests(activeRequestType, activeStatus, 1, search);
        setCurrentPage(1);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [search, activeRequestType, activeStatus, authLoading, loadRequests]);

  const handleSetStatus = async (id: number, type: RequestType, action: 'approve' | 'reject') => {
    const requiredPermission = `${action}_${type.toLowerCase()}request`;
    
    if (!can(requiredPermission)) {
      toast.error(`You don't have permission to ${action} ${type.toLowerCase()} requests.`);
      return;
    }

    setSubmittingId(id);
    const originalRequests = [...requests];
    setRequests(prev => prev.filter(req => req.id !== id));

    try {
      if (type === 'Leave') {
        await setLeaveRequestStatus(id, { action });
      } else {
        await setHolidayRequestStatus(id, { action });
      }
      toast.success(`${type} request has been ${action}d.`);
      await loadStatistics();
      loadRequests(activeRequestType, activeStatus, currentPage, search);
    } catch (error: any) {
      toast.error(`Failed to ${action} request: ${error.message}`);
      setRequests(originalRequests);
    } finally {
      setSubmittingId(null);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const resetFilters = () => {
    setSearch("");
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const pageNumbers = generatePagination(currentPage, totalPages);

  if (authLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p>Loading leave & holiday approvals...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!can('view')) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex flex-col justify-center items-center h-64 p-4">
            <div className="flex flex-col items-center gap-4 text-center">
              <ShieldX className="h-12 w-12 text-red-600" />
              <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
              <p className="text-red-600">You do not have permission to view leave and holiday approvals.</p>
              <Link href="/HR/dashboard">
                <Button variant="outline">Go to HR Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <Toaster />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Leave & Holiday Approvals</h1>
            <p className="text-muted-foreground">Review and manage leave and holiday requests</p>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="border rounded-lg p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-0 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Leaves</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statistics?.pending_leaves ?? '...'}</div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Holidays</CardTitle>
              <Gift className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statistics?.pending_holidays ?? '...'}</div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
              <ThumbsUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statistics ? `${statistics.approval_rate}%` : '...'}</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Filters */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by employee email..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <Tabs defaultValue="Leave" onValueChange={(value) => {
            setActiveRequestType(value as RequestType);
            setCurrentPage(1);
          }} className="col-span-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="Leave">Leave Requests</TabsTrigger>
              <TabsTrigger value="Holiday">Holiday Requests</TabsTrigger>
            </TabsList>
          </Tabs>
          
          <div></div>
          <div></div>
        </div>
        
        <div className="flex justify-end">
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
            <XCircleIcon className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Requests Table */}
      <div className="border rounded-lg">
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating requests...</p>
              </div>
            </div>
          )}
          
          {/* Status Tabs */}
          <Tabs value={activeStatus} onValueChange={(value) => {
            setActiveStatus(value as Status);
            setCurrentPage(1);
          }}>
            <div className="border-b">
              <TabsList className="grid w-full grid-cols-3 border-0 rounded-none">
                <TabsTrigger value="Pending" className="rounded-none border-r data-[state=active]:border-b-2 data-[state=active]:border-primary">
                  Pending
                </TabsTrigger>
                <TabsTrigger value="Approved" className="rounded-none border-r data-[state=active]:border-b-2 data-[state=active]:border-primary">
                  Approved
                </TabsTrigger>
                <TabsTrigger value="Rejected" className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary">
                  Rejected
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={activeStatus} className="m-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type / Name</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Reason / Description</TableHead>
                    <TableHead className="text-right">Actions / Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        No {activeStatus.toLowerCase()} {activeRequestType.toLowerCase()} requests found matching your filters
                      </TableCell>
                    </TableRow>
                  ) : (
                    requests.map(request => (
                      <TableRow key={`${request.request_type}-${request.id}`} className="hover:bg-muted/50">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            {request.employee_email}
                          </div>
                        </TableCell>
                        <TableCell>
                          {request.request_type === 'Leave' ? (
                            <Badge variant="outline">{request.leave_type}</Badge>
                          ) : (
                            <div className="font-semibold">{request.name}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          {formatDate(request.start_date)} - {formatDate(request.end_date)}
                          <div className="text-xs text-muted-foreground">{request.duration} day(s)</div>
                        </TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="truncate max-w-xs cursor-pointer flex items-center gap-1">
                                  <MessageSquare className="h-4 w-4" />
                                  {request.request_type === 'Leave' ? request.reason : request.description}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-md">{request.request_type === 'Leave' ? request.reason : request.description}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell className="text-right">
                          {activeStatus === 'Pending' ? (
                            <div className="flex justify-end gap-2">
                              {can(request.request_type === 'Leave' ? 'reject_leaverequest' : 'reject_holidayrequest') && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => handleSetStatus(request.id, request.request_type, 'reject')} 
                                  disabled={submittingId === request.id}
                                >
                                  <ThumbsDown className="mr-2 h-4 w-4" /> Reject
                                </Button>
                              )}
                              {can(request.request_type === 'Leave' ? 'approve_leaverequest' : 'approve_holidayrequest') && (
                                <Button 
                                  size="sm" 
                                  onClick={() => handleSetStatus(request.id, request.request_type, 'approve')} 
                                  disabled={submittingId === request.id}
                                >
                                  <ThumbsUp className="mr-2 h-4 w-4" /> Approve
                                </Button>
                              )}
                            </div>
                          ) : activeStatus === 'Approved' ? (
                            <div className="flex items-center justify-end gap-2 text-green-600">
                              <CheckCircle className="h-4 w-4" />
                              <span>Approved by {request.approved_by_email}</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2 text-red-600">
                              <XCircle className="h-4 w-4" />
                              <span>Rejected by {request.approved_by_email}</span>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Pagination - Only show if we have actual pagination from API */}
      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-sm text-muted-foreground">
            Showing {totalCount > 0 ? Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, totalCount) : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} requests
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1 || loading}
              className="h-8 w-8 p-0"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage - 1)} 
              disabled={currentPage === 1 || loading}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            {pageNumbers.map((page, index) =>
              page === '...' ? (
                <span key={index} className="px-1 text-muted-foreground">...</span>
              ) : (
                <Button
                  key={index}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page as number)}
                  disabled={loading}
                  className="h-8 w-8 p-0"
                >
                  {page}
                </Button>
              )
            )}
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(currentPage + 1)} 
              disabled={currentPage === totalPages || loading}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages || loading}
              className="h-8 w-8 p-0"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}