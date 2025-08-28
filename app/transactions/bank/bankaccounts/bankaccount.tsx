"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Banknote, MoreHorizontal, Edit, Trash2, Plus, CheckLine, X } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  getAllBankAccounts,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  getBanks
} from "../actions/bankaccountActions";
import type { BankAccountPayload, BankPayload } from "../actions/schemas";

export default function BankAccounts() {
  const [accounts, setAccounts] = useState<BankAccountPayload[]>([]);
  const [banks, setBanks] = useState<BankPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({
    account_name: "",
    account_number: "",
  });
  const [formData, setFormData] = useState({
    bank: "",
    account_name: "",
    account_number: "",
    is_default_clearing_account: false,
  });

  const fetchAllData = async () => {
    try {
      const [accountsData, banksData] = await Promise.all([
        getAllBankAccounts(),
        getBanks(),
      ]);
      setAccounts(accountsData);
      setBanks(banksData.results);
    } catch (error) {
      toast.error("Failed to fetch data");
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({
      bank: "",
      account_name: "",
      account_number: "",
      is_default_clearing_account: false,
    });
  };

  const startEditing = (account: BankAccountPayload) => {
    setEditingId(account.id);
    setEditValues({
      account_name: account.account_name,
      account_number: account.account_number,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValues({ account_name: "", account_number: "" });
  };

  const handleCancelAdd = () => {
    setShowForm(false);
  };

const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = e.target;
    const name = target.name;
    const value = target.value;
    if (target.type === 'checkbox' && target instanceof HTMLInputElement) {
        setFormData(prev => ({
            ...prev,
            [name]: target.checked,
        }));
    } else {
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    }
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

    try {
      const payload = {
        bank: parseInt(formData.bank),
        account_name: formData.account_name.trim(),
        account_number: formData.account_number.trim(),
        is_default_clearing_account: formData.is_default_clearing_account,
      };

      await createBankAccount(payload);
      toast.success("Bank account added successfully!");
      setShowForm(false);
      await fetchAllData();
    } catch (error) {
      toast.error(`Failed to add bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error("Create error:", error);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValues.account_name.trim() || !editValues.account_number.trim()) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const payload = {
        account_name: editValues.account_name.trim(),
        account_number: editValues.account_number.trim(),
      };

      const updatedAccount = await updateBankAccount(id, payload);

      setAccounts(accounts.map(account =>
        account.id === id ? { ...account, ...updatedAccount } : account
      ));
      setEditingId(null);
      toast.success("Bank account updated successfully!");
    } catch (error) {
      console.error("Update error:", error);
      toast.error(`Failed to update bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBankAccount(id);
      setAccounts(accounts.filter(account => account.id !== id));
      toast.success("Bank account deleted successfully!");
    } catch (error) {
      toast.error(`Failed to delete bank account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Bank Accounts</h1>
          <p>Loading bank accounts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Bank Accounts
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Bank Accounts</h2>
            <Button size="sm" onClick={handleAddClick}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Bank Account</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="bank">Bank *</Label>
                    <select
                      id="bank"
                      name="bank"
                      value={formData.bank}
                      onChange={handleInputChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      required
                    >
                      <option value="">Select a bank</option>
                      {banks.map(bank => (
                        <option key={bank.id} value={bank.id}>{bank.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account_name">Account Name *</Label>
                    <Input
                      id="account_name"
                      name="account_name"
                      value={formData.account_name}
                      onChange={handleInputChange}
                      placeholder="e.g., Main Checking Account"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account_number">Account Number *</Label>
                    <Input
                      id="account_number"
                      name="account_number"
                      value={formData.account_number}
                      onChange={handleInputChange}
                      placeholder="e.g., 1234567890"
                      required
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="is_default_clearing_account"
                      name="is_default_clearing_account"
                      checked={formData.is_default_clearing_account}
                      onChange={handleInputChange}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <Label htmlFor="is_default_clearing_account">Set as Default Clearing Account</Label>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 py-2">
                  <Button type="button" variant="outline" onClick={handleCancelAdd}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Account</Button>
                </CardFooter>
              </form>
            </Card>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bank</TableHead>
                  <TableHead>Account Name</TableHead>
                  <TableHead>Account Number</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Default</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Banknote className="h-4 w-4" />
                        {account.bank_details.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {editingId === account.id ? (
                        <Input
                          name="account_name"
                          value={editValues.account_name}
                          onChange={handleEditChange}
                          className="w-full"
                          required
                        />
                      ) : (
                        account.account_name
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === account.id ? (
                        <Input
                          name="account_number"
                          value={editValues.account_number}
                          onChange={handleEditChange}
                          className="w-full"
                          required
                        />
                      ) : (
                        account.account_number
                      )}
                    </TableCell>
                    <TableCell>
                      {account.balance}
                    </TableCell>
                    <TableCell>
                      {account.is_default_clearing_account ? "Yes" : "No"}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === account.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleUpdate(account.id)}>
                            <CheckLine className="h-4 w-4 stroke-green-500" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={cancelEditing}>
                            <X className="h-4 w-4 stroke-red-500" />
                          </Button>
                        </div>
                      ) : (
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
                                  <AlertDialogTitle>Delete {account.account_name}?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the bank account.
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