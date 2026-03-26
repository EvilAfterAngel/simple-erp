// Projects/features/projects/pages/ProjectsPage.tsx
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
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Icons
import {
    Calendar,
    CheckCircle,
    Clock,
    Edit,
    Eye,
    FileText,
    Filter,
    FolderTree,
    Loader2,
    MoreHorizontal,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    User,
    Users,
    Wallet,
    X,
    AlertCircle,
    CheckCheck,
    Ban,
    Archive,
    ArrowLeft,
    Grid,
    List,
} from "lucide-react";

// Components
import { ProjectCard } from "../components/ProjectCard";
import { ProjectForm } from "../components/ProjectForm";
import { ProjectFilters } from "../components/ProjectFilters";
import { DeleteProjectDialog } from "../components/DeleteProjectDialog";
import { StatusBadge } from "../../../core/components/StatusBadge";

// Actions and Types
import { getProjects, createProject, updateProject, approveProject, endProject, restoreProject, archiveProject } from "../../../actions/project-actions";
import { getAllCentralCashes } from "@/app/(protected)/Accounts/actions/account-actions";
import { getAllUsers } from "@/app/(protected)/Settings/users/actions/userActions";
import { Project, ProjectCreatePayload, ProjectUpdatePayload } from "../../../types/project-types";
import { CentralCash } from "@/app/(protected)/Accounts/types/account-types";
import { formatCurrency, formatDate } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

interface SimpleProject {
    id: string;
    name: string;
    description: string;
    status: Project["status"];
    creator: string;
    members: number;
    created_at: string;
    is_active: boolean;
    account_balance?: string;
    creator_id?: number;
}

