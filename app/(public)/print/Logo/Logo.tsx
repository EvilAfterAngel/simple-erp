// app/(public)/print/Logo/Logo.tsx
import React from 'react';
import { getLogoData, LogoData } from './actions/actions';
import styles from './Logo.module.css';

interface LogoProps {
  logoData: LogoData;
}

const Logo: React.FC<LogoProps> = ({ logoData }) => {
  const { logoUrl, companyName } = logoData;

  if (!logoUrl) {
    return <div className={styles.logoPlaceholder}>{companyName}</div>;
  }

  return (
    <img
      src={logoUrl}
      alt={`${companyName} Logo`}
      className={styles.companyLogo}
    />
  );
};

export const fetchAndRenderLogo = async () => {
  try {
    const logoData = await getLogoData();
    return <Logo logoData={logoData} />;
  } catch (error) {
    console.error(error);
    return <div>Error loading logo.</div>;
  }
};

export default Logo;
