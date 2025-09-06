"use client";

import { getWarehouses,createWarehouse,updateWarehouse,} from "./actions/Warehouseactions";
import { useState, useEffect, useCallback } from "react";
import { Card,CardHeader,CardTitle,CardContent,CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Home, Plus, MoreHorizontal, Edit, Trash2, Check, X } from "lucide-react";
import { Warehouse as WarehouseType } from "./types/WarehouseTypes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useRouter } from "next/navigation";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@radix-ui/react-alert-dialog";
import { AlertDialogFooter, AlertDialogHeader } from "@/components/ui/alert-dialog";

type FormData = {
  name: string;
  address: string;
  telephone: string;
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

export default function Warehouses({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const page = Number(searchParams.page) || 1;
  const search = searchParams.search || "";

  const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] =
    useState<WarehouseType | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    address: "",
    telephone: "",
    is_active: true,
  });

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState({
    name: "",
    address: "",
    telephone: "",
    is_active: true,
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [warehouseData, setWarehouseData] = useState<{
    count: number;
    next: string | null;
    previous: string | null;
    results: WarehouseType[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      if (search) {
        params.set("search", search);
      }

      const data = await getWarehouses(params);
      setWarehouseData(data);
      setWarehouses(data.results);
    } catch (error: any) {
      console.error("Error fetching warehouses:", error);
      toast.error("Error fetching warehouses", {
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
    if (selectedWarehouse) {
      setFormData({
        name: selectedWarehouse.warehouse_name,
        address: selectedWarehouse.warehouse_address,
        telephone: selectedWarehouse.warehouse_telephone_number,
        is_active: selectedWarehouse.is_active,
      });
    } else {
      setFormData({
        name: "",
        address: "",
        telephone: "",
        is_active: true,
      });
    }
  }, [selectedWarehouse]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (id: number) => {
    if (!editData.name.trim()) {
      toast.error("Please enter a warehouse name");
      return;
    }

    const originalWarehouse = warehouses.find((c) => c.id === id);
    if (
      originalWarehouse &&
      originalWarehouse.warehouse_name === editData.name &&
      originalWarehouse.warehouse_address === editData.address &&
      originalWarehouse.warehouse_telephone_number === editData.telephone &&
      originalWarehouse.is_active === editData.is_active
    ) {
      setEditingId(null);
      return;
    }

    try {
      const updatedWarehouse = await updateWarehouse(id, {
        warehouse_name: editData.name,
        warehouse_address: editData.address,
        warehouse_telephone_number: editData.telephone,
        is_active: editData.is_active,
      });

      setWarehouses(
        warehouses.map((warehouse) =>
          warehouse.id === id ? updatedWarehouse : warehouse
        )
      );
      setEditingId(null);
      toast.success("Warehouse updated successfully!");
      fetchData();
    } catch (error: any) {
      console.error("Update error details:", error);
      toast.error(
        `Failed to update warehouse: ${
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

  const handleCancelAdd = () => {
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createWarehouse({
        warehouse_name: formData.name,
        warehouse_address: formData.address,
        warehouse_telephone_number: formData.telephone,
        is_active: formData.is_active,
      });

      await fetchData();

      setFormData({
        name: "",
        address: "",
        telephone: "",
        is_active: true,
      });

      setShowForm(false);

      toast.success("Warehouse added successfully!");
    } catch (error: any) {
      console.error("Error adding warehouse:", error);
      toast.error("Error adding warehouse", {
        description: error.message || "Something went wrong.",
      });
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, is_active: e.target.checked }));
    setEditData((prev) => ({ ...prev, is_active: e.target.checked }));
  };

  const handleDelete = async (id: number) => {
    try {
      //   await deleteWarehouse(id); // Uncomment if you have a deleteWarehouse action
      setWarehouses(warehouses.filter((warehouse) => warehouse.id !== id));
      toast.success("Warehouse deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete warehouse");
      console.error(error);
    }
  };
  const startEditing = (warehouse: WarehouseType) => {
    setEditingId(warehouse.id);
    setEditData({
      name: warehouse.warehouse_name,
      address: warehouse.warehouse_address,
      telephone: warehouse.warehouse_telephone_number,
      is_active: warehouse.is_active,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };
  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-foreground">
            Warehouse Management
          </h1>
          <p>Loading warehouses...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-foreground">
          Warehouse Management
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-foreground">
              Warehouses
            </h2>
            <Button size="sm" onClick={() => setShowForm(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card className="bg-card text-card-foreground">
              <CardHeader>
                <CardTitle>Add New Warehouse</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="telephone">Telephone</Label>
                    <Input
                      id="telephone"
                      name="telephone"
                      value={formData.telephone}
                      onChange={handleInputChange}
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
                {warehouses.map((warehouse) => (
                  <TableRow key={warehouse.id}>
                    <TableCell className="font-medium">
                      {editingId === warehouse.id ? (
                        <div className="space-y-2">
                          <Label
                            htmlFor={`name-${warehouse.id}`}
                            className="text-xs"
                          >
                            Name *
                          </Label>
                          <Input
                            id={`name-${warehouse.id}`}
                            value={editData.name}
                            onChange={handleEditInputChange}
                            name="name"
                            className="w-full"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Home className="h-4 w-4" />
                          <span>{warehouse.warehouse_name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === warehouse.id ? (
                        <Input
                          value={editData.address}
                          onChange={handleEditInputChange}
                          name="address"
                        />
                      ) : (
                        warehouse.warehouse_address
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === warehouse.id ? (
                        <Input
                          value={editData.telephone}
                          onChange={handleEditInputChange}
                          name="telephone"
                        />
                      ) : (
                        warehouse.warehouse_telephone_number
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === warehouse.id ? (
                        <Checkbox
                          id={`is_active-${warehouse.id}`}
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
                          variant={warehouse.is_active ? "default" : "secondary"}
                        >
                          {warehouse.is_active ? "Active" : "Inactive"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {formatDate(warehouse.warehouse_created_at)}
                    </TableCell>
                    <TableCell>
                      {formatDate(warehouse.warehouse_updated_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingId === warehouse.id ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUpdate(warehouse.id)}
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
                                onClick={() => startEditing(warehouse)}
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
                                      Delete {warehouse.warehouse_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will
                                      permanently delete the warehouse.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(warehouse.id)}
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