export default function ProjectsPage() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();

    // View mode state
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [isMobile, setIsMobile] = useState(false);

    // State
    const [projects, setProjects] = useState<SimpleProject[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageLoading, setPageLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
    const [showForm, setShowForm] = useState(false);

    // Edit state
    const [editingProject, setEditingProject] = useState<SimpleProject | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Action states
    const [approvingId, setApprovingId] = useState<string | null>(null);
    const [endingId, setEndingId] = useState<string | null>(null);
    const [restoringId, setRestoringId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Delete dialog state
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState<SimpleProject | null>(null);

    // Form data
    const [fundingSources, setFundingSources] = useState<CentralCash[]>([]);
    const [availableUsers, setAvailableUsers] = useState<any[]>([]);
    const [loadingFormData, setLoadingFormData] = useState(false);

    // Detect mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    const mapApiProjectToSimpleProject = (project: Project): SimpleProject => ({
        id: project.id.toString(),
        name: project.name,
        description: project.description,
        status: project.status,
        creator: project.creator.full_name || project.creator.email,
        creator_id: project.creator.id,
        members: project.members.length,
        created_at: formatDate(project.created_at),
        is_active: project.is_active,
        account_balance: project.account?.balance || "0.00",
    });

    const fetchProjects = useCallback(async () => {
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

            const response = await getProjects(params);

            // Handle different response formats from getProjects
            let projectsData: Project[] = [];
            let total = 0;

            // Check if response has results property (paginated response)
            if (response && 'results' in response && Array.isArray(response.results)) {
                projectsData = response.results;
                total = response.count || response.results.length;
            }
            // Check if response is directly an array
            else if (Array.isArray(response)) {
                projectsData = response;
                total = response.length;
            }
            // Fallback for empty response
            else {
                projectsData = [];
                total = 0;
            }

            const mappedProjects: SimpleProject[] = projectsData.map(mapApiProjectToSimpleProject);
            setProjects(mappedProjects);
            setTotalCount(total);
        } catch (err) {
            console.error("Failed to fetch projects:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch projects");
            toast.error("Failed to load projects");
        } finally {
            setPageLoading(false);
            setRefreshing(false);
        }
    }, [currentPage, debouncedSearchQuery, statusFilter]);

    const fetchFormData = useCallback(async () => {
        setLoadingFormData(true);
        try {
            const [sources, users] = await Promise.all([
                getAllCentralCashes(),
                getAllUsers(),
            ]);
            setFundingSources(sources);
            setAvailableUsers(users);
        } catch (error) {
            console.error("Failed to load form data:", error);
            toast.error("Failed to load required data");
        } finally {
            setLoadingFormData(false);
        }
    }, []);

    useEffect(() => {
        if (!authLoading && can("view")) {
            fetchProjects();
        }
    }, [fetchProjects, authLoading, can]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        } else if (!authLoading && can("view")) {
            fetchProjects();
        }
    }, [debouncedSearchQuery, statusFilter, authLoading, can]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchProjects();
    };

    const handleAddClick = () => {
        if (!can("add") && !can("create")) {
            toast.error("You don't have permission to create projects.");
            return;
        }
        setEditingProject(null);
        fetchFormData();
        setShowForm(true);
    };

    const handleEditClick = (projectId: string) => {
        if (!can("change") && !can("edit")) {
            toast.error("You don't have permission to edit projects.");
            return;
        }
        const project = projects.find(p => p.id === projectId);
        if (project) {
            setEditingProject(project);
            fetchFormData();
            setShowForm(true);
        }
    };

    const handleFormSuccess = async (data: { name: string; description: string; funding_source?: number | null; member_ids?: number[] }) => {
        setIsSubmitting(true);
        try {
            // Convert null to undefined for API payload
            const payload: ProjectCreatePayload = {
                name: data.name,
                description: data.description,
                funding_source: data.funding_source === null ? undefined : data.funding_source,
                member_ids: data.member_ids,
            };

            if (editingProject) {
                const updatePayload: ProjectUpdatePayload = {
                    name: payload.name,
                    description: payload.description,
                    funding_source: payload.funding_source,
                    member_ids: payload.member_ids,
                };
                await updateProject(parseInt(editingProject.id), updatePayload);
                toast.success("Project updated successfully!");
            } else {
                await createProject(payload);
                toast.success("Project created successfully! Awaiting approval.");
            }
            setShowForm(false);
            setEditingProject(null);
            fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to save project: ${errorMessage}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFormCancel = () => {
        setShowForm(false);
        setEditingProject(null);
    };

    const handleApproveProject = async (projectId: string) => {
        if (!can("change") && !can("approve")) {
            toast.error("You don't have permission to approve projects.");
            return;
        }
        setApprovingId(projectId);
        try {
            await approveProject(parseInt(projectId));
            toast.success("Project approved successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to approve project: ${errorMessage}`);
        } finally {
            setApprovingId(null);
        }
    };

    const handleEndProject = async (projectId: string) => {
        if (!can("change") && !can("end")) {
            toast.error("You don't have permission to end projects.");
            return;
        }
        setEndingId(projectId);
        try {
            await endProject(parseInt(projectId));
            toast.success("Project ended successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to end project: ${errorMessage}`);
        } finally {
            setEndingId(null);
        }
    };

    const handleRestoreProject = async (projectId: string) => {
        if (!can("change") && !can("restore")) {
            toast.error("You don't have permission to restore projects.");
            return;
        }
        setRestoringId(projectId);
        try {
            await restoreProject(parseInt(projectId));
            toast.success("Project restored successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to restore project: ${errorMessage}`);
        } finally {
            setRestoringId(null);
        }
    };

    const handleTriggerDelete = (project: SimpleProject) => {
        if (!can("delete")) {
            toast.error("You don't have permission to delete projects.");
            return;
        }
        setProjectToDelete(project);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (reason: string) => {
        if (!projectToDelete) return;

        setIsDeleting(true);
        try {
            await archiveProject(parseInt(projectToDelete.id), reason);
            toast.success("Project deleted successfully! Funds reversed to source.");
            setDeleteDialogOpen(false);
            setProjectToDelete(null);

            if (projects.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                await fetchProjects();
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            if (errorMessage.includes("funding source") || errorMessage.includes("remaining funds")) {
                toast.error("Cannot delete: Project has funds but no funding source specified.");
            } else {
                toast.error(`Failed to delete project: ${errorMessage}`);
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const clearFilters = () => {
        setSearchQuery("");
        setStatusFilter("all");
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
                            You do not have permission to view projects.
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
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight truncate">Projects</h1>
                            <p className="text-xs md:text-sm text-muted-foreground truncate">
                                Manage and track internal project movements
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
                                <span className="hidden md:inline">New Project</span>
                                <span className="md:hidden">New</span>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6 space-y-3 md:space-y-4">
                {/* Filters */}
                <Card className="overflow-hidden">
                    <CardContent className="p-3 md:p-4">
                        <ProjectFilters
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            statusFilter={statusFilter}
                            onStatusChange={setStatusFilter}
                            showFilters={showFilters}
                            onToggleFilters={() => setShowFilters(!showFilters)}
                            onClearFilters={clearFilters}
                            disabled={showForm}
                        />
                    </CardContent>
                </Card>

                {/* Create/Edit Form */}
                {showForm && (can("add") || can("create")) && (
                    <ProjectForm
                        initialData={editingProject ? {
                            name: editingProject.name,
                            description: editingProject.description,
                            funding_source: undefined,
                            member_ids: [],
                        } : undefined}
                        fundingSources={fundingSources}
                        availableUsers={availableUsers}
                        isSubmitting={isSubmitting || loadingFormData}
                        onSubmit={handleFormSuccess}
                        onCancel={handleFormCancel}
                        isEditing={!!editingProject}
                    />
                )}

                {/* Projects Display */}
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <FileText className="h-4 w-4 text-primary" />
                                All Projects
                                {totalCount > 0 && (
                                    <Badge variant="secondary" className="ml-1 text-xs">
                                        {totalCount}
                                    </Badge>
                                )}
                            </CardTitle>
                        </div>
                    </CardHeader>

                    <CardContent className="p-3 md:p-4">
                        {pageLoading && projects.length === 0 ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Card key={i} className="overflow-hidden">
                                        <CardContent className="p-3">
                                            <div className="flex items-start gap-3">
                                                <Skeleton className="h-10 w-10 rounded-full" />
                                                <div className="space-y-2 flex-1">
                                                    <Skeleton className="h-4 w-3/4" />
                                                    <Skeleton className="h-3 w-1/2" />
                                                    <Skeleton className="h-3 w-2/3" />
                                                </div>
                                            </div>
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
                                <h3 className="text-base font-semibold mb-1">Error Loading Projects</h3>
                                <p className="text-xs text-muted-foreground mb-3">{error}</p>
                                <Button onClick={handleRefresh} size="sm" className="h-8 text-xs">
                                    Try Again
                                </Button>
                            </div>
                        ) : projects.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="flex justify-center mb-3">
                                    <div className="p-2 bg-primary/10 rounded-full">
                                        <FolderTree className="h-6 w-6 text-primary" />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold mb-1">No projects found</h3>
                                <p className="text-xs text-muted-foreground mb-3">
                                    {searchQuery || statusFilter !== "all"
                                        ? "Try adjusting your search filters"
                                        : "Get started by creating your first project"}
                                </p>
                                {(can("add") || can("create")) && !searchQuery && statusFilter === "all" && (
                                    <Button onClick={handleAddClick} size="sm" className="h-8 text-xs">
                                        <Plus className="mr-1 h-3 w-3" />
                                        Create Project
                                    </Button>
                                )}
                            </div>
                        ) : isMobile ? (
                            // Mobile view - Project cards
                            <div className={viewMode === "grid" ? "grid grid-cols-1 gap-3" : "space-y-3"}>
                                {projects.map((project, index) => (
                                    <ProjectCard
                                        key={project.id}
                                        project={project}
                                        index={index}
                                        startIndex={startIndex}
                                        onView={(id) => router.push(`/Projects/projects/${id}`)}
                                        onEdit={handleEditClick}
                                        onApprove={handleApproveProject}
                                        onEnd={handleEndProject}
                                        onRestore={handleRestoreProject}
                                        onDelete={handleTriggerDelete}
                                        approvingId={approvingId}
                                        endingId={endingId}
                                        restoringId={restoringId}
                                        isDeleting={isDeleting}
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
                                            <TableHead>Project</TableHead>
                                            <TableHead className="hidden md:table-cell">Description</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="hidden lg:table-cell">Creator</TableHead>
                                            <TableHead className="text-center">Members</TableHead>
                                            <TableHead className="hidden sm:table-cell">Created</TableHead>
                                            <TableHead className="text-right">Balance</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {projects.map((project, index) => {
                                            return (
                                                <TableRow
                                                    key={project.id}
                                                    className={`cursor-pointer hover:bg-muted/50 ${!project.is_active ? "opacity-70" : ""}`}
                                                    onClick={() => router.push(`/Projects/projects/${project.id}`)}
                                                >
                                                    <TableCell className="font-medium text-sm">
                                                        {startIndex + index + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                                                <FolderTree className="h-4 w-4 text-primary" />
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-sm">{project.name}</p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell max-w-xs">
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="truncate text-sm">
                                                                        {project.description}
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p className="max-w-xs">{project.description}</p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </TableCell>
                                                    <TableCell>
                                                        <StatusBadge status={project.status} type="project" />
                                                    </TableCell>
                                                    <TableCell className="hidden lg:table-cell">
                                                        <div className="flex items-center gap-1 text-sm">
                                                            <User className="h-3 w-3 text-muted-foreground" />
                                                            {project.creator}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <Badge variant="outline" className="text-xs">
                                                            {project.members}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="hidden sm:table-cell">
                                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                                            <Calendar className="h-3 w-3" />
                                                            {project.created_at}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono text-sm">
                                                        {formatCurrency(parseFloat(project.account_balance || "0"))}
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
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/Projects/projects/${project.id}`); }}>
                                                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                                                </DropdownMenuItem>
                                                                {(can("change") || can("edit")) && (project.status === "PENDING" || project.status === "APPROVED") && (
                                                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditClick(project.id); }}>
                                                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                                                    </DropdownMenuItem>
                                                                )}
                                                                <DropdownMenuSeparator />
                                                                {(can("change") || can("approve")) && project.status === "PENDING" && !project.is_active && (
                                                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleApproveProject(project.id); }} className="text-green-600">
                                                                        <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                                                    </DropdownMenuItem>
                                                                )}
                                                                {(can("change") || can("end")) && project.status === "APPROVED" && project.is_active && (
                                                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEndProject(project.id); }} className="text-blue-600">
                                                                        <CheckCheck className="mr-2 h-4 w-4" /> End
                                                                    </DropdownMenuItem>
                                                                )}
                                                                {(can("change") || can("restore")) && project.status === "DELETED" && (
                                                                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRestoreProject(project.id); }} className="text-amber-600">
                                                                        <Archive className="mr-2 h-4 w-4" /> Restore
                                                                    </DropdownMenuItem>
                                                                )}
                                                                {can("delete") && project.status !== "DELETED" && project.status !== "COMPLETED" && (
                                                                    <DropdownMenuItem className="text-red-600" onClick={(e) => { e.stopPropagation(); handleTriggerDelete(project); }}>
                                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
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

            {/* Delete Confirmation Dialog */}
            <DeleteProjectDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                projectName={projectToDelete?.name || ""}
                isDeleting={isDeleting}
                onConfirm={handleDeleteConfirm}
            />
        </div>
    );
}