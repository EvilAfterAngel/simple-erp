"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, CheckLine, X } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getBanks, createBank, updateBank, deleteBank } from "../actions/bankaccountActions";
import { Bank, PaginatedResponse } from "../types/bankaccountTypes";

export default function Banks() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [formData, setFormData] = useState({
    name: ""
  });

useEffect(() => {
  const fetchBanks = async () => {
    try {
      const response = await getBanks();
      setBanks(response?.results || []); // Safe access to results and handle null/undefined
    } catch (error) {
      toast.error("Failed to fetch banks");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  fetchBanks();
}, []);

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({ name: "" });
  };

  const startEditing = (bank: Bank) => {
    setEditingId(bank.id);
    setEditValue(bank.name);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter a bank name");
      return;
    }

    try {
      const newBank = await createBank({ name: formData.name.trim() });
      setBanks([...banks, newBank]);
      setShowForm(false);
      setFormData({ name: "" });
      toast.success("Bank added successfully!");
    } catch (error) {
      toast.error("Failed to add bank");
      console.error(error);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editValue.trim()) {
      toast.error("Please enter a bank name");
      return;
    }

    const originalBank = banks.find(bank => bank.id === id);
    
    if (originalBank && originalBank.name === editValue.trim()) {
      setEditingId(null);
      return;
    }

    try {
      const updatedBank = await updateBank(id, { name: editValue.trim() });
      
      if (!updatedBank || !updatedBank.id) {
        throw new Error("Invalid response from server");
      }

      setBanks(banks.map(bank => 
        bank.id === id ? updatedBank : bank
      ));
      setEditingId(null);
      toast.success("Bank updated successfully!");
    } catch (error) {
      console.error("Update error details:", error);
      toast.error(`Failed to update bank: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBank(id);
      setBanks(banks.filter(bank => bank.id !== id));
      toast.success("Bank deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete bank");
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Bank Management</h1>
          <p>Loading banks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Bank Management
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Banks</h2>
            <Button size="sm" onClick={handleAddClick}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Bank</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Bank Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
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
                  <TableHead>Bank Name</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banks.map((bank) => (
                  <TableRow key={bank.id}>
                    <TableCell className="font-medium">
                      {editingId === bank.id ? (
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-full"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <Landmark className="h-4 w-4" />
                          {bank.name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === bank.id ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUpdate(bank.id)}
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
                              <DropdownMenuItem onClick={() => startEditing(bank)}>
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
                                      Delete {bank.name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will permanently delete the bank.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction 
                                      onClick={() => handleDelete(bank.id)}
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
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}