// app/users/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Loader2, Search, Plus, Check, ChevronsUpDown } from "lucide-react";

// UI Components
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

// Your Server Actions & Types
import { getUsers, createUser } from "./actions/userActions";

// [CORRECTION] - Importing UserCreatePayload directly from the types file
import { User, SimpleUser, UserCreatePayload } from "./types/UserTypes";

// Actions to fetch data for the form (using your correct paths)
import { getAllBranches } from '@/app/pos/branch/actions/Branchactions';
import { Branch } from '@/app/pos/branch/types/branchtypes';
import { getAllDepartments } from '@/app/Settings/department/actions/DepartmentActions';
import { Department } from '@/app/Settings/department/types/DepartmentTypes';
import { getAllRoles } from '@/app/Settings/RolePermissions/actions/RolePermissionsActions';
import { GroupWithPermissions } from '@/app/Settings/RolePermissions/types/RolePermissionsTypes';

export default function UserListPage() {
  // --- STATE FOR THE LIST VIEW ---
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const usersPerPage = 10;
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
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<GroupWithPermissions[]>([]);
  const [popoverOpen, setPopoverOpen] = useState(false);

  // --- FUNCTIONS FOR LIST VIEW ---
  const mapApiUserToSimpleUser = (user: User): SimpleUser => ({
    id: user.id.toString(),
    fullName: user.full_name,
    email: user.email,
    branch: user.branch?.name || 'N/A',
    status: user.is_active ? 'active' : 'inactive',
  });

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const { results, count } = await getUsers({
        search: debouncedSearchQuery,
        page: currentPage,
        page_size: usersPerPage,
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
        const [branchesData, departmentsData, rolesData] = await Promise.all([
          getAllBranches(), getAllDepartments(), getAllRoles(),
        ]);
        setBranches(branchesData);
        setDepartments(departmentsData);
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
    setFormData({ email: '', password: '', first_name: '', last_name: '', branch: null, department: null, groups: [] });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: 'branch' | 'department', value: string) => {
    setFormData(prev => ({ ...prev, [name]: value ? parseInt(value, 10) : null }));
  };

  const handleRoleSelect = (roleId: number) => {
    setFormData(prev => {
      const newGroups = prev.groups?.includes(roleId)
        ? prev.groups.filter(id => id !== roleId)
        : [...(prev.groups || []), roleId];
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
      await fetchUsers();
    } catch (error) {
      toast.error(`Failed to create user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedRoles = roles.filter(role => formData.groups?.includes(role.id));

  const renderCreateForm = () => (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Create New User</CardTitle>
        <CardDescription>Fill in the details to add a new user to the system.</CardDescription>
      </CardHeader>
      {isLoadingFormData ? (
         <div className="flex items-center justify-center p-8"><Loader2 className="mr-2 h-6 w-6 animate-spin" />Loading form data...</div>
      ) : (
        <form onSubmit={handleSubmit}>
           <CardContent className="space-y-6">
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
              <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input id="password" name="password" type="password" value={formData.password} onChange={handleInputChange} required disabled={isSubmitting} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                      <Label htmlFor="branch">Branch</Label>
                      <Select onValueChange={(value) => handleSelectChange('branch', value)} disabled={isSubmitting}>
                          <SelectTrigger><SelectValue placeholder="Select a branch" /></SelectTrigger>
                          <SelectContent>
                              {branches.map(branch => <SelectItem key={branch.id} value={String(branch.id)}>{branch.name}</SelectItem>)}
                          </SelectContent>
                      </Select>
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="department">Department</Label>
                      <Select onValueChange={(value) => handleSelectChange('department', value)} disabled={isSubmitting}>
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
           <CardFooter className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={handleCancelAdd} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create User
              </Button>
           </CardFooter>
        </form>
      )}
    </Card>
  );

  // --- Pagination and list functions (unchanged) ---
  const totalPages = Math.ceil(totalCount / usersPerPage);

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      
      if (currentPage <= 3) {
        end = 4;
      }
      
      if (currentPage >= totalPages - 2) {
        start = totalPages - 3;
      }

      if (start > 2) {
        pages.push(-1);
      }
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      
      if (end < totalPages - 1) {
        pages.push(-2);
      }
      
      pages.push(totalPages);
    }
    
    return pages;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold">User Management</h1>
            <p className="text-muted-foreground">View and manage all users in the system.</p>
          </div>
          {!showForm && (
             <Button onClick={handleAddClick}>
                <Plus className="mr-2 h-4 w-4" />
                Create User
             </Button>
          )}
      </div>

      {showForm && renderCreateForm()}

      <div className="relative w-full md:w-64 mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="text" placeholder="Search users..." className="pl-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
      </div>

      {error && <div className="mb-4 rounded-md bg-destructive/10 p-4 text-destructive">{error}</div>}


      <div className="rounded-md border">
        <Table>
          <TableCaption>A list of all registered users.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">SL#</TableHead>
              <TableHead>Full Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center flex items-center justify-center">
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Loading...
                </TableCell>
              </TableRow>
            ) : users.length > 0 ? (
              users.map((user, index) => (
                <TableRow key={user.id}>
                  <TableCell className="text-muted-foreground">
                    {(currentPage - 1) * usersPerPage + index + 1}
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`Settings/users/${user.id}`} className="text-primary hover:underline">
                      {user.fullName}
                    </Link>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell className="text-blue-500 font-semibold">
                    {user.branch}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                        user.status === "active"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No users found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination controls */}
      {totalCount > usersPerPage && (
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * usersPerPage + 1} to{" "}
            {Math.min(currentPage * usersPerPage, totalCount)} of{" "}
            {totalCount} users
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={prevPage}
              disabled={currentPage === 1 || isLoading}
            >
              Previous
            </Button>
            
            <div className="flex space-x-1">
              {getPageNumbers().map((pageNum, index) => (
                pageNum === -1 || pageNum === -2 ? (
                  <Button
                    key={`ellipsis-${index}`}
                    variant="outline"
                    className="h-10 w-10 p-0"
                    disabled
                  >
                    ...
                  </Button>
                ) : (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    onClick={() => setCurrentPage(pageNum)}
                    className="h-10 w-10 p-0"
                    disabled={isLoading}
                  >
                    {pageNum}
                  </Button>
                )
              ))}
            </div>
            
            <Button
              variant="outline"
              onClick={nextPage}
              disabled={currentPage === totalPages || isLoading}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}