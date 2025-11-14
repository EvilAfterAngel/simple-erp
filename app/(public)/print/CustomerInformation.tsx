// app/(public)/print/DocumentDetails.tsx
import React from 'react';
import styles from './DocumentDetails.module.css';

interface Detail {
  label: string;
  value: string | number | null;
}

interface DocumentDetailsProps {
  clientDetails: Detail[];
  metaDetails: Detail[];
}

const DocumentDetails: React.FC<DocumentDetailsProps> = ({ clientDetails, metaDetails }) => {
  return (
    <section className={styles.grid}>
      {/* Left Column */}
      <div className={styles.column}>
        {clientDetails.map((item, index) => (
          <div key={index} className={styles.detailItem}>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.separator}>:</span>
            <span className={styles.value}>{item.value}</span>
          </div>
        ))}
      </div>
      {/* Right Column */}
      <div className={styles.column}>
        {metaDetails.map((item, index) => (
          <div key={index} className={styles.detailItem}>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.separator}>:</span>
            <span className={styles.value}>{item.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default DocumentDetails;
