// app/Settings/users/[id]/UserDetailPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Pencil, Printer } from "lucide-react";
import { getUserById, getUserQrCode } from "../actions/userActions";
import { User } from "../types/UserTypes";
import Link from "next/link";
import Image from "next/image";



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
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch user details");
        console.error("Error fetching user details:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  const handlePrintRedirect = () => {
    if (userId) {
      // Open print page in a new tab
      window.open(`/Settings/users/${userId}/print`, '_blank');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center flex items-center justify-center">
        <Loader2 className="mr-2 h-8 w-8 animate-spin" />
        Loading user details...
      </div>
    );
  }
  if (error) {
    return (
      <div className="container mx-auto px-4 py-8 text-center text-destructive">
        Error: {error}
        <div className="mt-4">
          <Link href="/Settings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Settings
            </Button>
          </Link>
        </div>
      </div>
    );
  }
  if (!user) {
    return <div className="container mx-auto px-4 py-8 text-center">User not found.</div>;
  }
  
  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Link href="/Settings">
            <Button variant="outline" size="icon" className="mr-4">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">User Details</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/Settings/users/${userId}/edit`}>
            <Button variant="outline">
              <Pencil className="mr-2 h-4 w-4" /> Edit User
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={handlePrintRedirect}
          >
            <Printer className="mr-2 h-4 w-4" /> Print ID
          </Button>
        </div>
      </div>

      <Card className="bg-muted/50 text-foreground">
        <CardHeader>
          <CardTitle>{user.full_name}</CardTitle>
          <CardDescription>{user.email} ({user.emp_id})</CardDescription>
        </CardHeader>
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
                  width={40}
                  height={40}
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
      </Card>
    </div>
  );
}