// app\(protected)\HR\AttendanceDevice\KeyDisplayDialog.tsx
'use client';

import React from 'react';
import { toast } from 'sonner';
import { Copy, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface KeyDisplayDialogProps {
    isOpen: boolean;
    onClose: () => void;
    apiKey: string;
    secretKey: string;
}

export function KeyDisplayDialog({ isOpen, onClose, apiKey, secretKey }: KeyDisplayDialogProps) {
    
    const handleCopy = (text: string, type: string) => {
        navigator.clipboard.writeText(text);
        toast.success(`${type} copied to clipboard!`);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Kiosk Keys Regenerated</DialogTitle>
                    <DialogDescription>
                        The API keys have been successfully regenerated. Please configure your device immediately.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 my-4">
                    <div>
                        <label className="text-sm font-medium">API Key (Public)</label>
                        <div className="flex items-center gap-2">
                            <p className="font-mono text-xs p-2 bg-muted rounded-md flex-grow">{apiKey}</p>
                            <Button variant="outline" size="icon" onClick={() => handleCopy(apiKey, 'API Key')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                     <div>
                        <label className="text-sm font-medium">Secret Key (Confidential)</label>
                        <div className="flex items-center gap-2">
                            <p className="font-mono text-xs p-2 bg-muted rounded-md flex-grow">{secretKey}</p>
                            <Button variant="outline" size="icon" onClick={() => handleCopy(secretKey, 'Secret Key')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <div className="p-3 bg-destructive/10 text-destructive border border-destructive/50 rounded-md text-sm flex items-start gap-2">
                         <AlertTriangle className="h-5 w-5 mt-0.5" />
                        <div>
                            <p className="font-bold">Important Security Notice</p>
                            <p>The Secret Key is only shown once. After you close this dialog, you will not be able to see it again. Store it securely.</p>
                        </div>
                    </div>
                </div>
                <Button onClick={onClose}>I have copied the keys</Button>
            </DialogContent>
        </Dialog>
    );
}