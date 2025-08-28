"use client";

import { useState, useEffect } from "react";
import { Banknote } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAllCashAccounts } from "../actions/bankaccountActions";
import { CashAccountPayload, cashAccountSchema } from "../actions/schemas";  // Import schema
import { z } from 'zod'; // Import Zod

// Define ApiResponse using Zod to directly validate against your CashAccount schema
const ApiResponseSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(cashAccountSchema), // VALIDATE CashAccountSchema for API Response
});

interface ApiResponse extends z.infer<typeof ApiResponseSchema> {}

export default function BranchCashAccounts() {
  const [accounts, setAccounts] = useState<CashAccountPayload[]>([]); // Use CashAccountPayload
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await getAllCashAccounts();
        const validatedData = ApiResponseSchema.parse(response); // VALIDATE the ENTIRE response against the API
        setAccounts(validatedData.results);
      } catch (error) {
        toast.error("Failed to fetch branch cash accounts");
        console.error("Zod validation error:", error); // MORE verbose error
      } finally {
        setLoading(false);
      }
    };
    fetchAccounts();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Branch Cash Accounts</h1>
          <p>Loading accounts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Branch Cash Accounts</h1>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Accounts</h2>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch Name</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Banknote className="h-4 w-4" />
                        {account.branch_details.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {account.balance}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}