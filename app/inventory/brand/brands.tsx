"use client";

import { getBrands, createBrand, updateBrand, deleteBrand } from "./actions/Brandsactions";
import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Package2,
  Trash2,
  Edit,
  MoreHorizontal,
  Check,
  X,
} from "lucide-react";
import { Brand } from "./types/BrandTypes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useRouter } from "next/navigation";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Supplier } from "../supplier/types/SupplierTypes";
import { getSuppliers } from "../supplier/actions/Supplieractions";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type FormData = {
  brand_name: string;
  supplier: number;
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

export default function Brands({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const page = Number(searchParams.page) || 1;
  const search = searchParams.search || "";

  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    brand_name: "",
    supplier: 0,
  });
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState({
    brand_name: "",
    supplier: 0,
  });

  const [brandData, setBrandData] = useState<{
    count: number;
    next: string | null;
    previous: string | null;
    results: Brand[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      if (search) {
        params.set("search", search);
      }

      const data = await getBrands(params);
      setBrandData(data);
      setBrands(data.results);
    } catch (error: any) {
      console.error("Error fetching brands:", error);
      toast.error("Error fetching brands", {
        description: error.message || "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  const fetchSuppliers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      const data = await getSuppliers(params);
      setSuppliers(data.results);
    } catch (error: any) {
      console.error("Error fetching suppliers:", error);
      toast.error("Error fetching suppliers", {
        description: error.message || "Something went wrong.",
      });
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchSuppliers();
  }, [fetchData, fetchSuppliers]);

  useEffect(() => {
    if (selectedBrand) {
      setFormData({
        brand_name: selectedBrand.brand_name,
        supplier: selectedBrand.supplier,
      });
    } else {
      setFormData({ brand_name: "", supplier: 0 });
    }
  }, [selectedBrand]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSupplierChange = (value: string) => {
    setFormData((prev) => ({ ...prev, supplier: parseInt(value) }));
    setEditData((prev) => ({ ...prev, supplier: parseInt(value) }));
  };

  const handleUpdate = async (id: number) => {
    if (!editData.brand_name.trim()) {
      toast.error("Please enter a brand name");
      return;
    }

    const originalBrand = brands.find((c) => c.id === id);
    if (
      originalBrand &&
      originalBrand.brand_name === editData.brand_name
    ) {
      setEditingId(null);
      return;
    }

    try {
      const updatedBrand = await updateBrand(id, editData);

      setBrands(
        brands.map((brand) => (brand.id === id ? updatedBrand : brand))
      );
      setEditingId(null);
      toast.success("Brand updated successfully!");
      fetchData();
    } catch (error: any) {
      console.error("Update error details:", error);
      toast.error(
        `Failed to update brand: ${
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

  const startEditing = (brand: Brand) => {
    setEditingId(brand.id);
    setEditData({
      brand_name: brand.brand_name,
      supplier: brand.supplier,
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
      await createBrand(formData);
      await fetchData();
      setFormData({ brand_name: "", supplier: 0 });
      setShowForm(false);
      toast.success("Brand added successfully!");
    } catch (error: any) {
      console.error("Error adding brand:", error);
      toast.error("Error adding brand", {
        description: error.message || "Something went wrong.",
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteBrand(id);
      setBrands(brands.filter((brand) => brand.id !== id));
      toast.success("Brand deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete brand");
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-foreground">
            Brand Management
          </h1>
          <p>Loading brands...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-foreground">
          Brand Management
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-foreground">Brands</h2>
            <Button size="sm" onClick={() => setShowForm(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Add New Brand</CardTitle>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="brand_name">Name</Label>
                    <Input
                      id="brand_name"
                      name="brand_name"
                      value={formData.brand_name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier">Supplier</Label>
                    <Select onValueChange={handleSupplierChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        {suppliers.map((supplier) => (
                          <SelectItem
                            key={supplier.id}
                            value={supplier.id.toString()}
                          >
                            {supplier.supplier_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 py-2">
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
                  <TableHead>Brand Name</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {brands.map((brand) => (
                  <TableRow key={brand.id}>
                    <TableCell className="font-medium">
                      {editingId === brand.id ? (
                        <div className="space-y-2">
                          <Label
                            htmlFor={`name-${brand.id}`}
                            className="text-xs"
                          >
                            Brand Name *
                          </Label>
                          <Input
                            id={`name-${brand.id}`}
                            value={editData.brand_name}
                            onChange={handleEditInputChange}
                            name="brand_name"
                            className="w-full"
                          />
                          <Label htmlFor="supplier" className="text-xs">
                            Supplier
                          </Label>
                          <Select onValueChange={handleSupplierChange}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a supplier" />
                            </SelectTrigger>
                            <SelectContent>
                              {suppliers.map((supplier) => (
                                <SelectItem
                                  key={supplier.id}
                                  value={supplier.id.toString()}
                                >
                                  {supplier.supplier_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Package2 className="h-4 w-4" />
                          <span>{brand.brand_name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{brand.supplier_name}</TableCell>
                    <TableCell>{formatDate(brand.brand_created_at)}</TableCell>
                    <TableCell>{formatDate(brand.brand_updated_at)}</TableCell>
                    <TableCell className="text-right">
                      {editingId === brand.id ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUpdate(brand.id)}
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
                                onClick={() => startEditing(brand)}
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
                                      Delete {brand.brand_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This action cannot be undone. This will
                                      permanently delete the brand.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(brand.id)}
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