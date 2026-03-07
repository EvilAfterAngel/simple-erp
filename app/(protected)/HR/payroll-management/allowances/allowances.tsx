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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Icons
import {
  Loader2,
  Search,
  Plus,
  Edit,
  Trash2,
  FileText,
  Check,
  X,
  Download,
  Upload,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  Filter,
  MoreVertical,
} from "lucide-react";

// Server Actions & Types

import { Allowance, CreateAllowancePayload } from "../types/payroll-types";
import { createAllowance, deleteAllowance, getAllowances, updateAllowance } from "../actions/payroll-actions";

const ITEMS_PER_PAGE = 10;

export default function AllowancesPage() {
  const { can } = useAuth();
  const [allowances, setAllowances] = useState<Allowance[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 500);
  
  // Sorting
  type SortField = 'name' | 'id';
  type SortDirection = 'asc' | 'desc';
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Selection
  const [selectedAllowances, setSelectedAllowances] = useState<number[]>([]);
  
  // Dialog states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAllowance, setEditingAllowance] = useState<Allowance | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [allowanceToDelete, setAllowanceToDelete] = useState<Allowance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState<CreateAllowancePayload>({
    name: "",
    description: "",
  });

  const fetchAllowances = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        page_size: ITEMS_PER_PAGE.toString(),
        ordering: `${sortDirection === 'desc' ? '-' : ''}${sortField}`,
      });
      
      if (debouncedSearch) {
        params.append("search", debouncedSearch);
      }
      
      const { results, count } = await getAllowances(params);
      setAllowances(results);
      setTotalCount(count);
    } catch (error) {
      toast.error("Failed to load allowances");
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, sortField, sortDirection]);

  useEffect(() => {
    fetchAllowances();
  }, [fetchAllowances]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (dialogOpen || deleteDialogOpen) return;
    
    const interval = setInterval(() => {
      fetchAllowances();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [dialogOpen, deleteDialogOpen, fetchAllowances]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllowances();
    setRefreshing(false);
  };

  const handleOpenDialog = (allowance?: Allowance) => {
    if (allowance) {
      setEditingAllowance(allowance);
      setFormData({
        name: allowance.name,
        description: allowance.description,
      });
    } else {
      setEditingAllowance(null);
      setFormData({
        name: "",
        description: "",
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingAllowance(null);
    setFormData({
      name: "",
      description: "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!can("add") && !editingAllowance) {
      toast.error("You don't have permission to create allowances");
      return;
    }
    
    if (!can("change") && editingAllowance) {
      toast.error("You don't have permission to edit allowances");
      return;
    }
    
    if (!formData.name.trim()) {
      toast.error("Allowance name is required");
      return;
    }
    
    setIsSubmitting(true);
    try {
      if (editingAllowance) {
        await updateAllowance(editingAllowance.id, formData);
        toast.success("Allowance updated successfully");
      } else {
        await createAllowance(formData);
        toast.success("Allowance created successfully");
      }
      
      handleCloseDialog();
      fetchAllowances();
    } catch (error) {
      toast.error(`Failed to ${editingAllowance ? 'update' : 'create'} allowance: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (allowance: Allowance) => {
    if (!can("delete")) {
      toast.error("You don't have permission to delete allowances");
      return;
    }
    setAllowanceToDelete(allowance);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!allowanceToDelete || !can("delete")) return;
    
    const allowanceName = allowanceToDelete.name;
    const deletedId = allowanceToDelete.id;
    
    setIsDeleting(true);
    try {
      await deleteAllowance(deletedId);
      
      toast.success("Allowance deleted successfully", {
        description: `${allowanceName} has been deleted`,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              // Note: You'll need to implement a restoreAllowance function
              // await restoreAllowance(deletedId);
              toast.success("Undo feature coming soon!");
              fetchAllowances();
            } catch (error) {
              toast.error("Failed to restore allowance");
            }
          },
        },
      });
      
      setDeleteDialogOpen(false);
      fetchAllowances();
    } catch (error) {
      toast.error(`Failed to delete allowance: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDeleting(false);
      setAllowanceToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    if (!can("delete")) {
      toast.error("You don't have permission to delete allowances");
      return;
    }
    
    if (selectedAllowances.length === 0) return;
    
    try {
      await Promise.all(
        selectedAllowances.map(id => deleteAllowance(id))
      );
      toast.success(`${selectedAllowances.length} allowance(s) deleted successfully`);
      setSelectedAllowances([]);
      fetchAllowances();
    } catch (error) {
      toast.error('Failed to delete some allowances');
    }
  };

  const exportToCSV = async () => {
    try {
      const csvContent = allowances.map(allowance => 
        `"${allowance.name}","${allowance.description || ''}"`
      ).join('\n');
      
      const csvHeader = 'Name,Description\n';
      const blob = new Blob([csvHeader + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `allowances_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast.success("Allowances exported to CSV");
    } catch (error) {
      toast.error('Failed to export CSV');
    }
  };

  const exportToExcel = async () => {
    try {
      // For Excel export, you would typically use a library like xlsx
      // This is a placeholder implementation
      toast.success("Excel export feature coming soon!");
    } catch (error) {
      toast.error('Failed to export Excel');
    }
  };

  const exportToPDF = async () => {
    try {
      // For PDF export, you would typically use a library like jsPDF or pdfmake
      toast.success("PDF export feature coming soon!");
    } catch (error) {
      toast.error('Failed to export PDF');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAllowances(allowances.map(a => a.id));
    } else {
      setSelectedAllowances([]);
    }
  };

  const handleSelectAllowance = (allowanceId: number, checked: boolean) => {
    if (checked) {
      setSelectedAllowances([...selectedAllowances, allowanceId]);
    } else {
      setSelectedAllowances(selectedAllowances.filter(id => id !== allowanceId));
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Allowance Management</h1>
            <p className="text-muted-foreground">
              Define and manage different types of allowances for salary structures
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              disabled={refreshing || loading}
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={exportToCSV}>
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToExcel}>
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToPDF}>
                  Export as PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {can("add") && (
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Allowance
              </Button>
            )}
          </div>
        </div>

        {/* Active Filters */}
        {(debouncedSearch || sortField !== 'name' || sortDirection !== 'asc') && (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            {debouncedSearch && (
              <Badge variant="secondary" className="flex items-center gap-1 pl-3">
                Search: "{debouncedSearch}"
                <X 
                  className="h-3 w-3 ml-1 cursor-pointer" 
                  onClick={() => setSearchQuery("")}
                />
              </Badge>
            )}
            
            {sortField !== 'name' || sortDirection !== 'asc' ? (
              <Badge variant="secondary" className="flex items-center gap-1 pl-3">
                Sorted by: {sortField} ({sortDirection})
                <X 
                  className="h-3 w-3 ml-1 cursor-pointer" 
                  onClick={() => {
                    setSortField('name');
                    setSortDirection('asc');
                  }}
                />
              </Badge>
            ) : null}
          </div>
        )}

        {/* Bulk Actions */}
        {selectedAllowances.length > 0 && (
          <div className="p-4 bg-muted/50 rounded-lg border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                <Check className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="font-medium">{selectedAllowances.length} allowance(s) selected</p>
                <p className="text-sm text-muted-foreground">
                  You can perform bulk actions on these items
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={handleBulkDelete}
                disabled={!can("delete")}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Selected
              </Button>
              <Button
                variant="outline"
                onClick={() => setSelectedAllowances([])}
              >
                Clear Selection
              </Button>
            </div>
          </div>
        )}

        {/* Search */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Search & Filter</CardTitle>
            <CardDescription>
              Find allowances by name or description
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Search allowances by name or description..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Allowances Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300"
                        checked={selectedAllowances.length === allowances.length && allowances.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="w-12">
                    <span className="font-mono text-xs">ID</span>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => {
                      if (sortField === 'name') {
                        setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                      } else {
                        setSortField('name');
                        setSortDirection('asc');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Allowance Name
                      {sortField === 'name' && (
                        sortDirection === 'asc' ? 
                          <ChevronUp className="h-4 w-4" /> : 
                          <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-muted-foreground">Loading allowances...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : allowances.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex flex-col items-center gap-4">
                        <FileText className="h-16 w-16 text-muted-foreground opacity-50" />
                        <div className="text-center">
                          <h3 className="text-lg font-semibold">No allowances found</h3>
                          <p className="text-muted-foreground">
                            {debouncedSearch 
                              ? "Try adjusting your search terms"
                              : "Get started by creating your first allowance"
                            }
                          </p>
                        </div>
                        {!debouncedSearch && can("add") && (
                          <Button onClick={() => handleOpenDialog()}>
                            <Plus className="mr-2 h-4 w-4" />
                            Create Allowance
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  allowances.map((allowance, index) => (
                    <TableRow key={allowance.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300"
                            checked={selectedAllowances.includes(allowance.id)}
                            onChange={(e) => handleSelectAllowance(allowance.id, e.target.checked)}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {startIndex + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                            <FileText className="h-4 w-4 text-primary" />
                          </div>
                          <span>{allowance.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-md">
                          {allowance.description ? (
                            <p className="line-clamp-2 text-sm text-muted-foreground">
                              {allowance.description}
                            </p>
                          ) : (
                            <span className="text-sm text-muted-foreground italic">No description</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {can("change") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenDialog(allowance)}
                              title="Edit allowance"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          
                          {can("delete") && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteClick(allowance)}
                              title="Delete allowance"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => navigator.clipboard.writeText(allowance.name)}
                              >
                                Copy Name
                              </DropdownMenuItem>
                              {allowance.description && (
                                <DropdownMenuItem
                                  onClick={() => navigator.clipboard.writeText(allowance.description)}
                                >
                                  Copy Description
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => {
                                  const url = `${window.location.origin}/payroll/allowances/${allowance.id}`;
                                  navigator.clipboard.writeText(url);
                                  toast.success("Link copied to clipboard");
                                }}
                              >
                                Copy Link
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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
            <CardFooter className="flex justify-center py-4 border-t">
              <Pagination>
                <PaginationContent className="flex-wrap">
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="gap-1"
                    >
                      <ChevronUp className="h-4 w-4 rotate-90" />
                      Previous
                    </Button>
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
                        <Button
                          variant={currentPage === pageNum ? "default" : "ghost"}
                          onClick={() => setCurrentPage(pageNum)}
                          className="w-10 h-10 p-0"
                        >
                          {pageNum}
                        </Button>
                      </PaginationItem>
                    );
                  })}
                  
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="gap-1"
                    >
                      Next
                      <ChevronUp className="h-4 w-4 -rotate-90" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </CardFooter>
          )}
        </Card>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Allowances
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCount}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Across all pages
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Current Page
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allowances.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Showing {startIndex + 1} - {Math.min(startIndex + ITEMS_PER_PAGE, totalCount)} of {totalCount}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Selected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{selectedAllowances.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {selectedAllowances.length > 0 ? "Allowances selected for bulk action" : "No selections"}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingAllowance ? "Edit Allowance" : "Create New Allowance"}
            </DialogTitle>
            <DialogDescription>
              {editingAllowance 
                ? "Update the allowance details below."
                : "Define a new allowance type for salary structures."
              }
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="required">
                  Allowance Name
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., House Rent, Medical, Transport"
                  required
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">
                  This name will appear in salary structures and payslips
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe this allowance type (optional)..."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Provide additional context about when and how this allowance should be applied
                </p>
              </div>
            </div>
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingAllowance ? "Update Allowance" : "Create Allowance"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-500" />
              Delete Allowance
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p className="font-medium">
                Are you sure you want to delete "{allowanceToDelete?.name}"?
              </p>
              <div className="rounded-lg bg-muted p-4 space-y-2">
                <p className="text-sm font-medium">This action will:</p>
                <ul className="text-sm list-disc pl-4 space-y-1">
                  <li>Permanently delete this allowance</li>
                  <li>Remove it from all salary structures</li>
                  <li>Affect future payroll calculations</li>
                </ul>
              </div>
              <p className="text-sm text-muted-foreground">
                This action cannot be undone.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Allowance
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}