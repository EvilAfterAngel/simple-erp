// app/punch/page.tsx
'use client';
import { z } from 'zod';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode, QrcodeSuccessCallback } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Toaster, toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Scan, Clock, Coffee, LogOut, Camera, CameraOff, ArrowLeft } from 'lucide-react';
import QrScanner, { QrScannerHandle } from './QrScanner';
import { performUniversalKioskAction } from './actions/punchActions'; 
import { KioskAction, UniversalKioskRequest } from './types/punchTypes';

// --- Types for QR Code Data ---
const qrCodeDataSchema = z.object({
  uid: z.string(),
  branch_id: z.number().int().positive(),
});
type QRCodeData = z.infer<typeof qrCodeDataSchema>;

export default function KioskPunchPage() {
  const [selectedAction, setSelectedAction] = useState<KioskAction | null>(null);
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const scannerRef = useRef<QrScannerHandle>(null);

  useEffect(() => {
    Html5Qrcode.getCameras()
      .then(devices => setHasCamera(!!(devices && devices.length > 0)))
      .catch(err => {
        console.error("Camera check failed:", err);
        setHasCamera(false);
        setCameraError('Failed to access camera. Please grant permission in your browser settings.');
      });
  }, []);

  const resetPage = useCallback(() => {
    setSelectedAction(null);
    setMessage('');
    setIsLoading(false);
    if (scannerRef.current) {
      scannerRef.current.stopScanner();
    }
  }, []);

  // Simplified version without Promise return
const showToast = (type: 'success' | 'error' | 'info', title: string, description?: string) => {
  const options = {
    description,
    duration: type === 'error' ? 7000 : 5000,
  };
  
  if (type === 'success') toast.success(title, options);
  else if (type === 'error') toast.error(title, options);
  else toast.info(title, options);
};

  const handleScanSuccess: QrcodeSuccessCallback = useCallback(async (decodedText, decodedResult) => {
    if (isLoading || !selectedAction) return;

    setIsLoading(true);
    setMessage('');

    try {
      const qrData: QRCodeData = qrCodeDataSchema.parse(JSON.parse(decodedText));
      
      setMessage(`Processing ${selectedAction.replace('_', ' ')}...`);
      const payload: UniversalKioskRequest = {
        uid: qrData.uid,
        branch_id: qrData.branch_id,
        action: selectedAction,
      };
      
      const response = await performUniversalKioskAction(payload);
      
      // Show success toast and wait for user to click OK
      await showToast(
        'success', 
        `${response.action.replace('_', ' ').toUpperCase()} Successful`,
        `${response.employee_name} has been ${response.action.replace('_', ' ')}ed successfully!`
      );
      
      // Reset the page after toast is dismissed
      resetPage();

    } catch (error: any) {
      console.error('Scan or Action Error:', error);
      
      let toastTitle = 'Error';
      let toastDescription = 'An unknown error occurred.';
      
      if (error instanceof z.ZodError) {
        toastTitle = 'Invalid QR Code';
        toastDescription = 'Please use a valid employee ID card.';
      } else if (error.message?.includes('already clocked in')) {
        toastTitle = 'Already Clocked In';
        toastDescription = 'This employee is already clocked in.';
      } else if (error.message?.includes('not clocked in')) {
        toastTitle = 'Not Clocked In';
        toastDescription = 'This employee is not currently clocked in.';
      } else if (error.message?.includes('break')) {
        toastTitle = 'Break Error';
        toastDescription = error.message;
      } else {
        toastDescription = error.message || 'Failed to process request.';
      }
      
      // Show error toast and wait for user to click OK
      await showToast('error', toastTitle, toastDescription);
      
      // Reset the page after toast is dismissed
      resetPage();
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, selectedAction, showToast, resetPage]);

  const handleScanError = useCallback((errorMessage: string, error: any) => {
    console.warn(`QR Scanner Warning: ${errorMessage}`, error);
    if (errorMessage.toLowerCase().includes('permission') || errorMessage.toLowerCase().includes('no camera')) {
      setCameraError(`Camera Initialization Failed: Please grant permission and ensure a camera is connected.`);
      setSelectedAction(null);
    }
  }, []);

  const handleScanTimeout = useCallback(() => {
    showToast('error', 'Camera Timeout', 'Please try scanning again.');
    setSelectedAction(null);
  }, [showToast]);

  const startScannerForAction = (action: KioskAction) => {
    setCameraError(null);
    setMessage(`Please scan QR code for ${action.replace('_', ' ')}...`);
    setSelectedAction(action);
    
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
    { 
      action: 'clock_in' as KioskAction, 
      label: 'Clock In', 
      description: 'Start your work shift',
      icon: <Clock className="h-5 w-5" />,
      variant: 'default' as const,
      color: 'bg-green-500 hover:bg-green-600'
    },
    { 
      action: 'clock_out' as KioskAction, 
      label: 'Clock Out', 
      description: 'End your work shift',
      icon: <LogOut className="h-5 w-5" />,
      variant: 'default' as const,
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    { 
      action: 'start_break' as KioskAction, 
      label: 'Start Break', 
      description: 'Begin your break time',
      icon: <Coffee className="h-5 w-5" />,
      variant: 'secondary' as const,
      color: 'bg-amber-500 hover:bg-amber-600'
    },
    { 
      action: 'end_break' as KioskAction, 
      label: 'End Break', 
      description: 'Return from break',
      icon: <Coffee className="h-5 w-5" />,
      variant: 'secondary' as const,
      color: 'bg-purple-500 hover:bg-purple-600'
    },
  ];

  if (hasCamera === null) {
    return (
      <div className="container mx-auto p-4 max-w-4xl flex flex-col min-h-screen justify-center">
        <Card className="shadow-lg">
          <CardHeader className="text-center pb-2">
            <Skeleton className="h-8 w-40 mx-auto mb-2" />
            <Skeleton className="h-5 w-60 mx-auto" />
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-4xl flex flex-col min-h-screen justify-center">
      <Toaster 
        position="top-center" 
        expand={true}
        closeButton={true}
        visibleToasts={1}
        toastOptions={{
          classNames: {
            toast: 'w-full max-w-md mx-auto',
            title: 'text-lg font-semibold',
            description: 'text-sm opacity-90',
          },
        }}
      />
      
      <Card className="shadow-lg border-0">
        <CardHeader className="text-center pb-2">
          <div className="flex items-center justify-center mb-2">
            <Scan className="h-8 w-8 mr-2 text-primary" />
            <CardTitle className="text-3xl font-bold">Kiosk Punch System</CardTitle>
          </div>
          <p className="text-muted-foreground">Scan your employee QR code to record your attendance</p>
        </CardHeader>
        
        <CardContent className="p-6">
          {message && (
            <Alert
              variant={message.toLowerCase().includes('error') ? 'destructive' : 'default'}
              className={`mb-6 transition-all duration-300 ${message.toLowerCase().includes('successful') ? 'border-green-500 bg-green-50 text-green-800' : ''}`}
            >
              <AlertTitle className="flex items-center">
                {message.toLowerCase().includes('error') ? (
                  <>⚠️ Error</>
                ) : isLoading ? (
                  <>⏳ Processing...</>
                ) : (
                  <>📋 Status</>
                )}
              </AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}

          {isScannerActive ? (
            <div className="space-y-4">
              <div className="relative">
                <div className="w-full h-[400px] border-2 border-dashed border-primary/20 rounded-xl overflow-hidden relative">
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <div className="border-2 border-primary/50 border-dashed rounded-xl w-64 h-64 flex items-center justify-center">
                      <div className="w-56 h-56 border border-primary/30 border-dashed rounded-lg" />
                    </div>
                  </div>
                  <QrScanner 
                    ref={scannerRef}
                    onScanSuccess={handleScanSuccess} 
                    onScanError={handleScanError}
                    onTimeout={handleScanTimeout}
                  />
                </div>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <Badge variant="secondary" className="py-1 px-3 bg-black/70 text-white">
                    <Camera className="h-3 w-3 mr-1" />
                    Scanning...
                  </Badge>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  variant="outline" 
                  onClick={cancelScan} 
                  className="flex-1 gap-2"
                  disabled={isLoading}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Cancel Scan
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => scannerRef.current?.startScanner()} 
                  className="flex-1 gap-2"
                  disabled={isLoading}
                >
                  <Camera className="h-4 w-4" />
                  Restart Scanner
                </Button>
              </div>
              
              <div className="text-center text-sm text-muted-foreground mt-2">
                Position the QR code within the frame to scan
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <Tabs defaultValue="punch" className="w-full">
                <TabsList className="grid grid-cols-2 mb-6">
                  <TabsTrigger value="punch" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Time Punch
                  </TabsTrigger>
                  <TabsTrigger value="break" className="flex items-center gap-2">
                    <Coffee className="h-4 w-4" />
                    Break Time
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="punch">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {buttonConfig.filter(b => b.action.includes('clock')).map(({ action, label, description, icon, variant, color }) => (
                      <Button
                        key={action}
                        onClick={() => startScannerForAction(action)}
                        className={`h-auto py-6 flex flex-col gap-2 ${color} text-white`}
                        disabled={!hasCamera || isLoading}
                        variant={variant}
                      >
                        <div className="text-2xl">{icon}</div>
                        <span className="text-lg font-semibold">{label}</span>
                        <span className="text-sm font-normal opacity-90">{description}</span>
                      </Button>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="break">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {buttonConfig.filter(b => b.action.includes('break')).map(({ action, label, description, icon, variant, color }) => (
                      <Button
                        key={action}
                        onClick={() => startScannerForAction(action)}
                        className={`h-auto py-6 flex flex-col gap-2 ${color} text-white`}
                        disabled={!hasCamera || isLoading}
                        variant={variant}
                      >
                        <div className="text-2xl">{icon}</div>
                        <span className="text-lg font-semibold">{label}</span>
                        <span className="text-sm font-normal opacity-90">{description}</span>
                      </Button>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
              
              {!hasCamera && (
                <Alert variant="destructive" className="animate-pulse">
                  <CameraOff className="h-4 w-4" />
                  <AlertTitle>Camera Not Available</AlertTitle>
                  <AlertDescription>
                    {cameraError || 'No camera detected. Please check your device has a working camera and permissions are granted.'}
                  </AlertDescription>
                </Alert>
              )}
              
              {hasCamera && cameraError && (
                <Alert variant="destructive">
                  <CameraOff className="h-4 w-4" />
                  <AlertTitle>Camera Error</AlertTitle>
                  <AlertDescription>{cameraError}</AlertDescription>
                </Alert>
              )}
              
              <div className="text-center text-sm text-muted-foreground pt-4 border-t">
                <p>Ensure your employee QR code is clearly visible when scanning</p>
                <p className="mt-1">For assistance, please contact HR</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}