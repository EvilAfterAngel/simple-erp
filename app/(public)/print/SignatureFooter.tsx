// app/(public)/print/SignatureFooter.tsx
import React from 'react';
import styles from './SignatureFooter.module.css';

const SignatureFooter = () => {
  return (
    <footer className={styles.printFooter}>
      <div className={styles.signatures}>
        <div className={styles.signatureBox}>
          <div className={styles.signatureTitle}>Sales Consultant Signature</div>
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

export default SignatureFooter;
