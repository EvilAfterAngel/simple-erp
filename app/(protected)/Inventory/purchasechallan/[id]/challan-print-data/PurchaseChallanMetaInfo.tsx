import React from "react";
import styles from "./PurchaseChallanMetaInfo.module.css";
import { PurchaseChallanPrintData } from "../../types/PCtype";
import { formatDateTime } from "@/lib/utils/utils";

interface PurchaseChallanMetaInfoProps {
  data: PurchaseChallanPrintData;
}

const PurchaseChallanMetaInfo: React.FC<PurchaseChallanMetaInfoProps> = ({ data }) => {
  return (
    <>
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
    </>
  );
};

export default PurchaseChallanMetaInfo;