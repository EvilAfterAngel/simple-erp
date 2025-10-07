"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  getCentralCashes, // <-- Use the paginated function
  createCentralCash,
  updateCentralCash,
  deleteCentralCash,
} from "../actions/bankaccountActions";
import { CentralCash } from "../types/bankaccountTypes";

const ITEMS_PER_PAGE = 10;

export default function CentralCashAccounts() {
  const [accounts, setAccounts] = useState<CentralCash[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ name: "", location: "" });
  const [formData, setFormData] = useState({ name: "", location: "" });

  // --- Start: Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  // --- End: Pagination State ---

  const fetchAccounts = useCallback(async (page: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
          page: String(page),
          page_size: String(ITEMS_PER_PAGE),
      });
      const data = await getCentralCashes(params); // <-- Use the paginated function
      setAccounts(data.results);
      setTotalCount(data.count);
      setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error("Failed to fetch central cash accounts");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts(currentPage);
  }, [currentPage, fetchAccounts]);

  const refetchCurrentPage = () => {
    fetchAccounts(currentPage);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.location.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    try {
      await createCentralCash(formData);
      toast.success("Central cash account added successfully!");
      setShowForm(false);
      refetchCurrentPage(); // Refetch current page after adding
    } catch (error) {
      toast.error(`Failed to add account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValues.name.trim() || !editValues.location.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    try {
      await updateCentralCash(id, editValues);
      setEditingId(null);
      toast.success("Account updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCentralCash(id);
      toast.success("Account deleted successfully!");
      // Logic to handle page change if last item on a page is deleted
      if (accounts.length === 1 && currentPage > 1) {
          setCurrentPage(prev => prev - 1);
      } else {
          refetchCurrentPage();
      }
    } catch (error) {
      toast.error(`Failed to delete account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  
  // --- Start: Pagination Logic ---
  const handlePreviousPage = () => {
    if (currentPage > 1) {
        setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
      if (currentPage < totalPages) {
          setCurrentPage(prev => prev + 1);
      }
  };

  const handlePageClick = (page: number) => {
      setCurrentPage(page);
  };
  
  const generatePageNumbers = () => {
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
      if (currentPage <= 2) {
        end = 4;
      }
      if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }
      if (start > 2) {
        pages.push('...');
      }
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) {
        pages.push('...');
      }
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    return pages;
  };
  // --- End: Pagination Logic ---


  const handleAddClick = () => {
    setShowForm(true);
    setFormData({ name: "", location: "" });
  };

  const startEditing = (account: CentralCash) => {
    setEditingId(account.id);
    setEditValues({ name: account.name, location: account.location });
    setShowForm(false);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };
  
  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditValues(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8">Central Cash Accounts</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Accounts ({totalCount})</CardTitle>
            <Button size="sm" onClick={handleAddClick}><Plus className="mr-2 h-4 w-4" /> Add New</Button>
          </div>
        </CardHeader>
        
        {showForm && (
          <form onSubmit={handleSubmit}>
            <CardContent className="border-t pt-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Account Name *</Label>
                <Input id="name" name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g., Head Office Safe" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input id="location" name="location" value={formData.location} onChange={handleInputChange} placeholder="e.g., Main Building, 2nd Floor" required />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 py-2">
              <Button type="button" variant="outline" onClick={handleCancelAdd}>Cancel</Button>
              <Button type="submit">Save Account</Button>
            </CardFooter>
          </form>
        )}

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Balance (TK)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                  <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                          Loading accounts...
                      </TableCell>
                  </TableRow>
              ) : accounts.length === 0 ? (
                  <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                          No central cash accounts found.
                      </TableCell>
                  </TableRow>
              ) : (
                accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">
                      {editingId === account.id ? (
                        <Input name="name" value={editValues.name} onChange={handleEditChange} required />
                      ) : (
                        <div className="flex items-center gap-2"><Landmark className="h-4 w-4" />{account.name}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === account.id ? (
                        <Input name="location" value={editValues.location} onChange={handleEditChange} required />
                      ) : (
                        account.location
                      )}
                    </TableCell>
                    <TableCell className="text-right">{parseFloat(account.balance).toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      {editingId === account.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleUpdate(account.id)}><Check className="h-4 w-4 stroke-green-500" /></Button>
                          <Button variant="ghost" size="sm" onClick={cancelEditing}><X className="h-4 w-4 stroke-red-500" /></Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditing(account)}><Edit className="mr-2 h-4 w-4" /><span>Edit</span></DropdownMenuItem>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem className="text-red-600 focus:text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Delete</span></DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete {account.name}?</AlertDialogTitle>
                                  <AlertDialogDescription>This action cannot be undone. This will permanently delete the account.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(account.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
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
                  Showing{" "}
                  <strong>
                      {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                      {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                  </strong>{" "}
                  of <strong>{totalCount}</strong> accounts
              </div>
              <Pagination>
                  <PaginationContent>
                      <PaginationItem>
                          <PaginationPrevious
                              href="#"
                              onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                              aria-disabled={currentPage === 1}
                              className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                          />
                      </PaginationItem>
                      {generatePageNumbers().map((page, index) => (
                          <PaginationItem key={index}>
                              {page === '...' ? (
                                  <span className="px-4 py-2">...</span>
                              ) : (
                                  <PaginationLink
                                      href="#"
                                      isActive={currentPage === page}
                                      onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                                  >
                                      {page}
                                  </PaginationLink>
                              )}
                          </PaginationItem>
                      ))}
                      <PaginationItem>
                          <PaginationNext
                              href="#"
                              onClick={(e) => { e.preventDefault(); handleNextPage(); }}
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