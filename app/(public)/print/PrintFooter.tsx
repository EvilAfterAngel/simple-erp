// app/(public)/print/PrintFooter.tsx
import React from 'react';
import styles from './PrintFooter.module.css';

interface PrintFooterProps {
  inWords: string;
  summary: React.ReactNode;
}

const PrintFooter: React.FC<PrintFooterProps> = ({ inWords, summary }) => {
  return (
    <footer className={styles.footer}>
      <div className={styles.inWords}>
        <strong>In Words:</strong> {inWords}
      </div>
      <div className={styles.summarySection}>
        {summary}
      </div>
    </footer>
  );
};

export default PrintFooter;
