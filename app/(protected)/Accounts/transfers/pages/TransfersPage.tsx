// app/(protected)/Accounts/features/transfers/pages/TransfersPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Icons
import { SendHorizontal, History, Loader2 } from "lucide-react";

// Feature Components
import TransferForm from "../components/TransferForm";
import TransferHistory from "../components/TransferHistory";

// Types
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";

// Actions
import { getBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { getUser } from "@/lib/auth";

type UserData = {
    id: number;
    branch?: number | { id: number; name: string } | null;
} | null;

export default function TransfersPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { can } = useAuth();

    const [activeTab, setActiveTab] = useState<"create" | "history">(
        (searchParams.get("tab") as "create" | "history") || "create"
    );
    const [branches, setBranches] = useState<Branch[]>([]);
    const [userData, setUserData] = useState<UserData>(null);
    const [loading, setLoading] = useState(true);

    const canCreate = can("add_accounttransfer");
    const canView = can("view_accounttransfer");

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [branchData, user] = await Promise.all([getBranches(), getUser()]);
                setBranches(branchData?.results || []);
                setUserData(user as UserData);
            } catch (error) {
                console.error("Failed to load transfer page data:", error);
                toast.error("Failed to load required data");
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    useEffect(() => {
        const tabParam = searchParams.get("tab") as "create" | "history";
        if (tabParam && tabParam !== activeTab) {
            setActiveTab(tabParam);
        }
    }, [searchParams, activeTab]);

    const handleTabChange = (type: "create" | "history") => {
        setActiveTab(type);
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", type);
        router.replace(`?${params.toString()}`);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
                        <TransferForm branches={branches} userData={userData} />
                    ) : (
                        <TransferHistory />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}