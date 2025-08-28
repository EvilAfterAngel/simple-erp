"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, MoreHorizontal, Edit, Trash2, Plus, Check, X, Phone, Home, Hash } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "./actions/customersaction";
import { Customer, PaginatedResponse } from "./types/customerTypes";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    title: "Mr",
    customer_name: "",
    phone_number1: "",
    phone_number2: "",
    address: "",
    post_code: "",
    city: "",
    house_or_flat_no: "",
    is_active: true
  });

  const [editData, setEditData] = useState({
    title: "Mr",
    customer_name: "",
    phone_number1: "",
    phone_number2: "",
    address: "",
    post_code: "",
    city: "",
    house_or_flat_no: "",
    is_active: true
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await getCustomers();
        setCustomers(response?.results || []);
      } catch (error) {
        toast.error("Failed to fetch customers");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomers();
  }, []);

  const handleAddClick = () => {
    setShowForm(true);
    setFormData({
      title: "Mr",
      customer_name: "",
      phone_number1: "",
      phone_number2: "",
      address: "",
      post_code: "",
      city: "",
      house_or_flat_no: "",
      is_active: true
    });
  };

  const startEditing = (customer: Customer) => {
    setEditingId(customer.id);
    setEditData({
      title: customer.title || "Mr",
      customer_name: customer.customer_name,
      phone_number1: customer.phone_number1,
      phone_number2: customer.phone_number2 || "",
      address: customer.address,
      post_code: customer.post_code || "",
      city: customer.city || "",
      house_or_flat_no: customer.house_or_flat_no || "",
      is_active: customer.is_active
    });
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

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSelectChange = (name: string, value: string) => {
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (checked: boolean) => {
    setFormData(prev => ({ ...prev, is_active: checked }));
  };

  const handleEditCheckboxChange = (checked: boolean) => {
    setEditData(prev => ({ ...prev, is_active: checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_name.trim() || !formData.phone_number1.trim() || !formData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const newCustomer = await createCustomer({
        ...formData,
        phone_number2: formData.phone_number2 || null,
        post_code: formData.post_code || null,
        city: formData.city || null,
        house_or_flat_no: formData.house_or_flat_no || null
      });
      setCustomers([...customers, newCustomer]);
      setShowForm(false);
      toast.success("Customer added successfully!");
    } catch (error) {
      toast.error("Failed to add customer");
      console.error(error);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editData.customer_name.trim() || !editData.phone_number1.trim() || !editData.address.trim()) {
      toast.error("Please fill all required fields");
      return;
    }

    const originalCustomer = customers.find(c => c.id === id);
    if (originalCustomer && 
        originalCustomer.title === editData.title &&
        originalCustomer.customer_name === editData.customer_name &&
        originalCustomer.phone_number1 === editData.phone_number1 &&
        originalCustomer.phone_number2 === (editData.phone_number2 || null) &&
        originalCustomer.address === editData.address &&
        originalCustomer.post_code === (editData.post_code || null) &&
        originalCustomer.city === (editData.city || null) &&
        originalCustomer.house_or_flat_no === (editData.house_or_flat_no || null) &&
        originalCustomer.is_active === editData.is_active) {
      setEditingId(null);
      return;
    }

    try {
      const updatedCustomer = await updateCustomer(id, {
        ...editData,
        phone_number2: editData.phone_number2 || null,
        post_code: editData.post_code || null,
        city: editData.city || null,
        house_or_flat_no: editData.house_or_flat_no || null
      });
      
      setCustomers(customers.map(customer => 
        customer.id === id ? updatedCustomer : customer
      ));
      setEditingId(null);
      toast.success("Customer updated successfully!");
    } catch (error) {
      console.error("Update error details:", error);
      toast.error(`Failed to update customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCustomer(id);
      setCustomers(customers.filter(customer => customer.id !== id));
      toast.success("Customer deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete customer");
      console.error(error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Customer Management</h1>
          <p>Loading customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Customer Management
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Customers</h2>
            <Button size="sm" onClick={handleAddClick}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Customer</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Select 
                        value={formData.title}
                        onValueChange={(value) => handleSelectChange("title", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select title" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Mr">Mr</SelectItem>
                          <SelectItem value="Miss">Miss</SelectItem>
                          <SelectItem value="Mrs">Mrs</SelectItem>
                          <SelectItem value="Sir">Sir</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customer_name">Full Name *</Label>
                      <Input
                        id="customer_name"
                        name="customer_name"
                        value={formData.customer_name}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone_number1">Primary Phone *</Label>
                      <Input
                        id="phone_number1"
                        name="phone_number1"
                        value={formData.phone_number1}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone_number2">Secondary Phone</Label>
                      <Input
                        id="phone_number2"
                        name="phone_number2"
                        value={formData.phone_number2}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address *</Label>
                      <Input
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="house_or_flat_no">House/Flat No</Label>
                      <Input
                        id="house_or_flat_no"
                        name="house_or_flat_no"
                        value={formData.house_or_flat_no}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="post_code">Post Code</Label>
                      <Input
                        id="post_code"
                        name="post_code"
                        value={formData.post_code}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox 
                      id="is_active" 
                      checked={formData.is_active}
                      onCheckedChange={(checked) => handleCheckboxChange(checked as boolean)}
                    />
                    <Label htmlFor="is_active">Active Customer</Label>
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
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium">
                      {editingId === customer.id ? (
                        <div className="space-y-2">
                          <Label htmlFor={`title-${customer.id}`} className="text-xs">Title</Label>
                          <Select 
                            value={editData.title}
                            onValueChange={(value) => handleEditSelectChange("title", value)}
                          >
                            <SelectTrigger className="w-[100px]" id={`title-${customer.id}`}>
                              <SelectValue placeholder="Title" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Mr">Mr</SelectItem>
                              <SelectItem value="Miss">Miss</SelectItem>
                              <SelectItem value="Mrs">Mrs</SelectItem>
                              <SelectItem value="Sir">Sir</SelectItem>
                            </SelectContent>
                          </Select>
                          <Label htmlFor={`name-${customer.id}`} className="text-xs">Full Name *</Label>
                            <Input
                              id={`name-${customer.id}`}
                              value={editData.customer_name}
                              onChange={(e) => handleEditInputChange(e)}
                              name="customer_name"
                              className="w-full"
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <a 
                              href={`/pos/customers/${customer.id}`}
                              className="hover:underline cursor-pointer"
                            >
                              {customer.title} {customer.customer_name}
                            </a>
                          </div>
                        )}
                      </TableCell>
                    <TableCell>
                      {editingId === customer.id ? (
                        <div className="space-y-2">
                          <Label htmlFor={`phone1-${customer.id}`} className="text-xs">Primary Phone *</Label>
                          <Input
                            id={`phone1-${customer.id}`}
                            value={editData.phone_number1}
                            onChange={(e) => handleEditInputChange(e)}
                            name="phone_number1"
                            className="w-full"
                          />
                          
                          <Label htmlFor={`phone2-${customer.id}`} className="text-xs">Secondary Phone</Label>
                          <Input
                            id={`phone2-${customer.id}`}
                            value={editData.phone_number2 || ""}
                            onChange={(e) => handleEditInputChange(e)}
                            name="phone_number2"
                            className="w-full"
                          />
                        </div>
                      ) : (
                          <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            {customer.phone_number1}
                          </div>
                          {customer.phone_number2 && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4" />
                              {customer.phone_number2}
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === customer.id ? (
                        <div className="space-y-2">
                          <Label htmlFor={`address-${customer.id}`} className="text-xs">Address *</Label>
                          <Input
                            id={`address-${customer.id}`}
                            value={editData.address}
                            onChange={(e) => handleEditInputChange(e)}
                            name="address"
                            className="w-full"
                          />
                          
                          <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1">
                              <Label htmlFor={`house-${customer.id}`} className="text-xs">House/Flat</Label>
                              <Input
                                id={`house-${customer.id}`}
                                value={editData.house_or_flat_no || ""}
                                onChange={(e) => handleEditInputChange(e)}
                                name="house_or_flat_no"
                                placeholder="Number"
                              />
                            </div>
                            
                            <div className="space-y-1">
                              <Label htmlFor={`city-${customer.id}`} className="text-xs">City</Label>
                              <Input
                                id={`city-${customer.id}`}
                                value={editData.city || ""}
                                onChange={(e) => handleEditInputChange(e)}
                                name="city"
                                placeholder="City"
                              />
                            </div>
                            
                            <div className="space-y-1">
                              <Label htmlFor={`postcode-${customer.id}`} className="text-xs">Post Code</Label>
                              <Input
                                id={`postcode-${customer.id}`}
                                value={editData.post_code || ""}
                                onChange={(e) => handleEditInputChange(e)}
                                name="post_code"
                                placeholder="Post Code"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Home className="h-4 w-4" />
                            {customer.address}
                          </div>
                          {(customer.house_or_flat_no || customer.city || customer.post_code) && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Hash className="h-4 w-4" />
                              {customer.house_or_flat_no} {customer.city} {customer.post_code}
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={customer.is_active ? "default" : "outline"}>
                        {customer.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === customer.id ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUpdate(customer.id)}
                          >
                            <Check className="h-4 w-4 stroke-green-500" />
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
                              <DropdownMenuItem onClick={() => startEditing(customer)}>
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
                                      Delete {customer.title} {customer.customer_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will permanently delete the customer.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction 
                                      onClick={() => handleDelete(customer.id)}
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