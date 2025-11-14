// app/(public)/print/Logo/actions/logoActions.ts
'use server';

import { getActiveOrganization } from '@/app/Settings/organization/actions/organization';
import { API_MEDIA_URL } from '@/config/defaults';

export interface LogoData {
  logoUrl: string | null;
  companyName: string;
}

export const getLogoData = async (): Promise<LogoData> => {
  try {
    const orgData = await getActiveOrganization();
    
    const logoUrl = orgData.logo
      ? orgData.logo.startsWith('http')
        ? orgData.logo
        : `${API_MEDIA_URL}${orgData.logo}`
      : null;

    return {
      logoUrl,
      companyName: orgData.name,
    };
  } catch (error: any) {
    console.error("Error fetching organization logo data:", error);
    throw new Error(`Failed to fetch logo data: ${error.message}`);
  }
};
