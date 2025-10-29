// app\v1\SOCLexchange\components\returns\DirectRefundModal.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, HandCoins, CreditCard, Wallet, ArrowLeftRight, AlertCircle } from "lucide-react";
import { SaleReturn } from "../../types/PRtype";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";
import { ProcessRefundPayload } from "@/app/(protected)/v1/SOCLexchange/actions/PRactions";
import { formatCurrency } from "@/lib/utils/utils";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PaymentType {
  id: number;
  name: string;
}
interface BankAccount {
  id: number;
  account_name: string;
  bank_name: string;
}
interface MFSAccount {
  id: number;
  account_name: string;
  phone_number: string;
  provider: string;
}
interface CashAccount {
  id: number;
  balance: string;
  branch_details: {
    id: number;
    name: string;
  };
  branch_name: string;
}

async function fetchSelectData<T>(endpoint: string): Promise<T[]> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed.");
  const url = `${API_BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch ${endpoint}`);
  const data = await res.json();
  return data.results || data;
}

// Updated schema for flexible refund methods
const refundFormSchema = z.object({
  refund_method: z.enum(["original", "cash", "credit", "adjust_due"]),
  payment_type: z.string().optional(),
  bank_account_id: z.string().optional(),
  mfs_account_id: z.string().optional(),
  cash_account_id: z.string().optional(),
  notes: z.string().optional(),
}).refine((data) => {
  if (!data.refund_method) {
    return false;
  }
  return true;
}, {
  message: "Please select a refund method",
  path: ["refund_method"],
}).refine((data) => {
  // For original and cash methods, payment type is required
  if (data.refund_method === "original" || data.refund_method === "cash") {
    return !!data.payment_type;
  }
  return true;
}, {
  message: "Payment type is required for this refund method",
  path: ["payment_type"],
}).refine((data) => {
  // For original and cash methods, exactly one account must be provided
  if (data.refund_method === "original" || data.refund_method === "cash") {
    const accounts = [data.bank_account_id, data.mfs_account_id, data.cash_account_id];
    return accounts.filter(acc => acc !== undefined && acc !== "").length === 1;
  }
  return true;
}, {
  message: "Please select one destination account",
  path: ["bank_account_id"],
});

interface DirectRefundModalProps {
  saleReturn: SaleReturn;
  onProcessRefund: (payload: ProcessRefundPayload) => Promise<any>;
  isLoading: boolean;
}

