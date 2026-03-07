"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Banknote, MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, ArrowUpDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDebounce } from "use-debounce";

// --- ACTIONS & TYPES ---
import { getBankAccounts, createBankAccount, updateBankAccount, deleteBankAccount, getBanks, createBankAdjustment } from "../actions/bankaccountActions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";
import { Bank, BankAccount } from "../types/bankaccountTypes";
import { BankAdjustmentPayload } from "../actions/schemas";

// --- AUTH ---
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can"; // Use the new Can component

const ITEMS_PER_PAGE = 10;

export default function BankAccounts() {
  const { can, user } = useAuth(); // Get permissions logic
  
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

  // Pagination & Search
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  // --- PERMISSION CHECKS ---
  const canEdit = can('change_bankaccount');
  const canDelete = can('delete_bankaccount');
  const canAdd = can('add_bankaccount');
  const canAdjust = can('add_transaction') || can('change_bankaccount');

  const fetchDependencies = useCallback(async () => {
    try {
      const [banksData, branchesData] = await Promise.all([
        getBanks(),
        getAllBranches(),
      ]);
      setBanks(banksData.results || []);
      setBranches(branchesData || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load dependencies");
    }
  }, []);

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
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch accounts");
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDependencies();
  }, [fetchDependencies]);

  useEffect(() => {
    fetchBankAccounts(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchBankAccounts]);

  // --- HANDLERS ---
  const refetchCurrentPage = () => fetchBankAccounts(currentPage, ordering, debouncedSearchTerm);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdd) return toast.error("You don't have permission to add accounts.");
    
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
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!canEdit) return toast.error("You don't have permission to edit.");
    
    setIsSubmitting(true);
    try {
      await updateBankAccount(id, {
        account_name: editValues.account_name.trim(),
        account_number: editValues.account_number.trim()
      });
      setEditingId(null);
      toast.success("Updated successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!canDelete) return toast.error("Permission denied.");
    setIsSubmitting(true);
    try {
      await deleteBankAccount(id);
      toast.success("Deleted successfully!");
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdjust) return toast.error("Permission denied.");
    
    setIsSubmitting(true);
    try {
      const payload: BankAdjustmentPayload = {
        account_type: 'bank',
        account_id: adjustmentAccount!.id,
        branch: parseInt(adjustmentFormData.branch),
        adjustment_type: adjustmentFormData.adjustment_type as 'charge' | 'credit',
        amount: parseFloat(adjustmentFormData.amount),
        notes: adjustmentFormData.notes.trim(),
      };
      await createBankAdjustment(payload);
      toast.success("Adjustment recorded!");
      setIsAdjustmentDialogOpen(false);
      refetchCurrentPage();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 px-4">
      <Toaster position="top-right" richColors />
      
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-bold">Bank Accounts</h1>
          <p className="text-muted-foreground">Manage your organization's bank holdings and balances.</p>
        </div>
        
        <Can perform="add_bankaccount">
          <Button onClick={() => setShowForm(true)} disabled={showForm}>
            <Plus className="mr-2 h-4 w-4" /> Add Account
          </Button>
        </Can>
      </div>

      <Card className="mb-8">
        <div className="p-4 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search accounts..." 
              className="pl-10" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
          <Button variant="outline" onClick={() => fetchBankAccounts(1, ordering, debouncedSearchTerm)}>
            {pageLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
          </Button>
        </div>

        {showForm && (
           <div className="border-t p-6 bg-muted/20">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Bank *</Label>
                  <select 
                    name="bank" 
                    value={formData.bank} 
                    onChange={(e) => setFormData({...formData, bank: e.target.value})} 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" 
                    required
                  >
                    <option value="">Select Bank</option>
                    {banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Account Name *</Label>
                  <Input 
                    value={formData.account_name} 
                    onChange={(e) => setFormData({...formData, account_name: e.target.value})} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Account Number *</Label>
                  <Input 
                    value={formData.account_number} 
                    onChange={(e) => setFormData({...formData, account_number: e.target.value})} 
                    required 
                  />
                </div>
                <div className="md:col-span-3 flex justify-end gap-2">
                   <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                   <Button type="submit" disabled={isSubmitting}>
                     {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Account"}
                   </Button>
                </div>
              </form>
           </div>
        )}

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">SL#</TableHead>
                <TableHead>Bank</TableHead>
                <TableHead>Account Name</TableHead>
                <TableHead>Number</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageLoading ? (
                 <TableRow><TableCell colSpan={6} className="text-center py-10"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></TableCell></TableRow>
              ) : accounts.length === 0 ? (
                 <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No accounts found.</TableCell></TableRow>
              ) : (
                accounts.map((account, index) => (
                  <TableRow key={account.id}>
                    <TableCell>{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                    <TableCell className="font-medium">{account.bank_details.name}</TableCell>
                    <TableCell>
                      {editingId === account.id ? (
                        <Input value={editValues.account_name} onChange={(e) => setEditValues({...editValues, account_name: e.target.value})} />
                      ) : account.account_name}
                    </TableCell>
                    <TableCell>
                       {editingId === account.id ? (
                        <Input value={editValues.account_number} onChange={(e) => setEditValues({...editValues, account_number: e.target.value})} />
                      ) : account.account_number}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT' }).format(parseFloat(account.balance))}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {editingId === account.id ? (
                          <>
                            <Button size="icon" variant="ghost" onClick={() => handleUpdate(account.id)} disabled={isSubmitting}><Check className="h-4 w-4 text-green-600" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setEditingId(null)}><X className="h-4 w-4 text-red-600" /></Button>
                          </>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <Can perform="change_bankaccount">
                                <DropdownMenuItem onClick={() => {setEditingId(account.id); setEditValues({account_name: account.account_name, account_number: account.account_number})}}>
                                  <Edit className="mr-2 h-4 w-4" /> Edit Details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => {setAdjustmentAccount(account); setIsAdjustmentDialogOpen(true)}}>
                                  <Banknote className="mr-2 h-4 w-4" /> Adjustment
                                </DropdownMenuItem>
                              </Can>
                              
                              <Can perform="delete_bankaccount">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete Account
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                      <AlertDialogDescription>This will permanently remove the bank account and all associated history.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDelete(account.id)} className="bg-destructive">Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </Can>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* --- Adjustment Dialog --- */}
      <AlertDialog open={isAdjustmentDialogOpen} onOpenChange={setIsAdjustmentDialogOpen}>
        <AlertDialogContent>
          <form onSubmit={handleAdjustmentSubmit}>
            <AlertDialogHeader>
              <AlertDialogTitle>Bank Adjustment</AlertDialogTitle>
              <AlertDialogDescription>Recording adjustment for <strong>{adjustmentAccount?.account_name}</strong></AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4 py-4">
               <div className="space-y-2">
                 <Label>Branch Context</Label>
                 <select 
                   required
                   className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                   value={adjustmentFormData.branch}
                   onChange={(e) => setAdjustmentFormData({...adjustmentFormData, branch: e.target.value})}
                 >
                   <option value="">Select Branch</option>
                   {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                 </select>
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <select 
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={adjustmentFormData.adjustment_type}
                      onChange={(e) => setAdjustmentFormData({...adjustmentFormData, adjustment_type: e.target.value})}
                    >
                      <option value="charge">Charge (Debit)</option>
                      <option value="credit">Credit (Deposit)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Amount</Label>
                    <Input type="number" step="0.01" required value={adjustmentFormData.amount} onChange={(e) => setAdjustmentFormData({...adjustmentFormData, amount: e.target.value})} />
                  </div>
               </div>
               <div className="space-y-2">
                  <Label>Adjustment Notes</Label>
                  <Input required placeholder="Reason for adjustment" value={adjustmentFormData.notes} onChange={(e) => setAdjustmentFormData({...adjustmentFormData, notes: e.target.value})} />
               </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setIsAdjustmentDialogOpen(false)}>Cancel</AlertDialogCancel>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Adjustment"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}