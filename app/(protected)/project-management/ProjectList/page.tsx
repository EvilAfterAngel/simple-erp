"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Textarea } from "@/components/ui/textarea";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

// Icons
import {
    Loader2,
    Search,
    Plus,
    Check,
    ChevronsUpDown,
    X,
    Trash2,
    Eye,
    CheckCircle,
    CircleX,
    Users,
    Calendar,
    Wallet,
    MoreHorizontal,
    ShieldX,
    Edit
} from "lucide-react";

// Server Actions & Types
import { getProjects, createProject, deleteProject, approveProject, endProject, restoreProject } from "../actions/projectactions";
import { Project, MinimalUser, ProjectCreatePayload } from "../types/projecttypes";
import { getAllUsers } from "../../Settings/users/actions/userActions";
import { getFundingSources } from '../actions/fundingActions';

const ITEMS_PER_PAGE = 10;

interface SimpleProject {
    id: string;
    name: string;
    description: string;
    status: Project['status'];
    creator: string;
    members: number;
    created_at: string;
    is_active: boolean;
    account_balance?: string;
    creator_id?: number; // For permission checks
}

export default function ProjectListPage() {
    const { can, user, loading: authLoading } = useAuth();

    const [fundingSources, setFundingSources] = useState<any[]>([]);
    const [loadingFundingSources, setLoadingFundingSources] = useState(false);
    const [projects, setProjects] = useState<SimpleProject[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageLoading, setPageLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearchQuery] = useDebounce(searchQuery, 500);

    const [showForm, setShowForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingFormData, setIsLoadingFormData] = useState(false);
    const [availableUsers, setAvailableUsers] = useState<MinimalUser[]>([]);
    const [popoverOpen, setPopoverOpen] = useState(false);

    // FIXED: Use member_ids instead of members
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        funding_source: undefined as number | undefined,
        member_ids: [] as number[], // Changed from 'members' to 'member_ids'
    });

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState<SimpleProject | null>(null);
    const [deleteReason, setDeleteReason] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [approvingId, setApprovingId] = useState<string | null>(null);
    const [endingId, setEndingId] = useState<string | null>(null);
    const [restoringId, setRestoringId] = useState<string | null>(null);

    const mapApiProjectToSimpleProject = (project: Project): SimpleProject => {
        return {
            id: project.id.toString(),
            name: project.name,
            description: project.description,
            status: project.status,
            creator: project.creator.full_name || `${project.creator.first_name} ${project.creator.last_name}`,
            creator_id: project.creator.id,
            members: project.members.length,
            created_at: new Date(project.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            }),
            is_active: project.is_active,
            account_balance: project.account?.balance || '0.00',
        };
    };

    const fetchProjects = useCallback(async () => {
        setPageLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append('page', currentPage.toString());
            params.append('page_size', ITEMS_PER_PAGE.toString());

            if (debouncedSearchQuery) {
                params.append('search', debouncedSearchQuery);
            }

            if (statusFilter !== "all") {
                params.append('status', statusFilter);
            }

            const { results, count } = await getProjects(params);
            const mappedProjects: SimpleProject[] = results.map(mapApiProjectToSimpleProject);
            setProjects(mappedProjects);
            setTotalCount(count);
        } catch (err) {
            console.error("Failed to fetch projects:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch projects");
            toast.error("Failed to load projects");
        } finally {
            setPageLoading(false);
        }
    }, [currentPage, debouncedSearchQuery, statusFilter]);

    const loadUsersForForm = async () => {
        setIsLoadingFormData(true);
        try {
            const users = await getAllUsers();
            const minimalUsers: MinimalUser[] = users.map(user => ({
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                full_name: user.full_name || `${user.first_name} ${user.last_name}`,
                email: user.email
            }));
            setAvailableUsers(minimalUsers);
        } catch (error) {
            console.error("Failed to load users:", error);
            toast.error("Failed to load user list");
        } finally {
            setIsLoadingFormData(false);
        }
    };

    const loadFundingSources = async () => {
        setLoadingFundingSources(true);
        try {
            const sources = await getFundingSources();
            setFundingSources(sources);
        } catch (error) {
            console.error("Failed to load funding sources:", error);
            toast.error("Failed to load funding sources");
            setFundingSources([]);
        } finally {
            setLoadingFundingSources(false);
        }
    };

    useEffect(() => {
        if (!authLoading) {
            fetchProjects();
        }
    }, [fetchProjects, authLoading]);

    useEffect(() => {
        if (showForm && availableUsers.length === 0 && !isLoadingFormData) {
            loadUsersForForm();
        }
        if (showForm && fundingSources.length === 0 && !loadingFundingSources) {
            loadFundingSources();
        }
    }, [showForm, availableUsers.length, fundingSources.length, isLoadingFormData, loadingFundingSources]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        } else if (!authLoading) {
            fetchProjects();
        }
    }, [debouncedSearchQuery, statusFilter, authLoading]);

    const handleAddClick = () => {
        // Check both 'add' and 'create' permissions
        if (!can('add') && !can('create')) {
            toast.error("You don't have permission to create projects.");
            return;
        }
        setShowForm(true);
        setFormData({ name: '', description: '', funding_source: undefined, member_ids: [] });
    };

    const handleCancelAdd = () => {
        setShowForm(false);
        setFormData({
            name: '',
            description: '',
            funding_source: undefined,
            member_ids: []
        });
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleUserSelect = (userId: number) => {
        setFormData(prev => {
            const currentMembers = prev.member_ids || [];
            const newMembers = currentMembers.includes(userId)
                ? currentMembers.filter(id => id !== userId)
                : [...currentMembers, userId];
            return { ...prev, member_ids: newMembers };
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!can('add') && !can('create')) {
            toast.error("You don't have permission to create projects.");
            return;
        }
        if (!formData.name.trim() || !formData.description.trim()) {
            toast.error("Project name and description are required.");
            return;
        }
        setIsSubmitting(true);

        try {
            // FIXED: Create payload that matches ProjectCreatePayload type
            const payload: ProjectCreatePayload = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                member_ids: formData.member_ids,
            };

            // Only add funding_source if it's defined
            if (formData.funding_source) {
                payload.funding_source = formData.funding_source;
            }

            await createProject(payload);
            toast.success("Project created successfully! Awaiting approval.");
            handleCancelAdd();
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toast.error(`Failed to create project: ${errorMessage}`);
            console.error("Project creation error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleApproveProject = async (projectId: string) => {
        if (!can('change') && !can('approve')) {
            toast.error("You don't have permission to approve projects.");
            return;
        }
        setApprovingId(projectId);
        try {
            await approveProject(parseInt(projectId));
            toast.success("Project approved successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toast.error(`Failed to approve project: ${errorMessage}`);
        } finally {
            setApprovingId(null);
        }
    };

    const handleEndProject = async (projectId: string) => {
        if (!can('change') && !can('end')) {
            toast.error("You don't have permission to end projects.");
            return;
        }
        setEndingId(projectId);
        try {
            await endProject(parseInt(projectId));
            toast.success("Project ended successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toast.error(`Failed to end project: ${errorMessage}`);
        } finally {
            setEndingId(null);
        }
    };

    // When the delete dropdown item is clicked
    const handleTriggerDelete = (project: SimpleProject) => {
        if (!can('delete')) {
            toast.error("You don't have permission to delete projects.");
            return;
        }
        setProjectToDelete(project);
        setDeleteReason(""); // Clear previous reason
        setDeleteDialogOpen(true);
    };

    // When the delete action is confirmed in the AlertDialog
    const handleDeleteConfirm = async () => {
        if (!can('delete')) {
            toast.error("You don't have permission to delete projects.");
            return;
        }
        if (!projectToDelete || !deleteReason.trim()) {
            toast.error("Please provide a reason for deletion");
            return;
        }

        setIsDeleting(true);
        try {
            await deleteProject(parseInt(projectToDelete.id), deleteReason);
            toast.success("Project deleted successfully! Funds reversed to source.");
            setDeleteDialogOpen(false);
            setDeleteReason("");
            setProjectToDelete(null);
            if (projects.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                await fetchProjects();
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            if (errorMessage.includes('funding source') || errorMessage.includes('remaining funds')) {
                toast.error("Cannot delete: Project has funds but no funding source specified.");
            } else {
                toast.error(`Failed to delete project: ${errorMessage}`);
            }
        } finally {
            setIsDeleting(false);
        }
    };

    const handleRestoreProject = async (projectId: string) => {
        if (!can('change') && !can('restore')) {
            toast.error("You don't have permission to restore projects.");
            return;
        }
        setRestoringId(projectId);
        try {
            await restoreProject(parseInt(projectId));
            toast.success("Project restored successfully!");
            await fetchProjects();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toast.error(`Failed to restore project: ${errorMessage}`);
        } finally {
            setRestoringId(null);
        }
    };

    const getStatusBadgeVariant = (status: Project['status']) => {
        switch (status) {
            case 'APPROVED':
                return 'default';
            case 'PENDING':
                return 'secondary';
            case 'COMPLETED':
                return 'outline';
            case 'DELETED':
                return 'destructive';
            default:
                return 'secondary';
        }
    };

    const getStatusDisplay = (status: Project['status']) => {
        switch (status) {
            case 'PENDING':
                return 'Pending Approval';
            case 'APPROVED':
                return 'Approved';
            case 'COMPLETED':
                return 'Completed';
            case 'DELETED':
                return 'Deleted';
            default:
                return status;
        }
    };

    const getStatusIcon = (status: Project['status']) => {
        switch (status) {
            case 'APPROVED':
                return <CheckCircle className="h-3 w-3 mr-1" />;
            case 'PENDING':
                return <Loader2 className="h-3 w-3 mr-1 animate-spin" />;
            case 'COMPLETED':
                return <CircleX className="h-3 w-3 mr-1" />;
            case 'DELETED':
                return <Trash2 className="h-3 w-3 mr-1" />;
            default:
                return null;
        }
    };

    // FIXED: Use member_ids instead of members
    const selectedUsers = availableUsers.filter(user => formData.member_ids?.includes(user.id));

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }
        return pages;
    };

    const renderFundingSourceField = () => (
        <div className="space-y-2">
            <Label htmlFor="funding_source">Funding Source (Optional)</Label>
            <Select
                value={formData.funding_source?.toString() || "none"}
                onValueChange={(value) => {
                    setFormData(prev => ({
                        ...prev,
                        funding_source: value === "none" ? undefined : parseInt(value)
                    }));
                }}
                disabled={isSubmitting || loadingFundingSources || pageLoading}
            >
                <SelectTrigger className="max-w-md">
                    <SelectValue placeholder={
                        loadingFundingSources ? "Loading funding sources..." :
                            "Select funding source for potential fund reversal"
                    } />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="none">None (Not Required)</SelectItem>
                    {fundingSources.map((source) => (
                        <SelectItem key={source.id} value={source.id.toString()}>
                            {source.name} (Balance: ${source.balance || '0.00'})
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
                If specified, remaining funds will be returned here if project is deleted.
                Required if project will have a budget.
            </p>
        </div>
    );

    // Helper function to check if user can edit a specific project
    const canEditProject = (project: SimpleProject) => {
        // Check permissions: either user is creator or has edit permission
        return (user?.id === project.creator_id) || can('change') || can('edit');
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    // Check for view permission
    if (!can('view') && !can('see')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view projects.</p>
                        <Link href="/dashboard">
                            <Button variant="outline">Go to Dashboard</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />

            {/* Single AlertDialog for deletion */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Project: {projectToDelete?.name}</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this project? This action cannot be undone.
                            Funds will be reversed to the specified funding source (if any).
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="delete-reason">Reason for deletion *</Label>
                            <Textarea
                                id="delete-reason"
                                placeholder="Please provide a reason for deleting this project..."
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                disabled={isDeleting}
                                required
                            />
                        </div>
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700"
                            disabled={isDeleting || !deleteReason.trim()}
                        >
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete Project
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Card className="bg-muted/50 text-foreground">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Project Management</CardTitle>
                            <CardDescription>Create, manage, and monitor all projects in the system</CardDescription>
                        </div>
                        <div className="flex gap-2">
                            {showForm && (can('add') || can('create')) ? (
                                <Button variant="outline" size="sm" onClick={handleCancelAdd} disabled={isSubmitting}>
                                    <X className="mr-2 h-4 w-4" /> Cancel
                                </Button>
                            ) : (
                                (can('add') || can('create')) && (
                                    <Button size="sm" onClick={handleAddClick} disabled={isSubmitting || pageLoading}>
                                        <Plus className="mr-2 h-4 w-4" /> Create Project
                                    </Button>
                                )
                            )}
                        </div>
                    </div>
                </CardHeader>

                {/* Search and Filter Bar */}
                <div className="px-6 pb-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <Input
                                type="text"
                                placeholder="Search projects by name or description..."
                                className="pl-10"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                disabled={showForm || pageLoading}
                            />
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            <div className="w-full md:w-48">
                                <Select value={statusFilter} onValueChange={setStatusFilter} disabled={showForm || pageLoading}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        <SelectItem value="PENDING">Pending Approval</SelectItem>
                                        <SelectItem value="APPROVED">Approved</SelectItem>
                                        <SelectItem value="COMPLETED">Completed</SelectItem>
                                        <SelectItem value="DELETED">Deleted</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Inline Create Form */}
                {showForm && (can('add') || can('create')) && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="space-y-6 border-t pt-4">
                            <CardDescription className="mb-4">
                                Fill in the details to create a new project. Projects require admin approval before becoming active.
                            </CardDescription>

                            {isLoadingFormData || loadingFundingSources ? (
                                <div className="flex items-center justify-center p-4">
                                    <Loader2 className="mr-2 h-6 w-6 animate-spin" />Loading form data...
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Project Name *</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            required
                                            disabled={isSubmitting}
                                            placeholder="Enter project name"
                                            className="max-w-md"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="description">Project Description *</Label>
                                        <Textarea
                                            id="description"
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            required
                                            disabled={isSubmitting}
                                            placeholder="Describe the project objectives, scope, and expected outcomes..."
                                            rows={4}
                                            className="max-w-2xl"
                                        />
                                    </div>

                                    {/* Funding Source Field */}
                                    {renderFundingSourceField()}

                                    <div className="space-y-2">
                                        <Label>Team Members</Label>
                                        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={popoverOpen}
                                                    className="w-full md:w-96 justify-between font-normal h-auto min-h-10"
                                                    disabled={isSubmitting}
                                                >
                                                    <div className="flex flex-wrap gap-1 max-w-[calc(100%-1.5rem)]">
                                                        {selectedUsers.length > 0 ? (
                                                            selectedUsers.map(user => (
                                                                <Badge
                                                                    key={user.id}
                                                                    variant="secondary"
                                                                    className="flex items-center gap-1"
                                                                >
                                                                    <Users className="h-3 w-3" />
                                                                    {`${user.first_name} ${user.last_name}`}
                                                                    <X
                                                                        className="h-3 w-3 ml-1 cursor-pointer"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleUserSelect(user.id);
                                                                        }}
                                                                    />
                                                                </Badge>
                                                            ))
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                Select team members (optional)...
                                                            </span>
                                                        )}
                                                    </div>
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-60 overflow-y-auto">
                                                <Command>
                                                    <CommandInput placeholder="Search users by name or email..." />
                                                    <CommandEmpty>No user found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {availableUsers.map((user) => (
                                                            <CommandItem
                                                                key={user.id}
                                                                value={`${user.first_name} ${user.last_name} ${user.email}`}
                                                                onSelect={() => handleUserSelect(user.id)}
                                                                className="cursor-pointer"
                                                            >
                                                                <Check
                                                                    className={`mr-2 h-4 w-4 ${formData.member_ids?.includes(user.id)
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                        }`}
                                                                />
                                                                <div className="flex flex-col">
                                                                    <span className="font-medium">
                                                                        {user.first_name} {user.last_name}
                                                                    </span>
                                                                    <span className="text-xs text-muted-foreground">
                                                                        {user.email}
                                                                    </span>
                                                                </div>
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                        <p className="text-xs text-muted-foreground">
                                            {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected.
                                            Add team members who will work on this project. You can add more members later.
                                        </p>
                                    </div>
                                </>
                            )}
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-2 border-t">
                            <Button
                                variant="outline"
                                type="button"
                                onClick={handleCancelAdd}
                                disabled={isSubmitting || isLoadingFormData}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting || isLoadingFormData || !formData.name.trim() || !formData.description.trim()}
                            >
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create & Submit for Approval
                            </Button>
                        </CardFooter>
                    </form>
                )}

                {/* Projects Table */}
                <CardContent className="p-0">
                    <div className="rounded-md border-t">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">SL#</TableHead>
                                    <TableHead>Project Name</TableHead>
                                    <TableHead className="max-w-xs">Description</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Creator</TableHead>
                                    <TableHead className="text-center">Members</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead className="text-right">Balance</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pageLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center">
                                            <div className="flex items-center justify-center">
                                                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                                                Loading projects...
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : error ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center text-destructive">
                                            {error}
                                        </TableCell>
                                    </TableRow>
                                ) : projects.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center">
                                            {searchQuery || statusFilter !== "all"
                                                ? "No projects match your search/filters."
                                                : "No projects found. Create your first project!"}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    projects.map((project, index) => (
                                        <TableRow key={project.id} className={!project.is_active ? "opacity-70" : ""}>
                                            <TableCell className="text-center font-medium">
                                                {startIndex + index + 1}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                <Link
                                                    href={`/project-management/ProjectList/${project.id}`}
                                                    className="text-primary hover:underline flex items-center gap-1"
                                                >
                                                    {project.name}
                                                    {!project.is_active && (
                                                        <span className="text-xs text-muted-foreground">(Inactive)</span>
                                                    )}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <div className="truncate" title={project.description}>
                                                    {project.description}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={getStatusBadgeVariant(project.status)}
                                                    className="flex items-center gap-1"
                                                >
                                                    {getStatusIcon(project.status)}
                                                    {getStatusDisplay(project.status)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">{project.creator}</div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge variant="outline" className="font-medium flex items-center justify-center gap-1 w-16 mx-auto">
                                                    <Users className="h-3 w-3" />
                                                    {project.members}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-sm">
                                                    <Calendar className="h-3 w-3" />
                                                    {project.created_at}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Wallet className="h-3 w-3 text-muted-foreground" />
                                                    {project.account_balance}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0"
                                                            disabled={isSubmitting || isDeleting || approvingId === project.id || endingId === project.id || restoringId === project.id}>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem asChild>
                                                            <Link href={`/project-management/ProjectList/${project.id}`}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                <span>View Details</span>
                                                            </Link>
                                                        </DropdownMenuItem>


                                                        {(can('change') || can('approve')) && project.status === 'PENDING' && !project.is_active && (
                                                            <DropdownMenuItem
                                                                onClick={() => handleApproveProject(project.id)}
                                                                disabled={approvingId === project.id}
                                                                className="text-green-600 focus:text-green-700 focus:bg-green-50"
                                                            >
                                                                {approvingId === project.id ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <CheckCircle className="mr-2 h-4 w-4" />
                                                                )}
                                                                <span>Approve Project</span>
                                                            </DropdownMenuItem>
                                                        )}

                                                        {(can('change') || can('end')) && project.status === 'APPROVED' && project.is_active && (
                                                            <DropdownMenuItem
                                                                onClick={() => handleEndProject(project.id)}
                                                                disabled={endingId === project.id}
                                                                className="text-blue-600 focus:text-blue-700 focus:bg-blue-50"
                                                            >
                                                                {endingId === project.id ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <CircleX className="mr-2 h-4 w-4" />
                                                                )}
                                                                <span>End Project</span>
                                                            </DropdownMenuItem>
                                                        )}

                                                        {(can('change') || can('restore')) && project.status === 'DELETED' && (
                                                            <DropdownMenuItem
                                                                onClick={() => handleRestoreProject(project.id)}
                                                                disabled={restoringId === project.id}
                                                                className="text-amber-600 focus:text-amber-700 focus:bg-amber-50"
                                                            >
                                                                {restoringId === project.id ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Check className="mr-2 h-4 w-4" />
                                                                )}
                                                                <span>Restore Project</span>
                                                            </DropdownMenuItem>
                                                        )}

                                                        {/* Delete Button */}
                                                        {can('delete') && project.status !== 'DELETED' && project.status !== 'COMPLETED' && (
                                                            <DropdownMenuItem
                                                                className="text-red-600 focus:text-red-600"
                                                                onSelect={(e) => {
                                                                    e.preventDefault();
                                                                    handleTriggerDelete(project);
                                                                }}
                                                                disabled={isDeleting}
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                <span>Delete Project</span>
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>

                {/* Footer Pagination */}
                {totalPages > 1 && (
                    <CardFooter className="flex flex-col sm:flex-row items-center justify-between border-t py-4 gap-4">
                        <div className="text-xs text-muted-foreground">
                            Showing <strong>{totalCount > 0 ? startIndex + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> projects
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (currentPage > 1) setCurrentPage(currentPage - 1);
                                        }}
                                        aria-disabled={currentPage === 1}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {getPageNumbers().map((pageNum) => (
                                    <PaginationItem key={pageNum}>
                                        <PaginationLink
                                            href="#"
                                            isActive={currentPage === pageNum}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setCurrentPage(pageNum);
                                            }}
                                        >
                                            {pageNum}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                                        }}
                                        aria-disabled={currentPage === totalPages}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}