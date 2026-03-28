// app\(protected)\Inventory\product-catalogs\products.tsx
// app/(protected)/Inventory/product-catalogs/products.tsx

"use client";

import Image from "next/image";
import Link from "next/link";
import { getAllCategories } from "../category/actions/Categoryactions";
import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Package2, Clock, X, AlertTriangle, Package, Truck, Download, ShieldX } from "lucide-react";
import { Product, ProductImage as ProductImageType } from "./ProductTypes/ProductType";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { getProducts, getAllProductsOptimized } from "./actions/products";
import { getBrands } from "../brand/actions/Brandsactions";
import { formatCurrency } from "@/lib/utils/utils";
import { API_MEDIA_URL } from "@/config/defaults";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

const ITEMS_PER_PAGE = 10;

function getAbsoluteImageUrl(imageUrl: string | null | undefined): string {
    if (!imageUrl) {
        return '';
    }

    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        return imageUrl;
    }

    if (imageUrl.startsWith('/media/')) {
        return `${API_MEDIA_URL}${imageUrl}`;
    }

    return `${API_MEDIA_URL}${imageUrl}`;
}

// Component to display inventory status
function InventoryStatus({ product }: { product: Product }) {
    const hasStock = product.total_stock_quantity > 0;
    const hasIncoming = product.total_incoming_quantity > 0;
    const hasDamaged = product.total_damaged_quantity > 0;

    return (
        <div className="flex gap-2 mt-2">
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className="flex items-center gap-1 cursor-help">
                            <Package className={`h-4 w-4 ${hasStock ? 'text-green-500' : 'text-gray-300'}`} />
                            <span className="text-xs">{product.total_stock_quantity}</span>
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Current Stock: {product.total_stock_quantity} units</p>
                    </TooltipContent>
                </Tooltip>

                {hasIncoming && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-1 cursor-help">
                                <Truck className="h-4 w-4 text-blue-500" />
                                <span className="text-xs">{product.total_incoming_quantity}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Incoming: {product.total_incoming_quantity} units</p>
                            {product.earliest_delivery_date && (
                                <p className="text-xs">Earliest: {new Date(product.earliest_delivery_date).toLocaleDateString()}</p>
                            )}
                        </TooltipContent>
                    </Tooltip>
                )}

                {hasDamaged && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-1 cursor-help">
                                <AlertTriangle className="h-4 w-4 text-red-500" />
                                <span className="text-xs">{product.total_damaged_quantity}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Damaged: {product.total_damaged_quantity} units</p>
                        </TooltipContent>
                    </Tooltip>
                )}
            </TooltipProvider>
        </div>
    );
}

