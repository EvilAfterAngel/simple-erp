import React from "react";
import styles from "./Page.footer.module.css";

const PageFooter: React.FC = () => {
  return (
    <footer className={styles.printFooter}>
      <div className={styles.thankYouMessage}>
        <p>Thank you for your business!</p>
      </div>
      <div className={styles.signatures}>
        <div className={styles.signatureBox}>
          <div className={styles.signatureTitle}>Sold By</div>
        </div>
        <div className={styles.signatureBox}>
          <div className={styles.signatureTitle}>Authorized Signature</div>
        </div>
        <div className={styles.signatureBox}>
          <div className={styles.signatureTitle}>Customer Signature</div>
        </div>
      </div>
    </footer>
  );
};

export default PageFooter;