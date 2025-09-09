'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { User as UserIcon, Loader2, Printer, ArrowLeft, AlertCircle, Mail, Briefcase, Users, MapPin, Info } from 'lucide-react';
import { API_BASE_URL } from '@/config/defaults';
import { getUserIdPrintData } from '../../actions/UserPrintActions';
import { UserIdPrintData } from '../../types/userIdPrintTypes';
import Link from 'next/link';

// --- UI Components ---
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// --- Constants for ID Card (kept for print styles) ---
const ID_CARD_WIDTH_MM = 105;
const ID_CARD_HEIGHT_MM = 74;
const GRADIENT_LIGHT_GRAY = '#d3d3d3';
const GRADIENT_DARK_BLACK = '#000000';
const TEXT_COLOR_WHITE = '#ffffff';

// --- Reusable ID Card Content Component (with the fix) ---
const IdCardContent = ({ data, organizationLogoUrl, userProfileImageUrl }: { data: UserIdPrintData; organizationLogoUrl: string | null; userProfileImageUrl: string | null; }) => {
  const profileImageSize = "100px";
  return (
    <div
      className="id-card-print-content"
      style={{
        width: "100%", height: "100%", padding: "8px", boxSizing: "border-box",
        display: "flex", flexDirection: "column",
        color: TEXT_COLOR_WHITE,
        position: 'relative', // <-- 1. CRITICAL: This is the anchor for absolute positioning
      }}
    >
      {/* Top Section: Organization Logo and Card Title */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "4px" }}>
        
        {/* --- 1. Move the Logo by adding transform here --- */}
        <div 
          className="header-logo" 
          style={{ transform: 'translateY(10px) translateX(5px)' }}
        >
          {organizationLogoUrl ? (
            <img src={organizationLogoUrl} alt={`${data.organization?.name || "Organization"} Logo`}
              style={{ maxHeight: "46px", width: "auto", objectFit: "contain" }}/>
          ) : (
            <span style={{ fontWeight: "bold", fontSize: "12px", color: TEXT_COLOR_WHITE }}>{data.organization?.name || "Organization"}</span>
          )}
        </div>

        {/* --- 2. Move the Employee ID by adding transform to its existing style --- */}
        <div 
          style={{ 
            textAlign: "right", 
            transform: 'translateY( 65px) translateX(-305px)' 
          }}
        >
          <span style={{ fontWeight: "bold", fontSize: "15px", color: TEXT_COLOR_WHITE }}>{data.user.emp_id}</span>
        </div>
      </div>

      {/* Middle Section: User Photo and Details */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", marginTop: "8px", marginBottom: "8px" }}>
        <div className="profile-image-wrapper" style={{ width: "33.33%", display: "flex", justifyContent: "center", paddingRight: "8px", transform: 'translateY(-90px) translateX(270px)' }}>
          {userProfileImageUrl ? (
            <img src={userProfileImageUrl} alt={`${data.user.full_name}'s Profile`}
              style={{ width: profileImageSize, height: profileImageSize, borderRadius: "50%", objectFit: "cover", border: "2px solid black", boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)" }}/>
          ) : (
            <div style={{ width: profileImageSize, height: profileImageSize, borderRadius: "50%", backgroundColor: "#d1d5db", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid black", boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)" }}>
              <UserIcon size={parseInt(profileImageSize) / 2.5} style={{ color: "#4b5563" }} />
            </div>
          )}
        </div>
        <div style={{ width: "66.67%", textAlign: "left", transform: 'translateY( 0px) translateX(10px)' }}>
          <div style={{ marginBottom: "4px" }}>
            <p style={{ fontSize: "18px", fontWeight: "bold", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: TEXT_COLOR_WHITE }}>{data.user.full_name}</p>
          </div>
          <div style={{ fontSize: "10px", lineHeight: "1.5" }}>
            <div style={{ display: "flex", alignItems: "center" }}><span style={{ width: "64px", fontWeight: "600", flexShrink: 0 }}>Department:</span><span>{data.user.department.department_name}</span></div>
            <div style={{ display: "flex", alignItems: "center" }}><span style={{ width: "64px", fontWeight: "600", flexShrink: 0 }}>Branch:</span><span>{data.user.branch.name}</span></div>
            {data.user.branch.address && (
              <div style={{ display: "flex", alignItems: "flex-start" }}><span style={{ width: "64px", fontWeight: "600", flexShrink: 0 }}>Address:</span><span>{data.user.branch.address}</span></div>
            )}
          </div>
        </div>
      </div>

      {/* --- REVISED BOTTOM SECTION (using absolute positioning) --- */}
      
      {/* 2. QR Code is positioned independently in the bottom-right */}
      <div
        className="qr-code-container"
        style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          zIndex: 10,
          transform: 'translateY( -20px) translateX(-230px)' // Added transform here
        }}
      >
        {data.qrCodeUrl && (
          // Removed backgroundColor: "white" from this div
          <div style={{ padding: "4px", borderRadius: "4px" /* Removed boxShadow */ }}>
            <img
              src={data.qrCodeUrl}
              alt={`QR Code for ${data.user.full_name}`}
              style={{ width: "150px", height: "150px", display: 'block' }} // <-- You can change this size freely!
            />
          </div>
        )}
      </div>

      {/* 3. Validity Date is positioned independently in the bottom-left */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          zIndex: 10,
        }}
      >
        <p style={{ fontSize: "8px", color: TEXT_COLOR_WHITE }}>
          Valid Until: {new Date().getFullYear() + 2}
        </p>
      </div>

    </div>
  );
};


