"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintQuotations.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";

// Import the individual functions and types you have
import { 
  getQuotationById, 
  getQuotationItemsByQuotation, 
  getcompanyData // Import the function to get company data
} from '../actions/quotationActions';
import * as T from "../types/quotationType";

// Import the components that will be used for printing
import QuotationHeader from "./quotations-print-data/QuotationHeader";
import QuotationItemsTable from "./quotations-print-data/Quotation.itemsTable";

// Define a type for the company data. This should ideally come from a context or server action.
interface CompanyPrintData {
  name: string;
  logo?: string;
}

// This is the combined data structure we will build
interface CombinedQuotationPrintData {
  company: CompanyPrintData;
  quotation: T.Quotation;
  items: T.QuotationItem[];
}

interface PrintQuotationsProps {
  quotationId: string;
  onClose: () => void;
}

const PrintQuotations: React.FC<PrintQuotationsProps> = ({ quotationId, onClose }) => {
  const [data, setData] = useState<CombinedQuotationPrintData | null>(null);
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
        const id = parseInt(quotationId);

        // Fetch company data, quotation details, and quotation items concurrently
        const [companyResults, quotationData, itemsData] = await Promise.all([
          getcompanyData(),
          getQuotationById(id),
          getQuotationItemsByQuotation(id),
        ]);

        // Safely extract the first company's data, providing defaults if not found
        const firstCompany = companyResults && companyResults.length > 0 ? companyResults[0] : null;
        const companyData: CompanyPrintData = {
          name: firstCompany?.name || "Company Information Unavailable",
          logo: firstCompany?.logo || undefined,
        };

        // Combine all fetched and defined data into a single object
        setData({
          company: companyData,
          quotation: quotationData,
          items: itemsData,
        });

      } catch (err: any) {
        console.error("Error fetching quotation data for printing:", err);
        setError(err.message || "Failed to fetch quotation data.");
      } finally {
        setLoading(false);
      }
    };

    if (quotationId) {
      fetchData();
    }

    return () => {
      document.body.classList.remove("print-preview-active");
      document.body.style.overflow = "";
    };
  }, [quotationId]);

  const handlePrint = () => {
    window.print();
  };

  if (!isMounted) {
    return null;
  }

  return createPortal(
    <div className={styles.printOverlay}>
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
        {loading && <p className="text-center">Loading Quotation Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.invoiceWrapper}>
            <div className={styles.mainContent}>
              <QuotationHeader
                companyData={data.company}
                quotationData={data.quotation}
              />
              <QuotationItemsTable items={data.items} />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintQuotations;