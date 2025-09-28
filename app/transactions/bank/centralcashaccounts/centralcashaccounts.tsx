"use client";

import { useState, useEffect } from "react";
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
  getAllCentralCashes,
  createCentralCash,
  updateCentralCash,
  deleteCentralCash,
} from "../actions/bankaccountActions";
import { CentralCash } from "../types/bankaccountTypes";

export default function CentralCashAccounts() {
  const [accounts, setAccounts] = useState<CentralCash[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ name: "", location: "" });
  const [formData, setFormData] = useState({ name: "", location: "" });

  const fetchAccounts = async () => {
    try {
      const data = await getAllCentralCashes();
      setAccounts(data);
    } catch (error) {
      toast.error("Failed to fetch central cash accounts");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({ name: "", location: "" });
  };

  const startEditing = (account: CentralCash) => {
    setEditingId(account.id);
    setEditValues({ name: account.name, location: account.location });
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
      await fetchAccounts();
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
      const updatedAccount = await updateCentralCash(id, editValues);
      setAccounts(accounts.map(acc => (acc.id === id ? updatedAccount : acc)));
      setEditingId(null);
      toast.success("Account updated successfully!");
    } catch (error) {
      toast.error(`Failed to update account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCentralCash(id);
      setAccounts(accounts.filter(acc => acc.id !== id));
      toast.success("Account deleted successfully!");
    } catch (error) {
      toast.error(`Failed to delete account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto"><h1 className="text-3xl font-bold mb-8">Central Cash Accounts</h1><p>Loading accounts...</p></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Central Cash Accounts</h1>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Accounts</h2>
            <Button size="sm" onClick={handleAddClick}><Plus className="mr-2 h-4 w-4" /> Add New</Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader><CardTitle>Add New Central Cash Account</CardTitle></CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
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
            </Card>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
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
                    <TableCell className="text-right">{account.balance}</TableCell>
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
                                  <AlertDialogDescription>This action cannot be undone. This will permanently delete the account and its transaction history.</AlertDialogDescription>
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
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}