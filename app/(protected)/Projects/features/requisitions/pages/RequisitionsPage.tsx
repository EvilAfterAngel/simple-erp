// Projects/features/requisitions/pages/RequisitionsPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

// Icons
import {
    Calendar,
    CheckCircle,
    Clock,
    Edit,
    Eye,
    FileText,
    Filter,
    Loader2,
    MoreHorizontal,
    Plus,
    RefreshCw,
    Search,
    User,
    Wallet,
    X,
    AlertCircle,
    CheckCheck,
    Ban,
    ArrowLeft,
    List,
    Grid,
    XCircle,
} from "lucide-react";

// Components
import { RequisitionCard } from "../components/RequisitionCard";
import { RequisitionForm } from "../components/RequisitionForm";
import { RequisitionFilters } from "../components/RequisitionFilters";
import { StatusBadge } from "../../../core/components/StatusBadge";
import { DataTable } from "../../../core/components/DataTable";

// Actions
import {
    getRequisitions,
    createRequisition,
    updateRequisition,
    approveRequisition,
    rejectRequisition,
    disburseRequisition,
} from "../../../actions/requisition-actions";
import { getProjects } from "../../../actions/project-actions";

// Types
import { BudgetRequisition, BudgetRequisitionCreatePayload } from "../../../types/requisition-types";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

interface SimpleRequisition {
    id: number;
    title: string;
    project_name: string;
    project_id: number;
    requested_amount: number;
    status: string;
    requested_by: string;
    created_at: string;
}

