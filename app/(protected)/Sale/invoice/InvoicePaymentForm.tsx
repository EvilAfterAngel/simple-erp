"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster, toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from '@/context/AuthContext'; // Add this import

import { formatCurrency } from "@/lib/utils/utils";

import {
  getInvoiceById,
  createInvoicePayment,
  getPaymentTypes,
  getBankAccounts,
  getMfsAccounts,
  getCashAccounts,
} from "./actions/invoiceactions";
import {
  Invoice,
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount,
  CreateInvoicePaymentPayload,
} from "./types/invoiceType";

interface InvoicePaymentFormProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  invoiceId: number | null;
}

const InvoicePaymentForm: React.FC<InvoicePaymentFormProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  invoiceId,
}) => {
  const { user } = useAuth(); // Get user context
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [amount, setAmount] = useState("");
  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string>("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>("");
  const [selectedMfsAccountId, setSelectedMfsAccountId] = useState<string>("");
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>("");
  
  // Filter out "Bank Adjustment" payment type
  const filteredPaymentTypes = useMemo(() => {
    return paymentTypes.filter(pt => 
      !pt.name.toLowerCase().includes('bank adjustment')
    );
  }, [paymentTypes]);

  // Filter out "Default Payments Clearing (Internal Clearing)" bank account
  const filteredBankAccounts = useMemo(() => {
    return bankAccounts.filter(acc => 
      !acc.account_name.toLowerCase().includes('default payments clearing') && 
      !acc.account_name.toLowerCase().includes('internal clearing')
    );
  }, [bankAccounts]);

  const selectedPaymentType = useMemo(() => {
    return paymentTypes.find(pt => pt.id.toString() === selectedPaymentTypeId);
  }, [selectedPaymentTypeId, paymentTypes]);

  const dueAmount = useMemo(() => {
    return invoice ? parseFloat(invoice.due_amount) : 0;
  }, [invoice]);

  // Get the branch ID - prioritize invoice branch, fallback to user branch
  const effectiveBranchId = useMemo(() => {
    return invoice?.branch?.id || user?.branch?.id;
  }, [invoice, user]);

  useEffect(() => {
      if (isOpen && invoiceId) {
        const fetchData = async () => {
          setIsLoading(true);
          try {
            const inv = await getInvoiceById(invoiceId);
            setInvoice(inv);
            
            const initialDue = parseFloat(inv.due_amount);
            setAmount(initialDue > 0 ? initialDue.toFixed(2) : "");

            const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
              getPaymentTypes(),
              getBankAccounts(),
              getMfsAccounts(),
              // Use effective branch ID for cash accounts
              getCashAccounts(effectiveBranchId),
            ]);

            setPaymentTypes(pTypes);
            setBankAccounts(bAccounts);
            setMfsAccounts(mAccounts);
            setCashAccounts(cAccounts);

            // Auto-select cash payment type and cash account if applicable
            const cashPaymentType = pTypes.find(pt => 
              pt.name.toLowerCase().includes('cash') && 
              !pt.name.toLowerCase().includes('bank adjustment')
            );
            if (cashPaymentType && cAccounts.length > 0) {
              setSelectedPaymentTypeId(cashPaymentType.id.toString());
              // FIX: Correctly set the ID of the first cash account
              setSelectedCashAccountId(cAccounts[0].id.toString());
            }

          } catch (error) {
            toast.error("Failed to load payment details.");
            onClose();
          } finally {
            setIsLoading(false);
          }
        };
        fetchData();
      }
  }, [isOpen, invoiceId, onClose, effectiveBranchId]);

  const resetFormState = useCallback(() => {
    setInvoice(null);
    setAmount("");
    setSelectedPaymentTypeId("");
    setSelectedBankAccountId("");
    setSelectedMfsAccountId("");
    setSelectedCashAccountId("");
  }, []);

  const handleClose = () => {
    resetFormState();
    onClose();
  };

  const validateForm = () => {
    const numericAmount = parseFloat(amount);
    if (!amount || isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Invalid Amount", { description: "Please enter a valid amount greater than zero." });
      return false;
    }
    if (numericAmount > dueAmount) {
      toast.error("Invalid Amount", { description: `Amount cannot be greater than the due amount of ${formatCurrency(dueAmount)}.` });
      return false;
    }
    if (!selectedPaymentTypeId) {
      toast.error("Payment Type Required", { description: "Please select a payment type." });
      return false;
    }

    // For cash payments, ensure we have a cash account
    if (selectedPaymentType?.name.toLowerCase().includes('cash') && cashAccounts.length === 0) {
      toast.error("No Cash Account", { description: "No cash account available for this branch." });
      return false;
    }

    if ((selectedPaymentType?.name.toLowerCase().includes('card') || selectedPaymentType?.name.toLowerCase().includes('bank')) && !selectedBankAccountId) {
      toast.error("Account Required", { description: "Please select a bank account." });
      return false;
    }
    if (selectedPaymentType?.name.toLowerCase().includes('mobile') && !selectedMfsAccountId) {
      toast.error("Account Required", { description: "Please select an MFS account." });
      return false;
    }
    return true;
  };
  
  const handleSubmit = async () => {
    if (!invoiceId || !validateForm()) return;

    setIsSubmitting(true);
    const toastId = toast.loading("Processing payment...");

    try {
        const payload: CreateInvoicePaymentPayload = {
            invoice: invoiceId,
            amount: amount,
            payment_type: Number(selectedPaymentTypeId),
            bank_account: selectedBankAccountId ? Number(selectedBankAccountId) : null,
            mfs_account: selectedMfsAccountId ? Number(selectedMfsAccountId) : null,
            // Auto-select the cash account - it's already filtered by branch
            cash_account: selectedPaymentType?.name.toLowerCase().includes('cash') ? Number(selectedCashAccountId) : null,
        };

        await createInvoicePayment(payload);

        toast.success("Payment recorded successfully!", { id: toastId });
        onPaymentSuccess();
        handleClose();
    } catch (error: any) {
        console.error("Full payment error:", error); // Log the full error object
        toast.error("Payment failed.", { id: toastId, description: error.message });
    } finally {
        setIsSubmitting(false);
    }
  };  

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment for #{invoice?.invoice_number}</DialogTitle>
          <DialogDescription>
            Total: {formatCurrency(parseFloat(invoice?.total_amount || '0'))} | 
            Paid: {formatCurrency(parseFloat(invoice?.paid_amount || '0'))} | 
            <span className="font-bold text-red-600"> Due: {formatCurrency(dueAmount)}</span>
            {effectiveBranchId && (
              <span className="block text-xs text-muted-foreground mt-1">
                Branch: {invoice?.branch?.name || user?.branch?.name}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
            <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">Amount</Label>
              <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="col-span-3" type="number" placeholder="Enter amount to pay" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="paymentType" className="text-right">Pay Via</Label>
                <Select value={selectedPaymentTypeId} onValueChange={setSelectedPaymentTypeId}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a payment method" />
                    </SelectTrigger>
                    <SelectContent>
                        {filteredPaymentTypes.map(pt => <SelectItem key={pt.id} value={pt.id.toString()}>{pt.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            {selectedPaymentType?.name.toLowerCase().includes('cash') && (
              <>
                {cashAccounts.length > 0 && (
                  <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                      <Label htmlFor="cashAccount" className="text-right">Cash Account</Label>
                      <div className="col-span-3">
                        <Input 
                          value={cashAccounts.find(acc => acc.id.toString() === selectedCashAccountId)?.branch_details.name || cashAccounts[0]?.branch_details.name} 
                          readOnly 
                          disabled 
                          className="bg-muted"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Auto-selected for {invoice?.branch?.name || user?.branch?.name} branch
                        </p>
                      </div>
                  </div>
                )}
                {cashAccounts.length === 0 && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Cash Account</Label>
                    <div className="col-span-3">
                      <p className="text-sm text-destructive py-2">No cash account available for this branch</p>
                    </div>
                  </div>
                )}
              </>
            )}          

            {(selectedPaymentType?.name.toLowerCase().includes('card') || selectedPaymentType?.name.toLowerCase().includes('bank') || selectedPaymentType?.name.toLowerCase().includes('cheque')) && (
                 <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                    <Label htmlFor="bankAccount" className="text-right">Bank Account</Label>
                    <Select value={selectedBankAccountId} onValueChange={setSelectedBankAccountId}>
                        <SelectTrigger className="col-span-3"><SelectValue placeholder="Select bank account" /></SelectTrigger>
                        <SelectContent>
                            {filteredBankAccounts.map(acc => <SelectItem key={acc.id} value={acc.id.toString()}>{`${acc.account_name} (${acc.bank_details.name}) - ...${acc.account_number.slice(-4)}`}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            )}            
            {selectedPaymentType?.name.toLowerCase().includes('mobile') && (
                 <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                    <Label htmlFor="mfsAccount" className="text-right">MFS Account</Label>
                    <Select value={selectedMfsAccountId} onValueChange={setSelectedMfsAccountId}>
                        <SelectTrigger className="col-span-3"><SelectValue placeholder="Select MFS account" /></SelectTrigger>
                        <SelectContent>
                            {mfsAccounts.map(acc => <SelectItem key={acc.id} value={acc.id.toString()}>{`${acc.provider_name} - ${acc.account_number}`}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || isLoading || dueAmount <= 0}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {dueAmount <= 0 ? "Fully Paid" : "Record Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
      <Toaster richColors position="top-right" />
    </Dialog>
  );
};

export default InvoicePaymentForm;