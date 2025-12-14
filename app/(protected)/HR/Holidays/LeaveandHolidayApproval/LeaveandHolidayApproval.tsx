// app/HR-Department/Holidays/LeaveandHolidayApproval/LeaveandHolidayApproval.tsx

"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { ThumbsUp, ThumbsDown, Clock, User, Calendar, MessageSquare, CheckCircle, XCircle, FileText, Gift, Loader2, ShieldX } from 'lucide-react';
import {
  fetchLeaveRequests,
  setLeaveRequestStatus,
  fetchHolidayRequests,
  setHolidayRequestStatus,
  fetchApprovalStatistics
} from './actions/LeaveandHolidayApprovalActions';
import { ApprovalRequest, ApprovalStatistics } from './types/LeaveandHolidayApprovalTypes';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePermissions } from '@/context/PermissionContext';

type RequestType = 'Leave' | 'Holiday';
type Status = 'Pending' | 'Approved' | 'Rejected';

export default function LeaveandHolidayApproval() {
  const [activeRequestType, setActiveRequestType] = useState<RequestType>('Leave');
  const [activeStatus, setActiveStatus] = useState<Status>('Pending');
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [statistics, setStatistics] = useState<ApprovalStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const { can, isLoading: permissionsLoading } = usePermissions();
  const currentPage = 1;

  const loadRequests = useCallback(async (reqType: RequestType, status: Status, page: number) => {
    setLoading(true);
    try {
      let response;
      if (reqType === 'Leave') {
        response = await fetchLeaveRequests(status, page);
        // Normalize data
        const normalizedResults = response.results.map(r => ({ ...r, request_type: 'Leave' as const }));
        setRequests(normalizedResults);
      } else {
        response = await fetchHolidayRequests(status, page);
        // Normalize data
        const normalizedResults = response.results.map(r => ({ 
            ...r, 
            request_type: 'Holiday' as const,
            employee_email: r.user_email // Normalize user_email to employee_email
        }));
        setRequests(normalizedResults);
      }
    } catch (error: any) {
      toast.error(`Failed to load ${status.toLowerCase()} ${reqType.toLowerCase()} requests: ${error.message}`);
      setRequests([]);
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
    if (!permissionsLoading) {
        loadRequests(activeRequestType, activeStatus, currentPage);
    }
  }, [activeRequestType, activeStatus, currentPage, loadRequests, permissionsLoading]);

  useEffect(() => {
    if (!permissionsLoading) {
        loadStatistics();
    }
  }, [loadStatistics, permissionsLoading]);


  const handleSetStatus = async (id: number, type: RequestType, action: 'approve' | 'reject') => {
    const requiredPermission = type === 'Leave' ? `${action}_leaverequest` : `${action}_holidayrequest`;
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
  
  if (permissionsLoading) {
    return (
        <div className="flex items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (!can('view_leaveandholidayapproval')) {
      return (
          <div className="w-full max-w-7xl mx-auto mt-8 text-center">
              <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                  <div className="flex flex-col items-center gap-4">
                      <ShieldX className="h-12 w-12 text-red-600" />
                      <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                      <p className="text-red-600">You do not have permission to view leave and holiday approvals.</p>
                      <Link href="/HR/dashboard">
                          <Button variant="outline">Go to HR Dashboard</Button>
                      </Link>
                  </div>
              </Card>
          </div>
      );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
      <Toaster />
      <h1 className="text-3xl font-bold">Leave & Holiday Approvals</h1>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pending Leaves</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.pending_leaves ?? '...'}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pending Holidays</CardTitle><Gift className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.pending_holidays ?? '...'}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Approval Rate</CardTitle><ThumbsUp className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics ? `${statistics.approval_rate}%` : '...'}</div></CardContent>
        </Card>
      </div>

      <Tabs defaultValue="Leave" onValueChange={(value) => setActiveRequestType(value as RequestType)}>
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="Leave">Leave Requests</TabsTrigger>
            <TabsTrigger value="Holiday">Holiday Requests</TabsTrigger>
        </TabsList>
      </Tabs>
      
      {/* Requests Table with Status Tabs */}
      <Tabs value={activeStatus} onValueChange={(value) => setActiveStatus(value as Status)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="Pending">Pending</TabsTrigger>
          <TabsTrigger value="Approved">Approved</TabsTrigger>
          <TabsTrigger value="Rejected">Rejected</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeStatus} className="mt-4">
            <Card>
              <CardContent className="p-0">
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
                    {loading ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8">Loading requests...</TableCell></TableRow>
                    ) : requests.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8">No {activeStatus.toLowerCase()} {activeRequestType.toLowerCase()} requests found.</TableCell></TableRow>
                    ) : (
                      requests.map(request => (
                        <TableRow key={`${request.request_type}-${request.id}`}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2"><User className="h-4 w-4" />{request.employee_email}</div>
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
                                    <Button variant="outline" size="sm" onClick={() => handleSetStatus(request.id, request.request_type, 'reject')} disabled={submittingId === request.id}><ThumbsDown className="mr-2 h-4 w-4" /> Reject</Button>
                                )}
                                {can(request.request_type === 'Leave' ? 'approve_leaverequest' : 'approve_holidayrequest') && (
                                    <Button size="sm" onClick={() => handleSetStatus(request.id, request.request_type, 'approve')} disabled={submittingId === request.id}><ThumbsUp className="mr-2 h-4 w-4" /> Approve</Button>
                                )}
                              </div>
                            ) : activeStatus === 'Approved' ? (
                                <div className="flex items-center justify-end gap-2 text-green-600"><CheckCircle className="h-4 w-4" /><span>Approved by {request.approved_by_email}</span></div>
                            ) : (
                                <div className="flex items-center justify-end gap-2 text-red-600"><XCircle className="h-4 w-4" /><span>Rejected by {request.approved_by_email}</span></div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
      </Tabs>
    </div>
  );
}