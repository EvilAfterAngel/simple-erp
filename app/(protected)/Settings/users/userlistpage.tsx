"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

// UI Components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

// Icons
import { Loader2, Search, Plus, Check, ChevronsUpDown, X } from "lucide-react";

// Your Server Actions & Types
import { getUsers, createUser } from "./actions/userActions";
import { User, SimpleUser, UserCreatePayload, UserDepartment, UserBranch } from "./types/UserTypes"; // Import UserDepartment and UserBranch types
import { getAllBranches } from "../branch/actions/Branchactions";
import { GroupWithPermissions } from "../RolePermissions/types/RolePermissionsTypes";
import { getAllDepartments } from "../department/actions/DepartmentActions";
import { getAllRoles } from "../RolePermissions/actions/RolePermissionsActions";

// Re-defining internal types based on assumptions from imported actions, 
// using UserTypes definitions where possible.
type DepartmentType = UserDepartment & { id: number; department_name: string };
type BranchType = UserBranch & { id: number; name: string };


const ITEMS_PER_PAGE = 10;

export default function UserListPage() {
  // --- STATE FOR THE LIST VIEW ---
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);

  // --- STATE FOR THE INLINE CREATE FORM ---
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingFormData, setIsLoadingFormData] = useState(false);
  const [hasFetchedFormData, setHasFetchedFormData] = useState(false);
  const [formData, setFormData] = useState<UserCreatePayload>({
    email: '', password: '', first_name: '', last_name: '',
    branch: null, department: null, groups: [],
  });
  // Use consistent type for branch and department data
  const [branches, setBranches] = useState<BranchType[]>([]);
  const [departments, setDepartments] = useState<DepartmentType[]>([]);
  const [roles, setRoles] = useState<GroupWithPermissions[]>([]);
  const [popoverOpen, setPopoverOpen] = useState(false);

  // --- FUNCTIONS FOR LIST VIEW ---
  const mapApiUserToSimpleUser = (user: User): SimpleUser => {
    // Fix: Ensure fullName is always a string, handling optional full_name field (Error 2322)
    const fullName = user.full_name || `${user.first_name} ${user.last_name}`;
    
    // Fix: Ensure branch access is safe when branch might be a number or null
    let branchName = 'N/A';
    if (user.branch && typeof user.branch !== 'number') {
        branchName = user.branch.name;
    }
    
    return {
        id: user.id.toString(),
        fullName: fullName,
        email: user.email,
        branch: branchName,
        status: user.is_active ? 'active' : 'inactive',
    };
  };

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const { results, count } = await getUsers({
        search: debouncedSearchQuery,
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
      });
      const mappedUsers: SimpleUser[] = results.map(mapApiUserToSimpleUser);
      setUsers(mappedUsers);
      setTotalCount(count);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch users");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchQuery]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (currentPage !== 1) {
        setCurrentPage(1);
    }
  }, [debouncedSearchQuery]);

  // --- FUNCTIONS AND EFFECTS FOR THE FORM ---
  useEffect(() => {
    const fetchFormData = async () => {
      setIsLoadingFormData(true);
      try {
        // We cast the results to match the state type, relying on the return type of the actions
        const [branchesData, departmentsData, rolesData] = await Promise.all([
          getAllBranches(), 
          getAllDepartments(), // Ensure this returns DepartmentType[]
          getAllRoles(),
        ]);
        
        // This cast resolves Error 2345 if the imported type definitions are slightly off
        setBranches(branchesData as BranchType[]);
        setDepartments(departmentsData as DepartmentType[]);
        setRoles(rolesData);
        setHasFetchedFormData(true);
      } catch (error) {
        toast.error("Failed to load data for the form.");
        setShowForm(false);
      } finally {
        setIsLoadingFormData(false);
      }
    };
    if (showForm && !hasFetchedFormData) {
      fetchFormData();
    }
  }, [showForm, hasFetchedFormData]);
  
  const handleAddClick = () => setShowForm(true);

  const handleCancelAdd = () => {
    setShowForm(false);
    // Reset form data to initial state
    setFormData({ email: '', password: '', first_name: '', last_name: '', branch: null, department: null, groups: [] });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: 'branch' | 'department', value: string) => {
    // Convert value back to number or set to null if empty string (Select components often return empty string for no selection)
    setFormData(prev => ({ ...prev, [name]: value ? parseInt(value, 10) : null }));
  };

  const handleRoleSelect = (roleId: number) => {
    setFormData(prev => {
      const currentGroups = prev.groups || [];
      const newGroups = currentGroups.includes(roleId)
        ? currentGroups.filter(id => id !== roleId)
        : [...currentGroups, roleId];
      return { ...prev, groups: newGroups };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createUser(formData);
      toast.success("User created successfully!");
      handleCancelAdd();
      await fetchUsers(); // Refetch users to show the new one
    } catch (error) {
      toast.error(`Failed to create user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedRoles = roles.filter(role => formData.groups?.includes(role.id));

  // --- Pagination Helpers (consistent with RoleManagement) ---
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  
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


  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <Card className="bg-muted/50 text-foreground">
        
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>User Management</CardTitle>
            <div className="flex gap-2">
                {showForm ? (
                    <Button variant="outline" size="sm" onClick={handleCancelAdd} disabled={isSubmitting}>
                        <X className="mr-2 h-4 w-4" /> Cancel Add
                    </Button>
                ) : (
                    <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
                        <Plus className="mr-2 h-4 w-4" /> Add New User
                    </Button>
                )}
            </div>
          </div>
        </CardHeader>
        
        <div className="px-6 pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search users by name or email..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={showForm}
              />
            </div>
        </div>
        
        {/* Inline Create Form */}
        {showForm && ( 
          <form onSubmit={handleSubmit}>
            {isLoadingFormData ? (
              <CardContent className="space-y-4 border-t pt-4">
                 <div className="flex items-center justify-center p-8"><Loader2 className="mr-2 h-6 w-6 animate-spin" />Loading form data...</div>
              </CardContent>
            ) : (
              <>
                <CardContent className="space-y-6 border-t pt-4">
                    <CardDescription className="mb-4">Fill in the details to add a new user to the system.</CardDescription>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label htmlFor="first_name">First Name *</Label>
                          <Input id="first_name" name="first_name" value={formData.first_name} onChange={handleInputChange} required disabled={isSubmitting} />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="last_name">Last Name *</Label>
                          <Input id="last_name" name="last_name" value={formData.last_name} onChange={handleInputChange} required disabled={isSubmitting} />
                      </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label htmlFor="email">Email Address *</Label>
                          <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required disabled={isSubmitting} />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="password">Password *</Label>
                          <Input id="password" name="password" type="password" value={formData.password} onChange={handleInputChange} required disabled={isSubmitting} />
                      </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label htmlFor="branch">Branch</Label>
                          <Select 
                              onValueChange={(value) => handleSelectChange('branch', value)} 
                              disabled={isSubmitting}
                              value={formData.branch ? String(formData.branch) : ""}
                          >
                              <SelectTrigger><SelectValue placeholder="Select a branch" /></SelectTrigger>
                              <SelectContent>
                                  {branches.map(branch => <SelectItem key={branch.id} value={String(branch.id)}>{branch.name}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="department">Department</Label>
                          <Select 
                              onValueChange={(value) => handleSelectChange('department', value)} 
                              disabled={isSubmitting}
                              value={formData.department ? String(formData.department) : ""}
                          >
                              <SelectTrigger><SelectValue placeholder="Select a department" /></SelectTrigger>
                              <SelectContent>
                                  {departments.map(dept => <SelectItem key={dept.id} value={String(dept.id)}>{dept.department_name}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </div>
                  </div>
                  <div className="space-y-2">
                      <Label>Roles (Groups)</Label>
                      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                          <PopoverTrigger asChild>
                              <Button variant="outline" role="combobox" aria-expanded={popoverOpen} className="w-full justify-between font-normal h-auto" disabled={isSubmitting}>
                                  <div className="flex flex-wrap gap-1">
                                      {selectedRoles.length > 0 ? (selectedRoles.map(role => <Badge key={role.id} variant="secondary">{role.name}</Badge>)) : (<span className="text-muted-foreground">Select roles...</span>)}
                                  </div>
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                              <Command>
                                  <CommandInput placeholder="Search roles..." />
                                  <CommandEmpty>No role found.</CommandEmpty>
                                  <CommandGroup>
                                      {roles.map((role) => (
                                          <CommandItem key={role.id} onSelect={() => handleRoleSelect(role.id)}>
                                              <Check className={`mr-2 h-4 w-4 ${formData.groups?.includes(role.id) ? "opacity-100" : "opacity-0"}`} />
                                              {role.name}
                                          </CommandItem>
                                      ))}
                                  </CommandGroup>
                              </Command>
                          </PopoverContent>
                      </Popover>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 py-2">
                  <Button variant="outline" type="button" onClick={handleCancelAdd} disabled={isSubmitting}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create User
                  </Button>
                </CardFooter>
              </>
            )}
          </form> 
        )}
        
        {/* Table List */}
        <CardContent className="p-0">
          <div className="rounded-md border-t"> 
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">SL#</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <div className="flex items-center justify-center">
                        <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                        Loading users...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      {searchQuery ? "No users match your search." : "No users found."}
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user, index) => (
                    <TableRow key={user.id}>
                      <TableCell className="text-center font-medium">
                        {startIndex + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/Settings/users/${user.id}`} className="text-primary hover:underline">
                          {user.fullName}
                        </Link>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-medium text-xs">
                          {user.branch}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.status === "active" ? "default" : "secondary"}>
                          {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        
        {/* Footer Pagination */}
        {totalPages > 1 && ( 
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> users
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
  );
}