// Projects/features/projects/pages/ProjectDetailPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import {
    Loader2,
    ArrowLeft,
    CheckCircle,
    Clock,
    Ban,
    Edit,
    Trash2,
    RefreshCw,
    Plus,
    Calendar,
    User,
    Users,
    Wallet,
    FileText,
    TrendingUp,
    TrendingDown,
    Building,
    AlertCircle,
    Eye,
    Send,
    History,
    CheckCheck,
    Archive,
    XCircle,
} from "lucide-react";

// Components
import { StatusBadge } from "../../../core/components/StatusBadge";
import { DeleteProjectDialog } from "../components/DeleteProjectDialog";
import { ProjectForm } from "../components/ProjectForm";

// Actions
import {
    getProjectById,
    updateProject,
    approveProject,
    endProject,
    restoreProject,
    archiveProject,
} from "../../../actions/project-actions";
import { getRequisitions, createRequisition, approveRequisition, rejectRequisition, disburseRequisition } from "../../../actions/requisition-actions";
import { getEntries, createEntry } from "../../../actions/entry-actions";
import { getRecentTransfers } from "../../../actions/transfer-actions";
import { getAllCentralCashes } from "@/app/(protected)/Accounts/actions/account-actions";
import { getAllUsers } from "@/app/(protected)/Settings/users/actions/userActions";

// Types
import { Project, ProjectUpdatePayload } from "../../../types/project-types";
import { BudgetRequisition, BudgetRequisitionCreatePayload, RequisitionJustification } from "../../../types/requisition-types";
import { ProjectEntry, ProjectEntryCreatePayload } from "../../../types/entry-types";
import { AccountTransfer } from "../../../actions/transfer-actions";

// Utils

import { formatCurrency, formatDateTime, getUserInitials } from "@/lib/utils/utils";

// Helper function to get status display
const getStatusDisplay = (status: string) => {
    switch (status) {
        case "PENDING": return "Pending Approval";
        case "APPROVED": return "Approved";
        case "COMPLETED": return "Completed";
        case "DELETED": return "Deleted";
        default: return status;
    }
};

