// app/punch/QrScanner.tsx
'use client';

import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { Html5Qrcode, QrcodeSuccessCallback } from 'html5-qrcode';
import React from 'react';

const SCANNER_CONTAINER_ID = 'qr-scanner-container';

type ScannerErrorCallback = (errorMessage: string, error: any) => void;

interface QrScannerProps {
  onScanSuccess: QrcodeSuccessCallback;
  onScanError: ScannerErrorCallback;
  onTimeout?: () => void;
}

export interface QrScannerHandle {
  startScanner: () => Promise<void>;
  stopScanner: () => Promise<void>;
}

const QrScanner = forwardRef<QrScannerHandle, QrScannerProps>(
  ({ onScanSuccess, onScanError, onTimeout }, ref) => {
    const scannerInstanceRef = useRef<Html5Qrcode | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const [timeLeft, setTimeLeft] = useState<number>(30);
    const [isScanning, setIsScanning] = useState<boolean>(false);

    // Clean up function
    const cleanupScanner = async () => {
      if (scannerInstanceRef.current) {
        try {
          if (scannerInstanceRef.current.getState() === 2) { // SCANNING state
            await scannerInstanceRef.current.stop();
          }
          await scannerInstanceRef.current.clear();
        } catch (err) {
          console.error('Error cleaning up scanner:', err);
        } finally {
          scannerInstanceRef.current = null;
          setIsScanning(false);
        }
      }
    };

    // Clear timer function
    const clearTimer = () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    // Start the 30-second countdown timer
    const startTimer = () => {
      setTimeLeft(30);
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearTimer();
            cleanupScanner();
            if (onTimeout) {
              onTimeout();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    };

    // Initialize camera and start scanning
    const startScanner = async () => {
      try {
        // Clean up any existing scanner first
        await cleanupScanner();
        clearTimer();

        const scanner = new Html5Qrcode(SCANNER_CONTAINER_ID);
        scannerInstanceRef.current = scanner;

        // Get available cameras
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error('No cameras found');
        }

        // Use the back camera if available, otherwise use the first camera
        const cameraId = cameras.find(camera => 
          camera.label.toLowerCase().includes('back') || 
          camera.label.toLowerCase().includes('environment')
        )?.id || cameras[0].id;

        // Start scanning with the selected camera
        await scanner.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText, decodedResult) => {
            clearTimer();
            cleanupScanner();
            onScanSuccess(decodedText, decodedResult);
          },
          (errorMessage, error) => {
            // Only report critical errors, not frame-by-frame scan failures
            if (errorMessage.toLowerCase().includes('notfounderror') || 
                errorMessage.toLowerCase().includes('notallowederror') ||
                errorMessage.toLowerCase().includes('permission')) {
              onScanError(errorMessage, error);
            }
          }
        );

        setIsScanning(true);
        startTimer();

      } catch (error: any) {
        console.error('Camera initialization failed:', error);
        onScanError(error.message || 'Failed to initialize camera', error);
        setIsScanning(false);
      }
    };

    const stopScanner = async () => {
      clearTimer();
      await cleanupScanner();
    };

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      startScanner,
      stopScanner
    }));

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        clearTimer();
        cleanupScanner();
      };
    }, []);

    return (
      <div className="relative w-full h-full">
        {isScanning && (
          <div className="absolute top-2 right-2 z-10 bg-black bg-opacity-70 text-white px-3 py-1 rounded-full text-sm font-mono">
            {timeLeft}s
          </div>
        )}
        <div id={SCANNER_CONTAINER_ID} className="w-full h-full" />
        {!isScanning && timeLeft === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-600">
            Camera timeout - Click a button to scan again
          </div>
        )}
      </div>
    );
  }
);

QrScanner.displayName = 'QrScanner';

export default React.memo(QrScanner);