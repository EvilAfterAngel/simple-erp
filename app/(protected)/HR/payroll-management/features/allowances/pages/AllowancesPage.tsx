// payroll-management/features/allowances/pages/AllowancesPage.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, RefreshCw, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { FilterBar } from "@/app/(protected)/HR/payroll-management/core/components/FilterBar";
import { Pagination } from "@/app/(protected)/HR/payroll-management/core/components/Pagination";
import { DeleteConfirmDialog } from "@/app/(protected)/HR/payroll-management/core/components/DeleteConfirmDialog";
import { useAllowances } from "../hooks/useAllowances";
import { AllowanceForm } from "../components/AllowanceForm";
import { AllowanceTable } from "../components/AllowanceTable";
import { Allowance } from "../types";

export default function AllowancesPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [showForm, setShowForm] = useState(false);
    const [editingAllowance, setEditingAllowance] = useState<Allowance | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [allowanceToDelete, setAllowanceToDelete] = useState<Allowance | null>(null);

    const {
        allowances,
        totalCount,
        currentPage,
        pageSize,
        loading,
        error,
        searchQuery,
        isSubmitting,
        setCurrentPage,
        setPageSize,
        setSearchQuery,
        createAllowance,
        updateAllowance,
        deleteAllowance,
        refresh
    } = useAllowances();

    const canCreate = can("add") || can("create");
    const canEdit = can("change") || can("edit");
    const canDelete = can("delete");

    const handleCreate = async (data: any) => {
        await createAllowance(data);
        setShowForm(false);
    };

    const handleUpdate = async (data: any) => {
        if (editingAllowance) {
            await updateAllowance(editingAllowance.id, data);
            setEditingAllowance(null);
            setShowForm(false);
        }
    };

    const handleEdit = (allowance: Allowance) => {
        if (!canEdit) {
            toast.error("You don't have permission to edit allowances");
            return;
        }
        setEditingAllowance(allowance);
        setShowForm(true);
    };

    const handleDeleteClick = (allowance: Allowance) => {
        if (!canDelete) {
            toast.error("You don't have permission to delete allowances");
            return;
        }
        setAllowanceToDelete(allowance);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (allowanceToDelete) {
            await deleteAllowance(allowanceToDelete.id);
            setDeleteDialogOpen(false);
            setAllowanceToDelete(null);
        }
    };

    const filterOptions = [
        {
            key: "is_active", label: "Status", type: "select" as const, options: [
                { value: "true", label: "Active" },
                { value: "false", label: "Inactive" }
            ]
        }
    ];

    const totalPages = Math.ceil(totalCount / pageSize);

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                <Wallet className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Allowances
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground">
                                Manage employee allowances and benefits
                            </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                            <a href="/payroll-management">Back to Dashboard</a>
                        </Button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={refresh}
                            className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                        >
                            <RefreshCw className="h-3.5 w-3.5 md:mr-2" />
                            <span className="hidden md:inline">Refresh</span>
                        </Button>

                        {canCreate && !showForm && (
                            <Button
                                size="sm"
                                onClick={() => setShowForm(true)}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm shadow-md ml-auto"
                            >
                                <Plus className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">New Allowance</span>
                                <span className="md:hidden">New</span>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6 space-y-3 md:space-y-4">
                {/* Filter Bar */}
                <FilterBar
                    filters={{ is_active: "" }}
                    filterOptions={filterOptions}
                    onFilterChange={() => { }}
                    onClearFilters={() => setSearchQuery("")}
                    onSearch={setSearchQuery}
                    searchValue={searchQuery}
                    searchPlaceholder="Search allowances..."
                    showSearch={true}
                />

                {/* Create/Edit Form */}
                {showForm && canCreate && (
                    <AllowanceForm
                        initialData={editingAllowance || undefined}
                        isSubmitting={isSubmitting}
                        onSubmit={editingAllowance ? handleUpdate : handleCreate}
                        onCancel={() => {
                            setShowForm(false);
                            setEditingAllowance(null);
                        }}
                    />
                )}

                {/* Allowances Table */}
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-semibold">
                                Allowances List
                                {totalCount > 0 && (
                                    <span className="ml-2 text-xs text-muted-foreground">
                                        ({totalCount})
                                    </span>
                                )}
                            </CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-3 md:p-4">
                        <AllowanceTable
                            allowances={allowances}
                            loading={loading}
                            startIndex={(currentPage - 1) * pageSize}
                            onView={(allowance) => router.push(`/payroll-management/allowances/${allowance.id}`)}
                            onEdit={handleEdit}
                            onDelete={handleDeleteClick}
                        />
                    </CardContent>
                </Card>

                {/* Pagination */}
                {totalPages > 1 && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={totalCount}
                        itemsPerPage={pageSize}
                        onPageChange={setCurrentPage}
                    />
                )}
            </div>

            {/* Delete Confirmation Dialog */}
            <DeleteConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                title="Delete Allowance"
                description="Are you sure you want to delete"
                entityName={allowanceToDelete?.name || ""}
                isDeleting={isSubmitting}
                requireReason={false}
                onConfirm={handleDeleteConfirm}
            />
        </div>
    );
}