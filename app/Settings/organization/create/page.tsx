"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createOrganization } from "../actions/organization";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface OrganizationFormData {
  name: string;
  address: string;
  phone: string;
}

export default function CreateOrganizationPage() {
  const router = useRouter();

  const [formData, setFormData] = React.useState<OrganizationFormData>({
    name: "",
    address: "",
    phone: "",
  });

  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = React.useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (!formData.name || !formData.address || !formData.phone) {
      setError("Please fill in all required fields.");
      setIsSubmitting(false);
      return;
    }
    const dataToSend = {
        name: formData.name,
        address: formData.address,
        phone: formData.phone,
    };

    try {
      await createOrganization(dataToSend);
      toast.success("Organization created successfully!");
      setFormData({ name: "", address: "", phone: "" });
      setLogoFile(null);
      setLogoPreviewUrl(null);
      router.push("Settings/organization/organizations"); 
    } catch (err: any) {
      const errorMessage = err.message || "An error occurred while creating the organization.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 bg-muted/50 text-foreground">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 bg-muted/50 text-foreground">
        <div className="space-y-2">
          <Button variant="outline" size="sm" className="mb-2" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to All Organizations
          </Button>
          <h1 className="text-2xl font-bold">Create New Organization</h1>
        </div>
      </header>

      <Card className="w-full overflow-hidden bg-muted/50 text-foreground">
        <CardHeader className="bg-muted/50">
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>Enter the details for your new organization.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <Label htmlFor="name">Organization Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                  className="mt-1"
                  placeholder="e.g., Acme Corporation"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                  className="mt-1"
                  placeholder="e.g., 123 Main St, Anytown, USA"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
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
                Create Organization
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}