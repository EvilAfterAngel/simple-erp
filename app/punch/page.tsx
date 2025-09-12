'use client';
import { z } from 'zod';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode, QrcodeSuccessCallback } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Scan, Clock, Coffee, LogOut, Camera, CameraOff, ArrowLeft, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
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
  const [alertDialog, setAlertDialog] = useState<{
    open: boolean;
    type: 'success' | 'error';
    title: string;
    description: string;
    countdown: number;
  }>({ 
    open: false, 
    type: 'success', 
    title: '', 
    description: '',
    countdown: 0
  });
  
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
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

  // Cleanup countdown on unmount
  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  const resetPage = useCallback(() => {
    setSelectedAction(null);
    setMessage('');
    setIsLoading(false);
    if (scannerRef.current) {
      scannerRef.current.stopScanner();
    }
  }, []);

  const showAlertDialog = useCallback((type: 'success' | 'error', title: string, description: string) => {
    setAlertDialog({
      open: true,
      type,
      title,
      description,
      countdown: 10 // 10 seconds countdown
    });

    // Start countdown timer
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }

    countdownRef.current = setInterval(() => {
      setAlertDialog(prev => {
        if (prev.countdown <= 1) {
          if (countdownRef.current) {
            clearInterval(countdownRef.current);
          }
          resetPage();
          return { ...prev, open: false };
        }
        return { ...prev, countdown: prev.countdown - 1 };
      });
    }, 1000);
  }, [resetPage]);

  const handleCloseAlertDialog = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }
    setAlertDialog(prev => ({ ...prev, open: false }));
    resetPage();
  }, [resetPage]);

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
      
      // Show success alert dialog
      showAlertDialog(
        'success', 
        `${response.action.replace('_', ' ').toUpperCase()} Successful`,
        `${response.employee_name} has been ${response.action.replace('_', ' ')}ed successfully!`
      );

    } catch (error: any) {
      console.error('Scan or Action Error:', error);
      
      let alertTitle = 'Error';
      let alertDescription = 'An unknown error occurred.';
      
      if (error instanceof z.ZodError) {
        alertTitle = 'Invalid QR Code';
        alertDescription = 'Please use a valid employee ID card.';
      } else if (error.message?.includes('already clocked in')) {
        alertTitle = 'Already Clocked In';
        alertDescription = 'This employee is already clocked in.';
      } else if (error.message?.includes('not clocked in')) {
        alertTitle = 'Not Clocked In';
        alertDescription = 'This employee is not currently clocked in.';
      } else if (error.message?.includes('break')) {
        alertTitle = 'Break Error';
        alertDescription = error.message;
      } else {
        alertDescription = error.message || 'Failed to process request.';
      }
      
      // Show error alert dialog
      showAlertDialog('error', alertTitle, alertDescription);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, selectedAction, showAlertDialog]);

  const handleScanError = useCallback((errorMessage: string, error: any) => {
    console.warn(`QR Scanner Warning: ${errorMessage}`, error);
    if (errorMessage.toLowerCase().includes('permission') || errorMessage.toLowerCase().includes('no camera')) {
      setCameraError(`Camera Initialization Failed: Please grant permission and ensure a camera is connected.`);
      setSelectedAction(null);
    }
  }, []);

  const handleScanTimeout = useCallback(() => {
    showAlertDialog('error', 'Camera Timeout', 'Please try scanning again.');
    setSelectedAction(null);
  }, [showAlertDialog]);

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

  // Get status color for badge
  const getStatusColor = () => {
    if (isLoading) return "bg-yellow-500";
    if (message.toLowerCase().includes('successful')) return "bg-green-500";
    if (message.toLowerCase().includes('error')) return "bg-red-500";
    if (isScannerActive) return "bg-blue-500";
    return "bg-gray-500";
  };

  // Get status icon
  const getStatusIcon = () => {
    if (isLoading) return <AlertCircle className="h-5 w-5" />;
    if (message.toLowerCase().includes('successful')) return <CheckCircle className="h-5 w-5" />;
    if (message.toLowerCase().includes('error')) return <XCircle className="h-5 w-5" />;
    if (isScannerActive) return <Camera className="h-5 w-5" />;
    return <Scan className="h-5 w-5" />;
  };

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
      {/* Alert Dialog for Success/Error Messages */}
      <AlertDialog open={alertDialog.open} onOpenChange={(open) => {
        if (!open) handleCloseAlertDialog();
      }}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className={`flex items-center gap-2 ${
              alertDialog.type === 'success' ? 'text-green-600' : 'text-red-600'
            }`}>
              {alertDialog.type === 'success' ? (
                <CheckCircle className="h-6 w-6" />
              ) : (
                <XCircle className="h-6 w-6" />
              )}
              {alertDialog.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
              {alertDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={handleCloseAlertDialog}
              className={`${
                alertDialog.type === 'success' 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-red-600 hover:bg-red-700'
              } text-white`}
            >
              OK ({alertDialog.countdown}s)
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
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
            <div className="space-y-6">
              {/* Status Badge - Larger and more prominent */}
              <div className="flex justify-center">
                <Badge 
                  className={`${getStatusColor()} text-white py-3 px-6 text-xl font-medium flex items-center gap-3`}
                >
                  {getStatusIcon()}
                  {isLoading ? "Processing" : 
                   message.toLowerCase().includes('successful') ? "Success" :
                   message.toLowerCase().includes('error') ? "Error" : "Scanning"}
                </Badge>
              </div>
              
              {/* Larger Scanner Area */}
              <div className="relative">
                <div className="w-full h-[500px] border-4 border-dashed border-primary/30 rounded-2xl overflow-hidden relative bg-gray-900">
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <div className="border-4 border-dashed border-white rounded-2xl w-80 h-80 flex items-center justify-center">
                      <div className="w-64 h-64 border-2 border-white/50 border-dashed rounded-xl flex items-center justify-center">
                        <Scan className="h-16 w-16 text-white/70" />
                      </div>
                    </div>
                  </div>
                  <QrScanner 
                    ref={scannerRef}
                    onScanSuccess={handleScanSuccess} 
                    onScanError={handleScanError}
                    onTimeout={handleScanTimeout}
                  />
                </div>
                <div className="absolute bottom-6 left-0 right-0 flex justify-center">
                  <Badge variant="secondary" className="py-2 px-4 bg-black/70 text-white text-lg">
                    <Camera className="h-4 w-4 mr-2" />
                    {message || "Scanning for QR code..."}
                  </Badge>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  variant="outline" 
                  onClick={cancelScan} 
                  className="flex-1 gap-3 py-6 text-lg"
                  disabled={isLoading}
                  size="lg"
                >
                  <ArrowLeft className="h-5 w-5" />
                  Cancel Scan
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => scannerRef.current?.startScanner()} 
                  className="flex-1 gap-3 py-6 text-lg"
                  disabled={isLoading}
                  size="lg"
                >
                  <Camera className="h-5 w-5" />
                  Restart Scanner
                </Button>
              </div>
              
              <div className="text-center text-base text-muted-foreground mt-2">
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
                        className={`h-auto py-8 flex flex-col gap-3 ${color} text-white`}
                        disabled={!hasCamera || isLoading}
                        variant={variant}
                      >
                        <div className="text-3xl">{icon}</div>
                        <span className="text-xl font-bold">{label}</span>
                        <span className="text-base font-normal opacity-90">{description}</span>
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
                        className={`h-auto py-8 flex flex-col gap-3 ${color} text-white`}
                        disabled={!hasCamera || isLoading}
                        variant={variant}
                      >
                        <div className="text-3xl">{icon}</div>
                        <span className="text-xl font-bold">{label}</span>
                        <span className="text-base font-normal opacity-90">{description}</span>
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