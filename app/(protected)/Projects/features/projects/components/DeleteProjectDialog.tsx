// Projects/features/projects/components/DeleteProjectDialog.tsx
"use client";

import { useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";

interface DeleteProjectDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    projectName: string;
    isDeleting: boolean;
    onConfirm: (reason: string) => Promise<void>;
}

export function DeleteProjectDialog({
    open,
    onOpenChange,
    projectName,
    isDeleting,
    onConfirm,
}: DeleteProjectDialogProps) {
    const [deleteReason, setDeleteReason] = useState("");

    const handleConfirm = async () => {
        await onConfirm(deleteReason);
        setDeleteReason("");
    };

    const handleOpenChange = (newOpen: boolean) => {
        if (!newOpen) {
            setDeleteReason("");
        }
        onOpenChange(newOpen);
    };

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent className="w-[95%] max-w-md rounded-lg p-4">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-destructive text-base">
                        <AlertCircle className="h-4 w-4" />
                        Delete Project
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm">
                        Are you sure you want to delete <span className="font-semibold">{projectName}</span>?
                        This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-3 py-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="delete-reason" className="text-xs text-destructive">
                            Reason for deletion <span className="text-destructive">*</span>
                        </Label>
                        <Textarea
                            id="delete-reason"
                            placeholder="Provide a reason..."
                            value={deleteReason}
                            onChange={(e) => setDeleteReason(e.target.value)}
                            disabled={isDeleting}
                            required
                            className="text-sm min-h-[80px]"
                        />
                    </div>
                </div>
                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                    <AlertDialogCancel disabled={isDeleting} className="h-9 text-sm">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleConfirm}
                        className="bg-destructive hover:bg-destructive/90 h-9 text-sm"
                        disabled={isDeleting || !deleteReason.trim()}
                    >
                        {isDeleting && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                        Delete Project
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}