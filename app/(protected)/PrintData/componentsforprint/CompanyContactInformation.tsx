// app/(protected)/PrintData/componentsforprint/CompanyContactInformation.tsx
import { View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions';

interface CompanyContactInformationProps {
  companyName?: string;
  logoUrl?: string;
  showLogo?: boolean;
}

export const CompanyContactInformation: React.FC<CompanyContactInformationProps> = async ({ 
  companyName: propCompanyName, 
  logoUrl: propLogoUrl,
  showLogo = false 
}) => {
  
  // Fetch data if not provided via props
  let companyName = propCompanyName;
  let logoUrl = propLogoUrl;
  
  if (!companyName || (showLogo && !logoUrl)) {
    const logoData = await fetchCompanyLogoData();
    companyName = companyName || logoData?.companyName || '';
    logoUrl = logoUrl || logoData?.logoUrl || undefined;
  }

  return (
    <View style={styles.companyDetails}>
      {showLogo && logoUrl && (
        <Image src={logoUrl} style={styles.logo} />
      )}
      {companyName ? (
        <Text style={styles.companyName}>{companyName}</Text>
      ) : (
        <Text style={styles.errorMessage}>Company Name N/A</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  companyDetails: {
    width: '48%',
    textAlign: 'right',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: 5,
  },
  logo: {
    width: 60,
    height: 40,
    objectFit: 'contain',
  },
  companyName: {
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  errorMessage: {
    fontSize: 10,
    color: '#999',
  }
});