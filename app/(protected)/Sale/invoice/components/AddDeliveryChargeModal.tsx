// app/(protected)/Sale/invoice/components/AddDeliveryChargeModal.tsx
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Invoice } from '../types/invoiceType';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface AddDeliveryChargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  onSave: (invoiceId: number, deliveryData: { delivery_charge: string; delivery_status: string }) => void;
  isSaving: boolean;
}

const AddDeliveryChargeModal: React.FC<AddDeliveryChargeModalProps> = ({ isOpen, onClose, invoice, onSave, isSaving }) => {
  const [deliveryCharge, setDeliveryCharge] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState('');

  useEffect(() => {
    if (invoice) {
      setDeliveryCharge(invoice.delivery_charge ? invoice.delivery_charge.toString() : '0.00');
      setDeliveryStatus(invoice.delivery_status || 'NONE');
    }
  }, [invoice]);

  const handleSubmit = () => {
    if (!invoice) {
      toast.error('No invoice selected.');
      return;
    }
    
    const charge = parseFloat(deliveryCharge);
    if (isNaN(charge) || charge < 0) {
      toast.error('Please enter a valid positive number for delivery charge.');
      return;
    }

    onSave(invoice.id, { delivery_charge: charge.toFixed(2), delivery_status: deliveryStatus });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add/Edit Delivery Charge for Invoice #{invoice?.invoice_number}</DialogTitle>
          <DialogDescription>
            Update the delivery charge and status for this invoice.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="deliveryCharge" className="text-right">
              Delivery Charge
            </Label>
            <Input
              id="deliveryCharge"
              type="number"
              step="0.01"
              value={deliveryCharge}
              onChange={(e) => setDeliveryCharge(e.target.value)}
              className="col-span-3"
              disabled={isSaving}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="deliveryStatus" className="text-right">
              Delivery Status
            </Label>
            <Select onValueChange={setDeliveryStatus} value={deliveryStatus} disabled={isSaving}>
              <SelectTrigger id="deliveryStatus" className="col-span-3">
                <SelectValue placeholder="Select delivery status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Self Pickup / No Delivery</SelectItem>
                <SelectItem value="PAID_BY_CUSTOMER">Paid by Customer</SelectItem>
                <SelectItem value="PAID_BY_BRANCH">Paid by Branch</SelectItem>
                <SelectItem value="FREE">Free Delivery</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="submit" onClick={handleSubmit} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddDeliveryChargeModal;