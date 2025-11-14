// app/Inventory/purchasechallan/[id]/challan-print-data/PurchaseChallanHeader.tsx
import React from "react";
import styles from "./PurchaseChallanHeader.module.css";
import { PurchaseChallanPrintData } from "../../types/PCtype";
// import { API_BASE_URL } from "@/config/defaults"; // No longer needed here
import { Building2, MapPinCheck, PhoneCall } from "lucide-react";

interface PurchaseChallanHeaderProps {
  data: PurchaseChallanPrintData;
  logoUrl: string | null; // <-- Accept logoUrl as a prop
}

const PurchaseChallanHeader: React.FC<PurchaseChallanHeaderProps> = ({ data, logoUrl }) => {
  // logoUrl is now passed directly, no need for logic here
  // const logoUrl = data?.organization?.logo
  //   ? `${API_BASE_URL}${data.organization.logo}`
  //   : null;

  return (
    <header className={styles.header}>
      {logoUrl && (
        <div className={styles.logoContainer}>
          <img
            src={logoUrl}
            alt={`${data?.organization?.name || "Company"} Logo`}
            className={styles.companyLogo}
          />
        </div>
      )}
      <div className={styles.companyDetails}>
        <div className={styles.companyNameGroup}>
          <Building2 size={20} className={styles.icon} />
          <div>
            <h1 className={styles.companyNameText}>
              {data?.organization?.name || "Your Company Name"}
            </h1>
            {/* Add slogan here if you have one in organization data */}
            {/* <p className={styles.companySlogan}>{data?.organization?.slogan}</p> */}
          </div>
        </div>

        <div className={styles.companyDetailGroup}>
          <PhoneCall size={16} className={styles.icon} />
          <p className={styles.companyDetailText}>
            {data?.organization?.phone || "N/A"}
          </p>
        </div>

        <div className={styles.companyDetailGroup}>
          <MapPinCheck size={16} className={styles.icon} />
          <p className={styles.companyDetailText}>
            {data?.organization?.address || "N/A"}
          </p>
        </div>
      </div>
    </header>
  );
};

export default PurchaseChallanHeader;