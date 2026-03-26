// app/(protected)/Sale/invoice/InvoicePaymentForm.tsx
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
import { Loader2, Truck, ShoppingBag, AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from '@/context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

import { formatCurrency } from "@/lib/utils/utils";

import {
  getInvoiceById,
  createInvoicePayment,
  getPaymentTypes,
  getBankAccounts,
  getMFSAccounts,
  getCashAccounts,
} from "./actions/invoiceactions";
import {
  Invoice,
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount,
  CreateInvoicePaymentPayload,
  DeliveryStatus,
} from "./types/invoiceType";

// ============= Updated Props Interface =============
interface InvoicePaymentFormProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  invoiceId: number | null;
  dueAmount?: number;  // Optional prop for cases where invoice not loaded yet
}

interface SplitPayment {
  type: 'items' | 'delivery';
  amount: string;
}

const InvoicePaymentForm: React.FC<InvoicePaymentFormProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  invoiceId,
  dueAmount: propDueAmount,
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Payment fields
  const [amount, setAmount] = useState("");
  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string>("");
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>("");
  const [selectedMfsAccountId, setSelectedMfsAccountId] = useState<string>("");
  const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>("");

  // Split payment tracking
  const [splitPayment, setSplitPayment] = useState<SplitPayment>({ type: 'items', amount: '' });
  const [activeTab, setActiveTab] = useState<'single' | 'split'>('single');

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

  // Calculate due amounts
  const dueAmount = useMemo(() => {
    if (invoice) {
      return parseFloat(invoice.due_amount);
    }
    if (propDueAmount !== undefined) {
      return propDueAmount;
    }
    return 0;
  }, [invoice, propDueAmount]);

  const itemsDue = useMemo(() => {
    if (!invoice) return 0;
    const grandTotal = parseFloat(invoice.grand_total || invoice.total_amount || '0');
    const deliveryCharge = parseFloat(invoice.delivery_charge || '0');
    const paidAmount = parseFloat(invoice.paid_amount || '0');
    const deliveryPaid = parseFloat(invoice.delivery_charge_paid || '0');

    // Total items value = grandTotal - deliveryCharge
    const itemsTotal = grandTotal - deliveryCharge;
    // Items paid = total paid - delivery paid
    const itemsPaid = paidAmount - deliveryPaid;

    return Math.max(0, itemsTotal - itemsPaid);
  }, [invoice]);

  const deliveryDue = useMemo(() => {
    if (!invoice) return 0;
    const deliveryCharge = parseFloat(invoice.delivery_charge || '0');
    const deliveryPaid = parseFloat(invoice.delivery_charge_paid || '0');
    return Math.max(0, deliveryCharge - deliveryPaid);
  }, [invoice]);

  const canSplitPayment = useMemo(() => {
    return itemsDue > 0 && deliveryDue > 0;
  }, [itemsDue, deliveryDue]);

  // Get the branch ID - prioritize invoice branch, fallback to user branch
  const effectiveBranchId = useMemo(() => {
    return invoice?.branch?.id || user?.branch?.id;
  }, [invoice, user]);

  // ============= Data Fetching =============
  useEffect(() => {
    if (isOpen && invoiceId) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const inv = await getInvoiceById(invoiceId);
          setInvoice(inv);

          // Use invoice due amount or fallback to prop
          const initialDue = parseFloat(inv.due_amount);
          setAmount(initialDue > 0 ? initialDue.toFixed(2) : "");

          const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
            getPaymentTypes(),
            getBankAccounts(),
            getMFSAccounts(),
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

  // ============= Form State Management =============
  const resetFormState = useCallback(() => {
    setInvoice(null);
    setAmount("");
    setSelectedPaymentTypeId("");
    setSelectedBankAccountId("");
    setSelectedMfsAccountId("");
    setSelectedCashAccountId("");
    setSplitPayment({ type: 'items', amount: '' });
    setActiveTab('single');
  }, []);

  const handleClose = () => {
    resetFormState();
    onClose();
  };

  // ============= Validation =============
  const validateForm = () => {
    const numericAmount = parseFloat(amount);
    if (!amount || isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Invalid Amount", { description: "Please enter a valid amount greater than zero." });
      return false;
    }

    if (activeTab === 'single') {
      if (numericAmount > dueAmount) {
        toast.error("Invalid Amount", {
          description: `Amount cannot be greater than the due amount of ${formatCurrency(dueAmount)}.`
        });
        return false;
      }
    } else {
      // Split payment validation
      const splitAmount = parseFloat(splitPayment.amount);
      if (!splitPayment.amount || isNaN(splitAmount) || splitAmount <= 0) {
        toast.error("Invalid Split Amount", { description: "Please enter a valid split amount." });
        return false;
      }

      if (splitPayment.type === 'items' && splitAmount > itemsDue) {
        toast.error("Invalid Amount", {
          description: `Items payment cannot exceed items due of ${formatCurrency(itemsDue)}.`
        });
        return false;
      }

      if (splitPayment.type === 'delivery' && splitAmount > deliveryDue) {
        toast.error("Invalid Amount", {
          description: `Delivery payment cannot exceed delivery due of ${formatCurrency(deliveryDue)}.`
        });
        return false;
      }

      if (splitAmount + (splitPayment.type === 'items' ? 0 : itemsDue) > dueAmount) {
        toast.error("Invalid Split", {
          description: "Total payment would exceed invoice due amount."
        });
        return false;
      }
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

    if ((selectedPaymentType?.name.toLowerCase().includes('card') ||
      selectedPaymentType?.name.toLowerCase().includes('bank') ||
      selectedPaymentType?.name.toLowerCase().includes('cheque')) && !selectedBankAccountId) {
      toast.error("Account Required", { description: "Please select a bank account." });
      return false;
    }

    if (selectedPaymentType?.name.toLowerCase().includes('mobile') && !selectedMfsAccountId) {
      toast.error("Account Required", { description: "Please select an MFS account." });
      return false;
    }

    return true;
  };

  // ============= Submit Handler =============
  const handleSubmit = async () => {
    if (!invoiceId || !validateForm()) return;

    setIsSubmitting(true);
    const toastId = toast.loading("Processing payment...");

    try {
      let paymentAmount: string;

      if (activeTab === 'single') {
        paymentAmount = amount;
      } else {
        // For split payments, we process one part at a time
        paymentAmount = splitPayment.amount;
      }

      const payload: CreateInvoicePaymentPayload = {
        invoice: invoiceId,
        amount: paymentAmount,
        payment_type: Number(selectedPaymentTypeId),
        bank_account: selectedBankAccountId ? Number(selectedBankAccountId) : null,
        mfs_account: selectedMfsAccountId ? Number(selectedMfsAccountId) : null,
        cash_account: selectedPaymentType?.name.toLowerCase().includes('cash') ? Number(selectedCashAccountId) : null,
      };

      await createInvoicePayment(payload);

      toast.success("Payment recorded successfully!", { id: toastId });

      if (activeTab === 'split') {
        // If split payment, show which part was paid
        const part = splitPayment.type === 'items' ? 'Items' : 'Delivery';
        toast.info(`${part} payment of ${formatCurrency(parseFloat(paymentAmount))} recorded.`);
      }

      onPaymentSuccess();
      handleClose();
    } catch (error: any) {
      console.error("Full payment error:", error);
      toast.error("Payment failed.", { id: toastId, description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============= Helper to set amount for split payments =============
  const handleSplitTypeChange = (type: 'items' | 'delivery') => {
    setSplitPayment({ type, amount: '' });
  };

  // ============= Render =============
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment for #{invoice?.invoice_number}</DialogTitle>
          <DialogDescription>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Grand Total:</span>
                <span className="font-medium">{formatCurrency(parseFloat(invoice?.grand_total || invoice?.total_amount || '0'))}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Paid:</span>
                <span className="font-medium text-green-600">{formatCurrency(parseFloat(invoice?.paid_amount || '0'))}</span>
              </div>
              <Separator className="my-1" />
              <div className="flex justify-between font-bold">
                <span>Due:</span>
                <span className="text-red-600">{formatCurrency(dueAmount)}</span>
              </div>
              {deliveryDue > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span className="flex items-center"><Truck className="h-3 w-3 mr-1" /> Delivery due:</span>
                  <span>{formatCurrency(deliveryDue)}</span>
                </div>
              )}
              {itemsDue > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span className="flex items-center"><ShoppingBag className="h-3 w-3 mr-1" /> Items due:</span>
                  <span>{formatCurrency(itemsDue)}</span>
                </div>
              )}
              {effectiveBranchId && (
                <span className="block text-xs text-muted-foreground mt-2">
                  Branch: {invoice?.branch?.name || user?.branch?.name}
                </span>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <>
            {/* Split Payment Tabs - Only show if both items and delivery are due */}
            {canSplitPayment && (
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'single' | 'split')} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="single">Single Payment</TabsTrigger>
                  <TabsTrigger value="split">Split Payment</TabsTrigger>
                </TabsList>

                <TabsContent value="single" className="mt-4">
                  {/* Amount Input - Single Payment */}
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">Amount</Label>
                    <Input
                      id="amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="col-span-3"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={dueAmount}
                      placeholder={`Max: ${formatCurrency(dueAmount)}`}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="split" className="mt-4 space-y-4">
                  <Alert variant="default" className="bg-blue-50 border-blue-200">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      Choose which part of the invoice to pay
                    </AlertDescription>
                  </Alert>

                  {/* Split Type Selection */}
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Pay For</Label>
                    <div className="col-span-3 flex gap-2">
                      <Button
                        type="button"
                        variant={splitPayment.type === 'items' ? 'default' : 'outline'}
                        onClick={() => handleSplitTypeChange('items')}
                        className="flex-1"
                        disabled={itemsDue <= 0}
                      >
                        <ShoppingBag className="h-4 w-4 mr-2" />
                        Items
                      </Button>
                      <Button
                        type="button"
                        variant={splitPayment.type === 'delivery' ? 'default' : 'outline'}
                        onClick={() => handleSplitTypeChange('delivery')}
                        className="flex-1"
                        disabled={deliveryDue <= 0}
                      >
                        <Truck className="h-4 w-4 mr-2" />
                        Delivery
                      </Button>
                    </div>
                  </div>

                  {/* Split Amount Input */}
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="splitAmount" className="text-right">Amount</Label>
                    <Input
                      id="splitAmount"
                      value={splitPayment.amount}
                      onChange={(e) => setSplitPayment(prev => ({ ...prev, amount: e.target.value }))}
                      className="col-span-3"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={splitPayment.type === 'items' ? itemsDue : deliveryDue}
                      placeholder={`Max: ${formatCurrency(splitPayment.type === 'items' ? itemsDue : deliveryDue)}`}
                    />
                  </div>

                  {/* Summary */}
                  <div className="bg-muted/50 p-3 rounded-lg text-sm space-y-1">
                    <div className="flex justify-between">
                      <span>Items Due:</span>
                      <span className={itemsDue > 0 ? 'text-red-600' : 'text-green-600'}>
                        {formatCurrency(itemsDue)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Due:</span>
                      <span className={deliveryDue > 0 ? 'text-red-600' : 'text-green-600'}>
                        {formatCurrency(deliveryDue)}
                      </span>
                    </div>
                    <Separator className="my-1" />
                    <div className="flex justify-between font-semibold">
                      <span>Total Due:</span>
                      <span>{formatCurrency(dueAmount)}</span>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            )}

            {/* If no split needed, show simple amount input */}
            {!canSplitPayment && (
              <div className="grid grid-cols-4 items-center gap-4 py-4">
                <Label htmlFor="amount" className="text-right">Amount</Label>
                <Input
                  id="amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="col-span-3"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={dueAmount}
                  placeholder={`Max: ${formatCurrency(dueAmount)}`}
                />
              </div>
            )}

            {/* Payment Type Selection (Always visible) */}
            <div className="grid grid-cols-4 items-center gap-4 mt-2">
              <Label htmlFor="paymentType" className="text-right">Pay Via</Label>
              <Select value={selectedPaymentTypeId} onValueChange={setSelectedPaymentTypeId}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a payment method" />
                </SelectTrigger>
                <SelectContent>
                  {filteredPaymentTypes.map(pt => (
                    <SelectItem key={pt.id} value={pt.id.toString()}>
                      {pt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cash Account Selection */}
            {selectedPaymentType?.name.toLowerCase().includes('cash') && (
              <>
                {cashAccounts.length > 0 && (
                  <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                    <Label htmlFor="cashAccount" className="text-right">Cash Account</Label>
                    <div className="col-span-3">
                      <Select
                        value={selectedCashAccountId}
                        onValueChange={setSelectedCashAccountId}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select cash account" />
                        </SelectTrigger>
                        <SelectContent>
                          {cashAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id.toString()}>
                              {acc.branch_details?.name || 'Cash Account'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        For {invoice?.branch?.name || user?.branch?.name} branch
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

            {/* Bank Account Selection */}
            {(selectedPaymentType?.name.toLowerCase().includes('card') ||
              selectedPaymentType?.name.toLowerCase().includes('bank') ||
              selectedPaymentType?.name.toLowerCase().includes('cheque')) && (
                <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                  <Label htmlFor="bankAccount" className="text-right">Bank Account</Label>
                  <Select value={selectedBankAccountId} onValueChange={setSelectedBankAccountId}>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select bank account" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredBankAccounts.map(acc => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>
                          {`${acc.account_name} (${acc.bank_details?.name}) - ...${acc.account_number.slice(-4)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

            {/* MFS Account Selection */}
            {selectedPaymentType?.name.toLowerCase().includes('mobile') && (
              <div className="grid grid-cols-4 items-center gap-4 animate-in fade-in">
                <Label htmlFor="mfsAccount" className="text-right">MFS Account</Label>
                <Select value={selectedMfsAccountId} onValueChange={setSelectedMfsAccountId}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select MFS account" />
                  </SelectTrigger>
                  <SelectContent>
                    {mfsAccounts.map(acc => (
                      <SelectItem key={acc.id} value={acc.id.toString()}>
                        {`${acc.provider_name} - ${acc.account_number}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isLoading || dueAmount <= 0}
            className="w-full sm:w-auto"
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {dueAmount <= 0 ? "Fully Paid" : activeTab === 'split' ? `Pay ${splitPayment.type === 'items' ? 'Items' : 'Delivery'}` : "Record Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
      <Toaster richColors position="top-right" />
    </Dialog>
  );
};

export default InvoicePaymentForm;