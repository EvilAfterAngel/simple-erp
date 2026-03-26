// app\(protected)\Settings\organization\edit\[id]\page.tsx
"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { toast } from 'sonner';
import {
  getOrganizationDetail,
  updateOrganizationWithLogo,
  deleteOrganizationLogo,
  archiveOrganization,
  restoreOrganization
} from "../../actions/organization";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, Trash2, Camera, ArrowLeft, Archive, RotateCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
  logo?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by_email: string | null;
  updated_by_email: string | null;
}

export default function EditOrganizationPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? parseInt(params.id, 10) : NaN;

  const [organization, setOrganization] = React.useState<Organization | null>(null);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<{ is_superuser?: boolean }>({});

  const [isLoading, setIsLoading] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Dialog states
  const [archiveDialogOpen, setArchiveDialogOpen] = React.useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = React.useState(false);

  // Helper function to navigate to organization list
  const navigateToOrganizationList = () => {
    router.push("/Settings?page=organization");
  };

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

        // Get user role from localStorage or context
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setUserRole({
          is_superuser: user.is_superuser
        });
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch organization details. Please try again.";
        setError(errorMessage);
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
      // Validate file type
      const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        toast.error("Please upload a valid image file (PNG, JPG, WEBP, or GIF)");
        return;
      }

      // Validate file size (2MB max)
      if (file.size > 2 * 1024 * 1024) {
        toast.error("File size must be less than 2MB");
        return;
      }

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
      toast.success("Organization logo has been removed successfully.");
    } catch (err: any) {
      const errorMessage = err.message || "Error removing logo";
      setError(errorMessage);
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

    const formData = new FormData();
    formData.append("name", organization.name);
    formData.append("address", organization.address);
    formData.append("phone", organization.phone);

    if (logoFile) {
      formData.append("logo", logoFile);
    }

    try {
      await updateOrganizationWithLogo(id, formData);
      setLogoFile(null);
      setLogoPreviewUrl(null);
      const updatedOrg = await getOrganizationDetail(id);
      setOrganization(updatedOrg);

      toast.success("Organization details have been updated successfully.");

      // Redirect after delay
      setTimeout(() => {
        navigateToOrganizationList();
      }, 1500);

    } catch (err: any) {
      const errorMessage = err.message || "An error occurred while updating the organization.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async () => {
    if (!organization) return;

    try {
      setIsSubmitting(true);
      await archiveOrganization(organization.id);
      toast.success(`Organization "${organization.name}" archived successfully.`);
      setArchiveDialogOpen(false);
      navigateToOrganizationList();
    } catch (err: any) {
      const errorMessage = err.message || "Failed to archive organization";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async () => {
    if (!organization) return;

    try {
      setIsSubmitting(true);
      await restoreOrganization(organization.id);
      toast.success(`Organization "${organization.name}" restored successfully.`);
      setRestoreDialogOpen(false);

      // Refresh organization data
      const updatedOrg = await getOrganizationDetail(id);
      setOrganization(updatedOrg);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to restore organization";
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
            <Button variant="outline" size="sm" className="mb-2" onClick={navigateToOrganizationList}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Organizations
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
            <Button variant="outline" size="sm" className="mb-2" onClick={navigateToOrganizationList}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Organizations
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
              <Button variant="outline" onClick={navigateToOrganizationList}>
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
            <Button variant="outline" size="sm" className="mb-2" onClick={navigateToOrganizationList}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Organizations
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
              <Button variant="outline" onClick={navigateToOrganizationList}>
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
    <>
      <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button variant="outline" size="sm" className="mb-2" onClick={navigateToOrganizationList}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Organizations
            </Button>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">Edit Organization - {organization.name}</h1>
              {!organization.is_active && (
                <Badge variant="destructive" className="text-xs">
                  Archived
                </Badge>
              )}
            </div>
          </div>

          {/* Action Buttons for Archived/Restore */}
          {userRole.is_superuser && (
            <div className="flex gap-2">
              {organization.is_active ? (
                <Button
                  variant="outline"
                  className="border-orange-500 text-orange-600 hover:bg-orange-50"
                  onClick={() => setArchiveDialogOpen(true)}
                  disabled={isSubmitting}
                >
                  <Archive className="mr-2 h-4 w-4" />
                  Archive Organization
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="border-green-500 text-green-600 hover:bg-green-50"
                  onClick={() => setRestoreDialogOpen(true)}
                  disabled={isSubmitting}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Restore Organization
                </Button>
              )}
            </div>
          )}
        </header>

        <Card className="w-full overflow-hidden bg-muted/50 text-foreground">
          <CardHeader className="bg-muted/50">
            <CardTitle>Organization Details</CardTitle>
            <CardDescription>Update your organization's information here.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Status Banner for Archived Organizations */}
            {!organization.is_active && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-md">
                <div className="flex items-center gap-2 text-orange-800">
                  <Archive className="h-5 w-5" />
                  <p className="text-sm font-medium">
                    This organization is archived. Archived organizations are read-only and cannot be edited.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              <section className="grid grid-cols-1 gap-4">
                <Label htmlFor="logo-upload">Organization Logo</Label>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-300 flex items-center justify-center">
                    {logoPreviewUrl ? (
                      <Image src={logoPreviewUrl} alt="New Logo Preview" fill className="object-cover" />
                    ) : organization?.logo ? (
                      <Image
                        src={organization.logo}
                        alt="Current Logo"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <Camera className="h-8 w-8 sm:h-10 sm:w-10 text-gray-500" />
                    )}
                  </div>
                  {organization.is_active && (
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
                          disabled={!organization.is_active}
                        />
                        {(logoPreviewUrl || organization?.logo) && (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={handleRemoveLogo}
                            className="text-red-600 hover:text-red-800 hover:border-red-400"
                            title="Remove Logo"
                            disabled={isSubmitting || !organization.is_active}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Recommended: PNG, JPG, WEBP, or GIF. Max size 2MB.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <Separator />

              <section className="grid grid-cols-1 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Organization Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={organization?.name || ""}
                    onChange={handleInputChange}
                    required
                    disabled={isSubmitting || !organization.is_active}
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
                    disabled={isSubmitting || !organization.is_active}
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
                    disabled={isSubmitting || !organization.is_active}
                    className="mt-1"
                    placeholder="+1 234 567 890"
                  />
                </div>
              </section>

              {/* Audit Information */}
              <Separator />
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Created: {organization.created_at ? new Date(organization.created_at).toLocaleString() : 'N/A'}</p>
                <p>Last Updated: {organization.updated_at ? new Date(organization.updated_at).toLocaleString() : 'N/A'}</p>
                {organization.created_by_email && (
                  <p>Created by: {organization.created_by_email}</p>
                )}
                {organization.updated_by_email && organization.updated_by_email !== organization.created_by_email && (
                  <p>Last updated by: {organization.updated_by_email}</p>
                )}
              </div>

              {/* Error Message Display */}
              {error && (
                <p className="text-sm font-medium text-red-600 text-center bg-red-50 border border-red-200 p-3 rounded-md">
                  {error}
                </p>
              )}

              {/* Form Actions */}
              {organization.is_active && (
                <div className="flex justify-end gap-4 border-t pt-6">
                  <Button variant="outline" type="button" onClick={navigateToOrganizationList} disabled={isSubmitting}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-orange-600 flex items-center gap-2">
              <Archive className="h-5 w-5" />
              Archive Organization?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will archive "{organization?.name}". Archived organizations will not appear in lists and cannot be edited until restored.
              {userRole.is_superuser && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-blue-800 text-sm">
                  ℹ️ As a superuser, you can restore this organization later.
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchive} className="bg-orange-600 hover:bg-orange-700">
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore Confirmation Dialog */}
      <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-green-600 flex items-center gap-2">
              <RotateCcw className="h-5 w-5" />
              Restore Organization?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will restore "{organization?.name}" and make it available again. The organization will become editable once restored.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} className="bg-green-600 hover:bg-green-700">
              Restore
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}