//app\(protected)\HR\Payroll\Allowances\Allowances.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useDebouncedCallback } from 'use-debounce';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { BadgePlus, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pencil, Trash2 } from "lucide-react";
import { Allowance, AllowanceFormData } from "../types/prtypes";
import { createAllowance, deleteAllowance, getAllowances, revalidatePayrollData, updateAllowance } from "../actions/practions";

// Schema for form validation using Zod
const allowanceSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters long." }).max(100),
  description: z.string().max(255).optional(),
});

// Pagination utility from your example
const generatePagination = (currentPage: number, totalPages: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
};

export default function AllowancesPage() {
  const [allowances, setAllowances] = useState<Allowance[]>([]);
  const [paginationInfo, setPaginationInfo] = useState({ count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAllowance, setEditingAllowance] = useState<Allowance | null>(null);

  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [allowanceToDelete, setAllowanceToDelete] = useState<Allowance | null>(null);

  const pageSize = 15;

  const form = useForm<z.infer<typeof allowanceSchema>>({
    resolver: zodResolver(allowanceSchema),
    defaultValues: { name: "", description: "" },
  });

  const fetchAllowances = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAllowances({
        page: currentPage,
        page_size: pageSize,
        search: searchQuery || undefined,
      });
      setAllowances(response.results);
      setPaginationInfo({ count: response.count });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch allowances');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    fetchAllowances();
  }, [fetchAllowances]);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  }, 500);

  const handleOpenForm = (allowance: Allowance | null = null) => {
    setEditingAllowance(allowance);
    if (allowance) {
      form.reset({ name: allowance.name, description: allowance.description });
    } else {
      form.reset({ name: "", description: "" });
    }
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (values: z.infer<typeof allowanceSchema>) => {
    try {
      if (editingAllowance) {
        await updateAllowance(editingAllowance.id, values);
        toast.success("Allowance updated successfully!");
      } else {
        await createAllowance(values as AllowanceFormData);
        toast.success("Allowance created successfully!");
      }
      setIsFormOpen(false);
      await revalidatePayrollData(); // Revalidate cache
      await fetchAllowances(); // Refetch data
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An unknown error occurred.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!allowanceToDelete) return;
    try {
      await deleteAllowance(allowanceToDelete.id);
      toast.success("Allowance deleted successfully!");
      setIsDeleteAlertOpen(false);
      setAllowanceToDelete(null);
      await revalidatePayrollData();
      // Adjust current page if the last item on it was deleted
      if (allowances.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        await fetchAllowances();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete allowance.");
    }
  };
  
  const totalPages = Math.ceil(paginationInfo.count / pageSize);
  const pageNumbers = generatePagination(currentPage, totalPages);

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BadgePlus className="h-5 w-5" />
            Payroll Allowances
          </CardTitle>
          <CardDescription>Manage the types of allowances available for salary structures.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">{error}</div>}

          <div className="mb-4 flex items-center justify-between gap-4">
            <Input
              placeholder="Search allowances by name..."
              defaultValue={searchQuery}
              onChange={(e) => debouncedSearch(e.target.value)}
              className="max-w-sm"
            />
            <Button onClick={() => handleOpenForm()}>
              Create New Allowance
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={3} className="h-24 text-center">Loading...</TableCell></TableRow>
                ) : allowances.length > 0 ? (
                  allowances.map((allowance) => (
                    <TableRow key={allowance.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">{allowance.name}</TableCell>
                      <TableCell className="text-muted-foreground">{allowance.description}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenForm(allowance)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setAllowanceToDelete(allowance); setIsDeleteAlertOpen(true); }}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={3} className="h-24 text-center">No allowances found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing {paginationInfo.count > 0 ? Math.min((currentPage - 1) * pageSize + 1, paginationInfo.count) : 0} to {Math.min(currentPage * pageSize, paginationInfo.count)} of {paginationInfo.count} allowances
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1 || loading}><ChevronLeft className="h-4 w-4" /></Button>
                {pageNumbers.map((page, index) =>
                  page === '...' ? <span key={index} className="px-2">...</span> : 
                  <Button key={index} variant={currentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => setCurrentPage(page as number)} disabled={loading}>{page}</Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || loading}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Form Dialog for Create/Edit */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingAllowance ? 'Edit Allowance' : 'Create New Allowance'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Allowance Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., House Rent Allowance" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe what this allowance is for." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the allowance
              "{allowanceToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}