// payroll-management/core/components/DeleteConfirmDialog.tsx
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
import { Loader2, AlertCircle } from "lucide-react";
import { useState } from "react";

interface DeleteConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    entityName: string;
    isDeleting: boolean;
    requireReason?: boolean;
    onConfirm: (reason?: string) => Promise<void>;
}

export function DeleteConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    entityName,
    isDeleting,
    requireReason = true,
    onConfirm
}: DeleteConfirmDialogProps) {
    const [reason, setReason] = useState("");

    const handleConfirm = async () => {
        await onConfirm(requireReason ? reason : undefined);
        setReason("");
    };

    const handleOpenChange = (newOpen: boolean) => {
        if (!newOpen) setReason("");
        onOpenChange(newOpen);
    };

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogContent className="w-[95%] max-w-md rounded-lg p-4">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-destructive text-base">
                        <AlertCircle className="h-4 w-4" />
                        {title}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm">
                        {description} <span className="font-semibold">{entityName}</span>?
                        This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {requireReason && (
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="delete-reason" className="text-xs text-destructive">
                                Reason for deletion <span className="text-destructive">*</span>
                            </Label>
                            <Textarea
                                id="delete-reason"
                                placeholder="Please provide a reason..."
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                disabled={isDeleting}
                                required
                                className="text-sm min-h-[80px]"
                            />
                        </div>
                    </div>
                )}

                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                    <AlertDialogCancel disabled={isDeleting} className="h-9 text-sm">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleConfirm}
                        className="bg-destructive hover:bg-destructive/90 h-9 text-sm"
                        disabled={isDeleting || (requireReason && !reason.trim())}
                    >
                        {isDeleting && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}