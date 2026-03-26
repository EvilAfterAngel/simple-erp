// app\(protected)\Sale\challan\ChallanItemUpdateModal.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogFooter,DialogDescription,} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from '@/components/ui/select';
import { ChallanItem, ChallanItemStatus } from './types/challanTypes';
import { updateChallanItem } from './actions/challanActions';

interface ChallanItemUpdateModalProps {
  item: ChallanItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSuccess: () => void;
  maxQuantity: number;
}

const statusOptions: { value: ChallanItemStatus; label: string }[] = [
  { value: 'BOOKED', label: 'Booked (Ready for Picking)' },
  { value: 'PREPARED', label: 'Prepared for Delivery' },
  { value: 'IN_TRANSIT', label: 'In Transit' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'PENDING_TRANSFER', label: 'Pending Internal Transfer' },
  { value: 'BACKORDERED', label: 'Backordered' },
];

const ChallanItemUpdateModal: React.FC<ChallanItemUpdateModalProps> = ({
  item,
  isOpen,
  onClose,
  onUpdateSuccess,
  maxQuantity,
}) => {
  const [status, setStatus] = useState<ChallanItemStatus | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (item) {
      setStatus(item.status);
      setNotes(item.notes || '');
      setQuantity(String(item.quantity));
    }
  }, [item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;

    const numQuantity = parseInt(quantity, 10);
    if (isNaN(numQuantity) || numQuantity <= 0) {
      toast.error('Please enter a valid quantity.');
      return;
    }

    if (numQuantity > maxQuantity) {
      toast.error(`Quantity cannot exceed the maximum allowed of ${maxQuantity}.`);
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Updating item...');
    try {
      await updateChallanItem(item.id, {
        status: status,
        notes: notes,
        quantity: numQuantity,
      });
      toast.success('Item updated successfully!', { id: toastId });
      onUpdateSuccess();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update item.', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!item) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Update Item: {item.product_name}</DialogTitle>
            <DialogDescription>
              Update the quantity, status, and notes for this delivery item.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="quantity" className="text-right">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="col-span-3"
                placeholder={`Max: ${maxQuantity}`}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="status" className="text-right">Status</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as ChallanItemStatus)}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes" className="text-right">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="col-span-3"
                placeholder="Add internal notes for delivery..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ChallanItemUpdateModal;