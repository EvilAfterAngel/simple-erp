// Projects/features/transfers/pages/TransfersPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { SendHorizontal, History, Loader2, AlertCircle, ArrowLeft } from "lucide-react";

// Components
import { TransferForm } from "../components/TransferForm";
import { TransferHistory } from "../components/TransferHistory";

// Types
import { Project } from "../../../types/project-types";

// Actions
import { getProjects } from "../../../actions/project-actions";
import { getAllCentralCashes } from "@/app/(protected)/Accounts/actions/account-actions";

interface CentralCash {
    id: number;
    name: string;
    balance: string;
    location?: string;
}

export default function TransfersPage() {
    const router = useRouter();
    const { can, user } = useAuth();

    const [activeTab, setActiveTab] = useState<"create" | "history">("create");
    const [projects, setProjects] = useState<Project[]>([]);
    const [fundingSources, setFundingSources] = useState<CentralCash[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canCreate = can("add_accounttransfer") || can("create");
    const canView = can("view_accounttransfer") || can("view");

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            setError(null);
            try {
                const [projectsData, sourcesData] = await Promise.all([
                    getProjects(new URLSearchParams({ page_size: "100", status: "APPROVED" })),
                    getAllCentralCashes(),
                ]);
                setProjects(projectsData.results || []);
                setFundingSources(sourcesData || []);
            } catch (error) {
                console.error("Failed to load transfer page data:", error);
                setError("Failed to load required data");
                toast.error("Failed to load required data");
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    const handleTabChange = (type: "create" | "history") => {
        setActiveTab(type);
    };

    if (loading) {
        return (
            <div className="w-full max-w-7xl mx-auto">
                <div className="mb-6">
                    <Skeleton className="h-8 w-48 mb-2" />
                    <Skeleton className="h-4 w-64" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-48" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error) {
        return (
            <div className="w-full max-w-7xl mx-auto">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold">Account Transfers</h2>
                    <p className="text-muted-foreground text-sm">Move funds between internal accounts</p>
                </div>
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Go Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="mb-6">
                <h2 className="text-2xl font-bold">Account Transfers</h2>
                <p className="text-muted-foreground text-sm">Move funds between internal accounts</p>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap gap-2">
                        {canCreate && (
                            <Button
                                variant={activeTab === "create" ? "default" : "secondary"}
                                onClick={() => handleTabChange("create")}
                                className="rounded-full h-9 px-4 text-sm"
                            >
                                <SendHorizontal className="mr-2 h-4 w-4" />
                                Create Transfer
                            </Button>
                        )}
                        {canView && (
                            <Button
                                variant={activeTab === "history" ? "default" : "secondary"}
                                onClick={() => handleTabChange("history")}
                                className="rounded-full h-9 px-4 text-sm"
                            >
                                <History className="mr-2 h-4 w-4" />
                                Transfer History
                            </Button>
                        )}
                    </div>
                    <CardDescription className="mt-3 italic border-l-2 pl-3 border-primary">
                        {activeTab === "create"
                            ? "Initiate a new internal fund transfer between accounts"
                            : "View and track all previous internal account transfers"}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {activeTab === "create" ? (
                        <TransferForm
                            projects={projects}
                            fundingSources={fundingSources}
                            userData={user}
                        />
                    ) : (
                        <TransferHistory />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}