export default function RequisitionsPage() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();

    // View mode state
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [isMobile, setIsMobile] = useState(false);

    // State
    const [requisitions, setRequisitions] = useState<SimpleRequisition[]>([]);
    const [projects, setProjects] = useState<Array<{ id: number; name: string }>>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [projectFilter, setProjectFilter] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageLoading, setPageLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
    const [selectedTab, setSelectedTab] = useState("all");

    // Form state
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingData, setEditingData] = useState<Partial<BudgetRequisitionCreatePayload> | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Action state
    const [actionId, setActionId] = useState<number | null>(null);

    // Detect mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    const mapApiToSimpleRequisition = (req: BudgetRequisition): SimpleRequisition => {
        const projectName = typeof req.project === "object" ? (req.project as any).name : `Project #${req.project}`;
        const projectId = typeof req.project === "object" ? (req.project as any).id : req.project;
        const requestedBy = typeof req.requested_by === "object" ? req.requested_by.full_name || req.requested_by.email : "Unknown";

        return {
            id: req.id,
            title: req.title,
            project_name: projectName,
            project_id: projectId,
            requested_amount: typeof req.requested_amount === "string" ? parseFloat(req.requested_amount) : req.requested_amount,
            status: req.status,
            requested_by: requestedBy,
            created_at: req.created_at,
        };
    };

    const fetchProjects = useCallback(async () => {
        try {
            const params = new URLSearchParams({ page_size: "100" });
            const response = await getProjects(params);

            // Handle both response formats
            let projectsList: Project[] = [];
            if (response && 'results' in response && Array.isArray(response.results)) {
                projectsList = response.results;
            } else if (Array.isArray(response)) {
                projectsList = response;
            }

            setProjects(projectsList.map((p: Project) => ({ id: p.id, name: p.name })));
        } catch (error) {
            console.error("Failed to load projects:", error);
            toast.error("Failed to load projects");
        }
    }, []);

    const fetchRequisitions = useCallback(async () => {
        setPageLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            params.append("page_size", ITEMS_PER_PAGE.toString());

            if (debouncedSearchQuery) {
                params.append("search", debouncedSearchQuery);
            }

            if (statusFilter !== "all") {
                params.append("status", statusFilter);
            }

            if (projectFilter !== "all") {
                params.append("project", projectFilter);
            }

            const { results, count } = await getRequisitions(params);
            setRequisitions(results.map(mapApiToSimpleRequisition));
            setTotalCount(count);
        } catch (err) {
            console.error("Failed to fetch requisitions:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch requisitions");
            toast.error("Failed to load requisitions");
        } finally {
            setPageLoading(false);
            setRefreshing(false);
        }
    }, [currentPage, debouncedSearchQuery, statusFilter, projectFilter]);

    useEffect(() => {
        if (!authLoading && can("view")) {
            fetchProjects();
            fetchRequisitions();
        }
    }, [fetchRequisitions, fetchProjects, authLoading, can]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchQuery, statusFilter, projectFilter]);

    const handleTabChange = (value: string) => {
        setSelectedTab(value);
        if (value === "all") {
            setStatusFilter("all");
        } else {
            setStatusFilter(value.toUpperCase());
        }
        setCurrentPage(1);
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchRequisitions();
    };

    const handleAddClick = () => {
        if (!can("add") && !can("create")) {
            toast.error("You don't have permission to create requisitions.");
            return;
        }
        setEditingId(null);
        setEditingData(null);
        setShowForm(true);
    };

    const handleEditClick = (requisitionId: number) => {
        if (!can("change") && !can("edit")) {
            toast.error("You don't have permission to edit requisitions.");
            return;
        }

        const requisition = requisitions.find(r => r.id === requisitionId);
        if (!requisition) return;

        if (requisition.status !== "PENDING") {
            toast.error("Only pending requisitions can be edited.");
            return;
        }

        setEditingId(requisitionId);
        setEditingData({
            project_id: requisition.project_id,
            title: requisition.title,
            requested_amount: requisition.requested_amount,
            justifications: [], // Would need to fetch full requisition for justifications
        });
        setShowForm(true);
    };

    const handleFormSuccess = async (data: BudgetRequisitionCreatePayload) => {
        setIsSubmitting(true);
        try {
            if (editingId) {
                await updateRequisition(editingId, {
                    title: data.title,
                    requested_amount: data.requested_amount,
                    justifications: data.justifications,
                });
                toast.success("Requisition updated successfully!");
            } else {
                await createRequisition(data);
                toast.success("Requisition created successfully!");
            }
            setShowForm(false);
            setEditingId(null);
            setEditingData(null);
            fetchRequisitions();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to save requisition: ${errorMessage}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFormCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setEditingData(null);
    };

    const handleApprove = async (id: number) => {
        if (!can("approve")) {
            toast.error("You don't have permission to approve requisitions.");
            return;
        }
        setActionId(id);
        try {
            await approveRequisition(id);
            toast.success("Requisition approved!");
            fetchRequisitions();
        } catch (error) {
            toast.error("Failed to approve requisition");
        } finally {
            setActionId(null);
        }
    };

    const handleReject = async (id: number) => {
        if (!can("reject")) {
            toast.error("You don't have permission to reject requisitions.");
            return;
        }
        setActionId(id);
        try {
            await rejectRequisition(id);
            toast.success("Requisition rejected!");
            fetchRequisitions();
        } catch (error) {
            toast.error("Failed to reject requisition");
        } finally {
            setActionId(null);
        }
    };

    const handleDisburse = async (id: number) => {
        if (!can("disburse")) {
            toast.error("You don't have permission to disburse funds.");
            return;
        }
        setActionId(id);
        try {
            await disburseRequisition(id);
            toast.success("Funds marked as disbursed!");
            fetchRequisitions();
        } catch (error) {
            toast.error("Failed to mark as disbursed");
        } finally {
            setActionId(null);
        }
    };

    const clearFilters = () => {
        setSearchQuery("");
        setStatusFilter("all");
        setProjectFilter("all");
        setSelectedTab("all");
        setCurrentPage(1);
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const canView = can("view") || can("see");

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="w-full max-w-4xl mx-auto mt-4 px-4">
                <Card className="border-destructive/50">
                    <CardContent className="flex flex-col items-center justify-center py-8 md:py-12">
                        <div className="p-3 bg-destructive/10 rounded-full mb-4">
                            <AlertCircle className="h-8 w-8 md:h-12 md:w-12 text-destructive" />
                        </div>
                        <h2 className="text-xl md:text-2xl font-bold text-destructive mb-2 text-center">Access Denied</h2>
                        <p className="text-muted-foreground mb-6 text-center text-sm md:text-base">
                            You do not have permission to view requisitions.
                        </p>
                        <Button asChild variant="outline" size={isMobile ? "default" : "sm"}>
                            <Link href="/Projects/dashboard">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Dashboard
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex-1 min-w-0">
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight truncate flex items-center gap-2">
                                <FileText className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Budget Requisitions
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground truncate">
                                Manage fund requests for projects
                            </p>
                        </div>
                        <Button variant="outline" size="sm" asChild className="ml-2 shrink-0">
                            <Link href="/Projects/dashboard">
                                <ArrowLeft className="h-4 w-4 md:mr-2" />
                                <span className="hidden md:inline">Back to Dashboard</span>
                            </Link>
                        </Button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleRefresh}
                            className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                            <span className="hidden md:inline">Refresh</span>
                        </Button>

                        {/* View mode toggle for mobile */}
                        {isMobile && (
                            <div className="flex items-center border rounded-md">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-8 px-2 ${viewMode === "list" ? "bg-muted" : ""}`}
                                    onClick={() => setViewMode("list")}
                                >
                                    <List className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-8 px-2 ${viewMode === "grid" ? "bg-muted" : ""}`}
                                    onClick={() => setViewMode("grid")}
                                >
                                    <Grid className="h-4 w-4" />
                                </Button>
                            </div>
                        )}

                        {(can("add") || can("create")) && !showForm && (
                            <Button
                                size="sm"
                                onClick={handleAddClick}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm shadow-md ml-auto"
                            >
                                <Plus className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">New Requisition</span>
                                <span className="md:hidden">New</span>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6 space-y-3 md:space-y-4">
                {/* Status Tabs */}
                <Tabs value={selectedTab} onValueChange={handleTabChange} className="w-full">
                    <TabsList className="w-full flex overflow-x-auto hide-scrollbar">
                        <TabsTrigger value="all" className="flex-1 text-xs md:text-sm">All</TabsTrigger>
                        <TabsTrigger value="pending" className="flex-1 text-xs md:text-sm">Pending</TabsTrigger>
                        <TabsTrigger value="approved" className="flex-1 text-xs md:text-sm">Approved</TabsTrigger>
                        <TabsTrigger value="disbursed" className="flex-1 text-xs md:text-sm">Disbursed</TabsTrigger>
                        <TabsTrigger value="rejected" className="flex-1 text-xs md:text-sm">Rejected</TabsTrigger>
                    </TabsList>
                </Tabs>

                {/* Search and Filters */}
                <Card className="overflow-hidden">
                    <CardContent className="p-3 md:p-4">
                        <RequisitionFilters
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            statusFilter={statusFilter}
                            onStatusChange={setStatusFilter}
                            projectFilter={projectFilter}
                            onProjectChange={setProjectFilter}
                            projects={projects}
                            showFilters={showFilters}
                            onToggleFilters={() => setShowFilters(!showFilters)}
                            onClearFilters={clearFilters}
                            disabled={showForm}
                        />
                    </CardContent>
                </Card>

                {/* Create/Edit Form */}
                {showForm && (can("add") || can("create")) && (
                    <RequisitionForm
                        initialData={editingData}
                        projects={projects}
                        isSubmitting={isSubmitting}
                        onSubmit={handleFormSuccess}
                        onCancel={handleFormCancel}
                        isEditing={!!editingId}
                    />
                )}

                {/* Requisitions Display */}
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <FileText className="h-4 w-4 text-primary" />
                                Requisitions
                                {totalCount > 0 && (
                                    <Badge variant="secondary" className="ml-1 text-xs">
                                        {totalCount}
                                    </Badge>
                                )}
                            </CardTitle>
                        </div>
                    </CardHeader>

                    <CardContent className="p-3 md:p-4">
                        {pageLoading && requisitions.length === 0 ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Card key={i} className="overflow-hidden">
                                        <CardContent className="p-3">
                                            <Skeleton className="h-4 w-3/4 mb-2" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : error ? (
                            <div className="text-center py-8">
                                <div className="flex justify-center mb-3">
                                    <div className="p-2 bg-destructive/10 rounded-full">
                                        <AlertCircle className="h-6 w-6 text-destructive" />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold mb-1">Error Loading Requisitions</h3>
                                <p className="text-xs text-muted-foreground mb-3">{error}</p>
                                <Button onClick={handleRefresh} size="sm" className="h-8 text-xs">
                                    Try Again
                                </Button>
                            </div>
                        ) : requisitions.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="flex justify-center mb-3">
                                    <div className="p-2 bg-primary/10 rounded-full">
                                        <FileText className="h-6 w-6 text-primary" />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold mb-1">No requisitions found</h3>
                                <p className="text-xs text-muted-foreground mb-3">
                                    {searchQuery || statusFilter !== "all" || projectFilter !== "all"
                                        ? "Try adjusting your filters"
                                        : "Get started by creating a budget requisition"}
                                </p>
                                {(can("add") || can("create")) && !searchQuery && statusFilter === "all" && projectFilter === "all" && (
                                    <Button onClick={handleAddClick} size="sm" className="h-8 text-xs">
                                        <Plus className="mr-1 h-3 w-3" />
                                        Create Requisition
                                    </Button>
                                )}
                            </div>
                        ) : isMobile ? (
                            // Mobile view - Requisition cards
                            <div className={viewMode === "grid" ? "grid grid-cols-1 gap-3" : "space-y-3"}>
                                {requisitions.map((req, index) => (
                                    <RequisitionCard
                                        key={req.id}
                                        requisition={req}
                                        index={index}
                                        startIndex={startIndex}
                                        onView={(id) => router.push(`/Projects/requisitions/${id}`)}
                                        onEdit={handleEditClick}
                                        onApprove={handleApprove}
                                        onReject={handleReject}
                                        onDisburse={handleDisburse}
                                        actionId={actionId}
                                        can={can}
                                    />
                                ))}
                            </div>
                        ) : (
                            // Desktop view - Table
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-12">#</TableHead>
                                            <TableHead>Title</TableHead>
                                            <TableHead>Project</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="hidden md:table-cell">Requested By</TableHead>
                                            <TableHead className="hidden lg:table-cell">Created</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requisitions.map((req, index) => {
                                            return (
                                                <TableRow
                                                    key={req.id}
                                                    className="cursor-pointer hover:bg-muted/50"
                                                    onClick={() => router.push(`/Projects/requisitions/${req.id}`)}
                                                >
                                                    <TableCell className="font-medium text-sm">
                                                        {startIndex + index + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium text-sm">{req.title}</div>
                                                        <div className="text-xs text-muted-foreground md:hidden">
                                                            {formatDateTime(req.created_at)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-sm">{req.project_name}</TableCell>
                                                    <TableCell className="text-right font-mono text-sm font-medium">
                                                        {formatCurrency(req.requested_amount)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <StatusBadge status={req.status} type="requisition" />
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell">
                                                        <div className="flex items-center gap-1 text-sm">
                                                            <User className="h-3 w-3 text-muted-foreground" />
                                                            {req.requested_by}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="hidden lg:table-cell">
                                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                                            <Calendar className="h-3 w-3" />
                                                            {formatDateTime(req.created_at)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/Projects/requisitions/${req.id}`); }}>
                                                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                                                </DropdownMenuItem>

                                                                {req.status === "PENDING" && can("edit") && (
                                                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditClick(req.id); }}>
                                                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                                                    </DropdownMenuItem>
                                                                )}

                                                                <DropdownMenuSeparator />

                                                                {req.status === "PENDING" && can("approve") && (
                                                                    <DropdownMenuItem
                                                                        onClick={(e) => { e.stopPropagation(); handleApprove(req.id); }}
                                                                        disabled={actionId === req.id}
                                                                        className="text-green-600"
                                                                    >
                                                                        {actionId === req.id ? (
                                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <CheckCircle className="mr-2 h-4 w-4" />
                                                                        )}
                                                                        Approve
                                                                    </DropdownMenuItem>
                                                                )}

                                                                {req.status === "PENDING" && can("reject") && (
                                                                    <DropdownMenuItem
                                                                        onClick={(e) => { e.stopPropagation(); handleReject(req.id); }}
                                                                        disabled={actionId === req.id}
                                                                        className="text-red-600"
                                                                    >
                                                                        {actionId === req.id ? (
                                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <XCircle className="mr-2 h-4 w-4" />
                                                                        )}
                                                                        Reject
                                                                    </DropdownMenuItem>
                                                                )}

                                                                {req.status === "APPROVED" && can("disburse") && (
                                                                    <DropdownMenuItem
                                                                        onClick={(e) => { e.stopPropagation(); handleDisburse(req.id); }}
                                                                        disabled={actionId === req.id}
                                                                        className="text-blue-600"
                                                                    >
                                                                        {actionId === req.id ? (
                                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <CheckCheck className="mr-2 h-4 w-4" />
                                                                        )}
                                                                        Mark Disbursed
                                                                    </DropdownMenuItem>
                                                                )}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <CardFooter className="flex flex-col items-center justify-between border-t py-3 gap-3">
                            <div className="text-xs text-muted-foreground order-2 sm:order-1">
                                Showing {startIndex + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount.toLocaleString()}
                            </div>

                            <Pagination className="order-1 sm:order-2">
                                <PaginationContent className="flex flex-wrap justify-center gap-1">
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage > 1) setCurrentPage(currentPage - 1);
                                            }}
                                            className={`h-8 w-8 p-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                        />
                                    </PaginationItem>

                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNum = currentPage;
                                        if (totalPages <= 5) {
                                            pageNum = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNum = i + 1;
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNum = totalPages - 4 + i;
                                        } else {
                                            pageNum = currentPage - 2 + i;
                                        }
                                        return (
                                            <PaginationItem key={pageNum}>
                                                <PaginationLink
                                                    href="#"
                                                    isActive={currentPage === pageNum}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        setCurrentPage(pageNum);
                                                    }}
                                                    className="h-8 w-8 p-0 text-xs"
                                                >
                                                    {pageNum}
                                                </PaginationLink>
                                            </PaginationItem>
                                        );
                                    })}

                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                                            }}
                                            className={`h-8 w-8 p-0 ${currentPage === totalPages ? "pointer-events-none opacity-50" : ""}`}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </CardFooter>
                    )}
                </Card>
            </div>
        </div>
    );
}

// Import missing dependencies
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Project } from "../../../types/project-types";
