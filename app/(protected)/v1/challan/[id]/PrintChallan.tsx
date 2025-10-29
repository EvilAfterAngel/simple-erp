"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintChallan.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X} from "lucide-react";

// --- IMPORT THE NEW SERVER ACTION AND ITS TYPE ---
import { prepareChallanPrintData, ChallanPrintData } from "../actions/challanActions";
import ChallanHeader from "./challan-print-data/ChallanHeader";
import ChallanItemsTable from "./challan-print-data/Challan.itemsTable";
import PageFooter from "./challan-print-data/Page.footer";


interface PrintChallanProps {
  params: { challanId: string };
  onClose: () => void;
}

const PrintChallan: React.FC<PrintChallanProps> = ({ params, onClose }) => {
  const { challanId } = params;
  const [data, setData] = useState<ChallanPrintData | null>(null);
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
        const response = await prepareChallanPrintData(parseInt(challanId));
        setData(response);
      } catch (err: any) {
        console.error("Error fetching challan data:", err);
        setError(
          err.message || "Failed to fetch challan data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };
    
    if (challanId) {
        fetchData();
    }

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
          <div className={styles.invoiceWrapper}>
            <div className={styles.mainContent}>
              <ChallanHeader data={data} />
              <ChallanItemsTable items={data.items} />
            </div>

            <div className={styles.footerWrapper}>
              <PageFooter />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintChallan;