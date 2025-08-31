"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { getAllOrganizations, deleteOrganization, setActiveOrganization, getUserActiveOrganizationId } from "../actions/organization";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Edit, Star } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
}

export default function OrganizationsList() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [organizationToDelete, setOrganizationToDelete] = useState<number | null>(null);
  const [activeOrganizationId, setActiveOrganizationId] = useState<number | null>(null);
  const [isUpdatingActiveOrg, setIsUpdatingActiveOrg] = useState<boolean>(false);
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [orgData, activeId] = await Promise.all([
          getAllOrganizations(),
          getUserActiveOrganizationId()
        ]);
        setOrganizations(orgData);
        setActiveOrganizationId(activeId);
      } catch (err: any) {
        const errorMessage = err.message || "Failed to fetch organizations";
        setError(errorMessage);
        toast.error("Error fetching organizations");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleDelete = async () => {
    if (!organizationToDelete) return;

    try {
      await deleteOrganization(organizationToDelete);
      setOrganizations(organizations.filter(org => org.id !== organizationToDelete));
      if (organizationToDelete === activeOrganizationId) {
        setActiveOrganizationId(null);
      }
      setDeleteDialogOpen(false);
      toast.success("Organization deleted successfully.");
    } catch (err: any) {
      const errorMessage = err.message || "Failed to delete organization";
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleSetActive = async (orgId: number) => {
    if (isUpdatingActiveOrg) return;

    setIsUpdatingActiveOrg(true);
    try {
      await setActiveOrganization(orgId, true);
      setActiveOrganizationId(orgId);
      toast.success("Organization set as active.");
    } catch (err: any) {
      const errorMessage = err.message || "Failed to set active organization";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUpdatingActiveOrg(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/50 text-foreground">
      <div className="mx-auto max-w-6xl">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-foreground ">Organizations</h1>
          <Button onClick={() => router.push("Settings/organization/create")}>
            <Plus className="mr-2 h-4 w-4" />
            Add Organization
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 bg-muted/50 text-foreground">
          {organizations.map((org) => (
            <Card key={org.id} className="hover:shadow-lg transition-shadow flex flex-col bg-muted/50 text-foreground">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{org.name}</CardTitle>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`Settings/organization/edit/${org.id}`)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setOrganizationToDelete(org.id);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-grow">
                <div className="space-y-2 text-sm flex-grow flex flex-col justify-between">
                  <div>
                    <div className="flex items-center mb-2">
                      <svg
                        className="h-4 w-4 mr-2 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>{org.address}</span>
                    </div>
                    <div className="flex items-center">
                      <svg
                        className="h-4 w-4 mr-2 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                        />
                      </svg>
                      <span>{org.phone}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                    <Label htmlFor={`active-org-${org.id}`} className="flex items-center cursor-pointer">
                      {isUpdatingActiveOrg && activeOrganizationId === org.id ? (
                        <div className="animate-spin mr-2">
                          <svg className="w-5 h-5 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2v4M12 18v4M4.93 4.93l2.828 2.828M16.47 16.47l2.828 2.828M18 12h4M6 12h4M16.47 4.93l-2.828 2.828M4.93 16.47l-2.828-2.828"></path>
                          </svg>
                        </div>
                      ) : (
                        <Star
                          className={`w-5 h-5 mr-2 ${
                            activeOrganizationId === org.id ? "fill-current text-yellow-500" : "text-gray-400"
                          }`}
                        />
                      )}
                      Set Active
                    </Label>
                    <input
                      type="radio"
                      id={`active-org-${org.id}`}
                      name="activeOrganization"
                      value={org.id}
                      checked={activeOrganizationId === org.id}
                      onChange={() => handleSetActive(org.id)}
                      disabled={isUpdatingActiveOrg}
                      className="form-radio h-5 w-5 text-yellow-600"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the organization.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}