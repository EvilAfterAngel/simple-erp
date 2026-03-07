"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Icons
import { Loader2, ArrowLeft, CheckCircle, XCircle, Users, Calendar, Wallet, FileText, Pencil, Trash2, RefreshCw, Plus, Clock, Check, X, TrendingUp, TrendingDown } from "lucide-react";

// Server Actions & Types
import {
    getProjectById, updateProject, deleteProject, approveProject, endProject, restoreProject,
    getBudgetRequisitions, createBudgetRequisition
} from "../../actions/projectactions";
// Add missing imports for project entries

import {
    Project, BudgetRequisition, BudgetRequisitionCreatePayload, ProjectUpdatePayload,
    ProjectEntry, ProjectEntryCreatePayload
} from "../../types/projecttypes";
import { getAllUsers } from "@/app/(protected)/Settings/users/actions/userActions";
import { createProjectEntry, getProjectEntries } from "../../actions/entryactions";

// Helper function to get user initials
const getInitials = (user: { full_name?: string; first_name?: string; last_name?: string }) => {
    const fullName = user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim();
    if (!fullName) return 'U';
    return fullName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
};

// NEW: LedgerTabContent Component
function LedgerTabContent({ project, onEntryCreated }: { project: Project; onEntryCreated: () => void; }) {
    const [entries, setEntries] = useState<ProjectEntry[]>([]);
    const [loadingEntries, setLoadingEntries] = useState(true);
    const [showEntryDialog, setShowEntryDialog] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [entryForm, setEntryForm] = useState<ProjectEntryCreatePayload>({
        project_id: project.id,
        entry_type: 'EXPENSE',
        title: '',
        amount: 0, // Changed from string to number
    });

    const fetchEntries = useCallback(async () => {
        setLoadingEntries(true);
        try {
            // Update this to match your actual API endpoint
            const params = new URLSearchParams({ project: project.id.toString() });
            // This should return { results: ProjectEntry[] } or just ProjectEntry[]
            const data = await getProjectEntries(params);
            setEntries(data.results || data);
        } catch (error) {
            toast.error("Failed to load project entries.");
            console.error(error);
        } finally {
            setLoadingEntries(false);
        }
    }, [project.id]);

    useEffect(() => {
        fetchEntries();
    }, [fetchEntries]);

    const handleFormChange = (
        field: keyof ProjectEntryCreatePayload,
        value: string | number | 'INCOME' | 'EXPENSE'
    ) => {
        setEntryForm(prev => {
            if (field === 'amount') {
                return { ...prev, amount: typeof value === 'string' ? parseFloat(value) || 0 : value };
            }
            return { ...prev, [field]: value };
        });
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!entryForm.title || !entryForm.amount) {
            toast.error("Title and Amount are required.");
            return;
        }
        setIsSubmitting(true);
        try {
            // Ensure amount is a number
            const payload: ProjectEntryCreatePayload = {
                ...entryForm,
                amount: typeof entryForm.amount === 'string' ? parseFloat(entryForm.amount) : entryForm.amount
            };

            await createProjectEntry(payload);
            toast.success("Entry recorded successfully!");
            setShowEntryDialog(false);
            setEntryForm({
                project_id: project.id,
                entry_type: 'EXPENSE',
                title: '',
                amount: 0
            });
            onEntryCreated();
        } catch (error) {
            toast.error(`Failed to record entry: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Project Ledger</CardTitle>
                        <CardDescription>A log of all income and expense events for this project.</CardDescription>
                    </div>
                    {project.status === 'APPROVED' && project.is_active && (
                        <Dialog open={showEntryDialog} onOpenChange={setShowEntryDialog}>
                            <DialogTrigger asChild>
                                <Button>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Entry
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Record New Entry</DialogTitle>
                                    <DialogDescription>
                                        Log a new income or expense for "{project.name}". This will update the project balance.
                                    </DialogDescription>
                                </DialogHeader>
                                <form onSubmit={handleFormSubmit}>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="entry_type">Entry Type *</Label>
                                            <Select
                                                value={entryForm.entry_type}
                                                onValueChange={(value: 'INCOME' | 'EXPENSE') => handleFormChange('entry_type', value)}
                                                disabled={isSubmitting}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="EXPENSE">Expense</SelectItem>
                                                    <SelectItem value="INCOME">Income</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="title">Title *</Label>
                                            <Input
                                                id="title"
                                                value={entryForm.title}
                                                onChange={(e) => handleFormChange('title', e.target.value)}
                                                placeholder="e.g., Office Supplies, Client Payment"
                                                disabled={isSubmitting}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="amount">Amount (Tk) *</Label>
                                            <Input
                                                id="amount"
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={entryForm.amount}
                                                onChange={(e) => handleFormChange('amount', parseFloat(e.target.value) || 0)}
                                                placeholder="0.00"
                                                disabled={isSubmitting}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button type="button" variant="outline" onClick={() => setShowEntryDialog(false)} disabled={isSubmitting}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" disabled={isSubmitting}>
                                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Record Entry
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {loadingEntries ? (
                    <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                ) : entries.length === 0 ? (
                    <div className="text-center py-8">
                        <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-medium mb-2">No Entries Yet</h3>
                        <p className="text-muted-foreground">
                            No income or expense entries have been recorded for this project.
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Type</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Recorded By</TableHead>
                                <TableHead>Date</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell>
                                        <Badge variant={entry.entry_type === 'INCOME' ? 'default' : 'secondary'}>
                                            {entry.entry_type === 'INCOME' ?
                                                <TrendingUp className="h-3 w-3 mr-1" /> :
                                                <TrendingDown className="h-3 w-3 mr-1" />
                                            }
                                            {entry.entry_type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-medium">{entry.title}</TableCell>
                                    <TableCell className={`font-mono ${entry.entry_type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                                        {entry.entry_type === 'INCOME' ? '+' : '-'}Tk {entry.amount}
                                    </TableCell>
                                    <TableCell>{entry.created_by.full_name}</TableCell>
                                    <TableCell>{new Date(entry.created_at).toLocaleDateString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}


export default function ProjectDetailPage() {
    const params = useParams();
    const router = useRouter();
    const projectId = parseInt(params.id as string);

    // State
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [requisitions, setRequisitions] = useState<BudgetRequisition[]>([]);
    const [loadingRequisitions, setLoadingRequisitions] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editForm, setEditForm] = useState<ProjectUpdatePayload>({
        name: '',
        description: '',
        member_ids: [],
        is_active: true
    });
    const [availableUsers, setAvailableUsers] = useState<any[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    // Requisition Modal State
    const [showRequisitionModal, setShowRequisitionModal] = useState(false);
    const [creatingRequisition, setCreatingRequisition] = useState(false);
    const [requisitionForm, setRequisitionForm] = useState<BudgetRequisitionCreatePayload>({
        project_id: projectId,
        title: '',
        requested_amount: '', // Keep as string for input
        justifications: [{ title: '', content: '' }]
    });

    // Delete Modal State
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteReason, setDeleteReason] = useState('');
    const [deleting, setDeleting] = useState(false);

    // Action Loading States
    const [approving, setApproving] = useState(false);
    const [ending, setEnding] = useState(false);
    const [restoring, setRestoring] = useState(false);

    // Fetch project details
    const fetchProjectDetails = useCallback(async () => {
        if (isNaN(projectId)) {
            setError("Invalid project ID");
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const data = await getProjectById(projectId);
            setProject(data);
            setEditForm({
                name: data.name,
                description: data.description,
                member_ids: data.members.map(m => m.id), // Change from 'members' to 'member_ids'
                is_active: data.is_active
            });
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load project details");
            toast.error("Failed to load project");
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    // Fetch requisitions
    const fetchRequisitions = useCallback(async () => {
        setLoadingRequisitions(true);
        try {
            const params = new URLSearchParams({ project: projectId.toString() });
            const { results } = await getBudgetRequisitions(params);
            setRequisitions(results);
        } catch (err) {
            console.error("Failed to fetch requisitions:", err);
            toast.error("Failed to load budget requisitions");
        } finally {
            setLoadingRequisitions(false);
        }
    }, [projectId]);

    // Fetch available users for editing
    const fetchUsers = async () => {
        setLoadingUsers(true);
        try {
            const users = await getAllUsers();
            setAvailableUsers(users);
        } catch (error) {
            console.error("Failed to load users:", error);
            toast.error("Failed to load user list");
        } finally {
            setLoadingUsers(false);
        }
    };

    // NEW: Callback to be passed to LedgerTabContent
    const handleEntryCreated = () => {
        fetchProjectDetails();
        fetchRequisitions();
    };

    // Effects
    useEffect(() => {
        if (projectId && !isNaN(projectId)) {
            fetchProjectDetails();
            fetchRequisitions();
        }
    }, [projectId]); // Fixed infinite loop

    // Handler Functions
    const handleEditToggle = () => {
        if (!editing) {
            fetchUsers();
        }
        setEditing(!editing);
    };

    const handleEditChange = (field: keyof ProjectUpdatePayload, value: any) => {
        setEditForm(prev => ({ ...prev, [field]: value }));
    };

    const handleMemberToggle = (userId: number) => {
        const currentMembers = editForm.member_ids || []; // Change from 'members' to 'member_ids'
        const newMembers = currentMembers.includes(userId)
            ? currentMembers.filter(id => id !== userId)
            : [...currentMembers, userId];
        handleEditChange('member_ids', newMembers); // Change from 'members' to 'member_ids'
    };

    const handleEditSubmit = async () => {
        if (!project) return;

        try {
            const updated = await updateProject(project.id, editForm);
            setProject(updated);
            setEditing(false);
            toast.success("Project updated successfully!");
        } catch (error) {
            toast.error(`Failed to update project: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };

    const handleAction = async (action: 'approve' | 'end' | 'restore') => {
        if (!project) return;

        const actionFunctions = {
            approve: { fn: approveProject, setLoading: setApproving },
            end: { fn: endProject, setLoading: setEnding },
            restore: { fn: restoreProject, setLoading: setRestoring }
        };

        const { fn, setLoading: setActionLoading } = actionFunctions[action];
        setActionLoading(true);

        try {
            const result = await fn(project.id);
            if (action === 'approve') {
                setProject(result as Project);
                toast.success("Project approved successfully!");
            } else {
                toast.success((result as { status: string }).status || "Action completed successfully!");
            }
            await fetchProjectDetails();
        } catch (error) {
            toast.error(`Failed to ${action} project: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!project || !deleteReason.trim()) {
            toast.error("Please provide a reason for deletion");
            return;
        }

        setDeleting(true);
        try {
            await deleteProject(project.id, deleteReason);
            toast.success("Project deleted successfully!");
            router.push('/project-management/ProjectList');
        } catch (error) {
            if (error instanceof Error && error.message.includes('funding source')) {
                toast.error("Cannot delete: Project has funds but no funding source specified.");
            } else {
                toast.error(`Failed to delete project: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        } finally {
            setDeleting(false);
            setShowDeleteModal(false);
            setDeleteReason('');
        }
    };

    // Requisition Handlers
    const handleRequisitionChange = (field: keyof BudgetRequisitionCreatePayload, value: any) => {
        setRequisitionForm(prev => ({ ...prev, [field]: value }));
    };

    const handleJustificationChange = (index: number, field: 'title' | 'content', value: string) => {
        const newJustifications = [...requisitionForm.justifications];
        newJustifications[index] = { ...newJustifications[index], [field]: value };
        handleRequisitionChange('justifications', newJustifications);
    };

    const addJustification = () => {
        handleRequisitionChange('justifications', [...requisitionForm.justifications, { title: '', content: '' }]);
    };

    const removeJustification = (index: number) => {
        if (requisitionForm.justifications.length > 1) {
            const newJustifications = requisitionForm.justifications.filter((_, i) => i !== index);
            handleRequisitionChange('justifications', newJustifications);
        }
    };

    const handleRequisitionSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreatingRequisition(true);

        try {
            // Convert amount to number for backend
            const payload = {
                ...requisitionForm,
                requested_amount: typeof requisitionForm.requested_amount === 'string' 
                    ? parseFloat(requisitionForm.requested_amount) || 0 
                    : requisitionForm.requested_amount
            };

            await createBudgetRequisition(payload);
            toast.success("Budget requisition submitted successfully!");
            setShowRequisitionModal(false);
            setRequisitionForm({
                project_id: projectId,
                title: '',
                requested_amount: '',
                justifications: [{ title: '', content: '' }]
            });
            await fetchRequisitions();
        } catch (error) {
            toast.error(`Failed to create requisition: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setCreatingRequisition(false);
        }
    };

    // Helper Functions
    const getStatusBadge = (status: Project['status']) => {
        const variants: Record<Project['status'], "default" | "secondary" | "outline" | "destructive"> = {
            'PENDING': 'secondary',
            'APPROVED': 'default',
            'COMPLETED': 'outline',
            'DELETED': 'destructive'
        };

        const icons: Record<Project['status'], React.ReactNode> = {
            'PENDING': <Clock className="h-3 w-3 mr-1" />,
            'APPROVED': <CheckCircle className="h-3 w-3 mr-1" />,
            'COMPLETED': <Check className="h-3 w-3 mr-1" />,
            'DELETED': <X className="h-3 w-3 mr-1" />
        };

        const variant = variants[status];
        const icon = icons[status];

        return (
            <Badge variant={variant} className="flex items-center gap-1">
                {icon}
                {status.replace('_', ' ')}
            </Badge>
        );
    };

    const getRequisitionStatusBadge = (status: BudgetRequisition['status']) => {
        const variants: Record<BudgetRequisition['status'], "default" | "secondary" | "destructive" | "outline"> = {
            'PENDING': 'secondary',
            'APPROVED': 'default',
            'REJECTED': 'destructive',
            'DISBURSED': 'outline'
        };

        const texts: Record<BudgetRequisition['status'], string> = {
            'PENDING': 'Pending',
            'APPROVED': 'Approved',
            'REJECTED': 'Rejected',
            'DISBURSED': 'Disbursed'
        };

        const variant = variants[status];
        const text = texts[status];
        return <Badge variant={variant}>{text}</Badge>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (error || !project) {
        return (
            <div className="p-8 text-center">
                <Card>
                    <CardContent className="pt-6">
                        <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                        <h2 className="text-xl font-semibold mb-2">Error Loading Project</h2>
                        <p className="text-muted-foreground mb-4">{error || "Project not found"}</p>
                        <Button asChild>
                            <Link href="/project-management/ProjectList">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Projects
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8">
            <Toaster />

            {/* Delete Confirmation Dialog */}
            <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Project</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete "{project.name}"? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="delete-reason">Reason for deletion *</Label>
                            <Textarea
                                id="delete-reason"
                                placeholder="Please provide a reason for deleting this project..."
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                disabled={deleting}
                                required
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteModal(false)} disabled={deleting}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteConfirm} disabled={deleting || !deleteReason.trim()}>
                            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete Project
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Requisition Creation Dialog */}
            <Dialog open={showRequisitionModal} onOpenChange={setShowRequisitionModal}>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create Budget Requisition</DialogTitle>
                        <DialogDescription>
                            Request funds for project: {project.name}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRequisitionSubmit}>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Title *</Label>
                                <Input
                                    id="title"
                                    value={requisitionForm.title}
                                    onChange={(e) => handleRequisitionChange('title', e.target.value)}
                                    placeholder="What is this requisition for?"
                                    required
                                    disabled={creatingRequisition}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="amount">Requested Amount (Tk) *</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={requisitionForm.requested_amount}
                                    onChange={(e) => handleRequisitionChange('requested_amount', e.target.value)}
                                    placeholder="0.00"
                                    required
                                    disabled={creatingRequisition}
                                />
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label>Justifications *</Label>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addJustification}
                                        disabled={creatingRequisition}
                                    >
                                        <Plus className="h-4 w-4 mr-1" />
                                        Add Justification
                                    </Button>
                                </div>

                                {requisitionForm.justifications.map((justification, index) => (
                                    <div key={index} className="space-y-2 border p-3 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor={`justification-${index}-title`}>Justification {index + 1} *</Label>
                                            {requisitionForm.justifications.length > 1 && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => removeJustification(index)}
                                                    disabled={creatingRequisition}
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                        <Input
                                            id={`justification-${index}-title`}
                                            value={justification.title}
                                            onChange={(e) => handleJustificationChange(index, 'title', e.target.value)}
                                            placeholder="Short title"
                                            required
                                            disabled={creatingRequisition}
                                        />
                                        <Textarea
                                            value={justification.content}
                                            onChange={(e) => handleJustificationChange(index, 'content', e.target.value)}
                                            placeholder="Detailed explanation of why these funds are needed..."
                                            rows={3}
                                            required
                                            disabled={creatingRequisition}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" type="button" onClick={() => setShowRequisitionModal(false)} disabled={creatingRequisition}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={creatingRequisition || !requisitionForm.title || !requisitionForm.requested_amount}
                            >
                                {creatingRequisition && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Submit Requisition
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Header with Back Button */}
            <div className="mb-6">
                <Button variant="ghost" asChild className="mb-4">
                    <Link href="/project-management/ProjectList">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Projects
                    </Link>
                </Button>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
                        <div className="flex items-center gap-4 mt-2">
                            {getStatusBadge(project.status)}
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                Created: {new Date(project.created_at).toLocaleDateString()}
                            </div>
                            {project.account && (
                                <div className="flex items-center gap-2 text-sm font-medium">
                                    <Wallet className="h-4 w-4" />
                                    Balance: Tk {project.account.balance}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {project.status === 'PENDING' && (
                            <Button
                                onClick={() => handleAction('approve')}
                                disabled={approving}
                                className="gap-2"
                            >
                                {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                                Approve Project
                            </Button>
                        )}

                        {project.status === 'APPROVED' && project.is_active && (
                            <Button
                                variant="outline"
                                onClick={() => handleAction('end')}
                                disabled={ending}
                                className="gap-2"
                            >
                                {ending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                                End Project
                            </Button>
                        )}

                        {project.status === 'DELETED' && (
                            <Button
                                variant="outline"
                                onClick={() => handleAction('restore')}
                                disabled={restoring}
                                className="gap-2"
                            >
                                {restoring ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                                Restore Project
                            </Button>
                        )}

                        <Button
                            variant={editing ? "default" : "outline"}
                            onClick={handleEditToggle}
                            className="gap-2"
                        >
                            <Pencil className="h-4 w-4" />
                            {editing ? 'Cancel Edit' : 'Edit Project'}
                        </Button>

                        {project.status !== 'DELETED' && project.status !== 'COMPLETED' && (
                            <Button
                                variant="destructive"
                                onClick={() => setShowDeleteModal(true)}
                                className="gap-2"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <Tabs defaultValue="overview" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    {/* NEW: Add Ledger Tab */}
                    <TabsTrigger value="ledger">Ledger / Entries</TabsTrigger>
                    <TabsTrigger value="requisitions">
                        Budget Requisitions
                        <Badge variant="secondary" className="ml-2">
                            {requisitions.length}
                        </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="members">Team Members</TabsTrigger>
                    <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="space-y-6">
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Project Details</CardTitle>
                                <CardDescription>Basic information about this project</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {editing ? (
                                    <>
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Project Name</Label>
                                            <Input
                                                id="name"
                                                value={editForm.name}
                                                onChange={(e) => handleEditChange('name', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="description">Description</Label>
                                            <Textarea
                                                id="description"
                                                value={editForm.description}
                                                onChange={(e) => handleEditChange('description', e.target.value)}
                                                rows={4}
                                            />
                                        </div>
                                        <div className="flex items-center space-x-2 p-3 rounded-lg border">
                                            <Checkbox
                                                id="is_active"
                                                checked={editForm.is_active ?? true}
                                                onCheckedChange={(checked) => handleEditChange('is_active', !!checked)}
                                            />
                                            <div className="space-y-0.5">
                                                <Label htmlFor="is_active" className="cursor-pointer">
                                                    Active Status
                                                </Label>
                                                <p className="text-sm text-muted-foreground">
                                                    Check to mark project as active
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 pt-2">
                                            <Button onClick={handleEditSubmit}>Save Changes</Button>
                                            <Button variant="outline" onClick={handleEditToggle}>Cancel</Button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                                            <p className="mt-1 whitespace-pre-wrap">{project.description}</p>
                                        </div>
                                        <Separator />
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                                                <div className="mt-1">{getStatusBadge(project.status)}</div>
                                            </div>
                                            <div>
                                                <Label className="text-sm font-medium text-muted-foreground">Active</Label>
                                                <div className="mt-1">
                                                    <Badge variant={project.is_active ? "default" : "secondary"}>
                                                        {project.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Creator Information</CardTitle>
                                <CardDescription>Who created this project</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarFallback>
                                            {getInitials(project.creator)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium">{project.creator.full_name}</p>
                                        <p className="text-sm text-muted-foreground">{project.creator.email}</p>
                                        {/* Safe emp_id display */}
                                        {(project.creator as any).emp_id && (
                                            <p className="text-sm text-muted-foreground">
                                                ID: {(project.creator as any).emp_id}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {project.account && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Project Account</CardTitle>
                                    <CardDescription>Financial details for this project</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Account Name:</span>
                                            <span className="font-medium">{project.account.name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Current Balance:</span>
                                            <span className="font-mono font-bold text-lg">Tk {project.account.balance}</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </TabsContent>

                {/* NEW: Ledger Tab Content */}
                <TabsContent value="ledger" className="space-y-6">
                    <LedgerTabContent project={project} onEntryCreated={handleEntryCreated} />
                </TabsContent>

                {/* Requisitions Tab */}
                <TabsContent value="requisitions" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Budget Requisitions</CardTitle>
                                    <CardDescription>Fund requests for this project</CardDescription>
                                </div>
                                {project.status === 'APPROVED' && project.is_active && (
                                    <Button onClick={() => setShowRequisitionModal(true)}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        New Requisition
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {loadingRequisitions ? (
                                <div className="flex items-center justify-center p-8">
                                    <Loader2 className="h-6 w-6 animate-spin" />
                                </div>
                            ) : requisitions.length === 0 ? (
                                <div className="text-center py-8">
                                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                    <h3 className="text-lg font-medium mb-2">No Requisitions</h3>
                                    <p className="text-muted-foreground mb-4">
                                        No budget requisitions have been created for this project.
                                    </p>
                                    {project.status === 'APPROVED' && project.is_active && (
                                        <Button onClick={() => setShowRequisitionModal(true)}>
                                            Create First Requisition
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Title</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Requested By</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requisitions.map((req) => (
                                            <TableRow key={req.id}>
                                                <TableCell className="font-medium">{req.title}</TableCell>
                                                <TableCell className="font-mono">Tk {req.requested_amount}</TableCell>
                                                <TableCell>{getRequisitionStatusBadge(req.status)}</TableCell>
                                                <TableCell>
                                                    <div className="text-sm">
                                                        {req.requested_by.full_name || `${req.requested_by.first_name} ${req.requested_by.last_name}`}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {new Date(req.created_at).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell>
                                                    <Button variant="ghost" size="sm" asChild>
                                                        <Link href={`/project-management/requisitions/${req.id}`}>
                                                            View Details
                                                        </Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Members Tab */}
                <TabsContent value="members" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Team Members</CardTitle>
                                    <CardDescription>People working on this project</CardDescription>
                                </div>
                                {editing && (
                                    <Button size="sm" onClick={() => fetchUsers()}>
                                        <RefreshCw className="h-4 w-4 mr-2" />
                                        Refresh Users
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {editing ? (
                                <div className="space-y-4">
                                    {loadingUsers ? (
                                        <div className="flex items-center justify-center p-4">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    ) : (
                                        <div className="grid gap-2">
                                            {availableUsers.map((user) => {
                                                const isSelected = editForm.member_ids?.includes(user.id);
                                                return (
                                                    <div
                                                        key={user.id}
                                                        className={`flex items-center justify-between p-3 rounded-lg border ${isSelected ? 'border-primary bg-primary/5' : ''
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8">
                                                                <AvatarFallback>
                                                                    {getInitials(user)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-medium">
                                                                    {user.full_name || `${user.first_name} ${user.last_name}`}
                                                                </p>
                                                                <p className="text-sm text-muted-foreground">{user.email}</p>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            size="sm"
                                                            variant={isSelected ? "default" : "outline"}
                                                            onClick={() => handleMemberToggle(user.id)}
                                                        >
                                                            {isSelected ? 'Remove' : 'Add'}
                                                        </Button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    <div className="flex gap-2 pt-4">
                                        <Button onClick={handleEditSubmit}>Save Changes</Button>
                                        <Button variant="outline" onClick={handleEditToggle}>Cancel</Button>
                                    </div>
                                </div>
                            ) : project.members.length === 0 ? (
                                <div className="text-center py-8">
                                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                    <h3 className="text-lg font-medium mb-2">No Team Members</h3>
                                    <p className="text-muted-foreground">
                                        No team members have been assigned to this project yet.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {project.members.map((member) => (
                                        <Card key={member.id}>
                                            <CardContent className="pt-6">
                                                <div className="flex items-center gap-3">
                                                    <Avatar>
                                                        <AvatarFallback>
                                                            {getInitials(member)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <p className="font-medium">
                                                            {member.full_name || `${member.first_name} ${member.last_name}`}
                                                        </p>
                                                        <p className="text-sm text-muted-foreground">{member.email}</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Activity Tab */}
                <TabsContent value="activity" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Project Activity</CardTitle>
                            <CardDescription>Recent changes and updates</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="border-l-2 border-primary pl-4 py-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium">Project Created</span>
                                        <span className="text-sm text-muted-foreground">
                                            {new Date(project.created_at).toLocaleString()}
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Created by {project.creator.full_name}
                                    </p>
                                </div>

                                <div className="border-l-2 border-muted pl-4 py-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium">Last Updated</span>
                                        <span className="text-sm text-muted-foreground">
                                            {new Date(project.updated_at).toLocaleString()}
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Project details were last modified
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}