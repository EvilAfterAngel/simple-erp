"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Icons
import { Loader2, Search, Plus, Lock, LockOpen, Calendar, Trash2 } from "lucide-react";

// Server Actions & Types
import { 
    getPayrollPeriods, 
    createPayrollPeriod, 
    updatePayrollPeriod, 
    deletePayrollPeriod 
} from "../actions/payroll-actions";
import { PayrollPeriod, MONTH_NAMES, CreatePayrollPeriodPayload } from "../types/payroll-types";

const ITEMS_PER_PAGE = 10;

export default function PayrollPeriodsPage() {
  const { can } = useAuth();
  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 500);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [periodToDelete, setPeriodToDelete] = useState<PayrollPeriod | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState<CreatePayrollPeriodPayload>({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    is_locked: false,
  });

  const fetchPeriods = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        page_size: ITEMS_PER_PAGE.toString(),
      });
      
      if (debouncedSearch) {
        params.append("search", debouncedSearch);
      }
      
      const { results, count } = await getPayrollPeriods(params);
      setPeriods(results);
      setTotalCount(count);
    } catch (error) {
      toast.error("Failed to load payroll periods");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch]);

  useEffect(() => {
    fetchPeriods();
  }, [fetchPeriods]);

  const handleCreatePeriod = async () => {
    if (!can("add")) {
      toast.error("You don't have permission to create periods");
      return;
    }
    
    setIsSubmitting(true);
    try {
      await createPayrollPeriod(formData);
      toast.success("Payroll period created successfully");
      setCreateDialogOpen(false);
      setFormData({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        is_locked: false,
      });
      fetchPeriods();
    } catch (error: any) {
      toast.error(`Failed to create payroll period: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLock = async (period: PayrollPeriod) => {
    if (!can("change")) {
      toast.error("You don't have permission to lock/unlock periods");
      return;
    }
    
    try {
      await updatePayrollPeriod(period.id, {
        is_locked: !period.is_locked,
      });
      toast.success(`Period ${!period.is_locked ? "locked" : "unlocked"} successfully`);
      fetchPeriods();
    } catch (error: any) {
      toast.error(`Failed to update period: ${error.message}`);
    }
  };

  const handleDeleteClick = (period: PayrollPeriod) => {
    if (!can("delete")) {
      toast.error("You don't have permission to delete periods");
      return;
    }
    setPeriodToDelete(period);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!periodToDelete || !can("delete")) return;
    
    setIsDeleting(true);
    try {
      await deletePayrollPeriod(periodToDelete.id);
      toast.success("Payroll period deleted successfully");
      setDeleteDialogOpen(false);
      fetchPeriods();
    } catch (error: any) {
      toast.error(`Failed to delete period: ${error.message}`);
    } finally {
      setIsDeleting(false);
      setPeriodToDelete(null);
    }
  };

  const handleOpenCreateDialog = () => {
    setFormData({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      is_locked: false,
    });
    setCreateDialogOpen(true);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payroll Periods</h1>
          <p className="text-muted-foreground">
            Manage payroll periods and lock them to prevent changes
          </p>
        </div>
        
        {can("add") && (
          <Button onClick={handleOpenCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Create Period
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            placeholder="Search periods by month or year..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Periods Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : periods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No payroll periods found
                  </TableCell>
                </TableRow>
              ) : (
                periods.map((period) => (
                  <TableRow key={period.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {MONTH_NAMES[period.month - 1]}
                      </div>
                    </TableCell>
                    <TableCell>
                      {period.year}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={period.is_locked ? "destructive" : "secondary"}
                        className="flex items-center gap-1 w-24 justify-center"
                      >
                        {period.is_locked ? (
                          <>
                            <Lock className="h-3 w-3" />
                            Locked
                          </>
                        ) : (
                          <>
                            <LockOpen className="h-3 w-3" />
                            Open
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {period.created_at ? new Date(period.created_at).toLocaleDateString() : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {can("change") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleLock(period)}
                            title={period.is_locked ? "Unlock period" : "Lock period"}
                          >
                            {period.is_locked ? (
                              <LockOpen className="h-4 w-4" />
                            ) : (
                              <Lock className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        
                        {can("delete") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteClick(period)}
                            title="Delete period"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <CardFooter className="flex justify-center py-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        isActive={currentPage === pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>

      {/* Create Period Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Payroll Period</DialogTitle>
            <DialogDescription>
              Select month and year for the new payroll period. Once created, you can lock it to prevent changes.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="month">Month</Label>
              <Select 
                value={formData.month.toString()} 
                onValueChange={(v) => setFormData({...formData, month: parseInt(v)})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((month, index) => (
                    <SelectItem key={index} value={(index + 1).toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Select 
                value={formData.year.toString()} 
                onValueChange={(v) => setFormData({...formData, year: parseInt(v)})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 10 }, (_, i) => {
                    const year = new Date().getFullYear() - 2 + i;
                    return (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleCreatePeriod} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Period
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payroll Period</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the payroll period for{" "}
              <span className="font-semibold">
                {periodToDelete && `${MONTH_NAMES[periodToDelete.month - 1]} ${periodToDelete.year}`}
              </span>
              ? This action cannot be undone and will remove all associated payslips.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Period
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}