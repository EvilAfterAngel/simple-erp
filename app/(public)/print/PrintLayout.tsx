// app/(public)/print/PrintLayout.tsx
import React from 'react';
import styles from './PrintLayout.module.css';

interface PrintLayoutProps {
  children: React.ReactNode;
  footer: React.ReactNode;
}

const PrintLayout: React.FC<PrintLayoutProps> = ({ children, footer }) => {
  return (
    <div className={styles.printContainer}>
      <div className={styles.a4Page}>
        <main className={styles.mainContent}>
          {children}
        </main>
        <footer>
          {footer}
        </footer>
      </div>
    </div>
  );
};

export default PrintLayout;
