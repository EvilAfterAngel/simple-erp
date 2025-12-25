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
import { Loader2, Search, ArrowLeft, Send, XCircle, CheckCircle, Trash2, Edit, Replace, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { amendInvoice, createExchange, searchInvoicesForExchange, getInvoiceForExchange, searchProductsForExchange } from '../actions/actions';
import { Invoice, InvoiceForExchange, InvoiceItem, Product, CreateExchangePayload, AmendPayload } from '../types/types';
import { formatCurrency } from '@/lib/utils/utils';
import { useAuth } from "@/context/AuthContext"; // <<< UPDATED IMPORT

interface EditableInvoiceItem extends Partial<InvoiceItem> {
  tempId: number;
}

// --- MAIN PAGE COMPONENT ---
export default function ModifyOrderPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<InvoiceForExchange[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // --- PERMISSIONS START: Using useAuth hook ---
  const { can, loading: authLoading } = useAuth();
  // Assuming 'change' permission covers both amending and the managerial side of exchange/return processing
  const canAmend = can('change'); 
  // --- PERMISSIONS END ---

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
        <Button variant="outline" size="icon" onClick={() => router.back()}><ArrowLeft className="h-4 w-4" /></Button>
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
                    <div key={invoice.id} className="p-4 hover:bg-muted cursor-pointer" onClick={() => handleSelectInvoice(invoice)}>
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
              <Button variant="outline" onClick={resetPage} className="mb-4">Back to Search</Button>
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
    invoice.items.map(item => ({...item, tempId: item.id }))
  );
  const [deletedItemIds, setDeletedItemIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);

  // --- PERMISSIONS START ---
  const { can } = useAuth();
  const canEditItem = can('change'); // Check permission to edit/amend
  // --- PERMISSIONS END ---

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

    const newItem: EditableInvoiceItem = {
      tempId: newTempId,
      id: undefined, 
      product: product,
      quantity: 1,
      discount: "0.00",
      unit_cost: product.current_selling_price?.toString() || "0.00",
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
      await amendInvoice(invoice.id, payload);
      toast.success("Invoice amended successfully!");
      router.push(`/Sale/invoice/${invoice.id}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to amend invoice.";
      setError(errorMessage);
      toast.error("Amendment Failed", { description: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <Alert>
          <Edit className="h-4 w-4" />
          <AlertDescription>
            This order has not been dispatched. You can directly edit quantities, discounts, or remove/add items.
          </AlertDescription>
        </Alert>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="w-28">Quantity</TableHead>
              <TableHead className="w-32">Discount</TableHead>
              <TableHead className="w-20 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {editableItems.map(item => (
              <TableRow key={item.tempId}>
                <TableCell>{item.product?.product_name}</TableCell>
                <TableCell>
                  <Input 
                    type="number" 
                    value={item.quantity} 
                    onChange={(e) => handleItemChange(item.tempId, 'quantity', Number(e.target.value))} 
                    min={1}
                    disabled={!canEditItem} // Disable input if user lacks 'change' permission
                  />
                </TableCell>
                <TableCell>
                  <Input 
                    type="text" 
                    value={item.discount} 
                    onChange={(e) => handleItemChange(item.tempId, 'discount', e.target.value)} 
                    placeholder="0.00"
                    disabled={!canEditItem} // Disable input if user lacks 'change' permission
                  />
                </TableCell>
                <TableCell className="text-right">
                  {canEditItem && (
                    <Button variant="destructive" size="icon" onClick={() => handleDeleteItem(item.tempId)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex justify-between items-center mt-4">
          {canEditItem && (
            <Button variant="outline" onClick={() => setIsProductModalOpen(true)}>
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Item
            </Button>
          )}
          <Button onClick={handleAmendSubmit} disabled={isSubmitting || !canEditItem}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="ml-2">{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
          </Button>
        </div>
      </div>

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
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableProducts.map(p => (
                      <TableRow key={p.id} onClick={() => handleAddNewItem(p)} className="cursor-pointer hover:bg-muted">
                        <TableCell>{p.product_name}</TableCell>
                        <TableCell>{p.total_stock_quantity}</TableCell>
                        <TableCell>{formatCurrency(p.current_selling_price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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

  // --- PERMISSIONS START ---
  const { can } = useAuth();
  const canExchange = can('change'); // Exchange likely requires 'change' permission for processing
  // --- PERMISSIONS END ---

  const priceDifference = itemToReturn && newItem
    ? (newItem.current_selling_price || 0) * newQuantity - parseFloat(itemToReturn.unit_cost || '0') * returnedQuantity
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
    // If selecting a new item automatically moves to review step (unless quantity needs immediate adjustment)
    // We keep it in select step until user confirms quantities/finishes setup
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
      await createExchange(payload);
      toast.success("Exchange created successfully!");
      router.push('/Sale/Exchange'); // Assuming /Sale/Exchange is the list page
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create exchange.');
      toast.error("Exchange Failed", { description: error || undefined });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {step === 'select' ? (
        <div className="space-y-4">
          <Alert variant="default"> {/* Changed to default variant, as this is the expected flow for post-dispatch */}
            <Replace className="h-4 w-4" />
            <AlertDescription>
              This order has been dispatched. You must process a logistical exchange for returned items.
            </AlertDescription>
          </Alert>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Returnable Qty</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.product.product_name}</TableCell>
                  <TableCell>{item.returnable_quantity}</TableCell>
                  <TableCell>{formatCurrency(item.unit_cost)}</TableCell>
                  <TableCell className="text-right">
                    <Button 
                      size="sm" 
                      onClick={() => handleOpenProductSearch(item)} 
                      disabled={item.returnable_quantity <= 0 || !canExchange}
                    >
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
            <Card>
              <CardHeader className="bg-muted/50">
                <CardTitle className="flex items-center gap-2 text-base">
                  <XCircle className="h-5 w-5 text-red-500" /> Item to Return
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <p className="font-semibold text-sm">{itemToReturn?.product.product_name}</p>
                <div className="space-y-2">
                  <Label htmlFor="returnedQuantity">Return Quantity (Max: {itemToReturn?.returnable_quantity})</Label>
                  <Input 
                    id="returnedQuantity" 
                    type="number" 
                    value={returnedQuantity} 
                    onChange={(e) => handleReturnedQuantityChange(e.target.value)} 
                    max={itemToReturn?.returnable_quantity} 
                    min={1} 
                    disabled={!canExchange}
                  />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="bg-muted/50">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CheckCircle className="h-5 w-5 text-green-500" /> New Item
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <p className="font-semibold text-sm">{newItem?.product_name || 'Please select a new item...'}</p>
                {newItem ? (
                  <div className="space-y-2">
                    <Label htmlFor="newQuantity">New Quantity</Label>
                    <Input 
                      id="newQuantity" 
                      type="number" 
                      value={newQuantity} 
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setNewQuantity(Number(e.target.value) || 1)} 
                      min={1}
                      disabled={!canExchange}
                    />
                  </div>
                ) : (
                  <Button onClick={() => setIsProductModalOpen(true)} disabled={!canExchange}>Select Product</Button>
                )}
              </CardContent>
            </Card>
          </div>
          
          {itemToReturn && newItem && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Financial Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`p-4 rounded-lg text-center ${
                    priceDifference >= 0 ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'
                  }`}>
                    <p className="text-sm">Price Difference (New - Returned)</p>
                    <p className="text-2xl font-bold">{formatCurrency(priceDifference)}</p>
                    <p className="text-xs">
                      {priceDifference > 0.01 ? 'Additional payment required from customer.' : priceDifference < -0.01 ? 'Credit due to customer.' : 'Value is balanced.'}
                    </p>
                  </div>
                </CardContent>
              </Card>
              
              <div className="space-y-2">
                <Label htmlFor="exchangeNotes">Notes (Optional)</Label>
                <Textarea 
                  id="exchangeNotes"
                  placeholder="Optional notes for this exchange..." 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  disabled={!canExchange}
                />
              </div>
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setStep('select')}>Back</Button>
                <Button onClick={handleSubmit} disabled={isSubmitting || !canExchange || !newItem}>
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span className="ml-2">{isSubmitting ? 'Submitting...' : 'Submit Exchange Request'}</span>
                </Button>
              </div>
            </>
          )}
        </div>
      )}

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
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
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
                        <TableCell>{p.product_name}</TableCell>
                        <TableCell>{p.total_stock_quantity}</TableCell>
                        <TableCell>{formatCurrency(p.current_selling_price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}