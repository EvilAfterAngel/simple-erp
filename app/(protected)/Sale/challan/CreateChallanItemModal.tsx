// app\(protected)\Sale\challan\CreateChallanItemModal.tsx
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createChallanItem } from './actions/challanActions';
import { InvoiceItem } from '@/app/(protected)/Sale/invoice/types/invoiceType';

interface CreateChallanItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceItem: InvoiceItem | null;
  challanId: number;
  maxQuantity: number;
  onSuccess: () => void;
}

const CreateChallanItemModal: React.FC<CreateChallanItemModalProps> = ({ 
  isOpen, 
  onClose, 
  invoiceItem, 
  challanId, 
  maxQuantity,
  onSuccess
}) => {
  const [quantity, setQuantity] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!invoiceItem) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numQuantity = parseInt(quantity, 10);

    if (isNaN(numQuantity) || numQuantity <= 0) {
      toast.error('Please enter a valid quantity greater than 0.');
      return;
    }

    if (numQuantity > maxQuantity) {
      toast.error(`Quantity cannot exceed the remaining deliverable amount of ${maxQuantity}.`);
      return;
    }

    setIsLoading(true);
    try {
      await createChallanItem({
        challan: challanId,
        invoice_item: invoiceItem.id,
        quantity: numQuantity,
        status: 'PREPARED', // Default status for new dispatch
      });
      toast.success('Delivery created successfully!');
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create delivery.');
    } finally {
      setIsLoading(false);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Delivery for {invoiceItem.product.product_name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="quantity" className="text-right">
                Quantity
              </Label>
              <Input
                id="quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="col-span-3"
                placeholder={`Max: ${maxQuantity}`}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isLoading}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} 
              Create Delivery
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateChallanItemModal;