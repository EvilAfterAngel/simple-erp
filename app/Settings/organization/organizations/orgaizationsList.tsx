"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { getAllOrganizations, deleteOrganization, setActiveOrganization, getUserActiveOrganizationId } from "../actions/organization";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Edit, Star, Search } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { useDebounce } from "use-debounce";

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
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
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
        
        // Filter organizations based on search term
        const filteredOrgs = orgData.filter(org => 
          org.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          org.address.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          org.phone.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        );
        
        setOrganizations(filteredOrgs);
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
  }, [debouncedSearchTerm]);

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
      <div className="w-full max-w-6xl mx-auto mt-8 bg-muted/50 text-foreground">
        <Card className="bg-muted/50 text-foreground">
          <CardContent className="p-6">
            <div className="text-center py-8">Loading organizations...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-6xl mx-auto mt-8 bg-muted/50 text-foreground">
        <Card className="bg-muted/50 text-foreground">
          <CardContent className="p-6">
            <div className="bg-red-50 border-l-4 border-red-500 p-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 bg-muted/50 text-foreground">
      <Toaster />
      <Card className="bg-muted/50 text-foreground">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Organizations</CardTitle>
            <Button size="sm" onClick={() => router.push("Settings/organization/create")}>
              <Plus className="mr-2 h-4 w-4" /> Add New
            </Button>
          </div>
        </CardHeader>
        
        {/* Search Bar */}
        <div className="px-6 pb-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search organizations by name, address, or phone..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <CardContent className="p-0">
          <div className="rounded-md border-t">
            {organizations.length === 0 ? (
              <div className="text-center py-8 px-6">
                {searchTerm ? "No organizations match your search." : "No organizations found."}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 p-6">
                {organizations.map((org) => (
                  <Card key={org.id} className="hover:shadow-lg transition-shadow flex flex-col bg-card text-card-foreground">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{org.name}</CardTitle>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.push(`Settings/organization/edit/${org.id}`)}>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-red-600 focus:text-red-600" 
                              onSelect={(e) => {
                                e.preventDefault();
                                setOrganizationToDelete(org.id);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-grow pb-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center">
                          <svg
                            className="h-4 w-4 mr-2 text-muted-foreground"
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
                          <span className="text-muted-foreground">{org.address}</span>
                        </div>
                        <div className="flex items-center">
                          <svg
                            className="h-4 w-4 mr-2 text-muted-foreground"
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
                          <span className="text-muted-foreground">{org.phone}</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-3 border-t">
                      <div className="flex items-center justify-between w-full">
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
                                activeOrganizationId === org.id ? "fill-current text-yellow-500" : "text-muted-foreground"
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
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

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
  );
}