// app/(protected)/Sale/CustomerFollowUp/CustomerFollowUpList.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table';
import {
  getCustomerFollowUps,
  deleteCustomerFollowUp,
  markFollowUpCompleted,
  rescheduleFollowUp,
} from '@/app/(protected)/Sale/CustomerFollowUp/actions/followupActions';
import type { CustomerFollowUp, PaginatedResponse } from '@/app/(protected)/Sale/CustomerFollowUp/types/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { columns } from './components/columns';
import { useAuth } from "@/context/AuthContext";
import { format } from 'date-fns';

interface DatePickerWrapperProps {
  date: Date | undefined;
  setDate: (date: Date | undefined) => void;
  className?: string;
  fromDate?: Date;
}

const DatePickerWrapper: React.FC<DatePickerWrapperProps> = ({ date, setDate, className, fromDate }) => (
  <Popover>
    <PopoverTrigger asChild>
      <Button
        variant={"outline"}
        className={cn(
          "w-full justify-start text-left font-normal",
          !date && "text-muted-foreground",
          className
        )}
      >
        <CalendarIcon className="mr-2 h-4 w-4" />
        {date ? format(date, "PPP") : <span>Pick a date</span>}
      </Button>
    </PopoverTrigger>
    <PopoverContent className="w-auto p-0" align="start">
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        disabled={(date) =>
          fromDate ? date < fromDate : false
        }
        initialFocus
      />
    </PopoverContent>
  </Popover>
);

