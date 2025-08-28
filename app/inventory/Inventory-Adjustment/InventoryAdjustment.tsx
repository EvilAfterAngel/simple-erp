"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PlusCircle, Search, Calendar, Package, Warehouse as WarehouseIcon, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { InventoryAdjustment, ProductForSelect, WarehouseForSelect, CreateInventoryAdjustmentPayload, ADJUSTMENT_TYPE_CHOICES } from "./types/audit-adjustmentTypes";
// **CHANGE**: Import the new search function and remove getAllProducts
import { getInventoryAdjustments, createInventoryAdjustment, searchProducts, getAllWarehouses } from "./actions/audits-adjustment";
import { CommandLoading } from "cmdk";

const ITEMS_PER_PAGE = 10;

function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
    return () => { clearTimeout(handler); };
  }, [value, delay]);
  return debouncedValue;
}

const initialFormState: CreateInventoryAdjustmentPayload = { product: 0, warehouse: 0, quantity: 0, adjustment_type: '', reason: '' };

export default function InventoryAdjustmentPage() {
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);
  const [products, setProducts] = useState<ProductForSelect[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseForSelect[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const [newAdjustment, setNewAdjustment] = useState<CreateInventoryAdjustmentPayload>(initialFormState);
  
  // **NEW**: State for managing on-demand product search
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [productSearchInput, setProductSearchInput] = useState("");
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const debouncedProductSearch = useDebounce(productSearchInput, 300);

  const fetchAdjustments = useCallback(async (page: number, search: string) => {
    setPageLoading(true);
    try {
      const { results, count } = await getInventoryAdjustments({ page, page_size: ITEMS_PER_PAGE, search });
      setAdjustments(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error) { toast.error("Failed to fetch inventory adjustments"); } 
    finally { setPageLoading(false); }
  }, []);
  
  // **CHANGE**: Fetch only warehouses on mount
  useEffect(() => {
    async function loadWarehouses() {
        const warehousesData = await getAllWarehouses();
        setWarehouses(warehousesData);
    }
    loadWarehouses();
  }, []);

  // **NEW**: Effect for handling debounced product search
  useEffect(() => {
    if (debouncedProductSearch) {
        setIsSearchingProducts(true);
        searchProducts(debouncedProductSearch).then(results => {
            setProducts(results);
            setIsSearchingProducts(false);
        });
    } else {
        setProducts([]); // Clear results if search is empty
    }
  }, [debouncedProductSearch]);

  useEffect(() => { fetchAdjustments(currentPage, debouncedSearchTerm); }, [currentPage, debouncedSearchTerm, fetchAdjustments]);
  useEffect(() => { if (currentPage !== 1 && debouncedSearchTerm) { setCurrentPage(1); } }, [debouncedSearchTerm, currentPage]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewAdjustment(prev => ({ ...prev, [name]: name === 'quantity' ? parseInt(value) || 0 : value }));
  };
  const handleSelectChange = (name: keyof CreateInventoryAdjustmentPayload, value: string) => setNewAdjustment(prev => ({ ...prev, [name]: name === 'warehouse' ? parseInt(value) : value }));
  const handleProductSelect = (productId: number) => {
    setNewAdjustment(prev => ({ ...prev, product: productId }));
    setProductSearchOpen(false);
    setProductSearchInput(products.find(p => p.id === productId)?.product_name || "");
  };
  
  const handleSubmit = async () => {
    if (!newAdjustment.product || !newAdjustment.warehouse || !newAdjustment.adjustment_type || newAdjustment.quantity === 0) {
        toast.error("Please fill all required fields and ensure quantity is not zero.");
        return;
    }
    setIsSubmitting(true);
    try {
        await createInventoryAdjustment(newAdjustment);
        toast.success("Inventory adjustment created successfully!");
        setIsDialogOpen(false);
        setNewAdjustment(initialFormState);
        setProductSearchInput("");
        fetchAdjustments(1, '');
        setCurrentPage(1);
    } catch (error) {
        toast.error(`Failed to create adjustment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
        setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
  const getPageNumbers = () => { /* ... (no change) ... */ return []; };
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const selectedProductName = newAdjustment.product ? products.find(p => p.id === newAdjustment.product)?.product_name || productSearchInput : "Select product...";

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8">Inventory Adjustments</h1>
      <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <CardTitle>Adjustment History</CardTitle>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Add New Adjustment</Button></DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader><DialogTitle>Create Inventory Adjustment</DialogTitle></DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="product" className="text-right">Product</Label>
                                <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
                                <PopoverTrigger asChild><Button variant="outline" role="combobox" className="w-full justify-between col-span-3">
                                    <span className="truncate">{selectedProductName}</span>
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button></PopoverTrigger>
                                <PopoverContent className="w-[300px] p-0"><Command>
                                    {/* **CHANGE**: Bind input to new state */}
                                    <CommandInput placeholder="Search product by name/SKU..." value={productSearchInput} onValueChange={setProductSearchInput} />
                                    {isSearchingProducts ? (<CommandLoading>Searching...</CommandLoading>) : (
                                        <>
                                            <CommandEmpty>No product found.</CommandEmpty>
                                            <CommandGroup>{products.map((p) => (
                                            <CommandItem key={p.id} value={p.product_name} onSelect={() => handleProductSelect(p.id)}>{p.product_name} <span className="text-xs text-muted-foreground ml-2">({p.product_sku})</span></CommandItem>
                                            ))}</CommandGroup>
                                        </>
                                    )}
                                </Command></PopoverContent>
                                </Popover>
                            </div>
                            {/* ... (rest of the form is unchanged) ... */}
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="warehouse" className="text-right">Warehouse</Label>
                                <Select onValueChange={(value) => handleSelectChange('warehouse', value)}><SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select a warehouse" />
                                </SelectTrigger><SelectContent>{warehouses.map(w => (
                                <SelectItem key={w.id} value={String(w.id)}>{w.warehouse_name}</SelectItem>
                                ))}</SelectContent></Select>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="quantity" className="text-right">Quantity</Label>
                                <Input id="quantity" name="quantity" type="number" value={newAdjustment.quantity} onChange={handleFormChange} className="col-span-3" placeholder="e.g., -1 for loss, 1 for found"/>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="adjustment_type" className="text-right">Type</Label>
                                <Select onValueChange={(value) => handleSelectChange('adjustment_type', value)}><SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select adjustment type" />
                                </SelectTrigger><SelectContent>{ADJUSTMENT_TYPE_CHOICES.map(c => (
                                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                                ))}</SelectContent></Select>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="reason" className="text-right">Reason</Label>
                                <Textarea id="reason" name="reason" value={newAdjustment.reason} onChange={handleFormChange} className="col-span-3" placeholder="Explain the reason for this adjustment"/>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Adjustment'}</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </CardHeader>
        {/* ... (rest of the component is unchanged) ... */}
        <div className="px-6 pb-4"><div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input type="text" placeholder="Search by product, reason, type..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
        </div></div>
        <CardContent className="p-0"><div className="overflow-x-auto"><Table>
          <TableHeader><TableRow>
              <TableHead className="w-12">SL#</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Warehouse</TableHead>
              <TableHead className="text-center">Quantity</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Date</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {pageLoading ? (<TableRow><TableCell colSpan={7} className="text-center py-8">Loading adjustments...</TableCell></TableRow>
            ) : adjustments.length === 0 ? (<TableRow><TableCell colSpan={7} className="text-center py-8">{searchTerm ? "No results found." : "No adjustments have been made yet."}</TableCell></TableRow>
            ) : (adjustments.map((adj, index) => (
                <TableRow key={adj.id}>
                    <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                    <TableCell className="font-medium"><div className="flex items-center gap-2"><Package className="h-4 w-4 text-muted-foreground" /><div>
                      <div>{adj.product_name}</div><div className="text-xs text-muted-foreground">SKU: {adj.product_sku}</div>
                    </div></div></TableCell>
                    <TableCell><div className="flex items-center gap-2"><WarehouseIcon className="h-4 w-4 text-muted-foreground" /><span>{adj.warehouse_name}</span></div></TableCell>
                    <TableCell className={`text-center font-bold ${adj.quantity < 0 ? 'text-red-600' : 'text-green-600'}`}>{adj.quantity}</TableCell>
                    <TableCell>{ADJUSTMENT_TYPE_CHOICES.find(c => c.value === adj.adjustment_type)?.label || adj.adjustment_type}</TableCell>
                    <TableCell className="max-w-xs truncate">{adj.reason}</TableCell>
                    <TableCell><div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /><span>{formatDate(adj.adjustment_date)}</span></div></TableCell>
                </TableRow>
            )))}
          </TableBody>
        </Table></div></CardContent>
      </Card>
    </div>
  );
}