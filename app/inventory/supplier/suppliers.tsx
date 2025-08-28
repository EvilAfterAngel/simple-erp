"use client";

import { getSuppliers,createSupplier,updateSupplier,deleteSupplier,} from "../supplier/actions/Supplieractions";
import { useState, useEffect, useCallback } from "react";
import { Card,CardContent,CardHeader,CardTitle,CardFooter,} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus,Handshake,Trash2,Edit,MoreHorizontal,Check,X,} from "lucide-react";
import { Supplier } from "../supplier/types/SupplierTypes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useRouter } from "next/navigation";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/components/ui/alert-dialog";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger,} from "@/components/ui/dropdown-menu";

type FormData = {
  supplier_name: string;
  supplier_address: string;
  supplier_telephone_number: string;
  is_active: boolean;
};

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export default function Suppliers({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  // 1. Prepare the parameters for the API call
  const page = Number(searchParams.page) || 1;
  const search = searchParams.search || "";

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(
    null
  );
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    supplier_name: "",
    supplier_address: "",
    supplier_telephone_number: "",
    is_active: true,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState({
    supplier_name: "",
    supplier_address: "",
    supplier_telephone_number: "",
    is_active: true,
  });
  const [isEditMode, setIsEditMode] = useState(false);
  const [supplierData, setSupplierData] = useState<{
    count: number;
    next: string | null;
    previous: string | null;
    results: Supplier[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      if (search) {
        params.set("search", search);
      }

      const data = await getSuppliers(params);
      setSupplierData(data);
      setSuppliers(data.results);
    } catch (error: any) {
      console.error("Error fetching suppliers:", error);
      toast.error("Error fetching suppliers", {
        description: error.message || "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (selectedSupplier) {
      setFormData({
        supplier_name: selectedSupplier.supplier_name,
        supplier_address: selectedSupplier.supplier_address,
        supplier_telephone_number: selectedSupplier.supplier_telephone_number,
        is_active: selectedSupplier.is_active,
      });
    } else {
      setFormData({
        supplier_name: "",
        supplier_address: "",
        supplier_telephone_number: "",
        is_active: true,
      });
    }
  }, [selectedSupplier]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, is_active: e.target.checked }));
    setEditData((prev) => ({ ...prev, is_active: e.target.checked }));
  };

  const handleUpdate = async (id: number) => {
    if (!editData.supplier_name.trim()) {
      toast.error("Please enter a supplier name");
      return;
    }

    const originalSupplier = suppliers.find((c) => c.id === id);
    if (
      originalSupplier &&
      originalSupplier.supplier_name === editData.supplier_name &&
      originalSupplier.supplier_address === editData.supplier_address &&
      originalSupplier.supplier_telephone_number ===
        editData.supplier_telephone_number &&
      originalSupplier.is_active === editData.is_active
    ) {
      setEditingId(null);
      return;
    }

    try {
      const updatedSupplier = await updateSupplier(id, editData);

      setSuppliers(
        suppliers.map((supplier) =>
          supplier.id === id ? updatedSupplier : supplier
        )
      );
      setEditingId(null);
      toast.success("Supplier updated successfully!");
      fetchData();
    } catch (error: any) {
      console.error("Update error details:", error);
      toast.error(
        `Failed to update supplier: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const startEditing = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setEditData({
      supplier_name: supplier.supplier_name,
      supplier_address: supplier.supplier_address,
      supplier_telephone_number: supplier.supplier_telephone_number,
      is_active: supplier.is_active,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createSupplier(formData);
      await fetchData();
      setFormData({
        supplier_name: "",
        supplier_address: "",
        supplier_telephone_number: "",
        is_active: true,
      });
      setShowForm(false);
      toast.success("Supplier added successfully!");
    } catch (error: any) {
      console.error("Error adding supplier:", error);
      toast.error("Error adding supplier", {
        description: error.message || "Something went wrong.",
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteSupplier(id);
      setSuppliers(suppliers.filter((supplier) => supplier.id !== id));
      toast.success("Supplier deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete supplier");
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 text-foreground">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Supplier Management</h1>
          <p>Loading suppliers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 text-foreground">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Supplier Management</h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Suppliers</h2>
            <Button size="sm" onClick={() => setShowForm(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card className="bg-card text-card-foreground">
              <CardHeader>
                <CardTitle>Add New Supplier</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="supplier_name">Name</Label>
                    <Input
                      id="supplier_name"
                      name="supplier_name"
                      value={formData.supplier_name}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-input text-foreground focus:ring-ring focus:ring-offset-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier_address">Address</Label>
                    <Input
                      id="supplier_address"
                      name="supplier_address"
                      value={formData.supplier_address}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-input text-foreground focus:ring-ring focus:ring-offset-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier_telephone_number">
                      Telephone
                    </Label>
                    <Input
                      id="supplier_telephone_number"
                      name="supplier_telephone_number"
                      value={formData.supplier_telephone_number}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-input text-foreground focus:ring-ring focus:ring-offset-background"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Label htmlFor="is_active">Active</Label>
                    <Checkbox
                      id="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({
                          ...prev,
                          is_active: !!checked,
                        }))
                      }
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowForm(false)}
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
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Telephone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell className="font-medium">
                      {editingId === supplier.id ? (
                        <div className="space-y-2">
                          <Label
                            htmlFor={`name-${supplier.id}`}
                            className="text-xs"
                          >
                            Name *
                          </Label>
                          <Input
                            id={`name-${supplier.id}`}
                            value={editData.supplier_name}
                            onChange={handleEditInputChange}
                            name="supplier_name"
                            className="w-full"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Handshake className="h-4 w-4" />
                          <span>{supplier.supplier_name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Input
                          value={editData.supplier_address}
                          onChange={handleEditInputChange}
                          name="supplier_address"
                        />
                      ) : (
                        supplier.supplier_address
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Input
                          value={editData.supplier_telephone_number}
                          onChange={handleEditInputChange}
                          name="supplier_telephone_number"
                        />
                      ) : (
                        supplier.supplier_telephone_number
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === supplier.id ? (
                        <Checkbox
                          id={`is_active-${supplier.id}`}
                          checked={editData.is_active}
                          onCheckedChange={(checked) =>
                            setEditData((prev) => ({
                              ...prev,
                              is_active: !!checked,
                            }))
                          }
                        />
                      ) : (
                        <Badge
                          variant={supplier.is_active ? "default" : "secondary"}
                        >
                          {supplier.is_active ? "Active" : "Inactive"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(supplier.supplier_created_at)}</TableCell>
                    <TableCell>{formatDate(supplier.supplier_updated_at)}</TableCell>
                    <TableCell className="text-right">
                      {editingId === supplier.id ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUpdate(supplier.id)}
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
                              <DropdownMenuItem
                                onClick={() => startEditing(supplier)}
                              >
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
                                      Delete {supplier.supplier_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will
                                      permanently delete the supplier.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(supplier.id)}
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