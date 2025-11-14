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
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from "@/lib/utils/utils";
import {
  getPaymentTypes,
  getBankAccounts,
  getMfsAccounts,
  getCashAccounts,
} from "./actions/invoiceactions"; // We'll reuse these for now
import {
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount,
  CreateInvoicePaymentPayload, // This will be adapted
} from "./types/invoiceType";

// Define a generic payload type for flexibility
export type CreatePaymentPayload = {
  amount: string;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
  invoice?: number | null; // For invoice payments
  exchange?: number | null; // For exchange payments
};


interface PaymentFormProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  
  // Information about the entity needing payment
  entityId: number | null;
  entityType: 'invoice' | 'exchange';
  entityNumber: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  branch: { id: number; name: string } | null;
}

const PaymentForm: React.FC<PaymentFormProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  entityId,
  entityType,
  entityNumber,
  totalAmount,
  paidAmount,
  dueAmount,
  branch,
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [amount, setAmount] = useState("");
  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string>("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>("");
  const [selectedMfsAccountId, setSelectedMfsAccountId] = useState<string>("");
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>("");

  // Filter out internal/adjustment accounts
  const filteredPaymentTypes = useMemo(() => {
    return paymentTypes.filter(pt => !pt.name.toLowerCase().includes('adjustment'));
  }, [paymentTypes]);

  const filteredBankAccounts = useMemo(() => {
    return bankAccounts.filter(acc => {
      const lowerCaseName = acc.account_name.toLowerCase();
      return !lowerCaseName.includes('default payments clearing') && 
             !lowerCaseName.includes('internal clearing');
    });
  }, [bankAccounts]);

  const selectedPaymentType = useMemo(() => {
    return paymentTypes.find(pt => pt.id.toString() === selectedPaymentTypeId);
  }, [selectedPaymentTypeId, paymentTypes]);

  // Use the branch from props, fallback to user's branch
  const effectiveBranchId = useMemo(() => {
    return branch?.id || user?.branch?.id;
  }, [branch, user]);

  useEffect(() => {
      if (isOpen && entityId) {
        const fetchData = async () => {
          setIsLoading(true);
          try {
            setAmount(dueAmount > 0 ? dueAmount.toFixed(2) : "");

            const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
              getPaymentTypes(),
              getBankAccounts(),
              getMfsAccounts(),
              getCashAccounts(effectiveBranchId),
            ]);

            setPaymentTypes(pTypes);
            setBankAccounts(bAccounts);
            setMfsAccounts(mAccounts);
            setCashAccounts(cAccounts);

            const cashPaymentType = pTypes.find(pt => pt.name.toLowerCase().includes('cash'));
            if (cashPaymentType && cAccounts.length > 0) {
              setSelectedPaymentTypeId(cashPaymentType.id.toString());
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
  }, [isOpen, entityId, dueAmount, onClose, effectiveBranchId]);

  const resetFormState = useCallback(() => {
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
    if (selectedPaymentType?.name.toLowerCase().includes('cash') && !selectedCashAccountId) {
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
    // This needs to be implemented in the parent component
    // For now, we'll just log the payload
    if (!entityId || !validateForm()) return;

    const payload: CreatePaymentPayload = {
        amount: amount,
        payment_type: Number(selectedPaymentTypeId),
        bank_account: selectedBankAccountId ? Number(selectedBankAccountId) : null,
        mfs_account: selectedMfsAccountId ? Number(selectedMfsAccountId) : null,
        cash_account: selectedCashAccountId ? Number(selectedCashAccountId) : null,
        [entityType]: entityId, // Dynamically set invoice or exchange ID
    };

    console.log("Submitting Payment Payload:", payload);
    toast.info("Submit functionality needs to be connected.");
    
    // The actual submission logic will be passed in as a prop
    // For example: await onSubmit(payload);
  };  

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment for {entityType.charAt(0).toUpperCase() + entityType.slice(1)} #{entityNumber}</DialogTitle>
          <DialogDescription>
            Total: {formatCurrency(totalAmount)} | 
            Paid: {formatCurrency(paidAmount)} | 
            <span className="font-bold text-red-600"> Due: {formatCurrency(dueAmount)}</span>
            {effectiveBranchId && (
              <span className="block text-xs text-muted-foreground mt-1">
                Branch: {branch?.name || user?.branch?.name}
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
               <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                    <Label htmlFor="cashAccount" className="text-right">Cash Account</Label>
                    <Select value={selectedCashAccountId} onValueChange={setSelectedCashAccountId}>
                        <SelectTrigger className="col-span-3"><SelectValue placeholder="Select cash account" /></SelectTrigger>
                        <SelectContent>
                            {cashAccounts.map(acc => <SelectItem key={acc.id} value={acc.id.toString()}>{acc.branch_details.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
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

export default PaymentForm;
