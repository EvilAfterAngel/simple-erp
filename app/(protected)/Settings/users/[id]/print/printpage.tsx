'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { User as UserIcon, Loader2, Printer, ArrowLeft, AlertCircle, Briefcase, Users, MapPin, RotateCcw } from 'lucide-react';
import { API_BASE_URL, API_MEDIA_URL } from '@/config/defaults';
import { getUserIdPrintData } from '../../actions/UserPrintActions';
import { UserIdPrintData } from '../../types/userIdPrintTypes';
import Link from 'next/link';

// --- UI Components ---
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// --- Constants for ID Card ---
const ID_CARD_WIDTH_MM = 105;
const ID_CARD_HEIGHT_MM = 74;
const ID_CARD_RATIO = ID_CARD_HEIGHT_MM / ID_CARD_WIDTH_MM;
const GRADIENT_LIGHT_GRAY = '#d3d3d3';
const GRADIENT_DARK_BLACK = '#000000';
const TEXT_COLOR_WHITE = '#ffffff';

// Calculate pixel dimensions based on standard 96 DPI
const ID_CARD_WIDTH_PX = Math.round((ID_CARD_WIDTH_MM * 96) / 25.4);
const ID_CARD_HEIGHT_PX = Math.round((ID_CARD_HEIGHT_MM * 96) / 25.4);

