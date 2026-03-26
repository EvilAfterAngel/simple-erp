// payroll-management/core/components/RestoreConfirmDialog.tsx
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
import { Loader2, RefreshCw } from "lucide-react";

interface RestoreConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    entityName: string;
    isRestoring: boolean;
    onConfirm: () => Promise<void>;
}

export function RestoreConfirmDialog({
    open,
    onOpenChange,
    entityName,
    isRestoring,
    onConfirm
}: RestoreConfirmDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="w-[95%] max-w-md rounded-lg p-4">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-amber-600 text-base">
                        <RefreshCw className="h-4 w-4" />
                        Restore {entityName}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm">
                        Are you sure you want to restore <span className="font-semibold">{entityName}</span>?
                        This will make it active again.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                    <AlertDialogCancel disabled={isRestoring} className="h-9 text-sm">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        className="bg-amber-600 hover:bg-amber-700 h-9 text-sm"
                        disabled={isRestoring}
                    >
                        {isRestoring && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                        Restore
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}