export default function PrintPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id ? parseInt(params.id, 10) : null;

  const [data, setData] = useState<UserIdPrintData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [printing, setPrinting] = useState<boolean>(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!userId) {
        setError('Invalid user ID provided.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const response = await getUserIdPrintData(userId);
        setData(response);
      } catch (err: any) {
        console.error('Error fetching user ID data:', err);
        setError(err.message || 'Failed to fetch user data. Please try again.');
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId]);

  const handlePrint = () => {
    setPrinting(true);
    setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 100);
  };

  const organizationLogoUrl = data?.organization?.logo ? `${API_BASE_URL}${data.organization.logo}` : null;
  const userProfileImageUrl = data?.user?.profile?.image
    ? data.user.profile.image.startsWith('http')
      ? data.user.profile.image
      : `${API_BASE_URL}${data.user.profile.image}`
    : null;

  if (loading) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-40" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-4 w-2/3 mt-2" />
          </CardHeader>
          <CardContent className="grid gap-8 md:grid-cols-2">
            <div className="flex justify-center items-center">
              <Skeleton className="aspect-[105/74] w-full max-w-[350px] rounded-lg" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-6 w-1/4 mb-4" />
              <div className="space-y-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /></div>
              <Skeleton className="h-6 w-1/3 mb-4" />
              <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{error ? 'Error' : 'No Data'}</AlertTitle>
          <AlertDescription>{error || 'No data was found for this user.'}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.push('/Settings')} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" />Back to Users
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* --- Print-specific styles --- */}
      <style>{`
        /* Hide this element by default */
        .print-only {
          display: none;
        }

        @media print {
          /* Hide everything on screen that shouldn't be printed */
          .no-print {
            display: none !important;
          }
          /* Show the dedicated print element */
          .print-only {
            display: block !important;
          }
          
          /* Remove default body margins for precise positioning */
          body { 
            margin: 0 !important; 
            padding: 0 !important; 
          }

          .id-card-print-wrapper {
            position: absolute !important;
            top: 0 !important; /* Position at the top */
            left: 0 !important; /* Position at the left */
            width: ${ID_CARD_WIDTH_MM}mm !important; 
            height: ${ID_CARD_HEIGHT_MM}mm !important;
            margin: 0 !important; 
            padding: 0 !important;
            border-radius: 8px !important; 
            overflow: hidden !important;
            background: linear-gradient(135deg, ${GRADIENT_LIGHT_GRAY} 0%, ${GRADIENT_DARK_BLACK} 100%) !important;
            -webkit-print-color-adjust: exact !important; 
            color-adjust: exact !important;
            box-shadow: none !important; 
            border: none !important;
          }

          .id-card-print-content {
            position: relative !important;
            width: 100% !important; height: 100% !important; padding: 8px !important; box-sizing: border-box !important;
            display: flex !important; flex-direction: column !important;
            color: ${TEXT_COLOR_WHITE} !important;
          }
          .id-card-print-content * { color: ${TEXT_COLOR_WHITE} !important; visibility: visible !important; }
          
          .id-card-print-content .profile-image-wrapper img {
            width: ${"80px"} !important;
            height: ${"80px"} !important;
            border-radius: 50% !important;
            object-fit: cover !important; 
            border: 2px solid black !important; 
            box-shadow: none !important;
          }
          .id-card-print-content .profile-image-wrapper div { 
            width: ${"80px"} !important;
            height: ${"80px"} !important;
          }
          
          .qr-code-container img { 
            /* We only need to ensure the box-shadow is gone for printing */
            box-shadow: none !important; 
        }
      `}</style>

      {/* --- Screen UI (This entire block will be hidden during print) --- */}
      <div className="container mx-auto py-8 max-w-4xl no-print">
        <div className="flex justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/users"><ArrowLeft className="h-4 w-4 mr-2" />Back to Users</Link>
          </Button>
          <Button onClick={handlePrint} disabled={printing}>
            {printing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Printer className="h-4 w-4 mr-2" />}
            {printing ? 'Preparing...' : 'Print ID Card'}
          </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">ID Card for {data.user.full_name}</CardTitle>
            <CardDescription>This is a preview of the employee ID card. Use the print button to generate a physical copy.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col items-center justify-center">
              <div className="shadow-lg border rounded-lg w-full max-w-[400px]" style={{ aspectRatio: `${ID_CARD_WIDTH_MM} / ${ID_CARD_HEIGHT_MM}`, background: `linear-gradient(135deg, ${GRADIENT_LIGHT_GRAY} 0%, ${GRADIENT_DARK_BLACK} 100%)`, display: 'flex' }}>
                 <IdCardContent data={data} organizationLogoUrl={organizationLogoUrl} userProfileImageUrl={userProfileImageUrl} />
              </div>
            </div>
            <div className="space-y-8">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2 border-b pb-2"><UserIcon className="h-5 w-5 text-primary" />Employee Details</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3"><Mail className="h-4 w-4 mt-1 text-muted-foreground" /><div><div className="text-sm text-muted-foreground">Email</div><div className="font-medium">{data.user.email || 'N/A'}</div></div></div>
                  <div className="flex items-start gap-3"><Briefcase className="h-4 w-4 mt-1 text-muted-foreground" /><div><div className="text-sm text-muted-foreground">Employee ID</div><div className="font-medium">{data.user.emp_id || 'N/A'}</div></div></div>
                  <div className="flex items-start gap-3"><Users className="h-4 w-4 mt-1 text-muted-foreground" /><div><div className="text-sm text-muted-foreground">Department</div><div className="font-medium">{data.user.department?.department_name || 'N/A'}</div></div></div>
                  <div className="flex items-start gap-3"><MapPin className="h-4 w-4 mt-1 text-muted-foreground" /><div><div className="text-sm text-muted-foreground">Branch</div><div className="font-medium">{data.user.branch?.name || 'N/A'}</div>{data.user.branch?.address && (<div className="text-xs text-muted-foreground">{data.user.branch.address}</div>)}</div></div>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-lg font-semibold flex items-center gap-2 border-b pb-2"><Info className="h-5 w-5 text-primary" />Printing Instructions</h3>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Use A4 or Letter paper for best results.</li>
                  <li>In your browser's print settings, enable "Background graphics".</li>
                  <li>Set paper margins to "None" or "Minimum".</li>
                  <li>Ensure the print scale is set to 100% or "Actual Size".</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* --- Print-Only Content (This is the only thing that will be printed) --- */}
      <div className="print-only">
        <div className="id-card-print-wrapper">
          <IdCardContent data={data} organizationLogoUrl={organizationLogoUrl} userProfileImageUrl={userProfileImageUrl} />
        </div>
      </div>
    </>
  );
}