// --- Reusable ID Card Content Component ---
const IdCardContent = ({
  data,
  organizationLogoUrl,
  userProfileImageUrl,
  isBackView = false,
}: {
  data: UserIdPrintData;
  organizationLogoUrl: string | null;
  userProfileImageUrl: string | null;
  isBackView?: boolean;
}) => {
  const profileImageSize = "80px";

  // Use the same color scheme for both front and back views
  const cardGradient = "linear-gradient(135deg, #2c3e50 0%, #34495e 100%)";

  if (isBackView) {
    return (
      <div
        className="id-card-content back-view"
        style={{
          width: "100%",
          height: "100%",
          padding: "8px",
          boxSizing: "border-box",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          color: TEXT_COLOR_WHITE,
          position: 'relative',
          background: cardGradient,
        }}
      >
        {/* Header */}
        <div style={{ position: 'absolute', top: '10px', left: '10px', right: '10px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '12px', fontWeight: 'bold', margin: 0 }}>IDENTIFICATION CARD</h3>
          <p style={{ fontSize: '8px', margin: '2px 0 0 0' }}>{data.organization?.name || "Organization"}</p>
        </div>
        
        {/* QR Code */}
        {data.qrCodeUrl && (
          <div
            className="qr-code-container"
            style={{
              zIndex: 10,
            }}
          >
            <div style={{ padding: "3px", borderRadius: "4px", backgroundColor: TEXT_COLOR_WHITE }}>
              <img
                src={data.qrCodeUrl}
                alt={`QR Code for ${data.user.full_name}`}
                style={{ width: "80px", height: "80px", display: 'block' }}
              />
            </div>
            <p style={{ fontSize: "7px", marginTop: "5px", textAlign: "center" }}>Scan to verify identity</p>
          </div>
        )}
        
        {/* Footer */}
        <div style={{ position: 'absolute', bottom: '10px', left: '10px', right: '10px' }}>
          <p style={{ fontSize: "6px", textAlign: "center", margin: 0 }}>
            If found, please return to: {data.organization?.name || "Organization"}
          </p>
          <p style={{ fontSize: "7px", textAlign: "center", margin: "3px 0 0 0", fontWeight: "bold" }}>
            Valid Until: {new Date().getFullYear() + 2}
          </p>
        </div>
      </div>
    );
  } else {
    return (
      <div
        className="id-card-content front-view"
        style={{
          width: "100%",
          height: "100%",
          padding: "8px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          color: TEXT_COLOR_WHITE,
          position: 'relative',
          background: cardGradient,
        }}
      >
        {/* Top Section: Organization Logo and Name */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: "4px", flexShrink: 0 }}>
          {/* Organization Logo */}
          <div className="header-logo" style={{ padding: '5px' }}>
            {organizationLogoUrl ? (
              <img src={organizationLogoUrl} alt={`${data.organization?.name || "Organization"} Logo`}
                style={{ maxHeight: "30px", width: "auto", objectFit: "contain" }}/>
            ) : (
              <span style={{ fontWeight: "bold", fontSize: "12px", color: TEXT_COLOR_WHITE }}>{data.organization?.name || "Organization"}</span>
            )}
          </div>

          {/* Employee ID */}
          <div style={{ textAlign: "right", padding: '5px' }}>
            <Badge variant="outline" className="text-xs" style={{ 
              backgroundColor: 'transparent', 
              color: TEXT_COLOR_WHITE,
              borderColor: TEXT_COLOR_WHITE
            }}>
              ID: {data.user.emp_id}
            </Badge>
          </div>
        </div>

        {/* Middle Section: User Photo and Details */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", margin: "5px 0" }}>
          {/* Profile Image */}
          <div className="profile-image-wrapper" style={{ marginBottom: "10px" }}>
            {userProfileImageUrl ? (
              <img src={userProfileImageUrl} alt={`${data.user.full_name}'s Profile`}
                style={{ width: profileImageSize, height: profileImageSize, borderRadius: "50%", objectFit: "cover", border: "3px solid white", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)" }}/>
            ) : (
              <div style={{ width: profileImageSize, height: profileImageSize, borderRadius: "50%", backgroundColor: "#ecf0f1", display: "flex", alignItems: "center", justifyContent: "center", border: "3px solid white", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)" }}>
                <UserIcon size={parseInt(profileImageSize) / 2.5} style={{ color: "#7f8c8d" }} />
              </div>
            )}
          </div>

          {/* User Name */}
          <div style={{ textAlign: "center", marginBottom: "8px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, textTransform: "uppercase", letterSpacing: "0.5px" }}>{data.user.full_name}</h2>
          </div>

          {/* User Details */}
          <div style={{ width: "100%", textAlign: "left", padding: "0 10px" }}>
            <div style={{ display: "flex", alignItems: "center", marginBottom: "4px", fontSize: "10px" }}>
              <Briefcase size={10} style={{ marginRight: "5px" }} />
              <span style={{ fontWeight: "600", marginRight: "5px" }}>Dept:</span>
              <span>{data.user.department.department_name}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", marginBottom: "4px", fontSize: "10px" }}>
              <MapPin size={10} style={{ marginRight: "5px" }} />
              <span style={{ fontWeight: "600", marginRight: "5px" }}>Location:</span>
              <span>{data.user.branch.name}</span>
            </div>
            {data.user.branch.address && (
              <div style={{ display: "flex", alignItems: "flex-start", fontSize: "8px", lineHeight: "1.2" }}>
                <span style={{ fontWeight: "600", marginRight: "5px", minWidth: "45px" }}>Address:</span>
                <span>{data.user.branch.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Signature Area */}
        <div style={{ borderTop: "1px dashed rgba(255,255,255,0.3)", paddingTop: "5px", marginTop: "auto", textAlign: "center" }}>
          <div style={{ height: "20px", borderBottom: "1px solid rgba(255,255,255,0.5)", marginBottom: "3px" }}></div>
          <p style={{ fontSize: "7px", margin: 0 }}>Authorized Signature</p>
        </div>
      </div>
    );
  }
};

// --- User Details Component ---
const UserDetails = ({ data }: { data: UserIdPrintData }) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">User Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center">
              <UserIcon className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm font-medium">Full Name:</span>
            </div>
            <p className="text-sm">{data.user.full_name}</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center">
              <Badge className="h-4 w-4 mr-2 p-0 flex items-center justify-center">
                ID
              </Badge>
              <span className="text-sm font-medium">Employee ID:</span>
            </div>
            <p className="text-sm">{data.user.emp_id}</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center">
              <Briefcase className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm font-medium">Department:</span>
            </div>
            <p className="text-sm">{data.user.department.department_name}</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm font-medium">Branch/Location:</span>
            </div>
            <p className="text-sm">{data.user.branch.name}</p>
          </div>
        </div>
        
        {data.user.branch.address && (
          <div className="space-y-2">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm font-medium">Address:</span>
            </div>
            <p className="text-sm">{data.user.branch.address}</p>
          </div>
        )}
        
        <div className="space-y-2">
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm font-medium">Organization:</span>
          </div>
          <p className="text-sm">{data.organization?.name || "Not specified"}</p>
        </div>
      </CardContent>
    </Card>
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
  const [activeView, setActiveView] = useState<'front' | 'back'>('front');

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

  const handleRefresh = () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    getUserIdPrintData(userId)
      .then(setData)
      .catch(err => {
        console.error('Error refreshing user ID data:', err);
        setError(err.message || 'Failed to refresh user data.');
      })
      .finally(() => setLoading(false));
  };

  const organizationLogoUrl = data?.organization?.logo
    ? data.organization.logo.startsWith('http')
      ? data.organization.logo
      : `${API_MEDIA_URL}${data.organization.logo}`
    : null;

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
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </TabsList>
          <TabsContent value="preview">
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-4 w-2/3 mt-2" />
              </CardHeader>
              <CardContent className="grid gap-8 md:grid-cols-2">
                <div className="flex flex-col items-center justify-center">
                  <Skeleton className="aspect-[105/74] w-full max-w-[350px] rounded-lg" />
                  <Skeleton className="h-4 w-20 mt-2" />
                </div>
                <div className="space-y-6">
                  <Skeleton className="h-6 w-1/4 mb-4" />
                  <div className="space-y-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /></div>
                  <Skeleton className="h-6 w-1/3 mb-4" />
                  <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /></div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-1/3" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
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
        <div className="flex gap-2 mt-4">
          <Button variant="outline" onClick={() => router.push('/Settings/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />Back to Users
          </Button>
          <Button variant="outline" onClick={handleRefresh}>
            <RotateCcw className="h-4 w-4 mr-2" />Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        /* Hide this element by default */
        .print-only {
          display: none;
        }

        /* On-screen styling for ID card containers */
        .id-card-container {
          width: ${ID_CARD_WIDTH_PX}px;
          height: ${ID_CARD_HEIGHT_PX}px;
          border-radius: 12px;
          overflow: hidden;
          position: relative;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
        }

        @media print {
          /* Reset all margins and padding for printing */
          @page {
            margin: 0;
            padding: 0;
            size: ${ID_CARD_WIDTH_MM * 2 + 10}mm ${ID_CARD_HEIGHT_MM + 10}mm; /* Account for two cards side by side */
          }

          body, html {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: 100% !important;
          }

          /* Hide everything except the print content */
          .no-print {
            display: none !important;
          }
          
          /* Show the dedicated print element */
          .print-only {
            display: flex !important;
            width: 100vw !important;
            height: 100vh !important;
            justify-content: center !important;
            align-items: center !important;
          }

          /* Container for arranging front and back views side-by-side for printing */
          .id-card-print-layout {
            display: flex !important;
            flex-direction: row !important;
            justify-content: center !important;
            align-items: center !important;
            width: ${ID_CARD_WIDTH_MM * 2 + 5}mm !important;
            height: ${ID_CARD_HEIGHT_MM}mm !important;
            gap: 5mm !important;
          }

          /* Individual card wrappers for printing */
          .id-card-print-wrapper {
            width: ${ID_CARD_WIDTH_MM}mm !important;
            height: ${ID_CARD_HEIGHT_MM}mm !important;
            -webkit-print-color-adjust: exact !important;
            color-adjust: exact !important;
            border-radius: 8px !important;
            overflow: hidden !important;
            page-break-inside: avoid !important;
          }

          /* Ensure the .id-card-content styles are applied correctly for print */
          .id-card-content {
            width: 100% !important;
            height: 100% !important;
            padding: 8px !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
            color: ${TEXT_COLOR_WHITE} !important;
          }
          
          /* Force color visibility for all elements inside */
          .id-card-content * {
            color: ${TEXT_COLOR_WHITE} !important;
            visibility: visible !important;
          }
          
          /* Adjustments for print image sizes */
          .id-card-content .profile-image-wrapper img,
          .id-card-content .profile-image-wrapper div {
            width: 70px !important;
            height: 70px !important;
            border-radius: 50% !important;
            object-fit: cover !important;
            border: 2px solid black !important;
            box-shadow: none !important;
          }
          
          /* QR Code adjustments for print */
          .qr-code-container img {
            box-shadow: none !important;
            width: 90px !important;
            height: 90px !important;
          }
          
          .qr-code-container div {
            background-color: ${TEXT_COLOR_WHITE} !important;
            padding: 4px !important;
            border-radius: 4px !important;
          }

          /* Hide all front-specific elements from the back view during print */
          .back-view .profile-image-wrapper,
          .back-view .header-logo,
          .back-view .employee-details-section {
            display: none !important;
          }
        }
      `}</style>

      {/* --- Screen UI --- */}
      <div className="container mx-auto py-8 max-w-4xl no-print">
        <div className="flex justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/Settings/"><ArrowLeft className="h-4 w-4 mr-2" />Back to Users</Link>
          </Button>
          <div className="flex gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" onClick={handleRefresh}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Refresh Data</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button onClick={handlePrint} disabled={printing}>
              {printing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Printer className="h-4 w-4 mr-2" />}
              {printing ? 'Preparing...' : 'Print ID Card'}
            </Button>
          </div>
        </div>
        
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="preview">ID Card Preview</TabsTrigger>
            <TabsTrigger value="details">User Details</TabsTrigger>
          </TabsList>
          
          <TabsContent value="preview">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  ID Card for {data.user.full_name}
                  <Badge variant="secondary">{data.user.emp_id}</Badge>
                </CardTitle>
                <CardDescription>
                  Preview the employee ID card. Use the print button to generate a physical copy.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center">
                  <div className="mb-6 flex gap-4">
                    <Button 
                      variant={activeView === 'front' ? 'default' : 'outline'} 
                      size="sm"
                      onClick={() => setActiveView('front')}
                    >
                      Front View
                    </Button>
                    <Button 
                      variant={activeView === 'back' ? 'default' : 'outline'} 
                      size="sm"
                      onClick={() => setActiveView('back')}
                    >
                      Back View
                    </Button>
                  </div>
                  
                  <div className="id-card-container shadow-lg border">
                    <IdCardContent 
                      data={data} 
                      organizationLogoUrl={organizationLogoUrl} 
                      userProfileImageUrl={userProfileImageUrl} 
                      isBackView={activeView === 'back'} 
                    />
                  </div>
                  
                  <p className="mt-4 text-sm text-muted-foreground max-w-md text-center">
                    This is a {activeView === 'front' ? 'front' : 'back'} view preview. 
                    The print function will generate both sides on a single page.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="details">
            <UserDetails data={data} />
          </TabsContent>
        </Tabs>
      </div>

      {/* --- Print-Only Content --- */}
      <div className="print-only">
        <div className="id-card-print-layout">
          <div className="id-card-print-wrapper">
            <IdCardContent data={data} organizationLogoUrl={organizationLogoUrl} userProfileImageUrl={userProfileImageUrl} isBackView={false} />
          </div>
          <div className="id-card-print-wrapper">
            <IdCardContent data={data} organizationLogoUrl={organizationLogoUrl} userProfileImageUrl={userProfileImageUrl} isBackView={true} />
          </div>
        </div>
      </div>
    </>
  );
}