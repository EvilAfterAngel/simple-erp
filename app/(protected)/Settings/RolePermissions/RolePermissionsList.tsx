"use client";

import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

// Icons
import { MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Search } from "lucide-react";

// Server Actions & Types
import { getRoles, createRole, updateRole, deleteRole, getAllPermissions } from "./actions/RolePermissionsActions";
import { GroupWithPermissions, Permission, categorizePermissions, extractPermissionInfo } from "./types/RolePermissionsTypes";

const ITEMS_PER_PAGE = 10;

export default function RoleManagement() {
  // State for roles data
  const [roles, setRoles] = useState<GroupWithPermissions[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  
  // UI and Form State
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // State for form data (Create and Edit)
  const [formData, setFormData] = useState({ name: "", permissions: [] as number[] });
  const [editData, setEditData] = useState({ name: "", permissions: [] as number[] });
  
  // State for pagination, sorting, and searching
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-id'); // Default sort
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  
  // Permission search and categorization
  const [permissionSearch, setPermissionSearch] = useState('');

  // This config is still used for the badges in the table view
  const actionConfig = {
    add: { label: "Add", color: "text-green-600" },
    view: { label: "View", color: "text-blue-600" },
    change: { label: "Edit", color: "text-yellow-600" },
    delete: { label: "Delete", color: "text-red-600" }
  };

  // Fetch roles from the server
  const fetchRoles = useCallback(async (page: number, order: string, search: string) => {
    setPageLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };
      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      const { results, count } = await getRoles(queryParams);
      setRoles(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error) {
      console.error("Failed to fetch roles:", error);
      toast.error("Failed to fetch roles");
    } finally {
      setPageLoading(false);
    }
  }, []);
  
  // Fetch all available permissions once on component mount
  useEffect(() => {
    const fetchAllPermissions = async () => {
      try {
        const permissions = await getAllPermissions();
        setAllPermissions(permissions);
      } catch (error) {
        toast.error("Failed to load permissions list.");
      }
    };
    fetchAllPermissions();
  }, []);

  // Effect to refetch roles when dependencies change
  useEffect(() => {
    fetchRoles(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchRoles]);

  // Reset to page 1 if search/sort changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [ordering, debouncedSearchTerm]);

  const toggleSortOrder = () => {
    const newOrdering = ordering === 'name' ? '-name' : 'name';
    setOrdering(newOrdering);
  };

  const refetchCurrentPage = () => {
    fetchRoles(currentPage, ordering, debouncedSearchTerm);
  };
  
  // --- Form and CRUD Handlers ---

  const handlePermissionChange = (
    permissionId: number, 
    isChecked: boolean, 
    setter: React.Dispatch<React.SetStateAction<{ name: string; permissions: number[] }>>
  ) => {
    setter(prev => ({
      ...prev,
      permissions: isChecked
        ? [...prev.permissions, permissionId] // Add ID
        : prev.permissions.filter(id => id !== permissionId), // Remove ID
    }));
  };

  // New function to handle master checkbox clicks
  const handleMasterCheckboxChange = (
    action: string,
    isChecked: boolean,
    setter: React.Dispatch<React.SetStateAction<{ name: string; permissions: number[] }>>,
    currentPermissions: number[]
  ) => {
    // Get all permission IDs for the specified action
    const actionPermissionIds = allPermissions
      .filter(permission => {
        const { action: permAction } = extractPermissionInfo(permission);
        return permAction === action;
      })
      .map(permission => permission.id);

    if (isChecked) {
      // Add all action permissions (avoiding duplicates)
      const newPermissions = [...new Set([...currentPermissions, ...actionPermissionIds])];
      setter(prev => ({ ...prev, permissions: newPermissions }));
    } else {
      // Remove all action permissions
      const newPermissions = currentPermissions.filter(id => !actionPermissionIds.includes(id));
      setter(prev => ({ ...prev, permissions: newPermissions }));
    }
  };

  // Check if all permissions of a specific action are selected
  const isAllActionSelected = (action: string, currentPermissions: number[]) => {
    const actionPermissions = allPermissions.filter(permission => {
      const { action: permAction } = extractPermissionInfo(permission);
      return permAction === action;
    });

    if (actionPermissions.length === 0) return false;
    
    return actionPermissions.every(permission => 
      currentPermissions.includes(permission.id)
    );
  };

  // Check if some permissions of a specific action are selected
  const isSomeActionSelected = (action: string, currentPermissions: number[]) => {
    const actionPermissions = allPermissions.filter(permission => {
      const { action: permAction } = extractPermissionInfo(permission);
      return permAction === action;
    });

    if (actionPermissions.length === 0) return false;
    
    const selectedCount = actionPermissions.filter(permission => 
      currentPermissions.includes(permission.id)
    ).length;

    return selectedCount > 0 && selectedCount < actionPermissions.length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error("Please enter a role name"); return; }
    setIsSubmitting(true);
    try {
      await createRole(formData);
      setShowForm(false);
      setFormData({ name: "", permissions: [] }); // Reset form
      toast.success("Role created successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to create role: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editData.name.trim()) { toast.error("Please enter a role name"); return; }
    setIsSubmitting(true);
    try {
      await updateRole(id, editData);
      setEditingId(null);
      toast.success("Role updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update role: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteRole(id);
      toast.success("Role deleted successfully!");
      if (roles.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error) {
      toast.error(`Failed to delete role: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- UI State Changers ---
  const handleAddClick = () => { setShowForm(true); setFormData({ name: "", permissions: [] }); setEditingId(null); };
  const startEditing = (role: GroupWithPermissions) => {
    setEditingId(role.id);
    const permissionIds = role.permissions.map(p => p.id); // Extract permission IDs
    setEditData({ name: role.name, permissions: permissionIds });
    setShowForm(false);
  };
  const cancelEditing = () => setEditingId(null);
  const handleCancelAdd = () => setShowForm(false);
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<{ name: string; permissions: number[] }>>) => {
    const { name, value } = e.target;
    setter(prev => ({ ...prev, [name]: value }));
  };

  // --- Helper Functions ---
  const getPageNumbers = () => { 
    const pages = []; 
    const maxVisiblePages = 5; 
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2)); 
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1); 
    if (endPage - startPage + 1 < maxVisiblePages) { 
      startPage = Math.max(1, endPage - maxVisiblePages + 1); 
    } 
    for (let i = startPage; i <= endPage; i++) { 
      pages.push(i); 
    } 
    return pages; 
  };
  
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  // Filter permissions based on search
  const filteredPermissions = allPermissions.filter(permission =>
    permission.name.toLowerCase().includes(permissionSearch.toLowerCase()) ||
    permission.codename.toLowerCase().includes(permissionSearch.toLowerCase())
  );

  const renderPermissionsChecklist = (
    data: { permissions: number[] },
    setter: React.Dispatch<React.SetStateAction<{ name: string; permissions: number[] }>>
  ) => {
    const categorized = categorizePermissions(filteredPermissions);
    const categoryNames = Object.keys(categorized).sort();

    return (
      <div className="space-y-4">
        <Label>Permissions</Label>
        
        {/* Master Checkboxes */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-4 border rounded-lg bg-muted/50">
          {(['view', 'add', 'change', 'delete'] as const).map(action => (
            <div key={action} className="flex items-center space-x-2">
              <Checkbox
                id={`master-${action}`}
                checked={isAllActionSelected(action, data.permissions)}
                onCheckedChange={(checked) => 
                  handleMasterCheckboxChange(action, !!checked, setter, data.permissions)
                }
                disabled={isSubmitting}
              />
              <label
                htmlFor={`master-${action}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Can {action.charAt(0).toUpperCase() + action.slice(1)}
              </label>
            </div>
          ))}
        </div>

        <Input
          placeholder="Search permissions..."
          value={permissionSearch}
          onChange={(e) => setPermissionSearch(e.target.value)}
          className="mb-2"
        />
        <div className="max-h-96 overflow-y-auto rounded-md border p-4">
          {categoryNames.length === 0 ? (
            <div className="text-center text-muted-foreground py-4">
              No permissions found matching your search.
            </div>
          ) : (
            categoryNames.map(category => (
              <div key={category} className="mb-6 last:mb-0">
                <h4 className="font-medium mb-3 text-sm border-b pb-2">{category}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
                  {categorized[category]
                    .sort((a, b) => {
                      // Sort by action: add -> view -> change -> delete
                      const actionOrder = { add: 0, view: 1, change: 2, delete: 3 };
                      const actionA = extractPermissionInfo(a).action;
                      const actionB = extractPermissionInfo(b).action;
                      return actionOrder[actionA as keyof typeof actionOrder] - 
                             actionOrder[actionB as keyof typeof actionOrder];
                    })
                    .map(permission => {
                      return (
                        <div key={permission.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`perm-${permission.id}`}
                            checked={data.permissions.includes(permission.id)}
                            onCheckedChange={(checked) => 
                              handlePermissionChange(permission.id, !!checked, setter)
                            }
                            disabled={isSubmitting}
                          />
                          <label
                            htmlFor={`perm-${permission.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            title={permission.name}
                          >
                            {permission.name}
                          </label>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <div className="mx-auto">
        <Card className="bg-muted/50 text-foreground">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Role & Permission Management</CardTitle>
              <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
                <Plus className="mr-2 h-4 w-4" /> Add New Role
              </Button>
            </div>
          </CardHeader>
          
          <div className="px-6 pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search roles by name..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          {showForm && ( 
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Role Name *</Label>
                  <Input 
                    id="name" 
                    name="name" 
                    value={formData.name} 
                    onChange={(e) => handleInputChange(e, setFormData)} 
                    required 
                    disabled={isSubmitting}
                  />
                </div>
                {renderPermissionsChecklist(formData, setFormData)}
              </CardContent>
              <CardFooter className="flex justify-end gap-2 py-2">
                <Button variant="outline" type="button" onClick={handleCancelAdd} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Role"}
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
                        Role Name <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Permissions</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        Loading roles...
                      </TableCell>
                    </TableRow>
                  ) : roles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        {searchTerm ? "No roles match your search." : "No roles found."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    roles.map((role, index) => (
                      <TableRow key={role.id}>
                        <TableCell className="text-center font-medium">
                          {startIndex + index + 1}
                        </TableCell>
                        <TableCell className="font-medium">
                          {editingId === role.id ? ( 
                            <Input 
                              id={`name-${role.id}`} 
                              value={editData.name} 
                              onChange={(e) => handleInputChange(e, setEditData)} 
                              name="name" 
                              disabled={isSubmitting} 
                            />
                          ) : ( 
                            role.name
                          )}
                        </TableCell>
                        <TableCell>
                          {editingId === role.id ? (
                            <div className="py-2">
                              {renderPermissionsChecklist(editData, setEditData)}
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-md">
                              {role.permissions.length > 0 ? (
                                role.permissions.slice(0, 5).map(p => {
                                  const { action, model } = extractPermissionInfo(p);
                                  const actionLabel = actionConfig[action as keyof typeof actionConfig]?.label || action;
                                  
                                  return (
                                    <Badge key={p.id} variant="secondary" className="truncate max-w-32" title={p.name}>
                                      <span className="font-semibold mr-1">{actionLabel}:</span>
                                      <span className="text-muted-foreground">{model}</span>
                                    </Badge>
                                  );
                                })
                              ) : (
                                <span className="text-xs text-muted-foreground">No permissions</span>
                              )}
                              {role.permissions.length > 5 && (
                                <Badge variant="outline">
                                  +{role.permissions.length - 5} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {editingId === role.id ? ( 
                            <div className="flex justify-end gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => handleUpdate(role.id)} 
                                disabled={isSubmitting}
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={cancelEditing} 
                                disabled={isSubmitting}
                              >
                                <X className="h-4 w-4 text-red-600" />
                              </Button>
                            </div> 
                          ) : ( 
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => startEditing(role)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Edit</span>
                                </DropdownMenuItem>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem 
                                      className="text-red-600 focus:text-red-600" 
                                      onSelect={(e) => e.preventDefault()}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Delete</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete {role.name}?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This action cannot be undone and will remove this role from all users.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction 
                                        onClick={() => handleDelete(role.id)} 
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
                Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> roles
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