"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Smartphone, MoreHorizontal, Edit, Trash2, Plus, CheckLine, X } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getMFSAccounts, createMFSAccount, updateMFSAccount, deleteMFSAccount } from "../actions/bankaccountActions";
import { MFSAccount} from "../types/bankaccountTypes";
import { MFSAccountPayload } from "../actions/schemas";

export default function MFSPayments() {
  const [accounts, setAccounts] = useState<MFSAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<Partial<MFSAccount>>({
    provider_name: "",
    account_number: "",
    balance: "0.00"
  });
  const [formData, setFormData] = useState<Omit<MFSAccountPayload, 'balance'> & { balance: number }>({
    provider_name: "",
    account_number: "",
    balance: 0
  });

  useEffect(() => {
    const fetchAccounts = async () => {
  try {
    const response = await getMFSAccounts();
    // Ensure we're working with an array
    const accountsArray = Array.isArray(response) ? response : 
                         (response.results || []);
    setAccounts(accountsArray);
  } catch (error) {
    toast.error("Failed to fetch mobile payment accounts");
    console.error(error);
  } finally {
    setLoading(false);
  }
};
    fetchAccounts();
  }, []);

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({
      provider_name: "",
      account_number: "",
      balance: 0
    });
  };

  const startEditing = (account: MFSAccount) => {
    setEditingId(account.id);
    setEditValues({
      provider_name: account.provider_name,
      account_number: account.account_number,
      balance: account.balance
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValues({
      provider_name: "",
      account_number: "",
      balance: "0.00"
    });
  };

  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: name === 'balance' ? parseFloat(value) || 0 : value 
    }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditValues(prev => ({ 
      ...prev, 
      [name]: name === 'balance' ? value : value 
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.provider_name.trim() || !formData.account_number.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const payload: MFSAccountPayload = {
        provider_name: formData.provider_name.trim(),
        account_number: formData.account_number.trim(),
        balance: formData.balance
      };

      const newAccount = await createMFSAccount(payload);
      setAccounts([...accounts, newAccount]);
      setShowForm(false);
      setFormData({
        provider_name: "",
        account_number: "",
        balance: 0
      });
      toast.success("Mobile payment account added successfully!");
    } catch (error) {
      toast.error("Failed to add mobile payment account");
      console.error(error);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValues.provider_name?.trim() || !editValues.account_number?.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const originalAccount = accounts.find(account => account.id === id);
    
    if (originalAccount && 
        originalAccount.provider_name === editValues.provider_name?.trim() && 
        originalAccount.account_number === editValues.account_number?.trim() &&
        originalAccount.balance === editValues.balance) {
      setEditingId(null);
      return;
    }

    try {
      const updatePayload: Partial<MFSAccount> = {
        provider_name: editValues.provider_name?.trim(),
        account_number: editValues.account_number?.trim(),
      };

      // Only include balance if it's changed and properly formatted
      if (editValues.balance !== undefined) {
        updatePayload.balance = editValues.balance;
      }

      const updatedAccount = await updateMFSAccount(id, updatePayload);
      
      if (!updatedAccount || !updatedAccount.id) {
        throw new Error("Invalid response from server");
      }

      setAccounts(accounts.map(account => 
        account.id === id ? updatedAccount : account
      ));
      setEditingId(null);
      toast.success("Mobile payment account updated successfully!");
    } catch (error) {
      console.error("Update error details:", error);
      toast.error(`Failed to update account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMFSAccount(id);
      setAccounts(accounts.filter(account => account.id !== id));
      toast.success("Mobile payment account deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete account");
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Mobile Payment Accounts</h1>
          <p>Loading accounts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Mobile Payment Accounts
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Accounts</h2>
            <Button size="sm" onClick={handleAddClick}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Mobile Payment Account</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="provider_name">Provider Name*</Label>
                    <Input
                      id="provider_name"
                      name="provider_name"
                      value={formData.provider_name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account_number">Account Number*</Label>
                    <Input
                      id="account_number"
                      name="account_number"
                      value={formData.account_number}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="balance">Initial Balance</Label>
                    <Input
                      id="balance"
                      name="balance"
                      type="number"
                      value={formData.balance}
                      onChange={handleInputChange}
                      step="0.01"
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 py-2">
                  <Button
                    variant="outline"
                    onClick={handleCancelAdd}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save</Button>
                </CardFooter>
              </form>
            </Card>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Account Number</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      {loading ? "Loading..." : "No accounts found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  accounts.map((account) => (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">
                        {editingId === account.id ? (
                          <Input
                            name="provider_name"
                            value={editValues.provider_name || ""}
                            onChange={handleEditInputChange}
                            className="w-full"
                            required
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <Smartphone className="h-4 w-4" />
                            {account.provider_name}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === account.id ? (
                          <Input
                            name="account_number"
                            value={editValues.account_number || ""}
                            onChange={handleEditInputChange}
                            className="w-full"
                            required
                          />
                        ) : (
                          account.account_number
                        )}
                      </TableCell>
                      <TableCell>
                        {editingId === account.id ? (
                          <Input
                            name="balance"
                            value={editValues.balance || "0.00"}
                            onChange={handleEditInputChange}
                            className="w-full"
                            type="number"
                            step="0.01"
                          />
                        ) : (
                          account.balance
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editingId === account.id ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdate(account.id)}
                            >
                              <CheckLine className="h-4 w-4 stroke-green-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={cancelEditing}
                            >
                              <X className="h-4 w-4 stroke-red-500" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => startEditing(account)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  <span>Edit</span>
                                </DropdownMenuItem>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem 
                                      className="text-red-600 focus:text-red-600"
                                      onSelect={(e) => e.preventDefault()}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Delete</span>
                                    </DropdownMenuItem>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Delete {account.provider_name} account?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the mobile payment account.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction 
                                        onClick={() => handleDelete(account.id)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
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
        </div>
      </div>
    </div>
  );
}