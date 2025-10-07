"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Search } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { getBanks, createBank, updateBank, deleteBank } from "../actions/bankaccountActions";
import { Bank } from "../types/bankaccountTypes";
import { useDebounce } from "use-debounce";

const ITEMS_PER_PAGE = 10;

export default function Banks() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [formData, setFormData] = useState({ name: "" });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  const fetchBanks = useCallback(async (page: number, order: string, search: string) => {
    setPageLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('page_size', String(ITEMS_PER_PAGE));
      if (order) params.append('ordering', order);
      if (search) params.append('search', search);
      
      const { results, count } = await getBanks(params);
      setBanks(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error(`Failed to fetch banks: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanks(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchBanks]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, ordering]);

  const refetchCurrentPage = () => {
    fetchBanks(currentPage, ordering, debouncedSearchTerm);
  };
  
  const toggleSortOrder = () => {
    setOrdering(prev => prev === 'name' ? '-name' : 'name');
  };

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({ name: "" });
    setEditingId(null);
  };

  const startEditing = (bank: Bank) => {
    setEditingId(bank.id);
    setEditValue(bank.name);
    setShowForm(false);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter a bank name");
      return;
    }
    setIsSubmitting(true);
    try {
      await createBank({ name: formData.name.trim() });
      setShowForm(false);
      setFormData({ name: "" });
      toast.success("Bank added successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to add bank: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValue.trim()) {
      toast.error("Please enter a bank name");
      return;
    }
    setIsSubmitting(true);
    try {
      await updateBank(id, { name: editValue.trim() });
      setEditingId(null);
      toast.success("Bank updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update bank: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteBank(id);
      toast.success("Bank deleted successfully!");
      if (banks.length === 1 && currentPage > 1) {
        setCurrentPage(prev => prev - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error) {
      toast.error("Failed to delete bank");
    } finally {
      setIsSubmitting(false);
    }
  };

  const generatePageNumbers = () => {
    const pages = [];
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

  const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1); };
  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1); };
  const handlePageClick = (page: number) => setCurrentPage(page);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8">Bank Management</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Banks ({totalCount})</CardTitle>
            <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>
        </CardHeader>
        <div className="px-6 pb-4 border-t">
          <div className="relative mt-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search banks by name..."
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
                <Label htmlFor="name">Bank Name</Label>
                <Input id="name" name="name" value={formData.name} onChange={(e) => setFormData({ name: e.target.value })} required disabled={isSubmitting} />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 py-2">
              <Button variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</Button>
            </CardFooter>
          </form>
        )}
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">SL#</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={toggleSortOrder} className="px-1">
                    Bank Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                <TableRow><TableCell colSpan={3} className="text-center py-8">Loading banks...</TableCell></TableRow>
              ) : banks.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-8">{searchTerm ? 'No banks match your search.' : 'No banks found.'}</TableCell></TableRow>
              ) : (
                banks.map((bank, index) => (
                  <TableRow key={bank.id}>
                    <TableCell className="font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                    <TableCell>
                      {editingId === bank.id ? (
                        <Input value={editValue} onChange={(e) => setEditValue(e.target.value)} className="w-full" disabled={isSubmitting} />
                      ) : (
                        <div className="flex items-center gap-2 font-medium">
                          <Landmark className="h-4 w-4 text-muted-foreground" /> {bank.name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === bank.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleUpdate(bank.id)} disabled={isSubmitting}><Check className="h-4 w-4 stroke-green-500" /></Button>
                          <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting}><X className="h-4 w-4 stroke-red-500" /></Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditing(bank)}><Edit className="mr-2 h-4 w-4" /><span>Edit</span></DropdownMenuItem>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Delete</span></DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader><AlertDialogTitle>Delete {bank.name}?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone and will permanently delete the bank.</AlertDialogDescription></AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(bank.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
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
        </CardContent>
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> banks
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}