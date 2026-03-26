// app/(protected)/Sale/Exchange/create/create-exchange.tsx
'use client';

import { useState, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, Search, ArrowLeft, Send, XCircle, CheckCircle, Trash2, Edit, Replace, PlusCircle, Package } from 'lucide-react';
import { toast } from 'sonner';
import {
  amendInvoice,
  createExchange,
  searchInvoicesForExchange,
  getInvoiceForExchange,
  searchProductsForExchange
} from '../actions/actions';
import {
  Invoice,
  InvoiceForExchange,
  InvoiceItem,
  Product,
  CreateExchangePayload,
  AmendPayload,
  ExchangeStatus,
  SimpleProduct
} from '../types/types';
import { formatCurrency } from '@/lib/utils/utils';
import { useAuth } from "@/context/AuthContext";

interface EditableInvoiceItem extends Partial<InvoiceItem> {
  tempId: number;
}

// Status badge component for exchange status
const getExchangeStatusBadge = (status: ExchangeStatus) => {
  switch (status) {
    case 'pending_approval':
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending Approval</Badge>;
    case 'approved':
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>;
    case 'processed':
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Processed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

// --- MAIN PAGE COMPONENT ---
export default function ModifyOrderPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<InvoiceForExchange[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- PERMISSIONS ---
  const { can, loading: authLoading } = useAuth();
  const canAmend = can('change');

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      const results = await searchInvoicesForExchange(searchTerm.trim());
      setSearchResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectInvoice = async (invoiceSummary: InvoiceForExchange) => {
    setIsLoadingInvoice(true);
    setError(null);
    setSearchResults([]);
    try {
      const fullInvoice = await getInvoiceForExchange(invoiceSummary.id);
      setSelectedInvoice(fullInvoice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load invoice");
    } finally {
      setIsLoadingInvoice(false);
    }
  };

  const resetPage = () => {
    setSearchTerm('');
    setSearchResults([]);
    setSelectedInvoice(null);
    setError(null);
  };

  if (authLoading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Modify Order / Create Exchange</h1>
          <p className="text-muted-foreground">Search for an invoice to begin the process.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {!selectedInvoice ? 'Step 1: Find Invoice' : `Step 2: Modify Invoice #${selectedInvoice.invoice_number}`}
          </CardTitle>
          {selectedInvoice && (
            <CardDescription>
              Customer: {selectedInvoice.customer.customer_name} |
              Status: {getExchangeStatusBadge(selectedInvoice.status as ExchangeStatus)}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}

          {!selectedInvoice ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter invoice number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={isSearching}>
                  {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </div>
              {isSearching ? (
                <div className="text-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </div>
              ) : (
                <div className="border rounded-lg divide-y">
                  {searchResults.map((invoice) => (
                    <div
                      key={invoice.id}
                      className="p-4 hover:bg-muted cursor-pointer transition-colors"
                      onClick={() => handleSelectInvoice(invoice)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{invoice.invoice_number}</p>
                          <p className="text-sm text-muted-foreground">{invoice.customer.customer_name}</p>
                        </div>
                        <div className="text-right">
                          <p>{new Date(invoice.invoice_date).toLocaleDateString()}</p>
                          <p className="font-medium">{formatCurrency(invoice.total_amount)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : isLoadingInvoice ? (
            <div className="text-center p-4"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
          ) : (
            <>
              <Button variant="outline" onClick={resetPage} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Search
              </Button>

              {/* Show amendable flag status */}
              {selectedInvoice.is_amendable ? (
                <Alert className="mb-4 bg-blue-50 border-blue-200">
                  <Edit className="h-4 w-4 text-blue-500" />
                  <AlertDescription className="text-blue-700">
                    This invoice can be amended directly. Changes will update the original invoice.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert className="mb-4 bg-amber-50 border-amber-200">
                  <Replace className="h-4 w-4 text-amber-500" />
                  <AlertDescription className="text-amber-700">
                    This invoice has been dispatched. You must create an exchange for returned items.
                  </AlertDescription>
                </Alert>
              )}

              {(selectedInvoice.is_amendable && canAmend) ? (
                <AmendOrderComponent key={selectedInvoice.id} invoice={selectedInvoice} />
              ) : (
                <CreateExchangeComponent key={selectedInvoice.id} invoice={selectedInvoice} />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// --- COMPONENT FOR AMENDING AN ORDER (pre-dispatch) ---
// ============================================================================
function AmendOrderComponent({ invoice }: { invoice: Invoice }) {
  const router = useRouter();
  const [editableItems, setEditableItems] = useState<EditableInvoiceItem[]>(
    invoice.items.map(item => ({ ...item, tempId: item.id }))
  );
  const [deletedItemIds, setDeletedItemIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);

  // --- PERMISSIONS ---
  const { can } = useAuth();
  const canEditItem = can('change');

  const handleItemChange = (tempId: number, field: 'quantity' | 'discount', value: string | number) => {
    setEditableItems(currentItems =>
      currentItems.map(item =>
        item.tempId === tempId ? { ...item, [field]: value } : item
      )
    );
  };

  const handleDeleteItem = (tempId: number) => {
    const itemToDelete = editableItems.find(item => item.tempId === tempId);
    setEditableItems(currentItems => currentItems.filter(item => item.tempId !== tempId));
    if (itemToDelete && itemToDelete.id) {
      setDeletedItemIds(ids => [...ids, itemToDelete.id!]);
    }
  };

  const handleProductSearch = async () => {
    if (!productSearchTerm.trim()) {
      setAvailableProducts([]);
      return;
    }

    setIsSearchingProducts(true);
    try {
      const products = await searchProductsForExchange(productSearchTerm);
      setAvailableProducts(products);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search products");
    } finally {
      setIsSearchingProducts(false);
    }
  };

  const handleAddNewItem = (product: Product) => {
    const newTempId = Date.now();

    // Convert Product to SimpleProduct
    const simpleProduct: SimpleProduct = {
      id: product.id,
      product_name: product.product_name,
      product_sku: product.product_sku || '', // Convert null to empty string
      current_selling_price: product.current_selling_price ? parseFloat(product.current_selling_price) : 0
    };

    const newItem: EditableInvoiceItem = {
      tempId: newTempId,
      id: undefined,
      product: simpleProduct, // Now using SimpleProduct type
      quantity: 1,
      discount: "0.00",
      unit_cost: product.current_selling_price || "0.00",
      notes: "Added via amendment"
    };

    setEditableItems(currentItems => [...currentItems, newItem]);
    setIsProductModalOpen(false);
    setProductSearchTerm('');
    setAvailableProducts([]);
  };

  const handleAmendSubmit = async () => {
    if (!canEditItem) {
      toast.error("Permission Denied", { description: "You do not have permission to amend orders." });
      return;
    }

    setIsSubmitting(true);
    setError(null);

    // Validate items
    for (const item of editableItems) {
      if (!item.product) {
        setError("All items must have a product selected.");
        setIsSubmitting(false);
        return;
      }
      if (!item.quantity || item.quantity < 1) {
        setError("All items must have a quantity of at least 1.");
        setIsSubmitting(false);
        return;
      }
    }

    const payload: AmendPayload = {
      items: editableItems.map(item => ({
        id: item.id,
        product_id: item.product!.id,
        quantity: Number(item.quantity) || 1,
        discount: String(item.discount) || "0.00",
      })),
      items_to_delete: deletedItemIds,
    };

    try {
      const updatedInvoice = await amendInvoice(invoice.id, payload);
      toast.success("Invoice amended successfully!");
      router.push(`/Sale/invoice/${updatedInvoice.id}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to amend invoice.";
      setError(errorMessage);
      toast.error("Amendment Failed", { description: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate totals
  const subtotal = editableItems.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0;
    const price = parseFloat(item.unit_cost || '0');
    return sum + (qty * price);
  }, 0);

  const totalDiscount = editableItems.reduce((sum, item) => {
    const discount = parseFloat(item.discount || '0');
    return sum + discount;
  }, 0);

  const grandTotal = subtotal - totalDiscount;

  return (
    <>
      <div className="space-y-4">
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="w-28">Quantity</TableHead>
              <TableHead className="w-32">Unit Price</TableHead>
              <TableHead className="w-32">Discount</TableHead>
              <TableHead className="w-32 text-right">Total</TableHead>
              <TableHead className="w-20 text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {editableItems.map(item => {
              const qty = Number(item.quantity) || 0;
              const price = parseFloat(item.unit_cost || '0');
              const discount = parseFloat(item.discount || '0');
              const total = (qty * price) - discount;

              return (
                <TableRow key={item.tempId}>
                  <TableCell>
                    <div className="font-medium">{item.product?.product_name}</div>
                    <div className="text-xs text-muted-foreground">SKU: {item.product?.product_sku}</div>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(item.tempId, 'quantity', Number(e.target.value))}
                      min={1}
                      disabled={!canEditItem}
                      className="w-20"
                    />
                  </TableCell>
                  <TableCell>
                    {formatCurrency(price)}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="text"
                      value={item.discount}
                      onChange={(e) => handleItemChange(item.tempId, 'discount', e.target.value)}
                      placeholder="0.00"
                      disabled={!canEditItem}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(total)}
                  </TableCell>
                  <TableCell className="text-center">
                    {canEditItem && (
                      <Button variant="destructive" size="icon" onClick={() => handleDeleteItem(item.tempId)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {/* Summary Section */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="flex justify-end">
              <div className="w-full max-w-sm space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Discount:</span>
                  <span className="font-medium text-red-600">-{formatCurrency(totalDiscount)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Grand Total:</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between items-center mt-4">
          {canEditItem && (
            <Button variant="outline" onClick={() => setIsProductModalOpen(true)}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          )}
          <Button onClick={handleAmendSubmit} disabled={isSubmitting || !canEditItem} className="ml-auto">
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Product Search Modal */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Add a New Product to the Invoice</DialogTitle>
            <DialogDescription>
              Search for products to add to invoice #{invoice.invoice_number}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Search by name or SKU..."
                value={productSearchTerm}
                onChange={(e) => setProductSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleProductSearch()}
              />
              <Button onClick={handleProductSearch} disabled={isSearchingProducts}>
                {isSearchingProducts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto border rounded-lg">
              {isSearchingProducts ? (
                <div className="text-center p-8"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></div>
              ) : availableProducts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableProducts.map(p => (
                      <TableRow
                        key={p.id}
                        onClick={() => handleAddNewItem(p)}
                        className="cursor-pointer hover:bg-muted"
                      >
                        <TableCell className="font-medium">{p.product_name}</TableCell>
                        <TableCell>{p.product_sku}</TableCell>
                        <TableCell>
                          {p.total_stock_quantity > 0 ? (
                            <Badge variant="outline" className="bg-green-50">
                              {p.total_stock_quantity} in stock
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 text-red-700">
                              Out of stock
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatCurrency(
                          typeof p.current_selling_price === 'string'
                            ? parseFloat(p.current_selling_price)
                            : p.current_selling_price || 0
                        )}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : productSearchTerm && (
                <div className="text-center p-8 text-muted-foreground">
                  No products found matching "{productSearchTerm}"
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============================================================================
// --- COMPONENT FOR CREATING AN EXCHANGE (post-dispatch) ---
// ============================================================================
function CreateExchangeComponent({ invoice }: { invoice: Invoice }) {
  const router = useRouter();
  const [step, setStep] = useState<'select' | 'review'>('select');
  const [itemToReturn, setItemToReturn] = useState<InvoiceItem | null>(null);
  const [newItem, setNewItem] = useState<Product | null>(null);
  const [returnedQuantity, setReturnedQuantity] = useState(1);
  const [newQuantity, setNewQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- PERMISSIONS ---
  const { can } = useAuth();
  const canExchange = can('change');

  const priceDifference = itemToReturn && newItem
    ? (Number(newItem.current_selling_price || 0) * newQuantity) - (parseFloat(itemToReturn.unit_cost || '0') * returnedQuantity)
    : 0;

  const handleOpenProductSearch = (item: InvoiceItem) => {
    if (!canExchange) {
      toast.error("Permission Denied", { description: "You do not have permission to create exchanges." });
      return;
    }
    setItemToReturn(item);
    setReturnedQuantity(1);
    setNewQuantity(1);
    setNewItem(null);
    setIsProductModalOpen(true);
  };

  const handleProductSearch = async () => {
    if (!productSearchTerm.trim()) return;

    setIsSearchingProducts(true);
    try {
      const products = await searchProductsForExchange(productSearchTerm);
      setAvailableProducts(products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search products.');
    } finally {
      setIsSearchingProducts(false);
    }
  };

  const handleSelectNewItem = (product: Product) => {
    setNewItem(product);
    setIsProductModalOpen(false);
    setProductSearchTerm('');
    setAvailableProducts([]);
    setStep('review');
  };

  const handleReturnedQuantityChange = (value: string) => {
    const qty = parseInt(value, 10);
    if (!itemToReturn) return;

    const maxReturn = itemToReturn.returnable_quantity || 0;

    if (isNaN(qty) || qty < 1) {
      setReturnedQuantity(1);
    } else if (qty > maxReturn) {
      setReturnedQuantity(maxReturn);
    } else {
      setReturnedQuantity(qty);
    }
  };

  const handleNewQuantityChange = (value: string) => {
    const qty = parseInt(value, 10);
    if (isNaN(qty) || qty < 1) {
      setNewQuantity(1);
    } else {
      setNewQuantity(qty);
    }
  };

  const handleSubmit = async () => {
    if (!canExchange) {
      toast.error("Permission Denied", { description: "You do not have permission to create exchanges." });
      return;
    }

    if (!itemToReturn || !newItem) {
      setError("You must select an item to return and a new item for the exchange.");
      return;
    }
    if (returnedQuantity <= 0 || newQuantity <= 0) {
      setError("Quantities must be greater than zero.");
      return;
    }
    if (returnedQuantity > (itemToReturn.returnable_quantity || 0)) {
      setError(`Cannot return ${returnedQuantity} units. Only ${itemToReturn.returnable_quantity} are available.`);
      return;
    }

    const payload: CreateExchangePayload = {
      invoice_id: invoice.id,
      returned_item_id: itemToReturn.id,
      returned_quantity: returnedQuantity,
      new_product_id: newItem.id,
      new_quantity: newQuantity,
      notes: notes,
    };

    setIsSubmitting(true);
    setError(null);
    try {
      const newExchange = await createExchange(payload);
      toast.success("Exchange created successfully!", {
        description: `Exchange #${newExchange.id} is now pending approval.`
      });
      router.push('/Sale/Exchange');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create exchange.';
      setError(errorMessage);
      toast.error("Exchange Failed", { description: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {step === 'select' ? (
        <div className="space-y-4">
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Purchased</TableHead>
                <TableHead>Returned</TableHead>
                <TableHead>Returnable</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.product.product_name}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.returned_quantity || 0}</TableCell>
                  <TableCell>
                    {item.returnable_quantity > 0 ? (
                      <Badge variant="outline" className="bg-green-50">
                        {item.returnable_quantity} available
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 text-gray-500">
                        None
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{formatCurrency(item.unit_cost)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      onClick={() => handleOpenProductSearch(item)}
                      disabled={item.returnable_quantity <= 0 || !canExchange}
                      className="gap-2"
                    >
                      <Replace className="h-4 w-4" />
                      Exchange
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="space-y-6">
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Return Item Card */}
            <Card className="border-red-200">
              <CardHeader className="bg-red-50 border-b border-red-200">
                <CardTitle className="flex items-center gap-2 text-red-700">
                  <XCircle className="h-5 w-5" /> Item to Return
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div>
                  <p className="font-semibold">{itemToReturn?.product.product_name}</p>
                  <p className="text-sm text-muted-foreground">
                    SKU: {itemToReturn?.product.product_sku}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Original Price:</span>
                    <span>{formatCurrency(parseFloat(itemToReturn?.unit_cost || '0'))}</span>
                  </div>
                  <Label htmlFor="returnedQuantity">Return Quantity</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="returnedQuantity"
                      type="number"
                      value={returnedQuantity}
                      onChange={(e) => handleReturnedQuantityChange(e.target.value)}
                      max={itemToReturn?.returnable_quantity}
                      min={1}
                      disabled={!canExchange}
                      className="flex-1"
                    />
                    <span className="text-sm text-muted-foreground">
                      / Max: {itemToReturn?.returnable_quantity}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-medium pt-2">
                    <span>Return Value:</span>
                    <span className="text-red-600">
                      {formatCurrency((parseFloat(itemToReturn?.unit_cost || '0') * returnedQuantity))}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* New Item Card */}
            <Card className="border-green-200">
              <CardHeader className="bg-green-50 border-b border-green-200">
                <CardTitle className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" /> New Item
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {newItem ? (
                  <>
                    <div>
                      <p className="font-semibold">{newItem.product_name}</p>
                      <p className="text-sm text-muted-foreground">
                        SKU: {newItem.product_sku}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Stock Available:</span>
                        <Badge variant="outline" className={newItem.total_stock_quantity > 0 ? 'bg-green-50' : 'bg-red-50'}>
                          {newItem.total_stock_quantity} units
                        </Badge>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Unit Price:</span>
                        <span>{formatCurrency(Number(newItem.current_selling_price || 0))}</span>
                      </div>
                      <Label htmlFor="newQuantity">New Quantity</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="newQuantity"
                          type="number"
                          value={newQuantity}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => handleNewQuantityChange(e.target.value)}
                          min={1}
                          max={newItem.total_stock_quantity}
                          disabled={!canExchange}
                          className="flex-1"
                        />
                        <span className="text-sm text-muted-foreground">
                          / Max: {newItem.total_stock_quantity}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-medium pt-2">
                        <span>New Item Value:</span>
                        <span className="text-green-600">
                          {formatCurrency(Number(newItem.current_selling_price || 0) * newQuantity)}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">No product selected yet</p>
                    <Button onClick={() => setIsProductModalOpen(true)} disabled={!canExchange}>
                      Select Product
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {itemToReturn && newItem && (
            <>
              {/* Financial Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Exchange Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Return Value:</span>
                        <span className="font-medium text-red-600">
                          {formatCurrency(parseFloat(itemToReturn.unit_cost) * returnedQuantity)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">New Item Value:</span>
                        <span className="font-medium text-green-600">
                          {formatCurrency(Number(newItem.current_selling_price || 0) * newQuantity)}
                        </span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-bold">
                        <span>Price Difference:</span>
                        <span className={priceDifference >= 0 ? 'text-orange-600' : 'text-green-600'}>
                          {priceDifference >= 0 ? '+' : ''}{formatCurrency(priceDifference)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <p className="text-sm font-medium mb-2">What happens next?</p>
                      <p className="text-sm text-muted-foreground">
                        {priceDifference > 0.01 ?
                          'Customer will need to pay the price difference. This exchange requires approval.' :
                          priceDifference < -0.01 ?
                            'Customer will receive a credit for the price difference. This exchange requires approval.' :
                            'Values are balanced. This exchange requires approval.'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-2">
                <Label htmlFor="exchangeNotes">Notes (Optional)</Label>
                <Textarea
                  id="exchangeNotes"
                  placeholder="Add any additional notes about this exchange..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={!canExchange}
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setStep('select')}>
                  Back to Selection
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !canExchange || !newItem}
                  className="min-w-[200px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Exchange Request
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Product Search Modal */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Select a New Product</DialogTitle>
            <DialogDescription>
              Search for a product to exchange with "{itemToReturn?.product.product_name}".
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Search by name or SKU..."
                value={productSearchTerm}
                onChange={(e) => setProductSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleProductSearch()}
              />
              <Button onClick={handleProductSearch} disabled={isSearchingProducts}>
                {isSearchingProducts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto border rounded-lg">
              {isSearchingProducts ? (
                <div className="text-center p-8"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></div>
              ) : availableProducts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableProducts.map(p => (
                      <TableRow
                        key={p.id}
                        onClick={() => handleSelectNewItem(p)}
                        className="cursor-pointer hover:bg-muted"
                      >
                        <TableCell className="font-medium">{p.product_name}</TableCell>
                        <TableCell>{p.product_sku}</TableCell>
                        <TableCell>
                          {p.total_stock_quantity > 0 ? (
                            <Badge variant="outline" className="bg-green-50">
                              {p.total_stock_quantity} in stock
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 text-red-700">
                              Out of stock
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatCurrency(p.current_selling_price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : productSearchTerm && (
                <div className="text-center p-8 text-muted-foreground">
                  No products found matching "{productSearchTerm}"
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}