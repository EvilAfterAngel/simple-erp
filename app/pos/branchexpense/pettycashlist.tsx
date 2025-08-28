'use client';

import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PettyCash, PaginatedResponse } from "./types/pettyCashAccountTypes";
import { useEffect, useState, useCallback } from "react";
import { getPettyCashAccounts } from "@/app/pos/branchexpense/actions/pettyCashAccount";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils/utils";

interface PettyCashListProps {}

export default function PettyCashList({}: PettyCashListProps) {
    // FIXED: Corrected the function name to follow camelCase convention
    const [pettyCashAccounts, setPettyCashAccounts] = useState<PettyCash[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const fetchPettyAccounts = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const paginatedData: PaginatedResponse<PettyCash> = await getPettyCashAccounts();
            
            console.log("API Data:", paginatedData);
            setPettyCashAccounts(paginatedData.results || []);

        } catch (e: unknown) {
            let errorMessage = "Failed to load petty cash funds.";
            if (e instanceof Error) {
                errorMessage = e.message;
            } else {
                errorMessage = String(e);
            }
            console.error("Error fetching petty cash funds:", e);
            setError(errorMessage);
            setPettyCashAccounts([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPettyAccounts();
    }, [fetchPettyAccounts]);

    if (isLoading) {
        return (
            <Card className="border rounded-lg overflow-hidden max-w-2xl mx-auto">
                <CardHeader className="bg-muted/50">
                    <CardTitle className="text-lg font-semibold">
                        <Skeleton className="h-6 w-1/2" />
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableCaption>
                                <Skeleton className="h-4 w-1/4" />
                            </TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[100px]"><Skeleton /></TableHead>
                                    <TableHead><Skeleton /></TableHead>
                                    <TableHead><Skeleton /></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium"><Skeleton className="h-4 w-16" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        return (
            <Card className="border rounded-lg overflow-hidden max-w-2xl mx-auto">
                <CardHeader className="bg-muted/50">
                    <CardTitle className="text-lg font-semibold">
                        Petty Cash
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="py-8 text-center text-red-500">{error}</div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border rounded-lg overflow-hidden max-w-2xl mx-auto">
            <CardHeader className="bg-muted/50">
                <CardTitle className="text-lg font-semibold">
                    Petty Cash Accounts
                </CardTitle>
            </CardHeader>
            <CardContent>
                {pettyCashAccounts.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                        No petty Account accounts found
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table className="min-w-[300px]">
                            <TableCaption>A list of petty Account accounts</TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[50px]">No.</TableHead>
                                    <TableHead className="min-w-[150px]">Petty Cash Name</TableHead>
                                    <TableHead className="text-right w-[120px]">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pettyCashAccounts.map((fund, index) => (
                                    <TableRow key={fund.id}>
                                        <TableCell className="font-medium">{index + 1}</TableCell>
                                        <TableCell className="py-2 cursor-pointer text-blue-500 hover:text-blue-700" onClick={() => router.push(`/pos/branchexpense/${fund.id}`)}>{fund.branch_name}</TableCell>
                                        <TableCell className="text-right py-2 font-medium">{formatCurrency(Number(fund.balance))}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}