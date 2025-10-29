// PrintChallan.tsx
"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PrintChallan.module.css";
import { Button } from "@/components/ui/button";
import { Printer, X, Building2, MapPinCheck, PhoneCall } from "lucide-react";
import { getPurchaseChallanPrintData } from "../actions/PCactions";
import { API_BASE_URL } from '@/config/defaults';
import { PurchaseChallanPrintData } from "../types/PCtype";
import { GoodsReceiptItem } from "../../grn/types/GRNTypes";
import { formatDateTime } from "@/lib/utils/utils";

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
    ? `${API_BASE_URL}${data.organization.logo}`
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

      {/* --- A4 Page for both Screen and Print --- */}
      <div className={styles.a4Page}>
        {loading && <p className="text-center">Loading Challan Data...</p>}
        {error && <p className="text-center text-red-600">Error: {error}</p>}

        {data && (
          <div className={styles.challanWrapper}>
            <main>
              {/* Document Header (Logo Left, Company Details Right) */}
              <header className={styles.header}>
                {/* Logo Container (Lania Kea) */}
                {logoUrl && (
                  <div className={styles.logoContainer}>
                    <img
                      src={logoUrl}
                      alt={`${data?.organization?.name || "Company"} Logo`}
                      className={styles.companyLogo}
                    />
                  </div>
                )}
                {/* Company Details - MODIFIED STRUCTURE */}
                <div className={styles.companyDetails}>
                  {/* Company Name and Slogan */}
                  <div className={styles.companyNameGroup}>
                    <Building2 size={20} className={styles.icon} />
                    <div>
                      <h1 className={styles.companyNameText}>
                        {data?.organization?.name || "Your Company Name"}
                      </h1>
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className={styles.companyDetailGroup}>
                    <PhoneCall size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {data?.organization?.phone || "N/A"}
                    </p>
                  </div>

                  {/* Address */}
                  <div className={styles.companyDetailGroup}>
                    <MapPinCheck size={16} className={styles.icon} />
                    <p className={styles.companyDetailText}>
                      {/* This paragraph will allow for multi-line address */}
                      {data?.organization?.address || "N/A"}
                    </p>
                  </div>
                </div>
              </header>

              {/* Document Title (PURCHASE CHALLAN) */}
              <h2 className={styles.documentTitleCentered}>PURCHASE CHALLAN</h2>

              {/* Meta Info */}
              <section className={styles.metaInfoSingleColumn}>
                <p>
                  <strong>Challan No:</strong>{" "}
                  {data?.goodsReceiptNote?.purchase_order?.order_number || "N/A"}
                </p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={styles.status}>{data?.status || "N/A"}</span>
                </p>
                <p>
                  <strong>Delivery Date:</strong> {formatDateTime(data?.delivery_date)}
                </p>
              </section>

              {/* Supplier and Warehouse Information */}
              <section className={styles.supplierWarehouseSection}>
                <div className={styles.infoBox}>
                  <h3 className={styles.infoBoxTitle}>Supplier Information</h3>
                  <p><strong>Name:</strong> {data?.goodsReceiptNote?.purchase_order?.supplier?.supplier_name || "N/A"}</p>
                  <p><strong>Address:</strong> {data?.goodsReceiptNote?.purchase_order?.supplier?.supplier_address || "N/A"}</p>
                  <p><strong>Phone:</strong> {data?.goodsReceiptNote?.purchase_order?.supplier?.supplier_telephone_number || "N/A"}</p>
                </div>
                <div className={styles.infoBox}>
                  <h3 className={styles.infoBoxTitle}>Warehouse Information</h3>
                  <p><strong>Name:</strong> {data?.warehouse?.warehouse_name || "N/A"}</p>
                  <p><strong>Address:</strong> {data?.warehouse?.warehouse_address || "N/A"}</p>
                  <p><strong>Phone:</strong> {data?.warehouse?.warehouse_telephone_number || "N/A"}</p>
                </div>
              </section>

              {/* Items Table */}
              <section className={styles.itemsSection}>
                <h3 className={styles.itemsSectionTitle}>Challan Items</h3>
                <table className={styles.itemsTable}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th className={styles.qtyCol}>Ordered Qty</th>
                      <th className={styles.qtyCol}>Received Qty</th>
                      <th className={styles.qtyCol}>Damaged Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.goodsReceiptNote?.items?.length > 0 ? (
                      data.goodsReceiptNote.items.map(
                        (item: GoodsReceiptItem) => {
                          return (
                            <tr key={item.id}>
                              <td>{item.product_name || "N/A"}</td>
                              <td>{item.product_sku || "N/A"}</td>
                              <td className={styles.qtyCol}>{item.ordered_quantity ?? 0}</td>
                              <td className={styles.qtyCol}>{item.quantity_received ?? 0}</td>
                              <td className={styles.qtyCol}>{item.quantity_damaged ?? 0}</td>
                            </tr>
                          );
                        }
                      )
                    ) : (
                      <tr>
                        <td colSpan={5} className="text-center">No items found for this challan.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>

              {/* Comments Section */}
              <section className={styles.commentsSection}>
                <h3 className={styles.commentsTitle}>Comments:</h3>
                <div className={styles.commentsBox}>
                  <p>{data?.goodsReceiptNote?.notes || "N/A"}</p>
                </div>
              </section>

            </main>

            <section className={styles.printFooter}>
              <div className={styles.signatures}>
                <div className={styles.signatureBox}>
                  <p className={styles.signatureLine}>_________________________</p>
                  <p className={styles.signatureTitle}>Received By</p> {/*<< will be manually signed by the delivery driver after the print*/}
                </div>
                <div className={styles.signatureBox}>
                  <p className={styles.signatureLine}>_________________________</p>
                  <p className={styles.signatureTitle}>Approved By</p>
                  <p className={styles.signatureName}>{data?.goodsReceiptNote?.reviewed_by?.full_name || "N/A"}</p>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PrintChallan;