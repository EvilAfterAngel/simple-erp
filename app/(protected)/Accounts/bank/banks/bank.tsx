"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, Check, X, ArrowUpDown, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useDebounce } from "use-debounce";

// --- AUTH & PERMISSIONS ---
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

// --- ACTIONS & TYPES ---
import { getBanks, createBank, updateBank, deleteBank } from "../actions/bankaccountActions";
import { Bank } from "../types/bankaccountTypes";

const ITEMS_PER_PAGE = 10;

export default function Banks() {
  const { can } = useAuth();
  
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

  // --- API FETCHERS ---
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
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch banks");
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanks(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchBanks]);

  useEffect(() => {
    if (currentPage !== 1) setCurrentPage(1);
  }, [debouncedSearchTerm, ordering]);

  const refetchCurrentPage = () => fetchBanks(currentPage, ordering, debouncedSearchTerm);
  
  const toggleSortOrder = () => setOrdering(prev => prev === 'name' ? '-name' : 'name');

  // --- CRUD HANDLERS ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Please enter a bank name");
    
    setIsSubmitting(true);
    try {
      await createBank({ name: formData.name.trim() });
      setShowForm(false);
      setFormData({ name: "" });
      toast.success("Bank added successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValue.trim()) return toast.error("Please enter a bank name");
    
    setIsSubmitting(true);
    try {
      await updateBank(id, { name: editValue.trim() });
      setEditingId(null);
      toast.success("Bank updated successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteBank(id);
      toast.success("Bank deleted successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete bank");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- PAGINATION HELPERS ---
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

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 px-4">
      <Toaster position="top-right" richColors />
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold">Bank Management</h1>
          <p className="text-muted-foreground">Define the list of supported banks for your accounts.</p>
        </div>
        
        <Can perform="add_bank">
          <Button onClick={() => setShowForm(true)} disabled={showForm || isSubmitting}>
            <Plus className="mr-2 h-4 w-4" /> Add New Bank
          </Button>
        </Can>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Banks ({totalCount})</CardTitle>
        </CardHeader>
        
        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search banks by name..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-muted/30 border-y p-6">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="name">New Bank Name</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={(e) => setFormData({ name: e.target.value })} 
                  required 
                  disabled={isSubmitting} 
                  placeholder="e.g. Dutch Bangla Bank"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" type="button" onClick={() => setShowForm(false)} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Bank"}
                </Button>
              </div>
            </div>
          </form>
        )}

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">SL#</TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={toggleSortOrder} className="-ml-4 hover:bg-transparent">
                    Bank Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                <TableRow><TableCell colSpan={3} className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
              ) : banks.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground">No banks found.</TableCell></TableRow>
              ) : (
                banks.map((bank, index) => (
                  <TableRow key={bank.id}>
                    <TableCell className="font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                    <TableCell>
                      {editingId === bank.id ? (
                        <Input 
                          value={editValue} 
                          onChange={(e) => setEditValue(e.target.value)} 
                          className="max-w-md" 
                          disabled={isSubmitting} 
                          autoFocus
                        />
                      ) : (
                        <div className="flex items-center gap-3 font-medium">
                          <Landmark className="h-4 w-4 text-primary" /> {bank.name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === bank.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleUpdate(bank.id)} disabled={isSubmitting}>
                            <Check className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} disabled={isSubmitting}>
                            <X className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={isSubmitting}><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <Can perform="change_bank">
                              <DropdownMenuItem onClick={() => {setEditingId(bank.id); setEditValue(bank.name)}}>
                                <Edit className="mr-2 h-4 w-4" /> Edit Name
                              </DropdownMenuItem>
                            </Can>
                            
                            <Can perform="delete_bank">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}>
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete Bank
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>Deleting "{bank.name}" may affect associated bank accounts. This cannot be undone.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(bank.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </Can>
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
                  <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage(currentPage - 1); }} />
                </PaginationItem>
                {generatePageNumbers().map((page, idx) => (
                  <PaginationItem key={idx}>
                    {page === '...' ? <span className="px-3">...</span> : (
                      <PaginationLink 
                        href="#" 
                        isActive={currentPage === page} 
                        onClick={(e) => { e.preventDefault(); setCurrentPage(page as number); }}
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage(currentPage + 1); }} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}