//app\(protected)\Inventory\returnorexchange\components\returns\DirectRefundModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ShieldX } from "lucide-react";
import { PurchaseReturn } from "../../types/PRtype";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose, } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel, } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";
import { DirectRefundPayload } from "../../actions/PRactions";
import { formatCurrency } from "@/lib/utils/utils";
import { CustomCoinsIcon } from "@/components/icons/CustomCoinsIcon";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";


interface PaymentType { id: number; name: string; }
interface BankAccount { id: number; account_name: string; }
interface MfsAccount { id: number; provider_name: string; account_number: string; }
interface CashAccount { id: number; branch_name: string; }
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
  const { can } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MfsAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [centralCashAccounts, setCentralCashAccounts] = useState<CentralCashAccount[]>([]);
  const [isFormDataLoading, setIsFormDataLoading] = useState(false);

  const totalReturnValue = purchaseReturn.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);

  // Permission check - only users with edit permission can process refunds
  const canProcessRefund = can('edit');

  const form = useForm<z.infer<typeof refundFormSchema>>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: { payment_type: "", account_id: "", notes: `Refund for PR #${purchaseReturn.id}` },
  });

  useEffect(() => {
    if (isOpen && canProcessRefund) {
      const loadFormData = async () => {
        setIsFormDataLoading(true);
        try {
          const [ptData, baData, mfsData, caData, ccData] = await Promise.all([
            fetchSelectData<PaymentType>("payment-types"),
            fetchSelectData<BankAccount>("bank-accounts"),
            fetchSelectData<MfsAccount>("mfs-accounts"),
            fetchSelectData<CashAccount>("cash-accounts"),
            fetchSelectData<CentralCashAccount>("central-cash"),
          ]);
          setPaymentTypes(ptData);
          setBankAccounts(baData);
          setMfsAccounts(mfsData);
          setCashAccounts(caData);
          setCentralCashAccounts(ccData);
        } catch (error) {
          console.error("Failed to load form data:", error);
        } finally {
          setIsFormDataLoading(false);
        }
      };
      loadFormData();
      // Reset form when modal opens
      form.reset({ payment_type: "", account_id: "", notes: `Refund for PR #${purchaseReturn.id}` });
    }
  }, [isOpen, canProcessRefund, purchaseReturn.id, form]);

  const selectedPaymentTypeName = paymentTypes.find((pt) => pt.id.toString() === form.watch("payment_type"))?.name || "";

  const handleFormSubmit = async (values: z.infer<typeof refundFormSchema>) => {
    if (!canProcessRefund) {
      console.error("You don't have permission to process refunds.");
      return;
    }

    const payment_type = parseInt(values.payment_type, 10);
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
    if (success) {
      setIsOpen(false);
      form.reset();
    }
  };

  const validRefundMethods = ["Cash", "Bank Transfer", "Card", "Cheque", "Mobile Payment"];

  // Don't show trigger button if user doesn't have permission
  if (!canProcessRefund) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          disabled={isLoading || purchaseReturn.status !== 'approved'}
          variant="outline"
        >
          <CustomCoinsIcon className="mr-2 h-4 w-4" />
          Process Direct Refund
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Process Direct Refund</DialogTitle>
        </DialogHeader>

        {/* Status check */}
        {purchaseReturn.status !== 'approved' && (
          <Alert variant="destructive">
            <ShieldX className="h-4 w-4" />
            <AlertDescription>
              This return claim must be approved before processing a refund.
              Current status: {purchaseReturn.status.replace(/_/g, " ")}
            </AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <FormItem>
              <FormLabel>Refund Amount</FormLabel>
              <FormControl>
                <Input value={formatCurrency(totalReturnValue)} readOnly disabled className="bg-muted" />
              </FormControl>
            </FormItem>

            <FormField
              control={form.control}
              name="payment_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Refund Method</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value);
                      form.setValue("account_id", "");
                    }}
                    defaultValue={field.value}
                    disabled={purchaseReturn.status !== 'approved' || isFormDataLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select how money was received" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {paymentTypes
                        .filter((pt) => validRefundMethods.includes(pt.name))
                        .map((pt) => (
                          <SelectItem key={pt.id} value={pt.id.toString()}>
                            {pt.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {["Bank Transfer", "Card", "Cheque"].includes(selectedPaymentTypeName) && (
              <FormField
                control={form.control}
                name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination Bank Account</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={purchaseReturn.status !== 'approved'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a bank account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {bankAccounts.map((acc) => (
                          <SelectItem key={acc.id} value={`bank-${acc.id}`}>
                            {acc.account_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedPaymentTypeName === "Mobile Payment" && (
              <FormField
                control={form.control}
                name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination MFS Account</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={purchaseReturn.status !== 'approved'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an MFS account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mfsAccounts.map((acc) => (
                          <SelectItem key={acc.id} value={`mfs-${acc.id}`}>
                            {`${acc.provider_name} - ${acc.account_number}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedPaymentTypeName === "Cash" && (
              <FormField
                control={form.control}
                name="account_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Destination Cash Account</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={purchaseReturn.status !== 'approved'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a cash destination" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Central Holdings</SelectLabel>
                          {centralCashAccounts.map((acc) => (
                            <SelectItem key={acc.id} value={`central-${acc.id}`}>
                              {acc.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Branch Drawers</SelectLabel>
                          {cashAccounts.map((acc) => (
                            <SelectItem key={acc.id} value={`cash-${acc.id}`}>
                              Main Drawer: {acc.branch_name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} disabled={purchaseReturn.status !== 'approved'} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost" disabled={isLoading}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={isLoading || isFormDataLoading || purchaseReturn.status !== 'approved'}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Refund
              </Button>
            </DialogFooter>
          </form>
        </Form>

        {isFormDataLoading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}