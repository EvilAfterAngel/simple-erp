"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getUserAttendanceList } from "../actions/userProfile";
import { Attendance, PaginatedResponse } from "../types/userProfile";
import { Skeleton } from "@/components/ui/skeleton";


export default function AttendanceList() {
  const [attendanceData, setAttendanceData] = useState<PaginatedResponse<Attendance> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPageState, setCurrentPageState] = useState(1);

  const ITEMS_PER_PAGE = 31;

  const fetchAttendanceData = async (page: number = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getUserAttendanceList(page, ITEMS_PER_PAGE); 

      if (data === null || typeof data.count === 'undefined' || !Array.isArray(data.results)) {
        console.error("Received unexpected data format:", data);
        throw new Error("Invalid response format from server: Missing pagination info or results array.");
      }
      
      const sortedResults = [...data.results].sort((a, b) => {
        const dateA = new Date(a.date || a.timestamp || '1970-01-01T00:00:00.000Z');
        const dateB = new Date(b.date || b.timestamp || '1970-01-01T00:00:00.000Z');
        return dateB.getTime() - dateA.getTime();
      });
      
      setAttendanceData({
        ...data,
        results: sortedResults
      });
      setCurrentPageState(page);
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      setError("Failed to load attendance records");
      setAttendanceData(null);
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    fetchAttendanceData(currentPageState);
  }, [currentPageState]);

  const handlePrevPage = () => {
    if (currentPageState > 1) {
      setCurrentPageState(currentPageState - 1); 
    }
  };

  const handleNextPage = () => {
    if (attendanceData && attendanceData.count !== undefined && attendanceData.results) {
        const lastPage = Math.ceil(attendanceData.count / ITEMS_PER_PAGE);
        if (currentPageState < lastPage) {
            setCurrentPageState(currentPageState + 1);
        }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Present": return "bg-green-100 text-green-800";
      case "Late": return "bg-yellow-100 text-yellow-800";
      case "Half Day": return "bg-blue-100 text-blue-800";
      case "Absent": return "bg-red-100 text-red-800";
      case "Holiday":
      case "Paid Holiday":
      case "Global Holiday": return "bg-purple-100 text-purple-800";
      case "Sick Leave":
      case "Annual Leave":
      case "Casual Leave":
      case "Paid Leave": return "bg-indigo-100 text-indigo-800";
      case "Unpaid Holiday":
      case "Unpaid Leave": return "bg-orange-100 text-orange-800";
      case "Off Day": return "bg-gray-100 text-gray-800";
      case "Early Out": return "bg-teal-100 text-teal-800"; 
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const formatTime = (time: string | null) => time || "-";
  const formatHours = (hours: number | null) => typeof hours === 'number' ? hours.toFixed(2) : "-";
  
  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-"; 
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const currentPage = currentPageState;
  const totalRecords = attendanceData?.count || 0;
  const recordsCount = attendanceData?.results?.length || 0;
  const lastPage = totalRecords > 0 ? Math.ceil(totalRecords / ITEMS_PER_PAGE) : 1;

  const getSerialNumber = (index: number) => {
    return (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold mb-6">Attendance Records</h1>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="rounded-lg border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableCaption className="px-4">
              {isLoading 
                ? "Loading attendance records..." 
                : `Page ${currentPage} of ${lastPage}`}
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">SL#</TableHead>
                <TableHead className="min-w-[120px]">Date</TableHead>
                <TableHead className="min-w-[80px]">Clock In</TableHead>
                <TableHead className="min-w-[80px]">Clock Out</TableHead>
                <TableHead className="min-w-[80px]">Break Time</TableHead>
                <TableHead className="min-w-[100px]">Status</TableHead>
                <TableHead className="min-w-[80px]">Total Hours</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
              <>
                {Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell><Skeleton className="h-4 w-6 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  </TableRow>
                ))}
                  </>
              ) : attendanceData?.results && attendanceData.results.length > 0 ? (
                attendanceData.results.map((record, index) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium text-center">{getSerialNumber(index)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(record.date || record.timestamp)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatTime(record.clock_in)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatTime(record.clockOut)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatTime(record.breakTime)}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)} whitespace-nowrap`}>
                        {record.status}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatHours(record.totalHours)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No attendance records found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {(attendanceData && (attendanceData.count || 0) > 0) && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t gap-4">
            <div className="text-sm text-muted-foreground text-center sm:text-left">
              Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {((currentPage - 1) * ITEMS_PER_PAGE) + recordsCount} of {totalRecords} records
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1 || isLoading}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex items-center gap-1 mx-2">
                  {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                    let pageNumber;
                    if (lastPage <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= lastPage - 2) {
                      pageNumber = lastPage - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNumber}
                        variant={currentPage === pageNumber ? "default" : "outline"}
                        size="sm"
                        className="h-8 w-8 p-0 text-xs"
                        onClick={() => fetchAttendanceData(pageNumber)}
                      >
                        {pageNumber}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === lastPage || isLoading}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}