"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Banknote, MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { getBankAccounts, createBankAccount, updateBankAccount, deleteBankAccount, getBanks, createBankAdjustment } from "../actions/bankaccountActions";
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { useDebounce } from "use-debounce";
import { Bank, BankAccount } from "../types/bankaccountTypes";
import { BankAdjustmentPayload } from "../actions/schemas";

const ITEMS_PER_PAGE = 10;

export default function BankAccounts() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ account_name: "", account_number: "" });
  const [formData, setFormData] = useState({ bank: "", account_name: "", account_number: "", is_default_clearing_account: false });
  const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false);
  const [adjustmentAccount, setAdjustmentAccount] = useState<BankAccount | null>(null);
  const [adjustmentFormData, setAdjustmentFormData] = useState({ branch: '', adjustment_type: 'charge', amount: '', notes: '' });

  // Pagination, Sorting, and Search State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  const fetchDependencies = async () => {
    try {
      const [banksData, branchesData] = await Promise.all([
        getBanks(),
        getAllBranches(),
      ]);
      setBanks(banksData.results);
      setBranches(branchesData);
    } catch (error) {
      toast.error("Failed to load banks and branches");
    }
  };

  const fetchBankAccounts = useCallback(async (page: number, order: string, search: string) => {
    setPageLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('page_size', String(ITEMS_PER_PAGE));
      if (order) params.append('ordering', order);
      if (search) params.append('search', search);

      const data = await getBankAccounts(params);
      setAccounts(data.results);
      setTotalCount(data.count);
      setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error(`Failed to fetch bank accounts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDependencies();
  }, []);

  useEffect(() => {
    fetchBankAccounts(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchBankAccounts]);
  
  useEffect(() => {
    if (currentPage !== 1) setCurrentPage(1);
  }, [debouncedSearchTerm, ordering]);

  const refetchCurrentPage = () => fetchBankAccounts(currentPage, ordering, debouncedSearchTerm);
  const toggleSortOrder = (field: string) => setOrdering(current => (current === field ? `-${field}` : field));
  const handleAddClick = () => {
    setShowForm(true);
    setFormData({ bank: "", account_name: "", account_number: "", is_default_clearing_account: false });
  };
  const startEditing = (account: BankAccount) => {
    setEditingId(account.id);
    setEditValues({ account_name: account.account_name, account_number: account.account_number });
  };
  const cancelEditing = () => {
    setEditingId(null);
    setEditValues({ account_name: "", account_number: "" });
  };
  const handleCancelAdd = () => setShowForm(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditValues(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.bank || !formData.account_name.trim() || !formData.account_number.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsSubmitting(true);
    try {
      await createBankAccount({
        bank: parseInt(formData.bank),
        account_name: formData.account_name.trim(),
        account_number: formData.account_number.trim(),
        is_default_clearing_account: formData.is_default_clearing_account,
      });
      toast.success("Bank account added successfully!");
      setShowForm(false);
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to add bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValues.account_name.trim() || !editValues.account_number.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsSubmitting(true);
    try {
      await updateBankAccount(id, {
        account_name: editValues.account_name.trim(),
        account_number: editValues.account_number.trim()
      });
      setEditingId(null);
      toast.success("Bank account updated successfully!");
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to update bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsSubmitting(true);
    try {
      await deleteBankAccount(id);
      toast.success("Bank account deleted successfully!");
      if (accounts.length === 1 && currentPage > 1) {
        setCurrentPage(p => p - 1);
      } else {
        refetchCurrentPage();
      }
    } catch (error) {
      toast.error(`Failed to delete bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const openAdjustmentDialog = (account: BankAccount) => {
    setAdjustmentAccount(account);
    setIsAdjustmentDialogOpen(true);
    setAdjustmentFormData({ branch: '', adjustment_type: 'charge', amount: '', notes: '' });
  };
  
  const handleAdjustmentInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAdjustmentFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustmentAccount || !adjustmentFormData.branch || !adjustmentFormData.amount || !adjustmentFormData.notes.trim()) {
      toast.error("Please fill all adjustment fields.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload: BankAdjustmentPayload = {
        account_type: 'bank',
        account_id: adjustmentAccount.id,
        branch: parseInt(adjustmentFormData.branch),
        adjustment_type: adjustmentFormData.adjustment_type as 'charge' | 'credit',
        amount: parseFloat(adjustmentFormData.amount),
        notes: adjustmentFormData.notes.trim(),
      };
      await createBankAdjustment(payload);
      toast.success("Bank adjustment created successfully!");
      setIsAdjustmentDialogOpen(false);
      setAdjustmentAccount(null);
      refetchCurrentPage();
    } catch (error) {
      toast.error(`Failed to create adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      <h1 className="text-3xl font-bold mb-8">Bank Accounts</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Bank Accounts ({totalCount})</CardTitle>
            <Button size="sm" onClick={handleAddClick} disabled={isSubmitting}><Plus className="mr-2 h-4 w-4" /> Add New</Button>
          </div>
        </CardHeader>
        <div className="px-6 pb-4 border-t">
          <div className="relative mt-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search by account name, number, or bank..."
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
                <Label htmlFor="bank">Bank *</Label>
                <select id="bank" name="bank" value={formData.bank} onChange={handleInputChange} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" required>
                  <option value="">Select a bank</option>
                  {banks.map(bank => (<option key={bank.id} value={bank.id}>{bank.name}</option>))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="account_name">Account Name *</Label>
                <Input id="account_name" name="account_name" value={formData.account_name} onChange={handleInputChange} placeholder="e.g., Main Checking Account" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="account_number">Account Number *</Label>
                <Input id="account_number" name="account_number" value={formData.account_number} onChange={handleInputChange} placeholder="e.g., 1234567890" required />
              </div>
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="is_default_clearing_account" name="is_default_clearing_account" checked={formData.is_default_clearing_account} onChange={handleInputChange} className="h-4 w-4 rounded border-gray-300" />
                <Label htmlFor="is_default_clearing_account">Set as Default Clearing Account</Label>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 py-2">
              <Button type="button" variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</Button>
            </CardFooter>
          </form>
        )}
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SL#</TableHead>
                <TableHead><Button variant="ghost" className="px-1" onClick={() => toggleSortOrder('bank__name')}>Bank <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                <TableHead><Button variant="ghost" className="px-1" onClick={() => toggleSortOrder('account_name')}>Account Name <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                <TableHead><Button variant="ghost" className="px-1" onClick={() => toggleSortOrder('account_number')}>Account Number <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                <TableHead><Button variant="ghost" className="px-1" onClick={() => toggleSortOrder('balance')}>Balance <ArrowUpDown className="ml-2 h-4 w-4" /></Button></TableHead>
                <TableHead>Default</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading accounts...</TableCell></TableRow>
              ) : accounts.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">{searchTerm ? 'No accounts match your search.' : 'No accounts found.'}</TableCell></TableRow>
              ) : (
                accounts.map((account, index) => (
                  <TableRow key={account.id}>
                    <TableCell>{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                    <TableCell className="font-medium">{account.bank_details.name}</TableCell>
                    <TableCell>{editingId === account.id ? <Input name="account_name" value={editValues.account_name} onChange={handleEditChange} required /> : account.account_name}</TableCell>
                    <TableCell>{editingId === account.id ? <Input name="account_number" value={editValues.account_number} onChange={handleEditChange} required /> : account.account_number}</TableCell>
                    <TableCell>{account.balance}</TableCell>
                    <TableCell>{account.is_default_clearing_account ? "Yes" : "No"}</TableCell>
                    <TableCell className="text-right">
                      {editingId === account.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleUpdate(account.id)} disabled={isSubmitting}><Check className="h-4 w-4 text-green-600" /></Button>
                          <Button variant="ghost" size="icon" onClick={cancelEditing} disabled={isSubmitting}><X className="h-4 w-4 text-red-600" /></Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditing(account)}><Edit className="mr-2 h-4 w-4" /><span>Edit</span></DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openAdjustmentDialog(account)}><Banknote className="mr-2 h-4 w-4" /><span>Bank Adjustment</span></DropdownMenuItem>
                            <AlertDialog>
                              <AlertDialogTrigger asChild><DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /><span>Delete</span></DropdownMenuItem></AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader><AlertDialogTitle>Delete {account.account_name}?</AlertDialogTitle><AlertDialogDescription>This will permanently delete the bank account.</AlertDialogDescription></AlertDialogHeader>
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
              Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> accounts
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? <span className="px-4 py-2">...</span> : <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>}
                  </PaginationItem>
                ))}
                <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
      
      {/* Adjustment Dialog */}
      <AlertDialog open={isAdjustmentDialogOpen} onOpenChange={setIsAdjustmentDialogOpen}>
        <AlertDialogContent>
          <form onSubmit={handleAdjustmentSubmit}>
            <AlertDialogHeader>
              <AlertDialogTitle>Bank Adjustment for {adjustmentAccount?.account_name}</AlertDialogTitle>
              <AlertDialogDescription>Record a charge (e.g., fee) or a credit (e.g., interest).</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="branch">Associated Branch *</Label>
                <select id="branch" name="branch" value={adjustmentFormData.branch} onChange={handleAdjustmentInputChange} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" required>
                  <option value="">Select a branch</option>
                  {branches.map(branch => (<option key={branch.id} value={branch.id}>{branch.name}</option>))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adjustment_type">Adjustment Type *</Label>
                <select id="adjustment_type" name="adjustment_type" value={adjustmentFormData.adjustment_type} onChange={handleAdjustmentInputChange} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" required>
                  <option value="charge">Charge (Debit)</option>
                  <option value="credit">Credit (Deposit)</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input id="amount" name="amount" type="number" step="0.01" value={adjustmentFormData.amount} onChange={handleAdjustmentInputChange} placeholder="e.g., 50.00" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes / Reason *</Label>
                <Input id="notes" name="notes" value={adjustmentFormData.notes} onChange={handleAdjustmentInputChange} placeholder="e.g., Monthly Service Fee" required />
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={isSubmitting}>Cancel</AlertDialogCancel>
              <AlertDialogAction type="submit" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Create'}</AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}