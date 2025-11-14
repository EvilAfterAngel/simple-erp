import React from "react";
import styles from "./PurchaseChallanFooter.module.css";
import { PurchaseChallanPrintData } from "../../types/PCtype";

interface PurchaseChallanFooterProps {
  data: PurchaseChallanPrintData;
}

const PurchaseChallanFooter: React.FC<PurchaseChallanFooterProps> = ({ data }) => {
  return (
    <footer className={styles.printFooter}>
      <div className={styles.signatures}>
        <div className={styles.signatureBox}>
          <p className={styles.signatureLine}>_________________________</p>
          <p className={styles.signatureTitle}>Received By</p>
        </div>
        <div className={styles.signatureBox}>
          <p className={styles.signatureLine}>_________________________</p>
          <p className={styles.signatureTitle}>Approved By</p>
          <p className={styles.signatureName}>{data?.goodsReceiptNote?.reviewed_by?.full_name || "N/A"}</p>
        </div>
      </div>
      {/* <p className={styles.generatedText}>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p> */}
    </footer>
  );
};

export default PurchaseChallanFooter;