// src/components/invoice/PrintInvoice.tsx

"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintInvoice.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";
import {
  prepareInvoicePrintData,
  InvoicePrintData,
} from "./actions/invoiceactions";

// Import the new modular components
import InvoiceHeader from "./invoice-print-data/InvoiceHeader";
import InvoiceItemsTable from "./invoice-print-data/Invoice.itemsTable";
import InvoiceSummary from "./invoice-print-data/Invoice.summary";
import PageFooter from "./invoice-print-data/Page.footer";

interface PrintInvoiceProps {
  params: { invoiceId: string };
  onClose: () => void;
}

const PrintInvoice: React.FC<PrintInvoiceProps> = ({ params, onClose }) => {
  const { invoiceId } = params;
  const [data, setData] = useState<InvoicePrintData | null>(null);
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
        const response = await prepareInvoicePrintData(parseInt(invoiceId));
        setData(response);
      } catch (err: any) {
        console.error("Error fetching invoice data:", err);
        setError(
          err.message || "Failed to fetch invoice data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, [invoiceId]);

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
        {loading && <p className="text-center">Loading Invoice Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.invoiceWrapper}>
            <div className={styles.mainContent}>
              <InvoiceHeader data={data} />
              <InvoiceItemsTable items={data.items} financials={data.financials} />
              <InvoiceSummary invoice={data.invoice} financials={data.financials} />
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

export default PrintInvoice;