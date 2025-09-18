"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getUserAttendanceList } from "../actions/userProfile"; // Assuming this is the correct path
import { Attendance, PaginatedResponse } from "../types/userProfile"; // Assuming this is the correct path


export default function AttendanceList() {
  const [attendanceData, setAttendanceData] = useState<PaginatedResponse<Attendance> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPageState, setCurrentPageState] = useState(1);

  const ITEMS_PER_PAGE = 31; // Set your desired items per page

  const fetchAttendanceData = async (page: number = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      // Pass both page and ITEMS_PER_PAGE to the API action
      const data = await getUserAttendanceList(page, ITEMS_PER_PAGE); 

      if (data === null || typeof data.count === 'undefined' || !Array.isArray(data.results)) {
        console.error("Received unexpected data format:", data);
        throw new Error("Invalid response format from server: Missing pagination info or results array.");
      }
      
      // Sort records by date (most recent first)
      const sortedResults = [...data.results].sort((a, b) => {
        // Ensure date comparison is safe, fallbacks for potentially missing fields
        const dateA = new Date(a.date || a.timestamp || '1970-01-01T00:00:00.000Z');
        const dateB = new Date(b.date || b.timestamp || '1970-01-01T00:00:00.000Z');
        return dateB.getTime() - dateA.getTime(); // Descending order (newest first)
      });
      
      setAttendanceData({
        ...data,
        results: sortedResults
      });
      setCurrentPageState(page); // Update the current page state after successful fetch
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      setError("Failed to load attendance records");
      setAttendanceData(null);
    } finally {
      setIsLoading(false);
    }
  };

  // This effect now depends on currentPageState, so it re-runs when the page changes
  useEffect(() => {
    fetchAttendanceData(currentPageState);
  }, [currentPageState]); // <-- Add currentPageState to the dependency array

  const handlePrevPage = () => {
    if (currentPageState > 1) {
      // fetchAttendanceData will be called by the useEffect hook
      setCurrentPageState(currentPageState - 1); 
    }
  };

  const handleNextPage = () => {
    // Check if there are more records to fetch based on the API's count
    if (attendanceData && attendanceData.count !== undefined && attendanceData.results) {
        // The condition for enabling next page should be currentPage < lastPage
        const lastPage = Math.ceil(attendanceData.count / ITEMS_PER_PAGE);
        if (currentPageState < lastPage) {
            // fetchAttendanceData will be called by the useEffect hook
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
      // Ensure you have colors for any new statuses added to your enum, like "Early Out"
      case "Early Out": return "bg-teal-100 text-teal-800"; 
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const formatTime = (time: string | null) => time || "-";
  const formatHours = (hours: number | null) => typeof hours === 'number' ? hours.toFixed(2) : "-";
  
  const formatDate = (dateString: string) => {
    // Add a fallback for invalid date strings
    if (!dateString) return "-";
    const date = new Date(dateString);
    // Check if the date is valid before formatting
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
  // Calculate last page based on totalRecords and ITEMS_PER_PAGE
  const lastPage = totalRecords > 0 ? Math.ceil(totalRecords / ITEMS_PER_PAGE) : 1;

  // Calculate serial numbers for current page
  const getSerialNumber = (index: number) => {
    return (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Attendance Records</h1>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="rounded-lg shadow-sm border">
        <Table>
          <TableCaption>
            {isLoading 
              ? "Loading attendance records..." 
              : `Page ${currentPage} of ${lastPage}`}
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">SL#</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Clock In</TableHead>
              <TableHead>Clock Out</TableHead>
              <TableHead>Break Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Total Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  Loading records...
                </TableCell>
              </TableRow>
            ) : attendanceData?.results && attendanceData.results.length > 0 ? (
              attendanceData.results.map((record, index) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">{getSerialNumber(index)}</TableCell>
                  <TableCell>{formatDate(record.date || record.timestamp)}</TableCell>
                  <TableCell>{formatTime(record.clock_in)}</TableCell>
                  <TableCell>{formatTime(record.clockOut)}</TableCell>
                  <TableCell>{formatTime(record.breakTime)}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                      {record.status}
                    </span>
                  </TableCell>
                  <TableCell>{formatHours(record.totalHours)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  No attendance records found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {(attendanceData && (attendanceData.count || 0) > 0) && (
          <div className="flex items-center justify-between p-4 border-t">
            <div className="text-sm text-gray-600">
              Showing {recordsCount} of {totalRecords} records
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevPage}
                disabled={currentPage === 1 || isLoading}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              {/* Render page numbers */}
              <div className="flex items-center">
                {Array.from({ length: lastPage }, (_, i) => i + 1).map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    variant={currentPage === pageNumber ? "default" : "outline"}
                    size="sm"
                    className="mx-1"
                    onClick={() => {
                      // Fetch data for the selected page when a number is clicked
                      fetchAttendanceData(pageNumber);
                    }}
                  >
                    {pageNumber}
                  </Button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={currentPage === lastPage || isLoading}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}