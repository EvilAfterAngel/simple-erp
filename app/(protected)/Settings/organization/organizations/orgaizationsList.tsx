// app\(protected)\Settings\organization\organizations\organizationsList.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  getAllOrganizations,
  archiveOrganization,
  setActiveOrganization,
  getUserActiveOrganizationId,
  getActiveOrganizationPreference,
  restoreOrganization,
  hardDeleteOrganization
} from "../actions/organization";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Edit, Star, Search, Archive, RotateCcw, AlertTriangle } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { useDebounce } from "use-debounce";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
  logo: string | null;
}

interface UserRole {
  is_superuser?: boolean;
  groups?: string[];
}

export default function OrganizationsList() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [hardDeleteDialogOpen, setHardDeleteDialogOpen] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [activeOrganizationId, setActiveOrganizationId] = useState<number | null>(null);
  const [isUpdatingActiveOrg, setIsUpdatingActiveOrg] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [userRole, setUserRole] = useState<UserRole>({});
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [orgData, activePreference] = await Promise.all([
          getAllOrganizations(),
          getActiveOrganizationPreference()
        ]);

        // Filter organizations based on search term (only show active ones)
        const filteredOrgs = orgData.filter(org =>
          org.is_active !== false && // Only show non-archived organizations
          (org.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
            org.address.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
            org.phone.toLowerCase().includes(debouncedSearchTerm.toLowerCase()))
        );

        setOrganizations(filteredOrgs);
        setActiveOrganizationId(activePreference?.organization?.id || null);

        // Get user role from localStorage or context (you might have this from auth)
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setUserRole({
          is_superuser: user.is_superuser,
          groups: user.groups || []
        });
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

  const handleArchive = async () => {
    if (!selectedOrganization) return;

    try {
      await archiveOrganization(selectedOrganization.id);
      setOrganizations(organizations.filter(org => org.id !== selectedOrganization.id));
      if (selectedOrganization.id === activeOrganizationId) {
        setActiveOrganizationId(null);
      }
      setArchiveDialogOpen(false);
      setSelectedOrganization(null);
      toast.success(`Organization "${selectedOrganization.name}" archived successfully.`);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to archive organization";
      toast.error(errorMessage);
    }
  };

  const handleRestore = async () => {
    if (!selectedOrganization) return;

    try {
      await restoreOrganization(selectedOrganization.id);
      // Refresh the list to show restored organization
      const updatedOrgs = await getAllOrganizations();
      const filteredOrgs = updatedOrgs.filter(org =>
        org.is_active !== false &&
        (org.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          org.address.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          org.phone.toLowerCase().includes(debouncedSearchTerm.toLowerCase()))
      );
      setOrganizations(filteredOrgs);
      setRestoreDialogOpen(false);
      setSelectedOrganization(null);
      toast.success(`Organization "${selectedOrganization.name}" restored successfully.`);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to restore organization";
      toast.error(errorMessage);
    }
  };

  const handleHardDelete = async () => {
    if (!selectedOrganization) return;

    try {
      await hardDeleteOrganization(selectedOrganization.id);
      setOrganizations(organizations.filter(org => org.id !== selectedOrganization.id));
      if (selectedOrganization.id === activeOrganizationId) {
        setActiveOrganizationId(null);
      }
      setHardDeleteDialogOpen(false);
      setSelectedOrganization(null);
      toast.success(`Organization "${selectedOrganization.name}" permanently deleted.`);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to delete organization";
      toast.error(errorMessage);
    }
  };

  const handleSetActive = async (orgId: number) => {
    if (isUpdatingActiveOrg) return;

    setIsUpdatingActiveOrg(true);
    try {
      await setActiveOrganization(orgId);
      setActiveOrganizationId(orgId);
      toast.success("Organization set as active.");
    } catch (err: any) {
      const errorMessage = err.message || "Failed to set active organization";
      toast.error(errorMessage);
    } finally {
      setIsUpdatingActiveOrg(false);
    }
  };

  const canArchive = () => {
    // Regular users can archive, only superusers can restore/hard delete
    return true;
  };

  const canRestore = () => {
    return userRole.is_superuser === true;
  };

  const canHardDelete = () => {
    return userRole.is_superuser === true;
  };

  if (loading) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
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
      <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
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
    <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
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
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {org.name}
                            {org.id === activeOrganizationId && (
                              <Badge variant="secondary" className="text-xs">
                                Active
                              </Badge>
                            )}
                          </CardTitle>
                        </div>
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

                            {canArchive() && (
                              <DropdownMenuItem
                                className="text-orange-600 focus:text-orange-600"
                                onSelect={(e) => {
                                  e.preventDefault();
                                  setSelectedOrganization(org);
                                  setArchiveDialogOpen(true);
                                }}
                              >
                                <Archive className="mr-2 h-4 w-4" />
                                <span>Archive</span>
                              </DropdownMenuItem>
                            )}

                            {canRestore() && !org.is_active && (
                              <DropdownMenuItem
                                className="text-green-600 focus:text-green-600"
                                onSelect={(e) => {
                                  e.preventDefault();
                                  setSelectedOrganization(org);
                                  setRestoreDialogOpen(true);
                                }}
                              >
                                <RotateCcw className="mr-2 h-4 w-4" />
                                <span>Restore</span>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {canHardDelete() && (
                              <DropdownMenuItem
                                className="text-red-600 focus:text-red-600"
                                onSelect={(e) => {
                                  e.preventDefault();
                                  setSelectedOrganization(org);
                                  setHardDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Permanently Delete</span>
                              </DropdownMenuItem>
                            )}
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
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Label htmlFor={`active-org-${org.id}`} className="flex items-center cursor-pointer">
                                {isUpdatingActiveOrg && activeOrganizationId === org.id ? (
                                  <div className="animate-spin mr-2">
                                    <svg className="w-5 h-5 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M12 2v4M12 18v4M4.93 4.93l2.828 2.828M16.47 16.47l2.828 2.828M18 12h4M6 12h4M16.47 4.93l-2.828 2.828M4.93 16.47l-2.828-2.828"></path>
                                    </svg>
                                  </div>
                                ) : (
                                  <Star
                                    className={`w-5 h-5 mr-2 ${activeOrganizationId === org.id ? "fill-current text-yellow-500" : "text-muted-foreground"
                                      }`}
                                  />
                                )}
                                Set Active
                              </Label>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Make this your active organization</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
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

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Organization?</AlertDialogTitle>
            <AlertDialogDescription>
              This will archive "{selectedOrganization?.name}". Archived organizations won't appear in lists and can be restored later by superusers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchive}>Archive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore Confirmation Dialog */}
      <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Organization?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore "{selectedOrganization?.name}" and make it available again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore}>Restore</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Hard Delete Confirmation Dialog */}
      <AlertDialog open={hardDeleteDialogOpen} onOpenChange={setHardDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Permanently Delete Organization?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete "{selectedOrganization?.name}" and all associated data.
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-800 text-sm">
                Warning: This is irreversible!
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleHardDelete}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}