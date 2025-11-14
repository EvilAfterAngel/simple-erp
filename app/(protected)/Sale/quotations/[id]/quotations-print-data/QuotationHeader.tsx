// app\(protected)\v1\quotations\[id]\quotations-print-data\QuotationHeader.tsx

import React from "react";
import { API_MEDIA_URL } from "@/config/defaults";
import styles from "./QuotationHeader.module.css";
import { formatDateOnly } from "@/lib/utils/utils";

interface CompanyPrintData {
  name: string;
  logo?: string;
}

interface QuotationSpecificData {
  customer: {
    customer_name: string;
    phone_number1: string;
    address: string;
  };
  branch: {
    name: string;
    phone_number: string;
  };
  quotation_number: string;
  date_issued: string;
  valid_until: string;
  created_by_email: string;
}

interface QuotationHeaderProps {
  companyData: CompanyPrintData;
  quotationData: QuotationSpecificData;
}

const QuotationHeader: React.FC<QuotationHeaderProps> = ({ companyData, quotationData }) => {
  const { customer, branch, quotation_number, date_issued, valid_until, created_by_email } = quotationData;
  const { name: companyName, logo: companyLogo } = companyData;

  const logoUrl = companyLogo
    ? companyLogo.startsWith("http")
      ? companyLogo
      : `${API_MEDIA_URL}${companyLogo}`
    : null;

  return (
    <header className={styles.headerGrid}>
      <div className={styles.leftColumn}>
        {logoUrl && (
          <img
            src={logoUrl}
            alt={`${companyName} Logo`}
            className={styles.companyLogo}
          />
        )}
        <div className={styles.customerDetails}>
          <div className={styles.detailItem}>
            <label>Cust. Name:</label>
            <span>{customer.customer_name}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Phone:</label>
            <span>{customer.phone_number1}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Address:</label>
            <span>{customer.address}</span>
          </div>
        </div>
      </div>
      <div className={styles.rightColumn}>
        <div className={styles.companyDetails}>
          <strong>{companyName}</strong>
          <p>{branch.phone_number}</p>
          <p>{branch.name}</p>
        </div>

        {/* New container for title and metadata */}
        <div className={styles.titleAndMetaContainer}>
          <h2 className={styles.quotationTitle}>QUOTATION</h2>

          <div className={styles.quotationMeta}>
            <div className={styles.metaItem}>
              <label>Quotation No</label>
              <span>: {quotation_number}</span>
            </div>
            <div className={styles.metaItem}>
              <label>Date Issued</label>
              <span>: {formatDateOnly(date_issued)}</span>
            </div>
            <div className={styles.metaItem}>
              <label>Valid Until</label>
              <span>: {formatDateOnly(valid_until)}</span>
            </div>
            <div className={styles.metaItem}>
              <label>Quotation By</label>
              <span>: {created_by_email}</span>
            </div>
            <div className={styles.metaItem}>
              <label>Branch</label>
              <span>: {branch.name}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default QuotationHeader;