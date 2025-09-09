// app/kiosk/page.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode, QrcodeSuccessCallback } from 'html5-qrcode';
import { z, ZodIssue } from 'zod';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import QrScanner, { QrScannerHandle } from './QrScanner';
import { KioskAction, KioskActionRequest, KioskCredentials } from '../HR-Department/types/kioskTypes';
import { getKioskDeviceByBranch, performKioskAction } from '../HR-Department/actions/kioskActions';

// --- Types for QR Code Data ---
const qrCodeDataSchema = z.object({
  uid: z.string().uuid(),
  branch_id: z.number().int().positive(),
});
type QRCodeData = z.infer<typeof qrCodeDataSchema>;

export default function KioskPunchPage() {
  // --- State ---
  const [selectedAction, setSelectedAction] = useState<KioskAction | null>(null);
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [scannerKey, setScannerKey] = useState<number>(0); // Key to force scanner remount

  const scannerRef = useRef<QrScannerHandle>(null);
  const currentKioskCredentials = useRef<KioskCredentials | null>(null);

  useEffect(() => {
    Html5Qrcode.getCameras()
      .then(devices => {
        if (devices && devices.length > 0) {
          setHasCamera(true);
        } else {
          setHasCamera(false);
          setCameraError('No cameras found. Please connect a camera and grant permissions.');
        }
      })
      .catch(err => {
        console.error('Camera check failed:', err);
        setHasCamera(false);
        let userMessage = 'Failed to access camera.';
        if (err.message.includes('permission')) {
          userMessage = 'Camera permission denied. Please grant access in your browser settings.';
        }
        setCameraError(userMessage);
      });
  }, []);

  const handleScanSuccess: QrcodeSuccessCallback = useCallback(async (decodedText, decodedResult) => {
    if (isLoading || !selectedAction) return;

    setIsLoading(true);

    try {
      const qrData: QRCodeData = qrCodeDataSchema.parse(JSON.parse(decodedText));
      
      setMessage(`QR Scanned. User: ${qrData.uid}. Finding kiosk for branch ${qrData.branch_id}...`);

      const credentials = await getKioskDeviceByBranch(qrData.branch_id);
      currentKioskCredentials.current = credentials;

      const payload: KioskActionRequest = {
        uid: qrData.uid,
        action: selectedAction,
      };

      const response = await performKioskAction(payload, credentials);

      if (response.status === 'success') {
        setMessage(`${response.action} successful for ${response.employee_name}!`);
      } else {
        setMessage(`Action failed: ${response.status}`);
      }
    } catch (error: any) {
      console.error('Scan or Action Error:', error);
      let errorMessage = 'An unknown error occurred.';
      if (error instanceof z.ZodError) {
        errorMessage = `Invalid QR code data: ${error.issues.map((e: ZodIssue) => e.message).join(', ')}`;
      } else if (error.message.startsWith("API Error") || error.message.includes("Failed to") || error.message.includes("Could not find")) {
        errorMessage = error.message;
      } else {
        errorMessage = `Error: ${error.message || 'An unknown error occurred'}`;
      }
      setMessage(errorMessage);
    } finally {
      setIsLoading(false);
      setSelectedAction(null);
      currentKioskCredentials.current = null;
    }
  }, [isLoading, selectedAction]);

  const handleScanError = useCallback((errorMessage: string, error: any) => {
    console.warn(`QR Scanner Warning: ${errorMessage}`, error);

    // Check for critical initialization failure messages
    if (errorMessage.toLowerCase().includes('notfounderror') || 
        errorMessage.toLowerCase().includes('notallowederror') ||
        errorMessage.toLowerCase().includes('permission') ||
        errorMessage.toLowerCase().includes('no camera')) 
    {
      setCameraError(`Camera Initialization Failed: ${errorMessage}`);
      setSelectedAction(null);
    }
  }, []);

  const handleScanTimeout = useCallback(() => {
    setMessage('Camera timeout - Please scan your QR code within 30 seconds');
    setSelectedAction(null);
  }, []);

  const startScannerForAction = async (action: KioskAction) => {
    setCameraError(null); // Clear any previous camera errors
    setMessage(`Please scan QR code for ${action.replace('_', ' ')}... (30 seconds)`);
    setSelectedAction(action);
    
    // Wait a moment for the scanner to render before starting it
    setTimeout(() => {
      if (scannerRef.current) {
        scannerRef.current.startScanner();
      }
    }, 100);
  };

  const cancelScan = async () => {
    if (scannerRef.current) {
      await scannerRef.current.stopScanner();
    }
    setMessage('');
    setSelectedAction(null);
  };

  const isScannerActive = selectedAction !== null;

  const buttonConfig = [
    { action: 'clock_in' as KioskAction, label: 'Clock In', variant: 'default' as const },
    { action: 'clock_out' as KioskAction, label: 'Clock Out', variant: 'default' as const },
    { action: 'start_break' as KioskAction, label: 'Start Break', variant: 'secondary' as const },
    { action: 'end_break' as KioskAction, label: 'End Break', variant: 'secondary' as const },
  ];

  if (hasCamera === null) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <Card className="border rounded-lg overflow-hidden">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold">
              <Skeleton className="h-6 w-1/2" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">Kiosk Actions</CardTitle>
        </CardHeader>
        
        <CardContent className="p-6">
          {message && (
            <Alert
              variant={
                message.toLowerCase().includes('error') ||
                message.toLowerCase().includes('failed') ||
                message.toLowerCase().includes('invalid') ||
                message.toLowerCase().includes('timeout') ||
                cameraError
                  ? 'destructive'
                  : message.toLowerCase().includes('successful')
                  ? 'default' 
                  : 'default'
              }
              className={`mb-6 ${message.toLowerCase().includes('successful') ? 'border-green-500 text-green-700' : ''}`}
            >
              <AlertTitle>
                {message.toLowerCase().includes('successful') ? 'Success' : 
                 message.toLowerCase().includes('error') ? 'Error' : 'Info'}
              </AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}

          {isScannerActive ? (
            <div className="space-y-4">
              <div className="w-full h-[500px] border rounded-lg overflow-hidden relative">
                <QrScanner 
                  ref={scannerRef}
                  key={scannerKey}
                  onScanSuccess={handleScanSuccess} 
                  onScanError={handleScanError}
                  onTimeout={handleScanTimeout}
                />
              </div>
              <Button
                variant="outline"
                onClick={cancelScan}
                className="w-full"
              >
                Cancel Scan
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {buttonConfig.map(({ action, label, variant }) => (
                  <Button
                    key={action}
                    onClick={() => startScannerForAction(action)}
                    className="w-full h-16 text-lg"
                    disabled={!hasCamera || isLoading}
                    variant={variant}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              
              {cameraError && (
                <Alert variant="destructive">
                  <AlertTitle>Camera Error</AlertTitle>
                  <AlertDescription>{cameraError}</AlertDescription>
                </Alert>
              )}

              {!hasCamera && (
                <Alert variant="destructive">
                  <AlertTitle>No Camera Available</AlertTitle>
                  <AlertDescription>
                    Please ensure you have a camera connected and have granted camera permissions to this website.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}