export default function DirectRefundModal({
  saleReturn,
  onProcessRefund,
  isLoading,
}: DirectRefundModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const totalReturnValue = parseFloat(saleReturn.total_returned_value);

  const form = useForm<z.infer<typeof refundFormSchema>>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: {
      refund_method: "original",
      payment_type: "",
      notes: `Refund for return #${saleReturn.id} - ${saleReturn.product_name}`,
    },
  });

  const selectedRefundMethod = form.watch("refund_method");
  const selectedPaymentType = form.watch("payment_type");

  // Check if refund can be processed
  const canProcessRefund = saleReturn.status === "approved" && saleReturn.can_process_refund;

  useEffect(() => {
    if (isOpen && canProcessRefund) {
      const loadFormData = async () => {
        setIsLoadingData(true);
        try {
          const [ptData, baData, mfsData, caData] = await Promise.all([
            fetchSelectData<PaymentType>("transactions/payment-types/"),
            fetchSelectData<BankAccount>("transactions/bank-accounts/"),
            fetchSelectData<MFSAccount>("transactions/mfs-accounts/"),
            fetchSelectData<CashAccount>("transactions/cash-accounts/"),
          ]);
          setPaymentTypes(ptData);
          setBankAccounts(baData);
          setMfsAccounts(mfsData);
          setCashAccounts(caData);
        } catch (error) {
          console.error("Failed to load form data:", error);
        } finally {
          setIsLoadingData(false);
        }
      };
      loadFormData();
    }
  }, [isOpen, canProcessRefund]);

  const handleFormSubmit = async (values: z.infer<typeof refundFormSchema>) => {
    try {
      const payload: ProcessRefundPayload = {
        refund_method: values.refund_method,
        payment_type: values.payment_type ? parseInt(values.payment_type, 10) : undefined,
        notes: values.notes,
        bank_account_id: values.bank_account_id ? parseInt(values.bank_account_id, 10) : undefined,
        mfs_account_id: values.mfs_account_id ? parseInt(values.mfs_account_id, 10) : undefined,
        cash_account_id: values.cash_account_id ? parseInt(values.cash_account_id, 10) : undefined,
      };

      await onProcessRefund(payload);
      setIsOpen(false);
      form.reset();
    } catch (error) {
      // Error handling is done in the parent component
      console.error("Refund processing error:", error);
    }
  };

  const getRefundMethodDescription = (method: string) => {
    switch (method) {
      case "original":
        return "Refund through the original payment method used by the customer";
      case "cash":
        return "Immediate cash refund to the customer";
      case "credit":
        return "Convert refund amount to store credit for future purchases";
      case "adjust_due":
        return "Adjust the refund amount against customer's outstanding dues";
      default:
        return "";
    }
  };

  const getRefundMethodIcon = (method: string) => {
    switch (method) {
      case "original":
        return <CreditCard className="h-4 w-4" />;
      case "cash":
        return <HandCoins className="h-4 w-4" />;
      case "credit":
        return <Wallet className="h-4 w-4" />;
      case "adjust_due":
        return <ArrowLeftRight className="h-4 w-4" />;
      default:
        return <HandCoins className="h-4 w-4" />;
    }
  };

  // Get payment type name for account filtering
  const getPaymentTypeName = (paymentTypeId: string) => {
    return paymentTypes.find(pt => pt.id.toString() === paymentTypeId)?.name || "";
  };

  // Check if customer has due amount for adjust_due method
  const hasDueAmount = parseFloat(saleReturn.invoice_item.invoice.customer.total_due) > 0;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          disabled={isLoading || !canProcessRefund}
          variant={canProcessRefund ? "default" : "outline"}
          size="sm"
        >
          <HandCoins className="mr-2 h-4 w-4" />
          {saleReturn.status === "approved" ? "Process Refund" : "Refund Processing"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Process Customer Refund</DialogTitle>
        </DialogHeader>
        
        {!canProcessRefund && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {saleReturn.status === "pending_approval" && "Refund cannot be processed - return is pending approval"}
              {saleReturn.status === "rejected" && "Refund cannot be processed - return was rejected"}
              {saleReturn.status === "processed" && "Refund has already been processed"}
            </AlertDescription>
          </Alert>
        )}

        {canProcessRefund && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              {/* Return Information */}
              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Customer:</span>
                      <span className="text-sm">{saleReturn.customer_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Product:</span>
                      <span className="text-sm">{saleReturn.product_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Invoice:</span>
                      <span className="text-sm">{saleReturn.invoice_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Original Payment:</span>
                      <span className="text-sm">{saleReturn.original_payment_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Customer Due:</span>
                      <span className="text-sm">{formatCurrency(parseFloat(saleReturn.invoice_item.invoice.customer.total_due))}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-sm font-bold">Refund Amount:</span>
                      <span className="text-sm font-bold text-primary">{formatCurrency(totalReturnValue)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Refund Method Selection */}
              <FormField
                control={form.control}
                name="refund_method"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Refund Method</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-2"
                      >
                        {[
                          { value: "original", label: "Original Payment Method" },
                          { value: "cash", label: "Cash Refund" },
                          { value: "credit", label: "Store Credit" },
                          { value: "adjust_due", label: "Adjust Against Due" },
                        ].map((method) => (
                          <div key={method.value} className="flex items-center space-x-2">
                            <RadioGroupItem 
                              value={method.value} 
                              id={method.value} 
                              disabled={method.value === "adjust_due" && !hasDueAmount}
                            />
                            <Label htmlFor={method.value} className="flex items-center space-x-2 cursor-pointer flex-1">
                              {getRefundMethodIcon(method.value)}
                              <span className="flex-1">{method.label}</span>
                              {method.value === "adjust_due" && !hasDueAmount && (
                                <span className="text-xs text-muted-foreground whitespace-nowrap">(No outstanding dues)</span>
                              )}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormDescription>
                      {getRefundMethodDescription(selectedRefundMethod)}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Payment Details - Only show for original and cash methods */}
              {(selectedRefundMethod === "original" || selectedRefundMethod === "cash") && (
                <>
                  <FormField
                    control={form.control}
                    name="payment_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Type</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                          disabled={isLoadingData}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isLoadingData ? "Loading..." : "Select payment type"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {paymentTypes.map((pt) => (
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

                  {/* Account Selection based on Payment Type */}
                  {selectedPaymentType && (
                    <>
                      {["Card", "Bank Transfer", "Cheque"].includes(getPaymentTypeName(selectedPaymentType)) && (
                        <FormField
                          control={form.control}
                          name="bank_account_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Bank Account</FormLabel>
                              <Select 
                                onValueChange={field.onChange} 
                                defaultValue={field.value}
                                disabled={isLoadingData}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={isLoadingData ? "Loading..." : "Select bank account"} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {bankAccounts.map((acc) => (
                                    <SelectItem key={acc.id} value={acc.id.toString()}>
                                      {acc.account_name} - {acc.bank_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {getPaymentTypeName(selectedPaymentType) === "Mobile Payment" && (
                        <FormField
                          control={form.control}
                          name="mfs_account_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Mobile Financial Service</FormLabel>
                              <Select 
                                onValueChange={field.onChange} 
                                defaultValue={field.value}
                                disabled={isLoadingData}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={isLoadingData ? "Loading..." : "Select MFS account"} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {mfsAccounts.map((acc) => (
                                    <SelectItem key={acc.id} value={acc.id.toString()}>
                                      {acc.provider} - {acc.phone_number}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {getPaymentTypeName(selectedPaymentType) === "Cash" && (
                        <FormField
                          control={form.control}
                          name="cash_account_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cash Drawer</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                disabled={isLoadingData}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={isLoadingData ? "Loading..." : "Select cash drawer"} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {cashAccounts.map((acc) => (
                                    <SelectItem key={acc.id} value={acc.id.toString()}>
                                      Main Drawer - {acc.branch_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </>
                  )}
                </>
              )}

              {/* Due Adjustment Warning */}
              {selectedRefundMethod === "adjust_due" && (
                <Card className="border-amber-200 bg-amber-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-amber-800">
                      <p className="font-medium">Adjusting against due amount</p>
                      <p className="mt-1">
                        This will reduce the customer's outstanding balance by {formatCurrency(totalReturnValue)}.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Store Credit Information */}
              {selectedRefundMethod === "credit" && (
                <Card className="border-blue-200 bg-blue-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-blue-800">
                      <p className="font-medium">Converting to store credit</p>
                      <p className="mt-1">
                        Customer will receive {formatCurrency(totalReturnValue)} in store credit for future purchases.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Add any additional notes about this refund..."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="flex flex-col sm:flex-row gap-2">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="sm:flex-1">
                    Cancel
                  </Button>
                </DialogClose>
                <Button 
                  type="submit" 
                  disabled={isLoading || isLoadingData}
                  className="sm:flex-1"
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Process Refund
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}