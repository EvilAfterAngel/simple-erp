// app/(protected)/Sale/CustomerFollowUp/components/CustomerFollowUpList.tsx

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table';
import {
  getCustomerFollowUps,
  deleteCustomerFollowUp,
  markFollowUpCompleted,
  rescheduleFollowUp,
  CustomerFollowUp,
  PaginatedResponse,
} from '@/app/(protected)/Sale/CustomerFollowUp/actions/followupActions';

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
import { DatePicker } from '@/components/ui/date-picker';
import { columns } from './components/columns';

const DatePickerWrapper = ({ date, setDate, ...props }: any) => (
  <DatePicker
    selected={date}
    onSelect={setDate}
    {...props}
  />
);
const CustomerFollowUpList = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [openRescheduleDialog, setOpenRescheduleDialog] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState<CustomerFollowUp | null>(null);
  const [newFollowUpDate, setNewFollowUpDate] = useState<Date | undefined>(undefined);

  // Build query parameters
  const queryParams = {
    page: pagination.pageIndex + 1,
    page_size: pagination.pageSize,
    ...filters,
  };

  const { data, isLoading, isError, error, refetch } = useQuery<PaginatedResponse<CustomerFollowUp>, Error>({
    queryKey: ['customerFollowUps', queryParams],
    queryFn: () => getCustomerFollowUps(queryParams),
    placeholderData: keepPreviousData,
  });

const handleMarkCompleted = async (id: number) => {
  try {
    // Optimistic update
    queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(
      ['customerFollowUps', queryParams],
      (oldData: PaginatedResponse<CustomerFollowUp> | undefined) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          results: oldData.results.map((followUp: CustomerFollowUp) =>
            followUp.id === id
              ? { 
                  ...followUp, 
                  status: 'COMPLETED', 
                  completed_date: new Date().toISOString().split('T')[0] 
                }
              : followUp
          )
          };
        }
      );
      
      await markFollowUpCompleted(id);
      toast.success('Follow-up marked as completed.');
    } catch (err: any) {
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to mark follow-up as completed.', {
        description: err.message || 'An unknown error occurred.',
      });
    }
  };

const handleDelete = async (id: number) => {
  if (!confirm('Are you sure you want to delete this follow-up?')) {
    return;
  }

  try {
    // Optimistic update
    queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(
      ['customerFollowUps', queryParams],
      (oldData: PaginatedResponse<CustomerFollowUp> | undefined) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          results: oldData.results.filter((followUp: CustomerFollowUp) => followUp.id !== id),
          count: oldData.count - 1,
        };
      }
    );
      
      await deleteCustomerFollowUp(id);
      toast.success('Follow-up deleted successfully.');
    } catch (err: any) {
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to delete follow-up.', {
        description: err.message || 'An unknown error occurred.',
      });
    }
  };

  const handleRescheduleClick = (followUp: CustomerFollowUp) => {
    setSelectedFollowUp(followUp);
    setNewFollowUpDate(followUp.followup_date ? new Date(followUp.followup_date) : undefined);
    setOpenRescheduleDialog(true);
  };

  const handleRescheduleSubmit = async () => {
    if (!selectedFollowUp || !newFollowUpDate) {
      toast.error('Please select a follow-up and a new date.');
      return;
    }

    // Validate that new date is in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(newFollowUpDate);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate <= today) {
      toast.error('New follow-up date must be in the future.');
      return;
    }

    try {
      const newDateStr = newFollowUpDate.toISOString().split('T')[0];
      
      // Optimistic update
      queryClient.setQueryData<PaginatedResponse<CustomerFollowUp>>(
      ['customerFollowUps', queryParams],
      (oldData: PaginatedResponse<CustomerFollowUp> | undefined) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          results: oldData.results.map((followUp: CustomerFollowUp) =>
            followUp.id === selectedFollowUp.id
              ? { 
                  ...followUp, 
                  status: 'RESCHEDULED', 
                  followup_date: newDateStr 
                }
              : followUp
          ),
          };
        }
      );
      
      await rescheduleFollowUp(selectedFollowUp.id, {
        new_followup_date: newDateStr,
      });
      toast.success('Follow-up rescheduled successfully.');
      setOpenRescheduleDialog(false);
    } catch (err: any) {
      queryClient.invalidateQueries({ queryKey: ['customerFollowUps'] });
      toast.error('Failed to reschedule follow-up.', {
        description: err.message || 'An unknown error occurred.',
      });
    }
  };

  // Create columns with action handlers
  const tableColumns = columns(handleMarkCompleted, handleDelete, handleRescheduleClick);

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Customer Follow-Ups</h2>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => router.push('/Sale/CustomerFollowUp/create')}>
            <PlusIcon className="mr-2 h-4 w-4" /> Add Follow-Up
          </Button>
        </div>
      </div>

      {isLoading ? (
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
            {Object.keys(filters).length > 0
              ? 'Try adjusting your filters'
              : 'Get started by creating a new follow-up'}
          </p>
          <Button onClick={() => router.push('/Sale/CustomerFollowUp/create')}>
            <PlusIcon className="mr-2 h-4 w-4" /> Add Follow-Up
          </Button>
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
              <Label htmlFor="newDate" className="text-right">
                New Date
              </Label>
              <DatePickerWrapper
                date={newFollowUpDate}
                setDate={setNewFollowUpDate}
                className="col-span-3"
                fromDate={new Date()}
              />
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