const CustomerFollowUpList = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  // --- PERMISSIONS ---
  const { can, loading: authLoading } = useAuth();

  const canCreate = useMemo(() => can('add'), [can]);
  const canView = useMemo(() => can('view'), [can]);
  const canEdit = useMemo(() => can('change'), [can]);
  const canDelete = useMemo(() => can('delete'), [can]);

  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [openRescheduleDialog, setOpenRescheduleDialog] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState<CustomerFollowUp | null>(null);
  const [newFollowUpDate, setNewFollowUpDate] = useState<Date | undefined>(undefined);

  const queryParams = {
    page: pagination.pageIndex + 1,
    page_size: pagination.pageSize,
    ...filters
  };

  const { data, isLoading: loading, isError, error, refetch } = useQuery<PaginatedResponse<CustomerFollowUp>, Error>({
    queryKey: ['customerFollowUps', queryParams],
    queryFn: () => getCustomerFollowUps(queryParams),
    placeholderData: keepPreviousData,
    enabled: canView && !authLoading,
  });

  const handleMarkCompleted = async (id: number) => {
    if (!canEdit) {
      toast.error("You don't have permission to mark follow-ups as completed.");
      return;
    }

    const toastId = toast.loading("Marking follow-up as completed...");
    try {
      // Optimistic update
      queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(['customerFollowUps', queryParams], (oldData) => {
        if (!oldData) return oldData;
        const today = format(new Date(), 'yyyy-MM-dd');
        return {
          ...oldData,
          results: oldData.results.map((followUp) =>
            followUp.id === id ? {
              ...followUp,
              status: 'COMPLETED',
              completed_date: today
            } : followUp
          ),
        };
      });

      await markFollowUpCompleted(id);
      toast.success('Follow-up marked as completed.', { id: toastId });
    } catch (err: any) {
      // Revert on error
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to mark follow-up as completed.', {
        id: toastId,
        description: err.message || 'An unknown error occurred.'
      });
    }
  };

  const handleDelete = async (id: number) => {
    if (!canDelete) {
      toast.error("You don't have permission to delete this follow-up.");
      return;
    }

    if (!confirm('Are you sure you want to delete this follow-up?')) return;

    const toastId = toast.loading("Deleting follow-up...");
    try {
      // Optimistic update
      queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(['customerFollowUps', queryParams], (oldData) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          results: oldData.results.filter((followUp) => followUp.id !== id),
          count: oldData.count - 1,
        };
      });

      await deleteCustomerFollowUp(id);
      toast.success('Follow-up deleted successfully.', { id: toastId });
    } catch (err: any) {
      // Revert on error
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to delete follow-up.', {
        id: toastId,
        description: err.message || 'An unknown error occurred.'
      });
    }
  };

  const handleRescheduleClick = (followUp: CustomerFollowUp) => {
    if (!canEdit) {
      toast.error("You don't have permission to reschedule this follow-up.");
      return;
    }
    setSelectedFollowUp(followUp);
    setNewFollowUpDate(followUp.followup_date ? new Date(followUp.followup_date) : undefined);
    setOpenRescheduleDialog(true);
  };

  const handleRescheduleSubmit = async () => {
    if (!canEdit) {
      toast.error("You don't have permission to perform this action.");
      setOpenRescheduleDialog(false);
      return;
    }

    if (!selectedFollowUp || !newFollowUpDate) {
      toast.error('Please select a follow-up and a new date.');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedDate = new Date(newFollowUpDate);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate <= today) {
      toast.error('New follow-up date must be in the future.');
      return;
    }

    const toastId = toast.loading("Rescheduling follow-up...");
    try {
      const newDateStr = format(newFollowUpDate, 'yyyy-MM-dd');

      // Optimistic update
      queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(['customerFollowUps', queryParams], (oldData) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          results: oldData.results.map((followUp) =>
            followUp.id === selectedFollowUp.id ? {
              ...followUp,
              status: 'RESCHEDULED',
              followup_date: newDateStr
            } : followUp
          ),
        };
      });

      await rescheduleFollowUp(selectedFollowUp.id, { new_followup_date: newDateStr });
      toast.success('Follow-up rescheduled successfully.', { id: toastId });
      setOpenRescheduleDialog(false);
    } catch (err: any) {
      // Revert on error
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to reschedule follow-up.', {
        id: toastId,
        description: err.message || 'An unknown error occurred.'
      });
    }
  };

  const tableColumns = columns(handleMarkCompleted, handleDelete, handleRescheduleClick);
  const isDataLoading = loading || authLoading;

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="p-4 space-y-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-6" role="alert">
          <p className="font-bold">Access Denied</p>
          <p className="block sm:inline">You do not have permission to view the Customer Follow-Ups list.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Customer Follow-Ups</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isDataLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isDataLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {canCreate && (
            <Button onClick={() => router.push('/Sale/CustomerFollowUp/create')}>
              <PlusIcon className="mr-2 h-4 w-4" /> Add Follow-Up
            </Button>
          )}
        </div>
      </div>

      {isDataLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      ) : isError ? (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-md">
          <h3 className="font-semibold">Error loading follow-ups</h3>
          <p className="mb-2">{error?.message || 'Failed to fetch follow-ups.'}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-2">
            Retry
          </Button>
        </div>
      ) : data?.results.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <h3 className="text-lg font-semibold mb-2">No follow-ups found</h3>
          <p className="text-muted-foreground mb-4">
            {Object.keys(filters).length > 0 ? 'Try adjusting your filters' : 'Get started by creating a new follow-up'}
          </p>
          {canCreate && (
            <Button onClick={() => router.push('/Sale/CustomerFollowUp/create')}>
              <PlusIcon className="mr-2 h-4 w-4" /> Add Follow-Up
            </Button>
          )}
        </div>
      ) : (
        <DataTable
          columns={tableColumns}
          data={data?.results || []}
          pageCount={Math.ceil((data?.count || 0) / pagination.pageSize)}
          pagination={pagination}
          setPagination={setPagination}
          onFiltersChange={setFilters}
        />
      )}

      {/* Reschedule Dialog */}
      <Dialog open={openRescheduleDialog} onOpenChange={setOpenRescheduleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Follow-Up</DialogTitle>
            <DialogDescription>
              Set a new date for the follow-up with {selectedFollowUp?.customer_name}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="newDate" className="text-right">New Date</Label>
              <div className="col-span-3">
                <DatePickerWrapper
                  date={newFollowUpDate}
                  setDate={setNewFollowUpDate}
                  fromDate={new Date()}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenRescheduleDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleRescheduleSubmit} disabled={!newFollowUpDate}>
              Reschedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerFollowUpList;