// app/(public)/print/PrintHeader.tsx
import React from 'react';
import styles from './PrintHeader.module.css';
import { getLogoData } from './Logo/actions/actions';
import Logo from './Logo/Logo';
import CompanyInfo from './CompanyInfo';

const PrintHeader = async () => {
  const logoData = await getLogoData();

  return (
    <header className={styles.header}>
      <div className={styles.logoSection}>
        <Logo logoData={logoData} />
      </div>
      <div className={styles.companySection}>
        <CompanyInfo />
      </div>
    </header>
  );
};

export default PrintHeader;
