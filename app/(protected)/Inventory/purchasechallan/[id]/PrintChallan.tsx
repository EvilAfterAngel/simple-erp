// app/Inventory/purchasechallan/[id]/PrintChallan.tsx
"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintChallan.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";

// --- IMPORT API_BASE_URL HERE ---
import { API_BASE_URL } from '@/config/defaults';
// --- END IMPORT ---

import { getPurchaseChallanPrintData } from "../actions/PCactions";
import { PurchaseChallanPrintData } from "../types/PCtype";

// --- IMPORT YOUR NEW SUB-COMPONENTS ---
import PurchaseChallanHeader from "./challan-print-data/PurchaseChallanHeader";
import PurchaseChallanMetaInfo from "./challan-print-data/PurchaseChallanMetaInfo";
import PurchaseChallanItemsTable from "./challan-print-data/PurchaseChallanItemsTable";
import PurchaseChallanFooter from "./challan-print-data/PurchaseChallanFooter";


interface PrintChallanProps {
  params: { challanId: string };
  onClose: () => void;
}

const PrintChallan: React.FC<PrintChallanProps> = ({ params, onClose }) => {
  const { challanId } = params;
  const [data, setData] = useState<PurchaseChallanPrintData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    document.body.classList.add("print-preview-active");
    document.body.style.overflow = "hidden";

    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await getPurchaseChallanPrintData(parseInt(challanId));
        setData(response);
      } catch (err: any) {
        console.error("Error fetching purchase challan data:", err);
        setError(err.message || "Failed to fetch challan data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, [challanId]);

  const handlePrint = () => {
    window.print();
  };

  if (!isMounted) {
    return null;
  }

  const overlayContainerClasses = `${styles.printOverlay} fixed inset-0 z-50 bg-gray-500/75 overflow-auto`;

  const logoUrl = data?.organization?.logo
    ? (data.organization.logo.startsWith('http://') || data.organization.logo.startsWith('https://')
        ? data.organization.logo
        : `${API_BASE_URL}${data.organization.logo}`)
    : null;


  return createPortal(
    <div className={overlayContainerClasses}>
      <header className="no-print sticky top-0 z-20 flex h-12 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-sm">
        <h2 className="text-xl font-semibold">Print Preview</h2>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" /> Close
          </Button>
          <Button onClick={handlePrint} disabled={loading || !!error || !data}>
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
        </div>
      </header>

      <div className={styles.a4Page}>
        {loading && <p className="text-center">Loading Challan Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.challanWrapper}>
            <main>
              <PurchaseChallanHeader data={data} logoUrl={logoUrl} />
              <PurchaseChallanMetaInfo data={data} />
              <PurchaseChallanItemsTable
                items={data.goodsReceiptNote?.items || []}
                notes={data.goodsReceiptNote?.notes ?? undefined}
              />
            </main>
            <PurchaseChallanFooter data={data} />
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintChallan;