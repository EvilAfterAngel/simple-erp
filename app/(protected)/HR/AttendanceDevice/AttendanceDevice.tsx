// app\(protected)\HR\AttendanceDevice\AttendanceDevice.tsx
'use client';

import React, { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query'; 
import { PlusCircle, ArrowLeft, Search, XCircle, ChevronRight, ChevronsRight, ChevronLeft, ChevronsLeft } from 'lucide-react';
import { getKioskDevices } from '@/app/(protected)/HR/actions/HRactions';
import { KioskDeviceTable } from './KioskDeviceTable';
import { KioskDeviceDialog } from './KioskDeviceDialog';
import { KioskDevice } from '@/app/(protected)/HR/actions/HRschema';
import { Button } from '@/components/ui/button';
import { getAllBranches } from '../../Settings/branch/actions/Branchactions';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { useDebouncedCallback } from 'use-debounce';

export function AttendanceDevice() {
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<KioskDevice | null>(null);
  const [search, setSearch] = useState('');
  
  const {
    data: devicesData = { results: [], count: 0, next: null, previous: null },
    isLoading: isLoadingDevices,
    isError: isErrorDevices,
    error: errorDevices,
  } = useQuery({
    queryKey: ['kioskDevices', page],
    queryFn: () => getKioskDevices(page),
    placeholderData: keepPreviousData,
  });

  const {
    data: branchesData = [],
    isLoading: isLoadingBranches,
    isError: isErrorBranches,
  } = useQuery({
    queryKey: ['allBranches'],
    queryFn: () => getAllBranches(),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = isLoadingDevices || isLoadingBranches;
  const isError = isErrorDevices || isErrorBranches;
  const totalPages = Math.ceil(devicesData.count / 10);

  const handleOpenDialog = (device?: KioskDevice) => {
    setEditingDevice(device || null);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingDevice(null);
  };

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 500);

  const resetFilters = () => {
    setSearch('');
    setPage(1);
  };

  if (isLoading && !devicesData.results.length) {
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
              <p>Loading attendance devices...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container mx-auto py-8">
        <div className="border rounded-lg">
          <div className="border-b p-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
            </Button>
          </div>
          <div className="flex flex-col justify-center items-center h-64 text-destructive p-4">
            <p className="text-lg font-medium">Error: {(errorDevices as Error)?.message || 'Failed to load data'}</p>
            <p className="text-muted-foreground mb-4">Please check your connection and try again</p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/HR/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back</Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Attendance Kiosk Devices</h1>
            <p className="text-muted-foreground">Manage and configure attendance kiosk devices</p>
          </div>
        </div>
        <Button onClick={() => handleOpenDialog()} className="hidden sm:flex">
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Device
        </Button>
      </div>

      {/* Filters */}
      <div className="border rounded-lg p-4">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by device name or ID..."
              className="pl-10"
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>
          
          {/* Empty columns to match the 5-column layout */}
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
        
        <div className="flex justify-between items-center">
          <Button onClick={() => handleOpenDialog()} className="sm:hidden">
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New Device
          </Button>
          <Button variant="outline" onClick={resetFilters} className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <div className="relative">
          {isLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm">Updating devices...</p>
              </div>
            </div>
          )}
          
          <KioskDeviceTable
            devices={devicesData.results}
            onEdit={handleOpenDialog}
          />
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-sm text-muted-foreground">
          Showing {devicesData.count > 0 ? Math.min((page - 1) * 10 + 1, devicesData.count) : 0} to {Math.min(page * 10, devicesData.count)} of {devicesData.count} devices
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(1)} 
              disabled={page === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(page - 1)} 
              disabled={page === 1 || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const pageNum = i + 1;
              if (totalPages > 7) {
                // Simple pagination: show first, last, and current ±1
                if (pageNum === 1 || pageNum === totalPages || Math.abs(page - pageNum) <= 1) {
                  return (
                    <Button
                      key={pageNum}
                      variant={page === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPage(pageNum)}
                      disabled={isLoading}
                      className="h-8 w-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                }
                if (pageNum === 2 || pageNum === totalPages - 1) {
                  return <span key={`dots-${pageNum}`} className="px-1 text-muted-foreground">...</span>;
                }
                return null;
              }
              return (
                <Button
                  key={pageNum}
                  variant={page === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(pageNum)}
                  disabled={isLoading}
                  className="h-8 w-8 p-0"
                >
                  {pageNum}
                </Button>
              );
            })}
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(page + 1)} 
              disabled={page === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(totalPages)} 
              disabled={page === totalPages || isLoading}
              className="h-8 w-8 p-0"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Dialog */}
      {isDialogOpen && (
        <KioskDeviceDialog
          isOpen={isDialogOpen}
          onClose={handleCloseDialog}
          device={editingDevice}
          branches={branchesData}
        />
      )}
    </div>
  );
}