// Requisition Form Component
function RequisitionFormDialog({
    open,
    onOpenChange,
    projectId,
    onSubmit,
    isSubmitting,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    projectId: number;
    onSubmit: (data: BudgetRequisitionCreatePayload) => void;
    isSubmitting: boolean;
}) {
    const [formData, setFormData] = useState<Partial<BudgetRequisitionCreatePayload>>({
        project_id: projectId,
        title: "",
        requested_amount: "",
        justifications: [{ title: "", content: "" }],
    });

    const handleJustificationChange = (index: number, field: keyof RequisitionJustification, value: string) => {
        const updated = [...(formData.justifications || [])];
        updated[index] = { ...updated[index], [field]: value };
        setFormData({ ...formData, justifications: updated });
    };

    const addJustification = () => {
        setFormData({
            ...formData,
            justifications: [...(formData.justifications || []), { title: "", content: "" }],
        });
    };

    const removeJustification = (index: number) => {
        const updated = [...(formData.justifications || [])];
        updated.splice(index, 1);
        setFormData({ ...formData, justifications: updated });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title?.trim()) {
            toast.error("Title is required");
            return;
        }
        if (!formData.requested_amount || Number(formData.requested_amount) <= 0) {
            toast.error("Valid amount is required");
            return;
        }
        if (!formData.justifications?.some(j => j.title.trim() && j.content.trim())) {
            toast.error("At least one justification is required");
            return;
        }

        onSubmit({
            project_id: projectId,
            title: formData.title.trim(),
            requested_amount: Number(formData.requested_amount),
            justifications: formData.justifications,
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create Budget Requisition</DialogTitle>
                    <DialogDescription>
                        Request funds for this project. Provide detailed justifications for approval.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="title" className="text-xs">Title *</Label>
                            <Input
                                id="title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="What is this requisition for?"
                                disabled={isSubmitting}
                                className="h-9 text-sm"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="amount" className="text-xs">Requested Amount (Tk) *</Label>
                            <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">৳</span>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.requested_amount}
                                    onChange={(e) => setFormData({ ...formData, requested_amount: e.target.value })}
                                    placeholder="0.00"
                                    disabled={isSubmitting}
                                    className="pl-7 h-9 text-sm"
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs">Justifications *</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addJustification}
                                    disabled={isSubmitting}
                                    className="h-7 text-xs"
                                >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add
                                </Button>
                            </div>

                            {formData.justifications?.map((just, index) => (
                                <div key={index} className="space-y-2 p-3 border rounded-md bg-muted/30">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium">Item {index + 1}</span>
                                        {index > 0 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeJustification(index)}
                                                disabled={isSubmitting}
                                                className="h-6 w-6 p-0"
                                            >
                                                <XCircle className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                    <Input
                                        placeholder="Title (e.g., Equipment, Labor)"
                                        value={just.title}
                                        onChange={(e) => handleJustificationChange(index, "title", e.target.value)}
                                        disabled={isSubmitting}
                                        className="h-8 text-sm"
                                    />
                                    <Textarea
                                        placeholder="Detailed explanation..."
                                        value={just.content}
                                        onChange={(e) => handleJustificationChange(index, "content", e.target.value)}
                                        disabled={isSubmitting}
                                        rows={2}
                                        className="text-sm"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting} size="sm">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} size="sm">
                            {isSubmitting && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                            Submit Requisition
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// Entry Form Component
function EntryFormDialog({
    open,
    onOpenChange,
    projectId,
    onSubmit,
    isSubmitting,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    projectId: number;
    onSubmit: (data: ProjectEntryCreatePayload) => void;
    isSubmitting: boolean;
}) {
    const [formData, setFormData] = useState<Partial<ProjectEntryCreatePayload>>({
        project_id: projectId,
        entry_type: "EXPENSE",
        title: "",
        amount: 0,
        notes: [],
    });
    const [noteTitle, setNoteTitle] = useState("");
    const [noteContent, setNoteContent] = useState("");

    const addNote = () => {
        if (noteTitle.trim() && noteContent.trim()) {
            setFormData({
                ...formData,
                notes: [...(formData.notes || []), { title: noteTitle.trim(), content: noteContent.trim() }],
            });
            setNoteTitle("");
            setNoteContent("");
        }
    };

    const removeNote = (index: number) => {
        const updated = [...(formData.notes || [])];
        updated.splice(index, 1);
        setFormData({ ...formData, notes: updated });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title?.trim()) {
            toast.error("Title is required");
            return;
        }
        if (!formData.amount || formData.amount <= 0) {
            toast.error("Valid amount is required");
            return;
        }

        onSubmit({
            project_id: projectId,
            entry_type: formData.entry_type as "INCOME" | "EXPENSE",
            title: formData.title.trim(),
            amount: formData.amount,
            notes: formData.notes,
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Record New Entry</DialogTitle>
                    <DialogDescription>
                        Log a new income or expense for this project. This will update the project balance.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="entry_type" className="text-xs">Entry Type *</Label>
                                <Select
                                    value={formData.entry_type}
                                    onValueChange={(value: "INCOME" | "EXPENSE") => setFormData({ ...formData, entry_type: value })}
                                    disabled={isSubmitting}
                                >
                                    <SelectTrigger id="entry_type" className="h-9 text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="EXPENSE">Expense</SelectItem>
                                        <SelectItem value="INCOME">Income</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="amount" className="text-xs">Amount (Tk) *</Label>
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">৳</span>
                                    <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.amount || ""}
                                        onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                                        placeholder="0.00"
                                        disabled={isSubmitting}
                                        className="pl-7 h-9 text-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="title" className="text-xs">Title *</Label>
                            <Input
                                id="title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="e.g., Office Supplies, Client Payment"
                                disabled={isSubmitting}
                                className="h-9 text-sm"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs">Notes (Optional)</Label>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Note title"
                                        value={noteTitle}
                                        onChange={(e) => setNoteTitle(e.target.value)}
                                        className="h-7 text-xs w-32"
                                    />
                                    <Input
                                        placeholder="Note content"
                                        value={noteContent}
                                        onChange={(e) => setNoteContent(e.target.value)}
                                        className="h-7 text-xs w-48"
                                    />
                                    <Button type="button" variant="outline" size="sm" onClick={addNote} className="h-7 text-xs">
                                        Add
                                    </Button>
                                </div>
                            </div>

                            {formData.notes && formData.notes.length > 0 && (
                                <div className="space-y-2">
                                    {formData.notes.map((note, index) => (
                                        <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded-md">
                                            <div>
                                                <p className="text-xs font-medium">{note.title}</p>
                                                <p className="text-xs text-muted-foreground">{note.content}</p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeNote(index)}
                                                className="h-6 w-6 p-0"
                                            >
                                                <XCircle className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting} size="sm">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} size="sm">
                            {isSubmitting && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                            Record Entry
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// Main Component
export default function ProjectDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { can, user } = useAuth();
    const projectId = parseInt(params.id as string);

    // State
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("overview");
    const [refreshing, setRefreshing] = useState(false);

    // Requisitions state
    const [requisitions, setRequisitions] = useState<BudgetRequisition[]>([]);
    const [loadingRequisitions, setLoadingRequisitions] = useState(false);
    const [showRequisitionDialog, setShowRequisitionDialog] = useState(false);
    const [creatingRequisition, setCreatingRequisition] = useState(false);

    // Entries state
    const [entries, setEntries] = useState<ProjectEntry[]>([]);
    const [loadingEntries, setLoadingEntries] = useState(false);
    const [showEntryDialog, setShowEntryDialog] = useState(false);
    const [creatingEntry, setCreatingEntry] = useState(false);

    // Transfers state
    const [transfers, setTransfers] = useState<AccountTransfer[]>([]);
    const [loadingTransfers, setLoadingTransfers] = useState(false);

    // Edit mode state
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<ProjectUpdatePayload>({});
    const [saving, setSaving] = useState(false);
    const [fundingSources, setFundingSources] = useState<any[]>([]);
    const [availableUsers, setAvailableUsers] = useState<any[]>([]);
    const [loadingFormData, setLoadingFormData] = useState(false);

    // Delete dialog state
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Action loading states
    const [approving, setApproving] = useState(false);
    const [ending, setEnding] = useState(false);
    const [restoring, setRestoring] = useState(false);

    const canEdit = can("change") || can("edit");
    const canDelete = can("delete");
    const canApprove = can("change") || can("approve");
    const canEnd = can("change") || can("end");
    const canRestore = can("change") || can("restore");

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
            setFormData({
                name: data.name,
                description: data.description,
                member_ids: data.members.map(m => m.id),
                is_active: data.is_active,
                funding_source: (data as any).funding_source,
            });
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load project details");
            toast.error("Failed to load project");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [projectId]);

    // Fetch requisitions
    const fetchRequisitions = useCallback(async () => {
        setLoadingRequisitions(true);
        try {
            const params = new URLSearchParams({ project: projectId.toString() });
            const { results } = await getRequisitions(params);
            setRequisitions(results);
        } catch (err) {
            console.error("Failed to fetch requisitions:", err);
            toast.error("Failed to load budget requisitions");
        } finally {
            setLoadingRequisitions(false);
        }
    }, [projectId]);

    // Fetch entries
    const fetchEntries = useCallback(async () => {
        setLoadingEntries(true);
        try {
            const params = new URLSearchParams({ project: projectId.toString() });
            const { results } = await getEntries(params);
            setEntries(results);
        } catch (err) {
            console.error("Failed to fetch entries:", err);
            toast.error("Failed to load project entries");
        } finally {
            setLoadingEntries(false);
        }
    }, [projectId]);

    // Fetch transfers
    const fetchTransfers = useCallback(async () => {
        setLoadingTransfers(true);
        try {
            const transfersData = await getRecentTransfers(10);
            // transfersData is already an array (AccountTransfer[])
            const projectTransfers = transfersData.filter((t: AccountTransfer) =>
                t.notes?.includes(project?.name || "") ||
                t.from_account_display?.includes(project?.name || "") ||
                t.to_account_display?.includes(project?.name || "")
            );
            setTransfers(projectTransfers);
        } catch (err) {
            console.error("Failed to fetch transfers:", err);
        } finally {
            setLoadingTransfers(false);
        }
    }, [projectId, project?.name]);

    // Fetch form data for edit mode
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

    // Initial fetch
    useEffect(() => {
        fetchProjectDetails();
        fetchRequisitions();
        fetchEntries();
        fetchTransfers();
    }, [fetchProjectDetails, fetchRequisitions, fetchEntries, fetchTransfers]);

    // Handle actions
    const handleApprove = async () => {
        if (!project) return;
        setApproving(true);
        try {
            await approveProject(project.id);
            toast.success("Project approved successfully!");
            await fetchProjectDetails();
        } catch (error) {
            toast.error(`Failed to approve project: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setApproving(false);
        }
    };

    const handleEnd = async () => {
        if (!project) return;
        setEnding(true);
        try {
            await endProject(project.id);
            toast.success("Project ended successfully!");
            await fetchProjectDetails();
        } catch (error) {
            toast.error(`Failed to end project: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setEnding(false);
        }
    };

    const handleRestore = async () => {
        if (!project) return;
        setRestoring(true);
        try {
            await restoreProject(project.id);
            toast.success("Project restored successfully!");
            await fetchProjectDetails();
        } catch (error) {
            toast.error(`Failed to restore project: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setRestoring(false);
        }
    };

    const handleDeleteConfirm = async (reason: string) => {
        if (!project) return;
        setIsDeleting(true);
        try {
            await archiveProject(project.id, reason);
            toast.success("Project deleted successfully! Funds reversed to source.");
            setDeleteDialogOpen(false);
            router.push("/Projects/projects");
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

    // Handle requisition creation
    const handleCreateRequisition = async (data: BudgetRequisitionCreatePayload) => {
        setCreatingRequisition(true);
        try {
            await createRequisition(data);
            toast.success("Requisition created successfully!");
            setShowRequisitionDialog(false);
            await fetchRequisitions();
        } catch (error) {
            toast.error(`Failed to create requisition: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setCreatingRequisition(false);
        }
    };

    // Handle entry creation
    const handleCreateEntry = async (data: ProjectEntryCreatePayload) => {
        setCreatingEntry(true);
        try {
            await createEntry(data);
            toast.success("Entry recorded successfully!");
            setShowEntryDialog(false);
            await fetchEntries();
            await fetchProjectDetails(); // Refresh project balance
        } catch (error) {
            toast.error(`Failed to record entry: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setCreatingEntry(false);
        }
    };

    // Handle edit save
    const handleEditSave = async () => {
        if (!project) return;

        if (!formData.name?.trim()) {
            toast.error("Project name is required");
            return;
        }
        if (!formData.description?.trim()) {
            toast.error("Project description is required");
            return;
        }

        setSaving(true);
        try {
            const updated = await updateProject(project.id, formData);
            setProject(updated);
            setIsEditing(false);
            toast.success("Project updated successfully!");
        } catch (error) {
            toast.error(`Failed to update project: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setSaving(false);
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="w-full min-h-screen bg-background">
                <div className="p-3 md:p-6">
                    <Skeleton className="h-8 w-32 mb-4" />
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-6 w-48 mb-2" />
                            <Skeleton className="h-4 w-32" />
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Skeleton className="h-24 w-full" />
                            <div className="grid grid-cols-2 gap-4">
                                <Skeleton className="h-20 w-full" />
                                <Skeleton className="h-20 w-full" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    // Error state
    if (error || !project) {
        return (
            <div className="w-full min-h-screen bg-background p-3 md:p-6">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardContent className="pt-6 text-center py-12">
                        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                        <h2 className="text-xl font-semibold mb-2">Error Loading Project</h2>
                        <p className="text-muted-foreground mb-4">{error || "Project not found"}</p>
                        <Button asChild>
                            <Link href="/Projects/projects">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Projects
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const isActive = project.is_active;
    const status = project.status;

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.back()}
                                className="rounded-full h-8 w-8 p-0"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <div>
                                <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                    {project.name}
                                </h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <StatusBadge status={status} type="project" />
                                    <span className="text-xs text-muted-foreground">
                                        Created {formatDateTime(project.created_at)}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setRefreshing(true);
                                    Promise.all([fetchProjectDetails(), fetchRequisitions(), fetchEntries(), fetchTransfers()]).finally(() => setRefreshing(false));
                                }}
                                disabled={refreshing}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                                <span className="hidden md:inline">Refresh</span>
                            </Button>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 mt-2">
                        {!isEditing && status === "PENDING" && canApprove && (
                            <Button
                                size="sm"
                                onClick={handleApprove}
                                disabled={approving}
                                className="rounded-full h-8 px-3 text-xs bg-green-600 hover:bg-green-700"
                            >
                                {approving ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCircle className="mr-1 h-3 w-3" />}
                                Approve Project
                            </Button>
                        )}

                        {!isEditing && status === "APPROVED" && isActive && canEnd && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleEnd}
                                disabled={ending}
                                className="rounded-full h-8 px-3 text-xs"
                            >
                                {ending ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                                End Project
                            </Button>
                        )}

                        {!isEditing && status === "DELETED" && canRestore && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleRestore}
                                disabled={restoring}
                                className="rounded-full h-8 px-3 text-xs"
                            >
                                {restoring ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Archive className="mr-1 h-3 w-3" />}
                                Restore Project
                            </Button>
                        )}

                        {!isEditing && canEdit && status !== "DELETED" && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    fetchFormData();
                                    setIsEditing(true);
                                }}
                                className="rounded-full h-8 px-3 text-xs"
                            >
                                <Edit className="mr-1 h-3 w-3" />
                                Edit Project
                            </Button>
                        )}

                        {!isEditing && canDelete && status !== "DELETED" && status !== "COMPLETED" && (
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setDeleteDialogOpen(true)}
                                className="rounded-full h-8 px-3 text-xs"
                            >
                                <Trash2 className="mr-1 h-3 w-3" />
                                Delete
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {isEditing ? (
                    // Edit Mode
                    <ProjectForm
                        initialData={formData}
                        fundingSources={fundingSources}
                        availableUsers={availableUsers}
                        isSubmitting={saving || loadingFormData}
                        onSubmit={handleEditSave}
                        onCancel={() => setIsEditing(false)}
                        isEditing={true}
                    />
                ) : (
                    // View Mode
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                        <TabsList className="flex flex-wrap">
                            <TabsTrigger value="overview" className="text-xs md:text-sm">Overview</TabsTrigger>
                            <TabsTrigger value="ledger" className="text-xs md:text-sm">Ledger / Entries</TabsTrigger>
                            <TabsTrigger value="requisitions" className="text-xs md:text-sm">
                                Budget Requisitions
                                {requisitions.length > 0 && (
                                    <Badge variant="secondary" className="ml-1 text-[10px]">
                                        {requisitions.length}
                                    </Badge>
                                )}
                            </TabsTrigger>
                            <TabsTrigger value="members" className="text-xs md:text-sm">Team Members</TabsTrigger>
                            <TabsTrigger value="transfers" className="text-xs md:text-sm">Transfers</TabsTrigger>
                            <TabsTrigger value="activity" className="text-xs md:text-sm">Activity</TabsTrigger>
                        </TabsList>

                        {/* Overview Tab */}
                        <TabsContent value="overview" className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                {/* Project Details */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">Project Details</CardTitle>
                                        <CardDescription className="text-xs">Basic information about this project</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Description</p>
                                            <p className="text-sm whitespace-pre-wrap">{project.description}</p>
                                        </div>
                                        <Separator />
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-1">Status</p>
                                                <StatusBadge status={status} type="project" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-1">Active</p>
                                                <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
                                                    {isActive ? "Active" : "Inactive"}
                                                </Badge>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Creator Information */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">Creator Information</CardTitle>
                                        <CardDescription className="text-xs">Who created this project</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarFallback className="text-xs">
                                                    {getUserInitials(project.creator)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium text-sm">{project.creator.full_name}</p>
                                                <p className="text-xs text-muted-foreground">{project.creator.email}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Project Account */}
                                {project.account && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base">Project Account</CardTitle>
                                            <CardDescription className="text-xs">Financial details for this project</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-2">
                                                <div className="flex justify-between">
                                                    <span className="text-xs text-muted-foreground">Account Name:</span>
                                                    <span className="text-sm font-medium">{project.account.name}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-xs text-muted-foreground">Current Balance:</span>
                                                    <span className="text-lg font-bold font-mono text-primary">
                                                        {formatCurrency(parseFloat(project.account.balance))}
                                                    </span>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        </TabsContent>

                        {/* Ledger Tab */}
                        <TabsContent value="ledger" className="space-y-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base">Project Ledger</CardTitle>
                                        <CardDescription className="text-xs">
                                            A log of all income and expense events for this project
                                        </CardDescription>
                                    </div>
                                    {status === "APPROVED" && isActive && (
                                        <Button size="sm" onClick={() => setShowEntryDialog(true)} className="h-8 text-xs">
                                            <Plus className="mr-1 h-3 w-3" />
                                            Add Entry
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    {loadingEntries ? (
                                        <div className="flex justify-center py-8">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    ) : entries.length === 0 ? (
                                        <div className="text-center py-8">
                                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                            <h3 className="text-base font-medium mb-1">No Entries Yet</h3>
                                            <p className="text-xs text-muted-foreground">
                                                No income or expense entries have been recorded for this project.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Type</TableHead>
                                                        <TableHead>Title</TableHead>
                                                        <TableHead className="text-right">Amount</TableHead>
                                                        <TableHead>Recorded By</TableHead>
                                                        <TableHead>Date</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {entries.map((entry) => {
                                                        const amount = typeof entry.amount === "string" ? parseFloat(entry.amount) : entry.amount;
                                                        const isIncome = entry.entry_type === "INCOME";
                                                        return (
                                                            <TableRow key={entry.id}>
                                                                <TableCell>
                                                                    <Badge variant={isIncome ? "default" : "secondary"} className="flex items-center gap-1 text-xs">
                                                                        {isIncome ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                                                        {entry.entry_type}
                                                                    </Badge>
                                                                </TableCell>
                                                                <TableCell className="font-medium text-sm">{entry.title}</TableCell>
                                                                <TableCell className={`text-right font-mono text-sm ${isIncome ? "text-green-600" : "text-red-600"}`}>
                                                                    {isIncome ? "+" : "-"}{formatCurrency(amount)}
                                                                </TableCell>
                                                                <TableCell className="text-sm">{entry.created_by.full_name}</TableCell>
                                                                <TableCell className="text-xs text-muted-foreground">
                                                                    {formatDateTime(entry.created_at)}
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Requisitions Tab */}
                        <TabsContent value="requisitions" className="space-y-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base">Budget Requisitions</CardTitle>
                                        <CardDescription className="text-xs">Fund requests for this project</CardDescription>
                                    </div>
                                    {status === "APPROVED" && isActive && (
                                        <Button size="sm" onClick={() => setShowRequisitionDialog(true)} className="h-8 text-xs">
                                            <Plus className="mr-1 h-3 w-3" />
                                            New Requisition
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    {loadingRequisitions ? (
                                        <div className="flex justify-center py-8">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    ) : requisitions.length === 0 ? (
                                        <div className="text-center py-8">
                                            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                            <h3 className="text-base font-medium mb-1">No Requisitions</h3>
                                            <p className="text-xs text-muted-foreground">
                                                No budget requisitions have been created for this project.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Title</TableHead>
                                                        <TableHead className="text-right">Amount</TableHead>
                                                        <TableHead>Status</TableHead>
                                                        <TableHead>Requested By</TableHead>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead className="text-right">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {requisitions.map((req) => {
                                                        const amount = typeof req.requested_amount === "string" ? parseFloat(req.requested_amount) : req.requested_amount;
                                                        return (
                                                            <TableRow key={req.id}>
                                                                <TableCell className="font-medium text-sm">{req.title}</TableCell>
                                                                <TableCell className="text-right font-mono text-sm">
                                                                    {formatCurrency(amount)}
                                                                </TableCell>
                                                                <TableCell>
                                                                    <StatusBadge status={req.status} type="requisition" />
                                                                </TableCell>
                                                                <TableCell className="text-sm">{req.requested_by.full_name}</TableCell>
                                                                <TableCell className="text-xs text-muted-foreground">
                                                                    {formatDateTime(req.created_at)}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() => router.push(`/Projects/requisitions/${req.id}`)}
                                                                    >
                                                                        <Eye className="h-4 w-4" />
                                                                    </Button>
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Members Tab */}
                        <TabsContent value="members" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Team Members</CardTitle>
                                    <CardDescription className="text-xs">People working on this project</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {project.members.length === 0 ? (
                                        <div className="text-center py-8">
                                            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                            <h3 className="text-base font-medium mb-1">No Team Members</h3>
                                            <p className="text-xs text-muted-foreground">
                                                No team members have been assigned to this project yet.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                                            {project.members.map((member) => (
                                                <Card key={member.id} className="bg-muted/30">
                                                    <CardContent className="pt-4">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar>
                                                                <AvatarFallback className="text-xs">
                                                                    {getUserInitials(member)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-medium text-sm">
                                                                    {member.full_name || `${member.first_name} ${member.last_name}`.trim()}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">{member.email}</p>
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

                        {/* Transfers Tab */}
                        <TabsContent value="transfers" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Recent Transfers</CardTitle>
                                    <CardDescription className="text-xs">Fund movements involving this project</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {loadingTransfers ? (
                                        <div className="flex justify-center py-8">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    ) : transfers.length === 0 ? (
                                        <div className="text-center py-8">
                                            <Send className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                            <h3 className="text-base font-medium mb-1">No Transfers</h3>
                                            <p className="text-xs text-muted-foreground">
                                                No fund transfers have been recorded for this project.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>From</TableHead>
                                                        <TableHead>To</TableHead>
                                                        <TableHead className="text-right">Amount</TableHead>
                                                        <TableHead>Notes</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {transfers.map((transfer) => (
                                                        <TableRow key={transfer.id}>
                                                            <TableCell className="text-xs">{formatDateTime(transfer.date)}</TableCell>
                                                            <TableCell className="text-sm">{transfer.from_account_display}</TableCell>
                                                            <TableCell className="text-sm">{transfer.to_account_display}</TableCell>
                                                            <TableCell className="text-right font-mono text-sm font-medium">
                                                                {formatCurrency(parseFloat(transfer.amount))}
                                                            </TableCell>
                                                            <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                                                                {transfer.notes || "-"}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Activity Tab */}
                        <TabsContent value="activity" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Project Activity</CardTitle>
                                    <CardDescription className="text-xs">Recent changes and updates</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        <div className="border-l-2 border-primary pl-4 py-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-sm">Project Created</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {formatDateTime(project.created_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Created by {project.creator.full_name}
                                            </p>
                                        </div>

                                        <div className="border-l-2 border-muted pl-4 py-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-sm">Last Updated</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {formatDateTime(project.updated_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Project details were last modified
                                            </p>
                                        </div>

                                        {entries.length > 0 && (
                                            <div className="border-l-2 border-green-500 pl-4 py-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium text-sm">Recent Entry</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDateTime(entries[0].created_at)}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {entries[0].entry_type}: {entries[0].title} - {formatCurrency(parseFloat(entries[0].amount as string))}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                )}
            </div>

            {/* Dialogs */}
            <RequisitionFormDialog
                open={showRequisitionDialog}
                onOpenChange={setShowRequisitionDialog}
                projectId={project.id}
                onSubmit={handleCreateRequisition}
                isSubmitting={creatingRequisition}
            />

            <EntryFormDialog
                open={showEntryDialog}
                onOpenChange={setShowEntryDialog}
                projectId={project.id}
                onSubmit={handleCreateEntry}
                isSubmitting={creatingEntry}
            />

            <DeleteProjectDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                projectName={project.name}
                isDeleting={isDeleting}
                onConfirm={handleDeleteConfirm}
            />
        </div>
    );
}