function ProductCarousel({
    images,
    productName,
}: {
    images: ProductImageType[];
    productName: string;
}) {
    // Filter only active images
    const activeImages = images.filter(img => img.is_active !== false);

    if (!activeImages || activeImages.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 rounded-lg bg-secondary text-secondary-foreground">
                <Package2 className="h-16 w-16 text-muted-foreground" />
            </div>
        );
    }
    return (
        <Carousel className="w-full max-w-lg mx-auto">
            <CarouselContent>
                {activeImages.map((img) => (
                    <CarouselItem key={img.id}>
                        <div className="p-1">
                            <Card>
                                <CardContent className="flex aspect-square items-center justify-center p-0 relative">
                                    <Image
                                        src={getAbsoluteImageUrl(img.image)}
                                        alt={img.alt_text || productName}
                                        fill
                                        style={{ objectFit: "contain" }}
                                        className="rounded-md p-2"
                                    />
                                </CardContent>
                            </Card>
                        </div>
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
        </Carousel>
    );
}

export default function Products() {
    const { can, loading: authLoading } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [brands, setBrands] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);

    // Fetch brands and categories for display
    useEffect(() => {
        const fetchDropdownData = async () => {
            try {
                const brandsData = await getBrands();
                const categoriesData = await getAllCategories();
                setBrands(brandsData.results || []);
                setCategories(categoriesData || []);
            } catch (error) {
                console.error("Error fetching dropdown data:", error);
                toast.error("Failed to load brands and categories for display.");
            }
        };
        fetchDropdownData();
    }, []);

    const fetchData = useCallback(async (page: number, isInitialLoad: boolean = false) => {
        if (!can('view')) return;

        setLoading(true);
        try {
            const queryParams = {
                page: page,
                page_size: ITEMS_PER_PAGE,
                is_active: true, // Only show active products in catalog
            };

            const data = await getProducts(queryParams);

            if (isInitialLoad) {
                setProducts(data.results);
            } else {
                setProducts((prevProducts) => {
                    const existingIds = new Set(prevProducts.map(p => p.id));
                    const newProducts = data.results.filter(p => !existingIds.has(p.id));
                    return [...prevProducts, ...newProducts];
                });
            }

            // Check if we've loaded all products
            if (data.results.length === 0 || (page * ITEMS_PER_PAGE) >= data.count) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }

        } catch (error: any) {
            toast.error("Error fetching products", { description: error.message });
        } finally {
            setLoading(false);
        }
    }, [can]);

    // Initial load
    useEffect(() => {
        if (!authLoading && can('view')) {
            fetchData(1, true);
        }
    }, [fetchData, authLoading, can]);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastProductElementRef = useCallback(
        (node: HTMLDivElement) => {
            if (loading || !can('view')) return;
            if (observer.current) observer.current.disconnect();

            observer.current = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && hasMore) {
                    setCurrentPage((prevPage) => prevPage + 1);
                }
            });

            if (node) observer.current.observe(node);
        },
        [loading, hasMore, can]
    );

    // Load more when page changes
    useEffect(() => {
        if (currentPage > 1 && can('view')) {
            fetchData(currentPage, false);
        }
    }, [currentPage, fetchData, can]);

    const handleProductClick = (product: Product) => {
        setSelectedProduct(product);
    };

    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    const getBrandName = (product: Product) => {
        const brand = brands.find(b => b.id === product.product_brand?.id);
        return brand?.brand_name || product.product_brand?.brand_name || 'Unknown';
    };

    // Export functionality - requires export permission
    const handleExport = async () => {
        if (!can('export')) {
            toast.error("You don't have permission to export products.");
            return;
        }

        setIsExporting(true);
        const toastId = toast.loading("Preparing export...");

        try {
            // Fetch all active products for export
            const allProducts = await getAllProductsOptimized();

            // Filter only active products for export
            const activeProducts = allProducts.filter(p => p.is_active !== false);

            if (activeProducts.length === 0) {
                toast.dismiss();
                toast.warning("No active products to export");
                setIsExporting(false);
                return;
            }

            // Convert to CSV
            const csvData = activeProducts.map(product => ({
                'SKU': product.product_sku || 'N/A',
                'Product Name': product.product_name,
                'Brand': getBrandName(product),
                'Category': product.product_category.category_name,
                'Selling Price (TK)': Number(product.current_selling_price).toFixed(2),
                'Cost Price (TK)': Number(product.current_buying_price).toFixed(2),
                'Margin (%)': ((Number(product.current_selling_price) - Number(product.current_buying_price)) / Number(product.current_selling_price) * 100).toFixed(1),
                'Current Stock': product.total_stock_quantity,
                'Incoming Stock': product.total_incoming_quantity,
                'Damaged Stock': product.total_damaged_quantity,
                'Description': product.product_description || '',
                'Created At': new Date(product.created_at).toLocaleString(),
                'Last Updated': new Date(product.updated_at).toLocaleString(),
            }));

            // Convert to CSV string
            const headers = Object.keys(csvData[0]);
            const csvRows = [
                headers.join(','),
                ...csvData.map(row =>
                    headers.map(header => {
                        const value = row[header as keyof typeof row];
                        // Escape quotes and wrap in quotes if contains comma or quote
                        const escaped = String(value).replace(/"/g, '""');
                        return escaped.includes(',') || escaped.includes('"') ? `"${escaped}"` : escaped;
                    }).join(',')
                )
            ];
            const csvString = csvRows.join('\n');

            // Add BOM for UTF-8 support
            const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `products-catalog-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            toast.success(`Exported ${activeProducts.length} products successfully!`, { id: toastId });
        } catch (error) {
            toast.error(`Failed to export: ${error instanceof Error ? error.message : 'Unknown error'}`, { id: toastId });
            console.error("Export error:", error);
        } finally {
            setIsExporting(false);
        }
    };

    // Loading state
    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Package2 className="h-8 w-8 animate-pulse" />
            </div>
        );
    }

    // Check view permission
    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view products.</p>
                        <Link href="/Inventory/dashboard">
                            <Button variant="outline">Go to Inventory Dashboard</Button>
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-foreground">
                        Product Catalogue
                    </h1>
                    {/* Export button - only for users with export permission */}
                    <Can perform="export">
                        <Button
                            variant="outline"
                            onClick={handleExport}
                            disabled={isExporting || loading}
                            className="gap-2"
                        >
                            <Download className="h-4 w-4" />
                            {isExporting ? 'Exporting...' : 'Export Catalog'}
                        </Button>
                    </Can>
                </div>

                <div className="lg:col-span-2">
                    {loading && products.length === 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <SkeletonCard key={i} className="h-64" />
                            ))}
                        </div>
                    ) : products.length === 0 ? (
                        <Card className="text-center py-12">
                            <Package2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="text-lg font-medium mb-2">No Products Found</h3>
                            <p className="text-muted-foreground mb-4">
                                There are no active products in the catalog.
                            </p>
                            <Can perform="add">
                                <Link href="/inventory/products/create">
                                    <Button>
                                        <Package2 className="mr-2 h-4 w-4" />
                                        Add Your First Product
                                    </Button>
                                </Link>
                            </Can>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {products.map((product, index) => {
                                const productCard = (
                                    <Card className="flex flex-col h-full hover:shadow-lg transition-shadow">
                                        <div className="relative">
                                            {product.main_image_url ? (
                                                <div
                                                    className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center overflow-hidden cursor-pointer"
                                                    onClick={() => handleProductClick(product)}
                                                >
                                                    <Image
                                                        src={getAbsoluteImageUrl(product.main_image_url)}
                                                        alt={product.product_name}
                                                        fill
                                                        style={{ objectFit: "cover" }}
                                                        className="rounded-t-lg hover:opacity-90 transition-opacity"
                                                    />
                                                </div>
                                            ) : (
                                                <div
                                                    className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center cursor-pointer"
                                                    onClick={() => handleProductClick(product)}
                                                >
                                                    <Package2 className="h-8 w-8 text-gray-500" />
                                                </div>
                                            )}
                                            {/* Status Badge for Inactive Products */}
                                            {product.is_active === false && (
                                                <Badge
                                                    variant="destructive"
                                                    className="absolute top-2 right-2"
                                                >
                                                    Archived
                                                </Badge>
                                            )}
                                        </div>
                                        <CardHeader className="flex-1 pb-3 pt-3">
                                            <CardTitle
                                                className="text-base line-clamp-1 cursor-pointer hover:underline"
                                                onClick={() => handleProductClick(product)}
                                            >
                                                {product.product_name}
                                            </CardTitle>
                                            <div className="flex justify-between items-start">
                                                <p className="text-xs text-gray-500">SKU: {product.product_sku || 'N/A'}</p>
                                                <Badge variant="outline" className="text-xs">
                                                    {getBrandName(product)}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 font-semibold text-lg">
                                                {formatCurrency(Number(product.current_selling_price))}
                                            </p>
                                            <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                                                {product.product_description || "No description"}
                                            </p>
                                            {/* Inventory status section */}
                                            <InventoryStatus product={product} />
                                        </CardHeader>
                                        <CardFooter className="flex justify-between items-center pt-2 pb-3">
                                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                                                {product.product_category.category_name}
                                            </span>
                                            {/* Optional: Show buying price for managers/admins */}
                                            <Can perform="edit">
                                                <span className="text-xs text-gray-400">
                                                    Cost: {formatCurrency(Number(product.current_buying_price))}
                                                </span>
                                            </Can>
                                        </CardFooter>
                                    </Card>
                                );

                                if (products.length === index + 1) {
                                    return (
                                        <div ref={lastProductElementRef} key={`${product.id}-${index}`}>
                                            {productCard}
                                        </div>
                                    );
                                }
                                return <div key={`${product.id}-${index}`}>{productCard}</div>;
                            })}
                        </div>
                    )}

                    {loading && products.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <SkeletonCard key={i} />
                            ))}
                        </div>
                    )}

                    {!loading && !hasMore && products.length > 0 && (
                        <p className="text-center text-muted-foreground py-8 col-span-full">
                            You've reached the end of the catalog!
                        </p>
                    )}
                </div>

                {/* Product Detail Modal */}
                {selectedProduct && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                            <CardHeader className="flex flex-row items-center justify-between sticky top-0 bg-card z-10 border-b">
                                <CardTitle className="pr-4">{selectedProduct.product_name}</CardTitle>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setSelectedProduct(null)}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-6">
                                    <ProductCarousel
                                        images={selectedProduct.images}
                                        productName={selectedProduct.product_name}
                                    />

                                    {/* Enhanced product details */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted p-4 rounded-lg">
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">SKU</h3>
                                            <p className="text-sm">{selectedProduct.product_sku || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">Brand</h3>
                                            <p className="text-sm">{getBrandName(selectedProduct)}</p>
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">Category</h3>
                                            <p className="text-sm">{selectedProduct.product_category.category_name}</p>
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">Status</h3>
                                            <Badge variant={selectedProduct.is_active ? "default" : "destructive"}>
                                                {selectedProduct.is_active ? 'Active' : 'Archived'}
                                            </Badge>
                                        </div>
                                    </div>

                                    {/* Inventory Summary */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <Card>
                                            <CardContent className="pt-4">
                                                <div className="flex items-center gap-2">
                                                    <Package className="h-5 w-5 text-green-500" />
                                                    <div>
                                                        <p className="text-sm font-medium">In Stock</p>
                                                        <p className="text-2xl font-bold">{selectedProduct.total_stock_quantity}</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                        <Card>
                                            <CardContent className="pt-4">
                                                <div className="flex items-center gap-2">
                                                    <Truck className="h-5 w-5 text-blue-500" />
                                                    <div>
                                                        <p className="text-sm font-medium">Incoming</p>
                                                        <p className="text-2xl font-bold">{selectedProduct.total_incoming_quantity}</p>
                                                        {selectedProduct.earliest_delivery_date && (
                                                            <p className="text-xs text-muted-foreground">
                                                                Est: {new Date(selectedProduct.earliest_delivery_date).toLocaleDateString()}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                        <Card>
                                            <CardContent className="pt-4">
                                                <div className="flex items-center gap-2">
                                                    <AlertTriangle className="h-5 w-5 text-red-500" />
                                                    <div>
                                                        <p className="text-sm font-medium">Damaged</p>
                                                        <p className="text-2xl font-bold">{selectedProduct.total_damaged_quantity}</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    <div className="prose dark:prose-invert max-w-none">
                                        <p>
                                            {selectedProduct.product_description ||
                                                "No description provided."}
                                        </p>
                                    </div>

                                    {selectedProduct.attributes.some((a) => a.is_specification) && (
                                        <div>
                                            <h3 className="font-semibold">Specifications</h3>
                                            <ul className="list-disc list-inside text-muted-foreground space-y-1 mt-2">
                                                {selectedProduct.attributes
                                                    .filter((a) => a.is_specification)
                                                    .map((a) => (
                                                        <li key={a.id}>
                                                            <strong>{a.title}:</strong> {a.content}
                                                        </li>
                                                    ))}
                                            </ul>
                                        </div>
                                    )}

                                    {selectedProduct.attributes.some((a) => !a.is_specification) && (
                                        <Accordion type="single" collapsible className="w-full">
                                            {selectedProduct.attributes
                                                .filter((a) => !a.is_specification)
                                                .map((a) => (
                                                    <AccordionItem key={a.id} value={`item-${a.id}`}>
                                                        <AccordionTrigger>{a.title}</AccordionTrigger>
                                                        <AccordionContent>{a.content}</AccordionContent>
                                                    </AccordionItem>
                                                ))}
                                        </Accordion>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                                        <div>
                                            <h3 className="font-medium">Selling Price</h3>
                                            <p className="text-2xl font-bold text-green-600">
                                                {formatCurrency(Number(selectedProduct.current_selling_price))}
                                            </p>
                                        </div>
                                        <Can perform="edit">
                                            <div>
                                                <h3 className="font-medium">Cost Price</h3>
                                                <p className="text-lg text-muted-foreground">
                                                    {formatCurrency(Number(selectedProduct.current_buying_price))}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Margin: {((Number(selectedProduct.current_selling_price) - Number(selectedProduct.current_buying_price)) / Number(selectedProduct.current_selling_price) * 100).toFixed(1)}%
                                                </p>
                                            </div>
                                        </Can>
                                    </div>

                                    {/* Audit section */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">
                                                Last Updated
                                            </h3>
                                            <p className="text-sm flex items-center gap-1">
                                                <Clock className="h-4 w-4" />{" "}
                                                {formatDate(selectedProduct.updated_at)}
                                            </p>
                                            {selectedProduct.updated_by_email && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    By: {selectedProduct.updated_by_email}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold uppercase text-muted-foreground">
                                                Created
                                            </h3>
                                            <p className="text-sm flex items-center gap-1">
                                                <Clock className="h-4 w-4" />{" "}
                                                {formatDate(selectedProduct.created_at)}
                                            </p>
                                            {selectedProduct.created_by_email && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    By: {selectedProduct.created_by_email}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Show deleted status if applicable */}
                                    {selectedProduct.deleted_at && (
                                        <div className="border-t pt-4">
                                            <Badge variant="destructive">
                                                Deleted: {formatDate(selectedProduct.deleted_at)}
                                            </Badge>
                                        </div>
                                    )}

                                    {/* Action buttons for managers/admins */}
                                    <div className="flex justify-end gap-2 pt-4 border-t">
                                        <Can perform="edit">
                                            <Link href={`/inventory/products/${selectedProduct.id}/edit`}>
                                                <Button variant="outline">
                                                    Edit Product
                                                </Button>
                                            </Link>
                                        </Can>
                                        <Can perform="add">
                                            <Link href="/inventory/products/create">
                                                <Button>
                                                    Add New Product
                                                </Button>
                                            </Link>
                                        </Can>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}