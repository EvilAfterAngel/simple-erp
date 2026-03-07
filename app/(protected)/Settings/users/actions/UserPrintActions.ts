// services/userService.ts
import { getValidAccessToken } from '@/lib/auth';
import { API_BASE_URL } from '@/config/defaults';
import { PrintOrganization, PrintUserProfile, userIDPrintApiSchema, UserIdPrintData, UserIDPrintProfile } from '../types/userIdPrintTypes';

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) { /* Fallback if the error response is not JSON */ }
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        console.error("Authentication failed: No access token.");
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint : `/${urlOrEndpoint}`}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;
        let errorData: any = null;

        try {
            errorData = await response.json();
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);

        } catch (e: unknown) {
            console.error('Failed to parse error response as JSON. Raw error:', e);
            try {
                const rawText = await response.clone().text();
                console.error('Raw non-JSON response:', rawText);
                errorMessage = `Server responded with non-JSON error (HTTP ${response.status}). Raw: ${rawText.substring(0, 200)}...`;
            } catch (textReadError) {
                console.error('Failed to read raw response text:', textReadError);
                errorMessage = `Server responded with non-JSON error (HTTP ${response.status}). No raw text available.`;
            }
        }
        
        console.error("API Error:", { url, status: response.status, errorMessage, fullErrorData: errorData });
        
        throw new Error(errorMessage);
    }
    return response;
}

const PROFILE_ME_ENDPOINT = 'profile/me/';

export const UserIdPrintProfile = async (userId: number): Promise<UserIDPrintProfile> => {
    try {
        const response = await apiFetch(PROFILE_ME_ENDPOINT);
        const jsonData = await response.json();
        return userIDPrintApiSchema.parse(jsonData);
    } catch (error) {
        console.error("getUserProfile - Error:", error);
        throw new Error(`Failed to fetch user profile: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

const ORG_Pref_Active = 'organization/organizations/get-default-public/';
export const UserIdPrintActiveOrganization = async (): Promise<PrintOrganization> => {
    const response = await apiFetch(ORG_Pref_Active);
    if (!response.ok) await handleApiError(response);    
    const data: PrintOrganization = await response.json();
    if (!data || Object.keys(data).length === 0) {
        throw new Error('Active organization data is missing or malformed.');
    }
    return data; 
};

export const UserQrCodePrint = async (userId: number): Promise<string> => {
    try {
        const response = await apiFetch(`users/${userId}/qr-code/`);
        const imageBuffer = await response.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const contentType = response.headers.get('content-type') || 'image/png';
        const dataUrl = `data:${contentType};base64,${base64Image}`;

        return dataUrl;

    } catch (error) {
        console.error(`Error fetching QR code for user ${userId}:`, error);
        throw new Error(`Failed to fetch QR code: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

/**
 * Fetches all necessary data for printing a User ID Card.
 * It combines the user profile, active organization, and QR code data.
 * @param userId The ID of the user to fetch data for.
 * @returns A promise that resolves to the combined data structure for the print component.
 */
export async function getUserIdPrintData(userId: number): Promise<UserIdPrintData> {
  try {
    const [userProfile, organizationData, qrCodeUrl] = await Promise.all([
      UserIdPrintProfile(userId),
      UserIdPrintActiveOrganization(),
      UserQrCodePrint(userId).catch(error => {
        console.warn(`Failed to fetch QR code for user ${userId}:`, error);
        return undefined;
      })
    ]);
    const printUserProfile: PrintUserProfile = {
      id: userProfile.id,
      email: userProfile.email,
      full_name: userProfile.full_name,
      emp_id: userProfile.emp_id,
      branch: {
        id: userProfile.branch.id,
        name: userProfile.branch.name,
        address: userProfile.branch.address || '',
      },
      department: {
        id: userProfile.department.id,
        department_name: userProfile.department.department_name,
      },
      profile: {
        image: userProfile.profile.image || '',
      }
    };
    const printOrganization: PrintOrganization = {
      id: organizationData.id,
      name: organizationData.name,
      logo: organizationData.logo,
    };
    const finalData: UserIdPrintData = {
      organization: printOrganization,
      user: printUserProfile,
      qrCodeUrl: qrCodeUrl,
    };

    return finalData;

  } catch (error) {
    console.error("Error assembling user ID print data:", error);
    throw new Error("Failed to prepare user data for ID printing.");
  }
}