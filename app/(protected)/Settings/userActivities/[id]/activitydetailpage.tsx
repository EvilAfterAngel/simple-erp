'use client';

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Search, ArrowUpDown, Calendar, User, Activity, Loader2, Clock, FileText, Eye, EyeOff, X, Filter } from "lucide-react";
import { formatDate } from "@/lib/utils/utils";
import { useAuth } from "@/context/AuthContext";
import { PaginatedResponse, UserActivity } from "../types/activitiesTypes";
import { getActivities } from "../actions/activitiesActions";
import React from "react";

const ITEMS_PER_PAGE = 10;

export default function ActivityLogPage() {
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const { can, user, loading } = useAuth();

  // Pagination & Filtering State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-timestamp');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [userFilter, setUserFilter] = useState(''); // NEW: User filter state
  const [debouncedUserFilter] = useDebounce(userFilter, 300); // NEW: Debounced user filter
  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [activeFilters, setActiveFilters] = useState<string[]>([]); // NEW: Track active filters

  const fetchActivities = useCallback(async (page: number, order: string, search: string, userFilter: string) => {
    if (loading || !can('view')) return;

    setPageLoading(true);
    try {
      const params: { [key: string]: string | number } = {
        page: String(page),
        page_size: String(ITEMS_PER_PAGE),
      };

      // Add optional parameters if they exist
      if (order) params.ordering = order;
      if (search) params.search = search;
      if (userFilter) params.user = userFilter; // NEW: Add user filter to params

      const data: PaginatedResponse<UserActivity> = await getActivities(params);

      setActivities(data.results);
      setTotalCount(data.count);
      setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
      
      // Update active filters display
      const filters = [];
      if (search) filters.push(`Search: "${search}"`);
      if (userFilter) filters.push(`User: "${userFilter}"`);
      setActiveFilters(filters);
      
    } catch (error: any) {
      toast.error("Failed to fetch activities", {
        description: error.message || "Please try again later"
      });
    } finally {
      setPageLoading(false);
    }
  }, [can, loading]);

  useEffect(() => {
    fetchActivities(currentPage, ordering, debouncedSearchTerm, debouncedUserFilter);
  }, [currentPage, ordering, debouncedSearchTerm, debouncedUserFilter, fetchActivities]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, debouncedUserFilter, ordering]);

  // NEW: Function to extract employee ID from user string
  const extractEmployeeId = (userString: string): string | null => {
    // Pattern: "S I (admin@admin.com) (EMP001)"
    const match = userString.match(/\(([A-Z]{3}\d{3})\)$/);
    return match ? match[1] : null; // Returns "EMP001" or null
  };

  // NEW: Function to extract email from user string
  const extractUserEmail = (userString: string): string | null => {
    // Pattern: "S I (admin@admin.com) (EMP001)"
    const match = userString.match(/\((.*?@.*?)\)/);
    return match ? match[1] : null; // Returns "admin@admin.com" or null
  };

  // NEW: Function to extract name from user string
  const extractUserName = (userString: string): string | null => {
    // Pattern: "S I (admin@admin.com) (EMP001)"
    const match = userString.match(/^(.*?)\s*\(/);
    return match ? match[1].trim() : null; // Returns "S I" or null
  };

  const toggleRowExpansion = (id: number) => {
    setExpandedRows(prev =>
      prev.includes(id)
        ? prev.filter(rowId => rowId !== id)
        : [...prev, id]
    );
  };

  const toggleSortOrder = () => {
    setOrdering(prev => prev === 'timestamp' ? '-timestamp' : 'timestamp');
  };

  // NEW: Function to clear all filters
  const clearAllFilters = () => {
    setSearchTerm('');
    setUserFilter('');
    setActiveFilters([]);
  };

  // NEW: Function to clear specific filter
  const clearFilter = (filterType: 'search' | 'user') => {
    if (filterType === 'search') {
      setSearchTerm('');
    } else if (filterType === 'user') {
      setUserFilter('');
    }
    // Remove from active filters
    setActiveFilters(prev => prev.filter(f => !f.startsWith(filterType === 'search' ? 'Search:' : 'User:')));
  };

  // --- Pagination ---
  const generatePageNumbers = () => {
    const pages: (string | number)[] = [];
    const maxVisiblePages = 5;
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      if (currentPage <= 2) end = 4;
      if (currentPage >= totalPages - 1) start = totalPages - 3;
      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');
      if (totalPages > 1) pages.push(totalPages);
    }
    return pages;
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(p => p + 1);
  };

  const handlePageClick = (page: number) => setCurrentPage(page);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const getActivityTypeBadge = (type: string) => {
    if (!type) return null;

    const types: Record<string, { label: string, variant: "default" | "secondary" | "destructive" | "outline" }> = {
      'clock_in': { label: 'Clock In', variant: 'default' },
      'clock_out': { label: 'Clock Out', variant: 'secondary' },
      'login': { label: 'Login', variant: 'default' },
      'logout': { label: 'Logout', variant: 'secondary' },
      'created': { label: 'Created', variant: 'default' },
      'updated': { label: 'Updated', variant: 'secondary' },
      'deleted': { label: 'Deleted', variant: 'destructive' },
    };

    const config = types[type] || { label: type, variant: 'outline' };
    return (
      <Badge variant={config.variant} className="text-xs">
        {config.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!can('view')) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
          <div className="flex flex-col items-center gap-4">
            <Activity className="h-12 w-12 text-red-600" />
            <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
            <p className="text-red-600">You do not have permission to view activity logs.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8">Activity Log</h1>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Activities ({totalCount})</CardTitle>
            {(searchTerm || userFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="gap-1"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </Button>
            )}
          </div>

          {/* NEW: Active Filters Display */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2 mb-4">
              {activeFilters.map((filter, index) => (
                <Badge key={index} variant="secondary" className="gap-1">
                  <Filter className="h-3 w-3" />
                  {filter}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 ml-1"
                    onClick={() => {
                      if (filter.startsWith('Search:')) clearFilter('search');
                      else if (filter.startsWith('User:')) clearFilter('user');
                    }}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          )}

          {/* NEW: Two-column filter layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Search activities by action..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => clearFilter('search')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Filter by user name, email, or ID..."
                className="pl-10"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
              />
              {userFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => clearFilter('user')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* NEW: Filter Tips */}
          <p className="text-xs text-muted-foreground mt-2">
            Tip: Use employee ID (EMP001), email, or name to filter by user
          </p>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">SL#</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={toggleSortOrder} className="px-1">
                    Timestamp <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin mr-2" />
                      Loading activities...
                    </div>
                  </TableCell>
                </TableRow>
              ) : activities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    {searchTerm || userFilter ? "No activities match your filters." : "No activities found."}
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {activities.map((activity, index) => (
                    <React.Fragment key={activity.id}>
                      <TableRow className={expandedRows.includes(activity.id) ? "bg-gray-50" : ""}>
                        <TableCell className="font-medium">
                          {startIndex + index + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {formatDate(activity.timestamp)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span>{extractUserName(activity.user) || activity.user}</span>
                            </div>
                            {extractUserEmail(activity.user) && (
                              <div className="text-xs text-muted-foreground">
                                {extractUserEmail(activity.user)}
                              </div>
                            )}
                            {extractEmployeeId(activity.user) && (
                              <div className="text-xs text-muted-foreground">
                                ID: {extractEmployeeId(activity.user)}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-md">
                          <div className="line-clamp-2">{activity.action}</div>
                        </TableCell>
                        <TableCell>
                          {getActivityTypeBadge(activity.activity_type)}
                        </TableCell>
                        <TableCell className="text-right">
                          {activity.extra_data && Object.keys(activity.extra_data).length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleRowExpansion(activity.id)}
                              className="h-8 w-8 p-0"
                            >
                              {expandedRows.includes(activity.id) ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>

                      {expandedRows.includes(activity.id) && activity.extra_data && (
                        <TableRow className="bg-gray-50">
                          <TableCell colSpan={6}>
                            <div className="p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">Additional Data</span>
                              </div>
                              <div className="bg-white rounded-lg border p-4">
                                <pre className="text-sm overflow-auto max-h-60">
                                  {JSON.stringify(activity.extra_data, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(startIndex + ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> activities
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>

                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink
                        href="#"
                        isActive={currentPage === page}
                        onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}