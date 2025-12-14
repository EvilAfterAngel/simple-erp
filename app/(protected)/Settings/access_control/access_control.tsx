"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Textarea } from "@/components/ui/textarea";
import { MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Search, Shield } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, } from "@/components/ui/pagination";
import { getUIAccessRules, createUIAccessRule, updateUIAccessRule, deleteUIAccessRule, getGroups, getDepartments } from "./actions/ACactions";
import { UIAccessRule, UIAccessRuleFormData, Group, Department } from "./types/ACTypes";
import { useDebounce } from "use-debounce";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ITEMS_PER_PAGE = 10;

// Define a type for string-based form data (for UI state)
interface UIAccessRuleFormDataUI {
  name: string;
  group: string;
  department: string;
  route_patterns: string[];
}

export default function AccessControlPage({ searchParams }: {
  searchParams: { [key: string]: string | undefined };
}) {
  const [rules, setRules] = useState<UIAccessRule[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<UIAccessRuleFormDataUI>({
    name: "",
    group: "",
    department: "",
    route_patterns: [],
  });
  const [editData, setEditData] = useState<UIAccessRuleFormDataUI>({
    name: "",
    group: "",
    department: "",
    route_patterns: [],
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [groupsData, departmentsData] = await Promise.all([
          getGroups(),
          getDepartments()
        ]);
        setGroups(groupsData);
        setDepartments(departmentsData);
      } catch (error) {
        console.error("Failed to fetch dropdown data:", error);
        toast.error("Failed to load groups and departments");
      }
    };

    fetchDropdownData();
  }, []);

  const fetchRules = useCallback(async (page: number, order: string, search: string) => {
    setPageLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE
      };

      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      const { results, count } = await getUIAccessRules(queryParams);

      if (Array.isArray(results)) {
        setRules(results);
        setTotalCount(count);
        setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
      } else {
        console.warn("fetchRules - Unexpected response format: expected an array of rules.");
      }
    } catch (error) {
      console.error("fetchRules - Failed to fetch rules:", error);
      toast.error("Failed to fetch access rules");
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchRules]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [ordering, debouncedSearchTerm]);

  const toggleSortOrder = () => {
    let newOrdering = ordering === 'name' ? '-name' : 'name';
    setOrdering(newOrdering);
  };

  const refetchCurrentPage = () => {
    fetchRules(currentPage, ordering, debouncedSearchTerm);
  };

  const convertToApiPayload = (data: UIAccessRuleFormDataUI): any => {
    const payload: any = {
      name: data.name.trim(),
      route_patterns: data.route_patterns.filter(p => p.trim() !== '')
    };

    // Group is required
    if (data.group) {
      payload.group = Number(data.group);
    }

    // Department is optional
    if (data.department) {
      payload.department = Number(data.department);
    }

    return payload;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error("Please enter a rule name"); return; }
    if (!formData.group) { toast.error("Please select a group"); return; }
    if (formData.route_patterns.length === 0) {
      toast.error("Please enter at least one route pattern");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = convertToApiPayload(formData);
      await createUIAccessRule(payload);
      setShowForm(false);
      setFormData({
        name: "",
        group: "",
        department: "",
        route_patterns: [],
      });
      toast.success("Access rule added successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to add access rule: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editData.name.trim()) { toast.error("Please enter a rule name"); return; }
    if (!editData.group) { toast.error("Please select a group"); return; }
    if (editData.route_patterns.length === 0) {
      toast.error("Please enter at least one route pattern");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = convertToApiPayload(editData);
      await updateUIAccessRule(id, payload);
      setEditingId(null);
      toast.success("Access rule updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update access rule: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteUIAccessRule(id);
      toast.success("Access rule deleted successfully!");
      if (rules.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error) {
      toast.error("Failed to delete access rule");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({
      name: "",
      group: "",
      department: "",
      route_patterns: [],
    });
    setEditingId(null);
  };

  const startEditing = (rule: UIAccessRule) => {
    setEditingId(rule.id);
    setEditData({
      name: rule.name,
      group: rule.group.toString(),
      department: rule.department ? rule.department.toString() : "",
      route_patterns: rule.route_patterns,
    });
    setShowForm(false);
  };

  const cancelEditing = () => setEditingId(null);
  const handleCancelAdd = () => setShowForm(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<UIAccessRuleFormDataUI>>) => {
    const { name, value } = e.target;
    setter(prev => ({
      ...prev,
      [name]: value
    }));
  };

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

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
      <Toaster />
      <Card className="bg-muted/50 text-foreground">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>UI Access Rules</CardTitle>
            <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
              <Plus className="mr-2 h-4 w-4" /> Add New Rule
            </Button>
          </div>
        </CardHeader>

        <div className="px-6 pb-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search rules by name or route pattern..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 border-t pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Rule Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange(e, setFormData)}
                    required
                    disabled={isSubmitting}
                    placeholder="e.g., Managers can access user pages"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="route_patterns">Route Patterns (one per line) *</Label>
                  {/* 2. REPLACING TEXTAREA with Shadcn Textarea in Add Form */}
                  <Textarea
                    id="route_patterns"
                    name="route_patterns"
                    value={formData.route_patterns.join('\n')}
                    onChange={(e) => {
                      const patterns = e.target.value.split('\n').filter(p => p.trim() !== '');
                      setFormData(prev => ({ ...prev, route_patterns: patterns }));
                    }}
                    required
                    disabled={isSubmitting}
                    placeholder="/users/*\n/dashboard\n/reports/sales"
                    className="min-h-[80px] font-mono text-sm" // Note: Shadcn Textarea handles most styling
                  />
                  <p className="text-xs text-muted-foreground">
                    Press Enter to add a new route pattern on a new line
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="group">Group *</Label>
                  <Select
                    value={formData.group}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, group: value }))}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a group" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map(group => (
                        <SelectItem key={group.id} value={group.id.toString()}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department (Optional)</Label>
                  <Select
                    value={formData.department}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, department: value }))}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a department (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map(dept => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.department_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 py-2">
              <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Rule"}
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
                      Rule Name
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Route Patterns</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading access rules...
                    </TableCell>
                  </TableRow>
                ) : rules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      {searchTerm ? "No access rules match your search." : "No rules found."}
                    </TableCell>
                  </TableRow>
                ) : (
                  rules.map((rule, index) => (
                    <TableRow key={rule.id}>
                      <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                      <TableCell className="font-medium">
                        {editingId === rule.id ? (
                          <div className="space-y-2">
                            <Label htmlFor={`name-${rule.id}`} className="text-xs">
                              Rule Name *
                            </Label>
                            <Input
                              id={`name-${rule.id}`}
                              value={editData.name}
                              onChange={(e) => handleInputChange(e, setEditData)}
                              name="name"
                              className="w-full"
                              disabled={isSubmitting}
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4" />
                            <span>{rule.name}</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === rule.id ? (
                          <Select
                            value={editData.group}
                            onValueChange={(value) => setEditData(prev => ({ ...prev, group: value }))}
                            disabled={isSubmitting}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a group" />
                            </SelectTrigger>
                            <SelectContent>
                              {groups.map(group => (
                                <SelectItem key={group.id} value={group.id.toString()}>
                                  {group.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span>{rule.group_name}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === rule.id ? (
                          <Select
                            value={editData.department}
                            onValueChange={(value) => setEditData(prev => ({ ...prev, department: value }))}
                            disabled={isSubmitting}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a department (optional)" />
                            </SelectTrigger>
                            <SelectContent>
                              {departments.map(dept => (
                                <SelectItem key={dept.id} value={dept.id.toString()}>
                                  {dept.department_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span>{rule.department_name || "All Departments"}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === rule.id ? (
                          <div className="space-y-2">
                            {/* Fixed Textarea for edit mode */}
                            <Textarea
                              value={editData.route_patterns.join('\n')}
                              onChange={(e) => {
                                const patterns = e.target.value.split('\n');
                                setEditData(prev => ({ ...prev, route_patterns: patterns }));
                              }}
                              placeholder="Enter one route per line"
                              className="text-sm min-h-[80px] font-mono"
                              disabled={isSubmitting}
                            />
                            <p className="text-xs text-muted-foreground">
                              Press Enter to add new routes
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                            {rule.route_patterns.map((pattern, index) => (
                              <code key={index} className="bg-muted px-2 py-1 rounded text-xs w-fit break-all">
                                {pattern}
                              </code>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editingId === rule.id ? (
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleUpdate(rule.id)} disabled={isSubmitting}>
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
                                <DropdownMenuItem onClick={() => startEditing(rule)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Edit</span>
                                </DropdownMenuItem>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}>
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Delete</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete {rule.name}?</AlertDialogTitle>
                                      <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDelete(rule.id)} className="bg-red-600 hover:bg-red-700">
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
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
              of <strong>{totalCount}</strong> rules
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