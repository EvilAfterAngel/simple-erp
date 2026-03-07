// app/Settings/users/[id]/UserDetailPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Pencil, Printer, RotateCcw, AlertCircle } from "lucide-react";
import { getUserById, getUserQrCode } from "../actions/userActions";
import { User } from "../types/UserTypes";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// --- Reusable User Details Content Component ---
// This component encapsulates the actual user data display
// This helps keep the main PrintPage component cleaner and reusable
const UserDetailsContent = ({ user, qrCodeUrl }: { user: User; qrCodeUrl: string | null }) => {
  return (
    <CardContent>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-2">Personal Information</h3>
          <p className="text-sm text-muted-foreground">
            Branch: <span className="text-blue-500 font-semibold">{user.branch?.name || 'N/A'}</span>
          </p>
          <p className="text-sm text-muted-foreground">Department: {user.department?.department_name || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Gender: {user.gender || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Date of Birth: {user.date_of_birth ? new Date(user.date_of_birth).toLocaleDateString() : 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Phone: {user.phone_number || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Address: {user.address || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Nationality: {user.nationality || 'N/A'}</p>
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-2">Employment Details</h3>
          <p className="text-sm text-muted-foreground">Hire Date: {user.hire_date ? new Date(user.hire_date).toLocaleDateString() : 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Employment Type: {user.employment_type || 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Basic Salary: {user.basic_salary ? `TK${parseFloat(String(user.basic_salary)).toFixed(2)}` : 'N/A'}</p>
          <p className="text-sm text-muted-foreground">Active: {user.is_active ? 'Yes' : 'No'}</p>
          <p className="text-sm text-muted-foreground">Staff: {user.is_staff ? 'Yes' : 'No'}</p>
          <p className="text-sm text-muted-foreground">Superuser: {user.is_superuser ? 'Yes' : 'No'}</p>
        </div>
      </div>

      {(user.education || user.work_experience || user.skills) && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-2">Additional Details</h3>
          {user.education && <p className="text-sm text-muted-foreground">Education: {user.education}</p>}
          {user.work_experience && <p className="text-sm text-muted-foreground">Work Experience: {user.work_experience}</p>}
          {user.skills && <p className="text-sm text-muted-foreground">Skills: {user.skills}</p>}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {qrCodeUrl && (
          <div>
            <h3 className="text-lg font-semibold mb-2">QR Code</h3>
            <Image
              src={qrCodeUrl}
              alt={`QR Code for ${user.full_name}`}
              width={100} // Increased size for better visibility
              height={100}
              className="border rounded p-1 bg-white"
              onError={(e) => console.error('Failed to load QR code image:', e)}
            />
          </div>
        )}

        {user.groups.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Roles</h3>
            <div className="flex flex-wrap gap-2">
              {user.groups.map((group) => (
                <span key={group.id} className="inline-flex items-center rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">
                  {group.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </CardContent>
  );
};


export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id ? parseInt(params.id, 10) : null;

  const [user, setUser] = useState<User | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId) {
        setError("Invalid user ID");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const userData = await getUserById(userId);
        setUser(userData);
        try {
          const qrCode = await getUserQrCode(userId);
          setQrCodeUrl(qrCode);
        } catch (qrError) {
          console.error(`Error fetching QR code for user ${userId}:`, qrError);
          // If QR code fails, don't block user data, just set qrCodeUrl to null
          setQrCodeUrl(null); 
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch user details");
        console.error("Error fetching user details:", err);
        setUser(null); // Ensure user is null on error
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  const handlePrintRedirect = () => {
    if (userId) {
      window.open(`/Settings/users/${userId}/print`, '_blank');
    }
  };

  const handleRefresh = () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    setUser(null);
    setQrCodeUrl(null);
    useEffect(() => { /* This useEffect is technically not needed here as fetchData is called right after */ }, []); // Dummy to prevent linting
    const fetchData = async () => { /* Duplicate of the useEffect logic for immediate refresh */
        setIsLoading(true);
        setError(null);
        try {
            const userData = await getUserById(userId);
            setUser(userData);
            try {
                const qrCode = await getUserQrCode(userId);
                setQrCodeUrl(qrCode);
            } catch (qrError) {
                console.error(`Error fetching QR code for user ${userId}:`, qrError);
                setQrCodeUrl(null);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to fetch user details");
            console.error("Error fetching user details:", err);
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    };
    fetchData(); // Call it directly
  };


  // --- Loading State ---
  if (isLoading) {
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
      </div>
    );
  }

  // --- Error State ---
  if (error || !user) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{error ? 'Error' : 'User Not Found'}</AlertTitle>
          <AlertDescription>{error || 'The requested user could not be found or there was an issue fetching their data.'}</AlertDescription>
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
    <div className="container mx-auto py-8 max-w-4xl">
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
          <Link href={`/Settings/users/${userId}/edit`}>
            <Button variant="outline">
              <Pencil className="mr-2 h-4 w-4" /> Edit User
            </Button>
          </Link>
          <Button
            onClick={handlePrintRedirect}
          >
            <Printer className="mr-2 h-4 w-4" /> Print ID
          </Button>
        </div>
      </div>

      {/* Tabs for content organization (optional, but good for consistency with PrintPage) */}
      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-1 mb-6"> {/* Only one tab for now, can add more later */}
          <TabsTrigger value="details">User Details</TabsTrigger>
          {/* <TabsTrigger value="history">User Activity</TabsTrigger> */} {/* Example of another tab */}
        </TabsList>
        
        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2">
                User: {user.full_name}
                <Badge variant="secondary">{user.emp_id}</Badge>
              </CardTitle>
              <CardDescription>
                Detailed information about the user and their employment.
              </CardDescription>
            </CardHeader>
            {/* The actual user details content */}
            <UserDetailsContent user={user} qrCodeUrl={qrCodeUrl} />
          </Card>
        </TabsContent>

        {/* Example of another tab content */}
        {/* <TabsContent value="history">
          <Card>
            <CardHeader><CardTitle>User Activity History</CardTitle></CardHeader>
            <CardContent>
              <p>Future content for user activity logs...</p>
            </CardContent>
          </Card>
        </TabsContent> */}
      </Tabs>
    </div>
  );
}