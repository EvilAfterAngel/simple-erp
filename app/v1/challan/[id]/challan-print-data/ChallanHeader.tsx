import React from "react";
import { API_MEDIA_URL } from "@/config/defaults";
import styles from "./ChallanHeader.module.css";
import { ChallanPrintData } from "../../actions/challanActions";
import { formatDateOnly } from "@/lib/utils/utils";


interface ChallanHeaderProps {
  data: ChallanPrintData;
}


const ChallanHeader: React.FC<ChallanHeaderProps> = ({ data }) => {
  const { company, customer, invoice } = data;

  const logoUrl = company.logo
    ? company.logo.startsWith("http")
      ? company.logo
      : `${API_MEDIA_URL}${company.logo}`
    : null;

  return (
    <header className={styles.headerGrid}>
      {/* Column 1: Logo & Customer Details */}
      <div className={styles.leftColumn}>
        {logoUrl && (
          <img
            src={logoUrl}
            alt={`${company.name} Logo`}
            className={styles.companyLogo}
          />
        )}
        <div className={styles.customerDetails}>
          <div className={styles.detailItem}>
            <label>Cust. Name:</label>
            <span>{invoice.customer.customer_name}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Phone:</label>
            <span>{invoice.customer.phone_number1}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Address</label>
            <span>{invoice.customer.address}</span>
          </div>
        </div>
      </div>

      {/* Column 2: Company, Title & Challan Details */}
      <div className={styles.rightColumn}>
        <div className={styles.companyDetails}>
          <strong>{company.name}</strong>
          <p>{invoice.branch.phone_number}</p>
          <p>{invoice.branch.name}</p>
        </div>
        
        <h2 className={styles.invoiceTitle}>CHALLAN</h2>

        <div className={styles.invoiceMeta}>
          <div className={styles.metaItem}>
            <label>Invoice No</label>
            <span>: {invoice.invoice_number}</span>
          </div>
          <div className={styles.metaItem}>
            <label>Invoice Date</label>
            <span>: {formatDateOnly(invoice.invoice_date)}</span>
          </div>
          <div className={styles.metaItem}>
            <label>Sales By</label>
            <span>: {invoice.created_by.full_name}</span>
          </div>
          <div className={styles.metaItem}>
            <label>Branch</label>
            <span>: {invoice.branch.name}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default ChallanHeader;