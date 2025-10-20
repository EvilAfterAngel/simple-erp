//app\inventory\returnorexchange\returns\[id]\DirectRefundModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, HandCoins } from "lucide-react";
import { PurchaseReturn } from "../../types/PRtype";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger,DialogFooter,DialogClose,} from "@/components/ui/dialog";
import { Form,FormControl,FormField,FormItem,FormLabel,FormMessage,} from "@/components/ui/form";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,SelectGroup,SelectLabel,} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";
import { DirectRefundPayload } from "../../actions/PRactions";
import { formatCurrency } from "@/lib/utils/utils";


interface PaymentType { id: number; name: string; }
interface BankAccount { id: number; account_name: string; }
interface MfsAccount { id: number; provider_name: string; account_number: string; }
interface CashAccount { id: number; branch_name: string; }
// --- NEW: Interface for Central Cash ---
interface CentralCashAccount { id: number; name: string; }

async function fetchSelectData<T>(endpoint: string): Promise<T[]> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed.");
  const url = `${API_BASE_URL}transactions/${endpoint}/`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to fetch ${endpoint}`);
  const data = await res.json();
  return data.results || data;
}

const refundFormSchema = z.object({
  payment_type: z.string().min(1, "Payment type is required"),
  account_id: z.string().min(1, "Destination account is required"),
  notes: z.string().optional(),
});

interface DirectRefundModalProps {
  purchaseReturn: PurchaseReturn;
  onProcessRefund: (payload: DirectRefundPayload) => Promise<boolean>;
  isLoading: boolean;
}

export default function DirectRefundModal({ purchaseReturn, onProcessRefund, isLoading }: DirectRefundModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MfsAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  // --- NEW: State for Central Cash accounts ---
  const [centralCashAccounts, setCentralCashAccounts] = useState<CentralCashAccount[]>([]);

  const totalReturnValue = purchaseReturn.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);

  const form = useForm<z.infer<typeof refundFormSchema>>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: { payment_type: "", account_id: "", notes: `Refund for PR #${purchaseReturn.id}` },
  });

  useEffect(() => {
    if (isOpen) {
      const loadFormData = async () => {
        const [ptData, baData, mfsData, caData, ccData] = await Promise.all([
          fetchSelectData<PaymentType>("payment-types"),
          fetchSelectData<BankAccount>("bank-accounts"),
          fetchSelectData<MfsAccount>("mfs-accounts"),
          fetchSelectData<CashAccount>("cash-accounts"),
          // --- NEW: Fetch Central Cash accounts ---
          fetchSelectData<CentralCashAccount>("central-cash"),
        ]);
        setPaymentTypes(ptData); setBankAccounts(baData); setMfsAccounts(mfsData); setCashAccounts(caData);
        setCentralCashAccounts(ccData);
      };
      loadFormData();
    }
  }, [isOpen]);

  const selectedPaymentTypeName = paymentTypes.find((pt) => pt.id.toString() === form.watch("payment_type"))?.name || "";

  const handleFormSubmit = async (values: z.infer<typeof refundFormSchema>) => {
    const payment_type = parseInt(values.payment_type, 10);
    // --- UPDATED: Parse account_id to get type and numeric ID ---
    const [accountType, accountIdStr] = values.account_id.split("-");
    const account_id = parseInt(accountIdStr, 10);

    const payload: DirectRefundPayload = {
      amount: totalReturnValue,
      payment_type,
      notes: values.notes,
      bank_account_id: accountType === "bank" ? account_id : null,
      mfs_account_id: accountType === "mfs" ? account_id : null,
      cash_account_id: accountType === "cash" ? account_id : null,
      central_cash_account_id: accountType === "central" ? account_id : null,
    };
    const success = await onProcessRefund(payload);
    if (success) { setIsOpen(false); form.reset(); }
  };

  const validRefundMethods = ["Cash", "Bank Transfer", "Card", "Cheque", "Mobile Payment"];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild><Button disabled={isLoading}><HandCoins className="mr-2 h-4 w-4" />Process Direct Refund</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Process Direct Refund</DialogTitle></DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <FormItem><FormLabel>Refund Amount</FormLabel><FormControl><Input value={formatCurrency(totalReturnValue)} readOnly disabled /></FormControl></FormItem>
            <FormField control={form.control} name="payment_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Refund Method</FormLabel>
                  <Select onValueChange={(value) => { field.onChange(value); form.setValue("account_id", ""); }} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select how money was received" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {paymentTypes.filter((pt) => validRefundMethods.includes(pt.name)).map((pt) => (
                          <SelectItem key={pt.id} value={pt.id.toString()}>{pt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {["Bank Transfer", "Card", "Cheque"].includes(selectedPaymentTypeName) && (
              <FormField control={form.control} name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination Bank Account</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select a bank account" /></SelectTrigger></FormControl>
                      <SelectContent>{bankAccounts.map((acc) => (<SelectItem key={acc.id} value={`bank-${acc.id}`}>{acc.account_name}</SelectItem>))}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {selectedPaymentTypeName === "Mobile Payment" && (
              <FormField control={form.control} name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination MFS Account</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select an MFS account" /></SelectTrigger></FormControl>
                      <SelectContent>{mfsAccounts.map((acc) => (<SelectItem key={acc.id} value={`mfs-${acc.id}`}>{`${acc.provider_name} - ${acc.account_number}`}</SelectItem>))}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {/* --- UPDATED: Combined dropdown for all Cash destinations --- */}
            {selectedPaymentTypeName === "Cash" && (
              <FormField control={form.control} name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination Cash Account</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select a cash destination" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Central Holdings</SelectLabel>
                          {centralCashAccounts.map((acc) => (<SelectItem key={acc.id} value={`central-${acc.id}`}>{acc.name}</SelectItem>))}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Branch Drawers</SelectLabel>
                          {cashAccounts.map((acc) => (<SelectItem key={acc.id} value={`cash-${acc.id}`}>Main Drawer: {acc.branch_name}</SelectItem>))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField control={form.control} name="notes"
              render={({ field }) => (<FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
              <Button type="submit" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm Refund</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}