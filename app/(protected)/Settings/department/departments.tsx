"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tag, MoreHorizontal, Edit, Trash2, Plus, Check, X, Calendar, ArrowUpDown, Search, Loader2, ShieldX } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, } from "@/components/ui/pagination";
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from "./actions/DepartmentActions";
import { Department } from "./types/DepartmentTypes";
import { useDebounce } from "use-debounce";
import { usePermissions } from "@/context/PermissionContext";

const ITEMS_PER_PAGE = 10;

export default function Departments({ searchParams }: {
  searchParams: { [key: string]: string | undefined };
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ department_name: "" });
  const [editData, setEditData] = useState({ department_name: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const { can, isLoading: permissionsLoading } = usePermissions();

  const fetchDepartments = useCallback(async (page: number, order: string, search: string) => {
        setPageLoading(true);
        try {
            const queryParams: { [key: string]: string | number } = {
                page: page,
                page_size: ITEMS_PER_PAGE
            };

            if (order) queryParams.ordering = order;
            if (search) queryParams.search = search;

            console.log("fetchDepartments - queryParams:", queryParams); // Log the query parameters
            const {results, count} = await getDepartments(queryParams); // Call getDepartments here
            console.log("fetchDepartments - response:", results);

            // Check if the response is an array before setting the state
            if (Array.isArray(results)) {
                setDepartments(results);
                setTotalCount(count); // set totalcount with real count
                setTotalPages(Math.ceil(count / ITEMS_PER_PAGE)); //set totalpages with real pages
            } else {
                console.warn("fetchDepartments - Unexpected response format: expected an array of departments.");
            }
        } catch (error) {
            console.error("fetchDepartments - Failed to fetch departments:", error);
            toast.error("Failed to fetch departments");
        } finally {
            setPageLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!permissionsLoading) {
            fetchDepartments(currentPage, ordering, debouncedSearchTerm);
        }
    }, [currentPage, ordering, debouncedSearchTerm, fetchDepartments, permissionsLoading]);

  useEffect(() => {
    if (currentPage !== 1) {
        setCurrentPage(1);
    } else if (!permissionsLoading) {
        fetchDepartments(1, ordering, debouncedSearchTerm);
    }
  }, [ordering, debouncedSearchTerm, fetchDepartments, permissionsLoading]);

  useEffect(() => {
    if (!permissionsLoading) {
        fetchDepartments(currentPage, ordering, debouncedSearchTerm);
    }
  }, [currentPage]);
  
  // REASON FOR CHANGE: Removed client-side filtering useEffect. It's no longer needed.

  const toggleSortOrder = () => {
    let newOrdering = ordering === 'department_name' ? '-department_name' : 'department_name';
    setOrdering(newOrdering);
  };

  const refetchCurrentPage = () => {
    fetchDepartments(currentPage, ordering, debouncedSearchTerm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('add_department')) {
        toast.error("You don't have permission to add departments.");
        return;
    }
    if (!formData.department_name.trim()) { toast.error("Please enter a department name"); return; }
    setIsSubmitting(true);
    try {
      await createDepartment(formData);
      setShowForm(false);
      toast.success("Department added successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to add department: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!can('change_department')) {
        toast.error("You don't have permission to update departments.");
        return;
    }
    if (!editData.department_name.trim()) { toast.error("Please enter a department name"); return; }
    setIsSubmitting(true);
    try {
      await updateDepartment(id, editData);
      setEditingId(null);
      toast.success("Department updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update department: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

const handleDelete = async (id: number) => {
    if (!can('delete_department')) {
        toast.error("You don't have permission to delete departments.");
        return;
    }
    setIsSubmitting(true);
    try {
        await deleteDepartment(id);
        toast.success("Department deleted successfully!");
        if (departments.length === 1 && currentPage > 1) {
            setCurrentPage(currentPage - 1);
        } else {
            refetchCurrentPage();
        }
    } catch (error) {
        toast.error("Failed to delete department");
    } finally {
        setIsSubmitting(false);
    }
};

  const handleAddClick = () => { setShowForm(true); setFormData({ department_name: "" }); setEditingId(null); };
  const startEditing = (department: Department) => {
      if (!can('change_department')) {
          toast.error("You don't have permission to edit departments.");
          return;
      }
      setEditingId(department.id); setEditData({ department_name: department.department_name }); setShowForm(false);
  };
  const cancelEditing = () => setEditingId(null);
  const handleCancelAdd = () => setShowForm(false);
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<{ department_name: string }>>) => { const { name, value } = e.target; setter(prev => ({ ...prev, [name]: value })); };


  const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
  const getPageNumbers = () => { const pages = []; const maxVisiblePages = 5; let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2)); let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1); if (endPage - startPage + 1 < maxVisiblePages) { startPage = Math.max(1, endPage - maxVisiblePages + 1); } for (let i = startPage; i <= endPage; i++) { pages.push(i); } return pages; };
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  
  if (permissionsLoading) {
      return (
          <div className="flex items-center justify-center h-screen">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      );
  }

  if (!can('view_department')) {
      return (
          <div className="w-full max-w-7xl mx-auto mt-8 text-center">
              <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                  <div className="flex flex-col items-center gap-4">
                      <ShieldX className="h-12 w-12 text-red-600" />
                      <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                      <p className="text-red-600">You do not have permission to view departments.</p>
                      <Link href="/dashboard">
                          <Button variant="outline">Go to Dashboard</Button>
                      </Link>
                  </div>
              </Card>
          </div>
      );
  }

  return (
      <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
      <Toaster />
      <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <Card className="bg-muted/50 text-foreground">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Departments</CardTitle>
            {can('add_department') && <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>}
          </div>
        </CardHeader>
          
          {/* Search Bar */}
          <div className="px-6 pb-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                type="text"
                placeholder="Search departments by name..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          {showForm && can('add_department') && ( 
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="department_name">Department Name *</Label>
                  <Input 
                    id="department_name" 
                    name="department_name" 
                    value={formData.department_name} 
                    onChange={(e) => handleInputChange(e, setFormData)} 
                    required 
                    disabled={isSubmitting}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2 py-2">
                <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save"}
                </Button>
              </CardFooter>
            </form> 
          )}
          
          <CardContent className="p-0">
            <div className="rounded-md border-t">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">SL#</TableHead>
                    <TableHead>
                      <Button variant="ghost" onClick={toggleSortOrder} className="px-1">
                        Department
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                        {ordering === 'department_name' && '(A-Z)'}
                        {ordering === '-department_name' && '(Z-A)'}
                      </Button>
                    </TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        Loading departments...
                      </TableCell>
                    </TableRow>
                  ) : departments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        {searchTerm ? "No departments match your search." : "No departments found."}
                      </TableCell>
                    </TableRow>
                 ) : (
                    departments.map((department, index) => (
                      <TableRow key={department.id}>
                        <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                        <TableCell className="font-medium">
                          {editingId === department.id ? ( 
                            <div className="space-y-2">
                              <Label htmlFor={`name-${department.id}`} className="text-xs">
                                Department Name *
                              </Label>
                              <Input 
                                id={`name-${department.id}`} 
                                value={editData.department_name} 
                                onChange={(e) => handleInputChange(e, setEditData)} 
                                name="department_name" 
                                className="w-full" 
                                disabled={isSubmitting}
                              />
                            </div> 
                          ) : ( 
                            <div className="flex items-center gap-2">
                              <Tag className="h-4 w-4" />
                              <span>{department.department_name}</span>
                            </div> 
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>{formatDate(department.department_updated_at)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {editingId === department.id ? ( 
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleUpdate(department.id)} disabled={isSubmitting}>
                                <Check className="h-4 w-4 stroke-green-500" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting}>
                                <X className="h-4 w-4 stroke-red-500" />
                              </Button>
                            </div> 
                          ) : ( 
                            <div className="flex justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {can('change_department') && <DropdownMenuItem onClick={() => startEditing(department)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    <span>Edit</span>
                                  </DropdownMenuItem>}
                                  {can('delete_department') && <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}>
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        <span>Delete</span>
                                      </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Delete {department.department_name}?</AlertDialogTitle>
                                        <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(department.id)} className="bg-red-600 hover:bg-red-700">
                                          Delete
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div> 
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          
          {totalPages > 1 && ( 
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing{" "}
                <strong>
                  {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                </strong>{" "}
                of <strong>{totalCount}</strong> departments
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#" 
                      onClick={(e) => { 
                        e.preventDefault(); 
                        if (currentPage > 1) setCurrentPage(currentPage - 1);
                      }}
                      aria-disabled={currentPage === 1} 
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  {getPageNumbers().map((pageNum) => (
                    <PaginationItem key={pageNum}>
                      <PaginationLink 
                        href="#" 
                        isActive={currentPage === pageNum} 
                        onClick={(e) => { 
                          e.preventDefault(); 
                          setCurrentPage(pageNum); 
                        }}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      href="#" 
                      onClick={(e) => { 
                        e.preventDefault(); 
                        if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                      }}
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
    </div>
  );
}