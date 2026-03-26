// app/(protected)/Sale/SOCL/create/create.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, ArrowLeft, Send, Phone, FileText, Calendar, User, Package } from 'lucide-react';
import { searchInvoicesForReturn, createBulkSaleReturn, getInvoiceForReturn } from '../actions/actions';
import {
  Invoice,
  InvoiceForReturn,
  InvoiceItem,
  CreateReturnPayload,
  RefundMethod,
} from '../types/types';
import { toast } from 'sonner';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { Separator } from '@/components/ui/separator';

const REFUND_METHOD_CONFIG: Record<RefundMethod, { label: string; description: string }> = {
  original: {
    label: 'Original Method',
    description: 'Refund via original payment method (card, bank, etc.)'
  },
  cash: {
    label: 'Cash',
    description: 'Direct cash refund from cash drawer'
  },
  adjust_due: {
    label: 'Adjust Due',
    description: 'Credit adjusted against customer\'s due balance'
  },
};

type ReturnItemState = CreateReturnPayload & { isSelected: boolean };

export default function CreateReturnPage() {
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'phone' | 'invoice'>('phone');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<InvoiceForReturn[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [itemsToReturn, setItemsToReturn] = useState<Record<number, ReturnItemState>>({});
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [summary, setSummary] = useState({
    totalReturnValue: 0,
    selectedCount: 0,
  });

  // Auto-detect search type based on input
  const detectSearchType = (term: string): 'phone' | 'invoice' => {
    // Invoice format: ABC123-001 (letters/numbers, hyphen, numbers)
    if (term.match(/^[A-Za-z0-9]+-\d+$/)) return 'invoice';
    return 'phone';
  };

  // Update summary when selections change
  useEffect(() => {
    if (!selectedInvoice || !itemsToReturn) return;

    let totalValue = 0;
    let selectedCount = 0;

    Object.values(itemsToReturn).forEach(item => {
      if (item.isSelected) {
        selectedCount++;
        const originalItem = selectedInvoice.items.find(i => i.id === item.invoice_item_id);
        if (originalItem) {
          const pricePerUnit = parseFloat(originalItem.total_price) / originalItem.quantity;
          totalValue += pricePerUnit * item.quantity;
        }
      }
    });

    setSummary({ totalReturnValue: totalValue, selectedCount });
  }, [itemsToReturn, selectedInvoice]);

  const handleSearch = async () => {
    const trimmedTerm = searchTerm.trim();

    if (!trimmedTerm) {
      setError("Please enter a phone number or invoice number");
      return;
    }

    // Validate input format
    const detectedType = detectSearchType(trimmedTerm);

    if (detectedType === 'phone' && !trimmedTerm.match(/^\d+$/)) {
      setError("Please enter a valid phone number (digits only)");
      return;
    }

    if (detectedType === 'invoice' && !trimmedTerm.match(/^[A-Za-z0-9]+-\d+$/)) {
      setError("Please enter a valid invoice number (format: ABC123-001)");
      return;
    }

    setSearchType(detectedType);
    setIsSearching(true);
    setError(null);
    setHasSearched(true);

    try {
      const results = await searchInvoicesForReturn(trimmedTerm);

      if (results.length === 0) {
        const searchTypeText = detectedType === 'phone' ? 'phone number' : 'invoice number';
        setError(`No completed invoices found for this ${searchTypeText}.`);
        setSearchResults([]);
      } else {
        setSearchResults(results);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to search for invoices.';
      setError(errorMessage);
      setSearchResults([]);
      console.error(errorMessage);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectInvoice = async (invoiceSummary: InvoiceForReturn) => {
    setIsLoadingInvoice(true);
    setError(null);
    setSearchResults([]);

    try {
      const fullInvoice = await getInvoiceForReturn(invoiceSummary.id);
      setSelectedInvoice(fullInvoice);

      const initialItemsState: Record<number, ReturnItemState> = {};
      fullInvoice.items.forEach((item: InvoiceItem) => {
        initialItemsState[item.id] = {
          isSelected: false,
          invoice_item_id: item.id,
          quantity: Math.min(1, item.returnable_quantity),
          return_reason: '',
          refund_method: 'original',
          notes: '',
        };
      });
      setItemsToReturn(initialItemsState);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load invoice details.';
      setError(errorMessage);
      console.error(errorMessage);
    } finally {
      setIsLoadingInvoice(false);
    }
  };

  const handleItemSelectionChange = (itemId: number, isSelected: boolean) => {
    setItemsToReturn(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        isSelected,
        // Auto-populate reason if not set
        return_reason: prev[itemId]?.return_reason || (isSelected ? 'Customer requested return' : ''),
      },
    }));
  };

  const handleItemDetailChange = (
    itemId: number,
    field: keyof Omit<CreateReturnPayload, 'invoice_item_id'>,
    value: string | number | RefundMethod
  ) => {
    setItemsToReturn(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], [field]: value },
    }));
  };

  const handleSelectAll = () => {
    const newState = { ...itemsToReturn };
    let allSelected = true;

    // Check if all eligible items are already selected
    Object.entries(newState).forEach(([id, item]) => {
      const invoiceItem = selectedInvoice?.items.find(i => i.id === Number(id));
      if (invoiceItem?.can_be_returned && !item.isSelected) {
        allSelected = false;
      }
    });

    // Toggle all eligible items
    Object.entries(newState).forEach(([id, item]) => {
      const invoiceItem = selectedInvoice?.items.find(i => i.id === Number(id));
      if (invoiceItem?.can_be_returned) {
        newState[Number(id)] = {
          ...item,
          isSelected: !allSelected,
          return_reason: item.return_reason || (!allSelected ? 'Customer requested return' : ''),
        };
      }
    });

    setItemsToReturn(newState);
  };

  const handleSubmit = async () => {
    setError(null);

    const returnsToCreate: CreateReturnPayload[] = Object.values(itemsToReturn)
      .filter(item => item.isSelected)
      .map(({ isSelected, ...payload }) => payload);

    if (returnsToCreate.length === 0) {
      setError("Please select at least one item to return.");
      return;
    }

    // Final validation before submitting
    for (const item of returnsToCreate) {
      if (!item.return_reason?.trim()) {
        setError(`Please provide a return reason for all selected items.`);
        return;
      }
      if (!item.quantity || item.quantity <= 0) {
        setError(`Please provide a valid quantity for all selected items.`);
        return;
      }
      const originalItem = selectedInvoice?.items.find(i => i.id === item.invoice_item_id);
      if (originalItem && item.quantity > originalItem.returnable_quantity) {
        setError(`Return quantity for "${originalItem.product.product_name}" exceeds the available amount of ${originalItem.returnable_quantity}.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const result = await createBulkSaleReturn(returnsToCreate);
      toast.success(
        `Successfully created ${result.length} return request${result.length > 1 ? 's' : ''}!`
      );
      router.push('/Sale/SOCL');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to submit return request.';
      setError(errorMessage);
      console.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSearchTypeDisplay = (type: 'phone' | 'invoice'): string => {
    return type === 'phone' ? 'Phone Number' : 'Invoice Number';
  };

  const selectedCount = Object.values(itemsToReturn).filter(i => i.isSelected).length;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create New Return</h1>
          <p className="text-muted-foreground">
            Search by phone number or invoice number to start the return process.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{selectedInvoice ? 'Step 2: Select Items to Return' : 'Step 1: Find Invoice'}</CardTitle>
          <CardDescription>
            {selectedInvoice
              ? `Invoice #${selectedInvoice.invoice_number} - Customer: ${selectedInvoice.customer?.customer_name}`
              : 'Search by customer phone number or exact invoice number.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!selectedInvoice ? (
            <div className="space-y-6">
              {/* Search Input */}
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter phone number or invoice number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="flex-grow"
                  />
                  <Button onClick={handleSearch} disabled={isSearching}>
                    {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    <span className="ml-2">Search</span>
                  </Button>
                </div>

                {searchTerm && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Searching as:</span>
                    <Badge variant="secondary">
                      {getSearchTypeDisplay(detectSearchType(searchTerm))}
                    </Badge>
                    {detectSearchType(searchTerm) === 'phone' && (
                      <span className="text-muted-foreground text-xs">
                        (Will show all invoices for this phone number)
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Empty State - Before Search */}
              {!hasSearched && !isSearching && (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground font-medium">Enter a search term to find invoices</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Search by phone number or exact invoice number
                  </p>
                </div>
              )}

              {/* Loading State */}
              {isSearching && (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="ml-4 text-muted-foreground">Searching for invoices...</p>
                </div>
              )}

              {/* Search Results */}
              {hasSearched && !isSearching && searchResults.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">
                      Found {searchResults.length} invoice{searchResults.length !== 1 ? 's' : ''} for{' '}
                      {searchType === 'phone' ? 'phone number' : 'invoice number'}:{' '}
                      <span className="font-mono text-primary">{searchTerm}</span>
                    </p>
                    {searchType === 'phone' && searchResults.length > 1 && (
                      <Badge variant="outline" className="text-xs">
                        {searchResults.length} invoices for this customer
                      </Badge>
                    )}
                  </div>

                  <div className="border rounded-lg divide-y">
                    {searchResults.map((invoice) => (
                      <div
                        key={invoice.id}
                        className="p-4 hover:bg-muted cursor-pointer transition-colors"
                        onClick={() => handleSelectInvoice(invoice)}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{invoice.invoice_number}</p>
                              <Badge variant={invoice.status === 'completed' ? 'default' : 'secondary'}>
                                {invoice.status}
                              </Badge>
                            </div>
                            <div className="space-y-1 text-sm">
                              <p className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {invoice.customer.customer_name}
                              </p>
                              <p className="flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {invoice.customer.phone_number1}
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-sm">
                            <div className="flex items-center gap-1 justify-end">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(invoice.invoice_date)}</span>
                            </div>
                            <p className="font-medium text-primary mt-1">
                              {formatCurrency(parseFloat(invoice.total_amount))}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No Results State */}
              {hasSearched && !isSearching && searchResults.length === 0 && !error && (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground font-medium">No invoices found</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Try searching with a different phone number or invoice number
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {isLoadingInvoice ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="ml-4 text-muted-foreground">Loading invoice items...</p>
                </div>
              ) : (
                <>
                  {/* Invoice Header */}
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold flex items-center gap-2">
                          <Package className="h-4 w-4" />
                          Invoice #{selectedInvoice.invoice_number}
                        </h3>
                        <div className="space-y-1 text-sm mt-2">
                          <p className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {selectedInvoice.customer?.customer_name}
                          </p>
                          <p className="flex items-center gap-1 text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {selectedInvoice.customer?.phone_number1}
                          </p>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="flex items-center gap-1 justify-end">
                          <Calendar className="h-3 w-3" />
                          <span>{formatDate(selectedInvoice.invoice_date)}</span>
                        </div>
                        <Badge variant={selectedInvoice.status === 'completed' ? 'default' : 'secondary'} className="mt-2">
                          {selectedInvoice.status}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Select All Row */}
                  {selectedInvoice.items.some(item => item.can_be_returned) && (
                    <div className="flex items-center justify-between bg-muted/30 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="selectAll"
                          checked={selectedCount > 0}
                          onCheckedChange={handleSelectAll}
                        />
                        <label htmlFor="selectAll" className="text-sm font-medium cursor-pointer">
                          {selectedCount === 0
                            ? 'Select all returnable items'
                            : `${selectedCount} item${selectedCount > 1 ? 's' : ''} selected`
                          }
                        </label>
                      </div>
                      {selectedCount > 0 && (
                        <Badge variant="secondary">
                          Total: {formatCurrency(summary.totalReturnValue)}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Items Table */}
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[50px]">Return</TableHead>
                          <TableHead>Product</TableHead>
                          <TableHead className="w-[100px]">Return Qty</TableHead>
                          <TableHead>Reason</TableHead>
                          <TableHead className="w-[150px]">Refund Method</TableHead>
                          <TableHead className="w-[150px]">Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedInvoice.items.map((item: InvoiceItem) => {
                          const currentItemState = itemsToReturn[item.id];
                          const returnableQty = item.returnable_quantity || 0;
                          const canReturn = item.can_be_returned && returnableQty > 0;

                          return (
                            <TableRow
                              key={item.id}
                              className={!canReturn ? 'bg-muted/30 opacity-60' : ''}
                            >
                              <TableCell>
                                <Checkbox
                                  checked={canReturn && currentItemState?.isSelected}
                                  onCheckedChange={(checked) => handleItemSelectionChange(item.id, !!checked)}
                                  disabled={!canReturn}
                                  aria-label={`Select ${item.product.product_name} for return`}
                                />
                                {!canReturn && (
                                  <span className="text-xs text-muted-foreground ml-2 block">
                                    {item.returned_quantity >= item.quantity
                                      ? 'Fully returned'
                                      : 'Not returnable'
                                    }
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  <p className="font-medium">{item.product.product_name}</p>
                                  <div className="flex gap-2 text-xs">
                                    <Badge variant="outline" className="text-xs">
                                      Purchased: {item.quantity}
                                    </Badge>
                                    {returnableQty > 0 && (
                                      <Badge variant="secondary" className="text-xs bg-green-100">
                                        Available: {returnableQty}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="number"
                                  min={1}
                                  max={returnableQty}
                                  value={currentItemState?.quantity || 1}
                                  onChange={(e) => {
                                    let val = parseInt(e.target.value, 10);
                                    if (isNaN(val) || val < 1) val = 1;
                                    if (val > returnableQty) val = returnableQty;
                                    handleItemDetailChange(item.id, 'quantity', val);
                                  }}
                                  disabled={!currentItemState?.isSelected || !canReturn}
                                  className="w-20"
                                />
                              </TableCell>
                              <TableCell>
                                <Textarea
                                  placeholder="Reason for return..."
                                  value={currentItemState?.return_reason || ''}
                                  onChange={(e) => handleItemDetailChange(item.id, 'return_reason', e.target.value)}
                                  disabled={!currentItemState?.isSelected || !canReturn}
                                  className="min-h-[60px] text-sm"
                                />
                              </TableCell>
                              <TableCell>
                                <Select
                                  value={currentItemState?.refund_method || 'original'}
                                  onValueChange={(value: RefundMethod) =>
                                    handleItemDetailChange(item.id, 'refund_method', value)
                                  }
                                  disabled={!currentItemState?.isSelected || !canReturn}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Method" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Object.entries(REFUND_METHOD_CONFIG).map(([key, { label, description }]) => (
                                      <SelectItem key={key} value={key}>
                                        <div className="flex flex-col">
                                          <span>{label}</span>
                                          <span className="text-xs text-muted-foreground">
                                            {description}
                                          </span>
                                        </div>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                <Input
                                  placeholder="Optional notes..."
                                  value={currentItemState?.notes || ''}
                                  onChange={(e) => handleItemDetailChange(item.id, 'notes', e.target.value)}
                                  disabled={!currentItemState?.isSelected || !canReturn}
                                  className="text-sm"
                                />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Summary Section */}
                  {selectedCount > 0 && (
                    <div className="bg-muted/30 p-4 rounded-lg space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Items to return:</span>
                        <span className="font-medium">{selectedCount}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Total return value:</span>
                        <span className="font-medium text-red-600">
                          {formatCurrency(summary.totalReturnValue)}
                        </span>
                      </div>
                      <Separator className="my-2" />
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Refund method summary:</span>
                        <Badge variant="outline">
                          {(() => {
                            const methods = Object.values(itemsToReturn)
                              .filter(i => i.isSelected)
                              .reduce((acc, item) => {
                                acc[item.refund_method] = (acc[item.refund_method] || 0) + 1;
                                return acc;
                              }, {} as Record<string, number>);

                            if (methods.original) return 'Original';
                            if (methods.cash) return 'Cash';
                            if (methods.adjust_due) return 'Adjust Due';
                            return 'Mixed';
                          })()}
                        </Badge>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setSelectedInvoice(null)}>
                      Back to Search
                    </Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={isSubmitting || selectedCount === 0}
                      size="lg"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Send className="h-4 w-4 mr-2" />
                      )}
                      Submit Return Request {selectedCount > 0 && `(${selectedCount})`}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}