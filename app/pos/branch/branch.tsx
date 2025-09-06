"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Package2, Trash2, Edit, MapPin, Phone, Clock } from "lucide-react";
import { Branch } from './types/branchtypes';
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
import { Warehouse } from "@/app/inventory/warehouse/types/WarehouseTypes";
import { getWarehouses } from "@/app/inventory/warehouse/actions/Warehouseactions";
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
import { createBranch, deleteBranch, getBranches, updateBranch } from "./actions/Branchactions";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

type FormData = {
    name: string;
    address: string;
    phone_number: string;
    warehouse: number;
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

export default function Branches({
    searchParams,
}: {
    searchParams: { [key: string]: string | undefined };
}) {
    const page = Number(searchParams.page) || 1;
    const search = searchParams.search || "";

    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState<FormData>({
        name: "",
        address: "",
        phone_number: "",
        warehouse: 0,
        is_active: true,
    });
    const [isEditMode, setIsEditMode] = useState(false);
    const [branchData, setBranchData] = useState<{
        count: number;
        next: string | null;
        previous: string | null;
        results: Branch[];
    } | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [open, setOpen] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("page", String(page));
            if (search) {
                params.set("search", search);
            }

            const data = await getBranches(params);
            setBranchData(data);
            setBranches(data.results);
        } catch (error: any) {
            console.error("Error fetching branches:", error);
            toast.error("Error fetching branches", {
                description: error.message || "Something went wrong.",
            });
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    const fetchWarehouses = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            const data = await getWarehouses(params);
            setWarehouses(data.results);
        } catch (error: any) {
            console.error("Error fetching warehouses:", error);
            toast.error("Error fetching warehouses", {
                description: error.message || "Something went wrong.",
            });
        }
    }, []);

    useEffect(() => {
        fetchData();
        fetchWarehouses();
    }, [fetchData, fetchWarehouses]);

    useEffect(() => {
        if (selectedBranch) {
            setFormData({
                name: selectedBranch.name,
                address: selectedBranch.address,
                phone_number: selectedBranch.phone_number,
                warehouse: selectedBranch.warehouse,
                is_active: selectedBranch.is_active,
            });
        } else {
            setFormData({
                name: "",
                address: "",
                phone_number: "",
                warehouse: 0,
                is_active: true,
            });
        }
    }, [selectedBranch]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedBranch) return;

        try {
            const updatedBranch = await updateBranch(
                selectedBranch.id,
                {
                    name: formData.name,
                    address: formData.address,
                    phone_number: formData.phone_number,
                    warehouse: formData.warehouse,
                    is_active: formData.is_active,
                }
            );

            setBranches((prev) =>
                prev.map((branch) =>
                    branch.id === selectedBranch.id ? updatedBranch : branch
                )
            );

            setSelectedBranch(updatedBranch);
            setIsEditMode(false);
            toast.success("Branch updated successfully!");
            fetchData();
        } catch (error: any) {
            console.error("Error updating branch:", error);
            toast.error("Error updating branch", {
                description: error.message || "Something went wrong.",
            });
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

    const handleCancelEdit = () => {
        setIsEditMode(false);
        if (selectedBranch) {
            setFormData({
                name: selectedBranch.name,
                address: selectedBranch.address,
                phone_number: selectedBranch.phone_number,
                warehouse: selectedBranch.warehouse,
                is_active: selectedBranch.is_active,
            });
        }
    };

    const handleEditClick = () => {
        setIsEditMode(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            await createBranch({
                name: formData.name,
                address: formData.address,
                phone_number: formData.phone_number,
                warehouse: formData.warehouse,
                is_active: formData.is_active,
            });

            await fetchData();

            setFormData({
                name: "",
                address: "",
                phone_number: "",
                warehouse: 0,
                is_active: true,
            });

            setShowForm(false);

            toast.success("Branch added successfully!");
        } catch (error: any) {
            console.error("Error adding branch:", error);
            toast.error("Error adding branch", {
                description: error.message || "Something went wrong.",
            });
        }
    };

    const handleBranchClick = (branch: Branch) => {
        if (selectedBranch && selectedBranch.id === branch.id) {
            setSelectedBranch(null);
        } else {
            setSelectedBranch(branch);
        }
    };

    const handleWarehouseChange = (value: string) => {
        setFormData((prev) => ({ ...prev, warehouse: parseInt(value) }));
    };

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, is_active: e.target.checked }));
    };

    return (
        <div className="min-h-screen bg-background p-4 md:p-8 text-foreground">
            <Toaster />
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8">
                    Branch Management
                </h1>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Branch List */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-semibold">Branches</h2>
                            <Button size="sm" onClick={() => setShowForm(true)}>
                                <Plus className="mr-2 h-4 w-4" /> Add New
                            </Button>
                        </div>

                        {showForm && (
                            <Card className="bg-card text-card-foreground">
                                <CardHeader>
                                    <CardTitle>Add New Branch</CardTitle>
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
                                            <Label htmlFor="phone_number">Phone Number</Label>
                                            <Input
                                                id="phone_number"
                                                name="phone_number"
                                                value={formData.phone_number}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="warehouse">Warehouse</Label>
                                            <Select onValueChange={handleWarehouseChange}>
                                                <SelectTrigger className="w-full bg-background border-input text-foreground focus:ring-ring focus:ring-offset-background">
                                                    <SelectValue
                                                        placeholder="Select a warehouse"
                                                        defaultValue={formData.warehouse.toString()}
                                                    />
                                                </SelectTrigger>
                                                <SelectContent className="bg-popover text-popover-foreground">
                                                    {warehouses.map((warehouse) => (
                                                        <SelectItem
                                                            key={warehouse.id}
                                                            value={warehouse.id.toString()}
                                                        >
                                                            {warehouse.warehouse_name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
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
                        {loading ? (
                            <LoadingSkeleton />
                        ) : (
                            <div className="space-y-2">
                                {branches?.map((branch) => (
                                    <Card
                                        key={branch.id}
                                        className={cn(
                                            "cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors duration-150",
                                            selectedBranch?.id === branch.id
                                                ? "border-2 border-primary"
                                                : "",
                                            "bg-card text-card-foreground"
                                        )}
                                        onClick={() => handleBranchClick(branch)}
                                    >
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Package2 className="h-5 w-5 text-muted-foreground" />
                                                    {branch.name}
                                                </div>
                                                <Badge
                                                    variant={
                                                        branch.is_active ? "default" : "secondary"
                                                    }
                                                >
                                                    {branch.is_active ? "Active" : "Inactive"}
                                                </Badge>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-2 text-sm">
                                            <div className="flex items-center gap-2">
                                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-muted-foreground">
                                                    {branch.address}
                                                </span>
                                            </div>
                                            {branch.phone_number && (
                                                <div className="flex items-center gap-2">
                                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                                    <span className="text-muted-foreground">
                                                        {branch.phone_number}
                                                    </span>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Branch Details */}
                    <div className="lg:col-span-2">
                        {selectedBranch ? (
                            <Card className="bg-card text-card-foreground">
                                <CardHeader className="flex items-center justify-between">
                                    <CardTitle className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Package2 className="h-5 w-5 text-muted-foreground" />
                                            {selectedBranch.name}
                                        </div>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {isEditMode ? (
                                        <form onSubmit={handleUpdate}>
                                            <div className="space-y-4">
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
                                                    <Label htmlFor="phone_number">Phone Number</Label>
                                                    <Input
                                                        id="phone_number"
                                                        name="phone_number"
                                                        value={formData.phone_number}
                                                        onChange={handleInputChange}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="warehouse">Warehouse</Label>
                                                    <Select onValueChange={handleWarehouseChange} defaultValue={formData.warehouse.toString()}>
                                                        <SelectTrigger className="w-full bg-background border-input text-foreground focus:ring-ring focus:ring-offset-background">
                                                            <SelectValue
                                                                placeholder="Select a warehouse"
                                                            />
                                                        </SelectTrigger>
                                                        <SelectContent className="bg-popover text-popover-foreground">
                                                            {warehouses.map((warehouse) => (
                                                                <SelectItem
                                                                    key={warehouse.id}
                                                                    value={warehouse.id.toString()}
                                                                >
                                                                    {warehouse.warehouse_name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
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
                                            </div>
                                            <CardFooter className="flex justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    type="button"
                                                    onClick={handleCancelEdit}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button type="submit">Update</Button>
                                            </CardFooter>
                                        </form>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="flex items-center space-x-2">
                                                <Label htmlFor="is_active">Active Status</Label>
                                                <Badge
                                                    variant={
                                                        selectedBranch?.is_active
                                                            ? "default"
                                                            : "secondary"
                                                    }
                                                >
                                                    {selectedBranch?.is_active ? "Active" : "Inactive"}
                                                </Badge>
                                            </div>
                                            <div className="space-y-4">
                                                <div className="space-y-2">
                                                    <h3 className="font-medium">
                                                        Address
                                                    </h3>
                                                    <div className="flex items-center gap-2">
                                                        <MapPin className="h-5 w-5 text-muted-foreground" />
                                                        <p className="text-muted-foreground">
                                                            {selectedBranch.address}
                                                        </p>
                                                    </div>
                                                </div>
                                                {selectedBranch.phone_number && (
                                                    <div className="space-y-2">
                                                        <h3 className="font-medium">
                                                            Contact
                                                        </h3>
                                                        <div className="flex items-center gap-2">
                                                            <Phone className="h-5 w-5 text-muted-foreground" />
                                                            <p className="text-muted-foreground">
                                                                {selectedBranch.phone_number}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                                <div className="space-y-2">
                                                    <h3 className="font-medium">
                                                        Warehouse
                                                    </h3>
                                                    <div className="flex items-center gap-2">
                                                        <Package2 className="h-5 w-5 text-muted-foreground" />
                                                        <p className="text-muted-foreground">
                                                            {selectedBranch.warehouse_name}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                                                    <div className="space-y-0.5">
                                                        <h1 className="font-bold text-xs text-muted-foreground">
                                                            Created
                                                        </h1>
                                                        <div className="flex items-center gap-1">
                                                            <Clock className="h-4 w-4 text-muted-foreground" />
                                                            <p className="text-muted-foreground text-xs">
                                                                {formatDate(
                                                                    selectedBranch.branch_created_at
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <h3 className="font-bold text-xs text-muted-foreground">
                                                            Last Updated
                                                        </h3>
                                                        <div className="flex items-center gap-1">
                                                            <Clock className="h-4 w-4 text-muted-foreground" />
                                                            <p className="text-muted-foreground text-xs">
                                                                {formatDate(
                                                                    selectedBranch.branch_updated_at
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <div></div>
                                                <Button onClick={handleEditClick}>
                                                    Edit Branch
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <Package2 className="mx-auto h-12 w-12 text-muted-foreground" />
                                    <h3 className="mt-2 text-lg font-medium">
                                        No branch selected
                                    </h3>
                                    <p className="mt-1 text-muted-foreground">
                                        Select a branch from the list to view details
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}