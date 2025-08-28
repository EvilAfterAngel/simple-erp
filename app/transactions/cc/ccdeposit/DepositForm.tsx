'use client';

// 1. Import `useRef` from React
import { useState, useEffect, useRef } from 'react';
import { CentralCash } from '../types/cctypes';
import { createCentralCashDeposit, getAllCentralCashes } from '../actions/ccactions';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Terminal } from "lucide-react"

interface DepositFormProps {
  onFormSuccess: () => void;
}

export function DepositForm({ onFormSuccess }: DepositFormProps) {
  const [centralCashes, setCentralCashes] = useState<CentralCash[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // 2. Create a ref to hold a reference to the form element
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    async function loadCentralCashes() {
      const accounts = await getAllCentralCashes();
      setCentralCashes(accounts);
    }
    loadCentralCashes();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      central_cash: Number(formData.get('central_cash')),
      amount: formData.get('amount') as string,
      notes: formData.get('notes') as string || undefined,
    };

    try {
      await createCentralCashDeposit(payload);
      
      // 3. Use the ref to reset the form. It's guaranteed to be available.
      formRef.current?.reset(); // Using optional chaining ?. for extra safety
      
      onFormSuccess();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'An unknown error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    // Attach the ref to the form element
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      {/* The rest of your form JSX is perfect and does not need to change */}
      {formError && (
        <Alert variant="destructive">
          <Terminal className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="central_cash">From Account</Label>
        <Select name="central_cash" required>
          <SelectTrigger id="central_cash">
            <SelectValue placeholder="Select a central cash account" />
          </SelectTrigger>
          <SelectContent>
            {centralCashes.map((account) => (
              <SelectItem key={account.id} value={String(account.id)}>
                {account.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <Input id="amount" name="amount" type="number" step="0.01" placeholder="e.g., 5000.00" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (Optional)</Label>
        <Textarea id="notes" name="notes" placeholder="Add any relevant notes here..." />
      </div>

      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save Deposit'}
        </Button>
      </div>
    </form>
  );
}