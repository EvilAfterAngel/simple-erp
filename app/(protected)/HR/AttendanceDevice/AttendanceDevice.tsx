// app/attendance/AttendanceDevice/AttendanceDevice.tsx
'use client';

import React, { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query'; 
import { PlusCircle, AlertCircle } from 'lucide-react';
import { getKioskDevices } from './actions/AttendanceDeviceAvtions';
import { KioskDeviceTable } from './KioskDeviceTable';
import { KioskDeviceDialog } from './KioskDeviceDialog';
import { KioskDevice } from './types/AttendanceDeviceTypes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { getAllBranches } from '../../Settings/branch/actions/Branchactions';



export function AttendanceDevice() {
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<KioskDevice | null>(null);
  
  const {
    data: devicesData,
    isLoading: isLoadingDevices,
    isError: isErrorDevices,
    error: errorDevices,
  } = useQuery({
    queryKey: ['kioskDevices', page],
    queryFn: () => getKioskDevices(page),
    placeholderData: keepPreviousData,
  });

  const {
    data: branchesData,
    isLoading: isLoadingBranches,
    isError: isErrorBranches,
    error: errorBranches,
  } = useQuery({
    queryKey: ['allBranches'],
    queryFn: () => getAllBranches(),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = isLoadingDevices || isLoadingBranches;
  const isError = isErrorDevices || isErrorBranches;
  const error = errorDevices || errorBranches;
  const totalPages = devicesData ? Math.ceil(devicesData.count / 10) : 1;

  const handleOpenDialog = (device?: KioskDevice) => {
    setEditingDevice(device || null);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingDevice(null);
  };

  const handlePageChange = (direction: 'next' | 'prev') => {
    setPage((currentPage) => {
      if (direction === 'next' && devicesData?.next) {
        return currentPage + 1;
      }
      if (direction === 'prev' && devicesData?.previous) {
        return currentPage - 1;
      }
      return currentPage;
    });
  };

  const renderContent = () => {
    if (isLoading && !devicesData) {
      return (
        <div className="space-y-4 p-6">
          <Skeleton className="h-12 w-1/3" />
          <Skeleton className="h-[400px] w-full rounded-md" />
        </div>
      );
    }

    if (isError) {
      return (
        <Alert variant="destructive" className="m-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Data</AlertTitle>
          <AlertDescription>
            Failed to load required data: {(error as Error).message}
          </AlertDescription>
        </Alert>
      );
    }

    return (
      <>
        <KioskDeviceTable
          devices={devicesData?.results || []}
          onEdit={handleOpenDialog}
        />

        {totalPages > 1 && (
          <div className="border-t p-4 flex justify-center">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => handlePageChange('prev')}
                    aria-disabled={!devicesData?.previous}
                    className={!devicesData?.previous ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                <PaginationItem>
                  <span className="px-4 text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    onClick={() => handlePageChange('next')}
                    aria-disabled={!devicesData?.next}
                    className={!devicesData?.next ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <Card className="w-full max-w-7xl mx-auto">
        <CardHeader className="border-b">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle className="text-2xl font-semibold">
              Attendance Kiosk Devices
            </CardTitle>
            <Button onClick={() => handleOpenDialog()} className="w-full sm:w-auto">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add New Device
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">{renderContent()}</CardContent>
      </Card>
      {isDialogOpen && (
          <KioskDeviceDialog
            isOpen={isDialogOpen}
            onClose={handleCloseDialog}
            device={editingDevice}
            branches={branchesData || []}
          />
      )}
    </>
  );
}