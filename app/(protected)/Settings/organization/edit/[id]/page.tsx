"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { toast } from 'sonner';
import { 
  getOrganizationDetail, 
  updateOrganization, 
  deleteOrganizationLogo 
} from "../../actions/organization";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, Trash2, Camera, ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
  logo?: string | null;
}

export default function EditOrganizationPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? parseInt(params.id, 10) : NaN;

  const [organization, setOrganization] = React.useState<Organization | null>(null);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = React.useState<string | null>(null);

  const [isLoading, setIsLoading] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isNaN(id) || id <= 0) {
      setError("Invalid Organization ID provided.");
      setIsLoading(false);
      return;
    }

    const fetchOrganization = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const org = await getOrganizationDetail(id);
        setOrganization(org);
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch organization details. Please try again.";
        setError(errorMessage);
        
        // Show error toast
        toast.error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrganization();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setOrganization((prev) => (prev ? { ...prev, [name]: value } : null));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const previewUrl = URL.createObjectURL(file);
      setLogoPreviewUrl(previewUrl);
      setError(null);
    }
  };

  const handleRemoveLogo = async () => {
    if (!organization) return;
    try {
      setIsSubmitting(true);
      await deleteOrganizationLogo(organization.id);
      setOrganization({ ...organization, logo: null });
      setLogoFile(null);
      setLogoPreviewUrl(null);
      
      // Show success toast
      toast.success("Organization logo has been removed successfully.");
    } catch (err: any) {
      const errorMessage = err.message || "Error removing logo";
      setError(errorMessage);
      
      // Show error toast
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!organization) return;

    setIsSubmitting(true);
    setError(null);

    const data = new FormData();
    data.append("name", organization.name);
    data.append("address", organization.address);
    data.append("phone", organization.phone);

    if (logoFile) {
      data.append("logo", logoFile);
    }

    try {
      await updateOrganization(id, data);
      setLogoFile(null);
      setLogoPreviewUrl(null);
      const updatedOrg = await getOrganizationDetail(id);
      setOrganization(updatedOrg);
      
      // Show success toast
      toast.success("Organization details have been updated successfully.");
      
      // Redirect to /Settings after a short delay
      setTimeout(() => {
        router.push("/Settings");
      }, 1500);
      
    } catch (err: any) {
      const errorMessage = err.message || "An error occurred while updating the organization.";
      setError(errorMessage);
      
      // Show error toast
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <button onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Organizations
              </button>
            </Button>
            <Skeleton className="h-8 w-48" />
          </div>
        </header>
        <Card className="w-full overflow-hidden">
          <CardHeader className="bg-muted/50">
            <Skeleton className="h-6 w-1/2" />
          </CardHeader>
          <CardContent className="grid gap-4 p-4">
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Error State ---
  if (error && !organization) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <button onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Organizations
              </button>
            </Button>
            <h1 className="text-2xl font-bold">Edit Organization</h1>
          </div>
        </header>
        <Card className="w-full overflow-hidden ">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold text-red-600">Error Loading Organization</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-red-500">{error}</div>
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => router.back()}>
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Not Found / Null State ---
  if (!organization) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <button onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Organizations
              </button>
            </Button>
            <h1 className="text-2xl font-bold">Edit Organization</h1>
          </div>
        </header>
        <Card className="w-full overflow-hidden">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold">Organization Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground">Organization not found or could not be loaded.</div>
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => router.back()}>
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Main Content / Success State ---
  return (
    <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-2">
          <Button asChild variant="outline" size="sm" className="mb-2">
            <button onClick={() => router.back()}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Organizations
            </button>
          </Button>
          <h1 className="text-2xl font-bold">Edit Organization - {organization.name}</h1>
        </div>
      </header>

      <Card className="w-full overflow-hidden bg-muted/50 text-foreground">
        <CardHeader className="bg-muted/50">
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>Update your organization's information here.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="grid grid-cols-1 gap-4">
              <Label htmlFor="logo-upload">Organization Logo</Label>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-300 flex items-center justify-center">
                  {logoPreviewUrl ? (
                    <Image src={logoPreviewUrl} alt="New Logo Preview" layout="fill" objectFit="cover" />
                  ) : organization?.logo ? (
                    <Image
                      src={organization.logo}
                      alt="Current Logo"
                      layout="fill"
                      objectFit="cover"
                      unoptimized
                    />
                  ) : (
                    <Camera className="h-8 w-8 sm:h-10 sm:w-10 text-gray-500" />
                  )}
                </div>
                <div className="flex flex-col items-start gap-3">
                  <div className="flex items-center gap-3">
                    <Button variant="secondary" asChild className="relative overflow-hidden">
                      <label htmlFor="logo-upload-btn" className="cursor-pointer flex items-center gap-2">
                        <Upload className="h-4 w-4" />
                        {logoPreviewUrl || organization?.logo ? "Change Logo" : "Upload Logo"}
                      </label>
                    </Button>
                    <Input
                      id="logo-upload-btn"
                      name="logo"
                      type="file"
                      accept="image/png, image/jpeg, image/webp, image/gif"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    {(logoPreviewUrl || organization?.logo) && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleRemoveLogo}
                        className="text-red-600 hover:text-red-800 hover:border-red-400"
                        title="Remove Logo"
                        disabled={isSubmitting}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Recommended: PNG, JPG, GIF, or WebP. Max size 2MB.
                  </p>
                </div>
              </div>
            </section>
            <section className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <Label htmlFor="name">Organization Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={organization?.name || ""}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                  className="mt-1"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={organization?.address || ""}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                  className="mt-1"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={organization?.phone || ""}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                  className="mt-1"
                  placeholder="+1 234 567 890"
                />
              </div>
            </section>

            {/* Error Message Display */}
            {error && (
              <p className="text-sm font-medium text-red-600 text-center bg-red-50 border border-red-200 p-3 rounded-md">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-4 border-t pt-6">
              <Button variant="outline" type="button" onClick={() => router.back()} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}