// path: app/inventory/products/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { getAllCategories } from "../category/actions/Categoryactions";
import { useState, useEffect, useCallback } from "react";
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import {
    Package2,
    Clock,
    Plus,
    Star,
    Edit,
    Trash2,
    MoreVertical,
    Eye,
    X,
} from "lucide-react";
import {
    Product,
    ProductImage as ProductImageType,
    ProductCreatePayload,
    ProductUpdatePayload,
    ProductPricePayload,
    ProductAttributePayload,
} from "./ProductTypes/ProductType"; // Import necessary payload types
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { ProductForm, FormSubmitPayload } from "./product-form";
import {
    createProduct,
    deleteProduct,
    deleteProductImage,
    getProduct,
    getProducts,
    updateProduct,
    updateProductImage,
    uploadProductImage,
    createProductPrice,
} from "./actions/products"; // Import createProductPrice
import { getBrands } from "../brand/actions/Brandsactions";
import { formatCurrency } from "@/lib/utils/utils";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 10;

function ProductCarousel({
    images,
    productName,
}: {
    images: ProductImageType[];
    productName: string;
}) {
    if (!images || images.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 rounded-lg bg-secondary text-secondary-foreground">
                <Package2 className="h-16 w-16 text-muted-foreground" />
            </div>
        );
    }
    return (
        <Carousel className="w-full max-w-lg mx-auto">
            <CarouselContent>
                {images.map((img) => (
                    <CarouselItem key={img.id}>
                        <div className="p-1">
                            <Card>
                                <CardContent className="flex aspect-square items-center justify-center p-0 relative">
                                    <Image
                                        src={img.image}
                                        alt={img.alt_text || productName}
                                        fill
                                        style={{ objectFit: "contain" }}
                                        className="rounded-md p-2"
                                    />
                                    {img.is_main && (
                                        <div className="absolute top-2 right-2 bg-blue-500 text-white p-1.5 rounded-full shadow-lg">
                                            <Star size={14} fill="white" />
                                        </div>
                                    )}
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

// Main Page Component
export default function Products() {
    const [products, setProducts] = useState<Product[]>([]);

    // State management like your Categories page
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [brands, setBrands] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        const fetchDropdownData = async () => {
            try {
                const brandsData = await getBrands();
                const categoriesData = await getAllCategories();
                setBrands(brandsData.results || []);
                setCategories(categoriesData || []);
            } catch (error) {
                console.error("Error fetching dropdown data:", error);
                toast.error("Failed to load brands and categories.");
            }
        };
        fetchDropdownData();
    }, []);

    const fetchData = useCallback(async (page: number) => {
        setLoading(true);
        try {
            const queryParams = {
                page: page,
                page_size: ITEMS_PER_PAGE,
            };
            const data = await getProducts(queryParams);

            setProducts(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error: any) {
            toast.error("Error fetching products", { description: error.message });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData(currentPage);
    }, [currentPage, fetchData]);

    const refetchCurrentPage = () => {
        fetchData(currentPage);
    };

    const handleProductClick = (product: Product) => {
        if (selectedProduct?.id === product.id && !isEditMode) {
            setSelectedProduct(null);
        } else {
            setSelectedProduct(product);
            setIsEditMode(false);
        }
    };

    const handleSubmission = async (payload: FormSubmitPayload) => {
        const isUpdate = !!selectedProduct && isEditMode;
        setIsSubmitting(true);
        const toastId = toast.loading(
            isUpdate ? "Updating product..." : "Creating product..."
        );

        try {
            const {
                imageActions,
                attributes,
                unit_cost,
                product_price,
                effective_date,
                ...formData
            } = payload;
            let productResponse: Product;

            // Type conversion for IDs
            const productBrandId = parseInt(formData.product_brand_id, 10);
            const productCategoryId = parseInt(formData.product_category_id, 10);

            // Prepare attributes for API submission
            const apiAttributes: ProductAttributePayload[] = attributes.map(
                (attr) => ({
                    id: attr.id, // ID is optional for new attributes, will be ignored by backend if 0 or null
                    title: attr.title,
                    content: attr.content,
                    is_specification: attr.is_specification,
                    display_order: attr.display_order,
                })
            );

            if (isUpdate) {
                const updatePayload: ProductUpdatePayload = {
                    product_name: formData.product_name,
                    product_sku: formData.product_sku || null, // API expects null for empty SKU if applicable
                    product_description: formData.product_description || null,
                    product_brand_id: productBrandId,
                    product_category_id: productCategoryId,
                    attributes: apiAttributes,
                };
                productResponse = await updateProduct(
                    selectedProduct.id,
                    updatePayload
                );

                // Handle price update for existing product if prices are provided and changed
                if (unit_cost && product_price && effective_date) {
                    // Check if prices have actually changed from the current prices of the product
                    // This requires fetching the latest prices or comparing against initialData
                    // For simplicity, we'll assume a new price record is created if provided in update mode
                    // A more robust solution might check selectedProduct.current_buying_price etc.
                    const newPricePayload: ProductPricePayload = {
                        product: selectedProduct.id,
                        unit_cost: unit_cost,
                        product_price: product_price,
                        effective_date: effective_date,
                    };
                    await createProductPrice(newPricePayload); // Create a new price record
                }
            } else {
                // For creation, unit_cost, product_price, effective_date are part of ProductCreatePayload
                if (!unit_cost || !product_price || !effective_date) {
                    toast.error(
                        "Buying price, selling price, and effective date are required for new products.",
                        { id: toastId }
                    );
                    setIsSubmitting(false);
                    return;
                }

                const createPayload: ProductCreatePayload = {
                    product_name: formData.product_name,
                    product_sku: formData.product_sku || null,
                    product_description: formData.product_description || null,
                    product_brand_id: productBrandId,
                    product_category_id: productCategoryId,
                    unit_cost: unit_cost,
                    product_price: product_price,
                    effective_date: effective_date,
                    attributes: apiAttributes,
                };
                productResponse = await createProduct(createPayload);
            }

            toast.loading("Processing images...", { id: toastId });
            const imagePromises: Promise<any>[] = [];

            // Delete existing images
            imageActions.toDelete.forEach((id) =>
                imagePromises.push(deleteProductImage(productResponse.id, id))
            );

            // Upload new images
            imageActions.newFiles.forEach((file) => {
                const isMain = imageActions.mainImageIdentifier === file.name;
                // Pass an object conforming to ProductImagePayload
                imagePromises.push(
                    uploadProductImage(productResponse.id, {
                        image: file,
                        is_main: isMain,
                        // alt_text is optional, add if you have it
                    })
                );
            });

            if (typeof imageActions.mainImageIdentifier === "number") {
                const currentMainId = isUpdate
                    ? selectedProduct?.images.find((img) => img.is_main)?.id
                    : null;

                if (
                    !currentMainId ||
                    currentMainId !== imageActions.mainImageIdentifier
                ) {
                    if (
                        currentMainId &&
                        currentMainId !== imageActions.mainImageIdentifier
                    ) {
                        imagePromises.push(
                            updateProductImage(productResponse.id, currentMainId, {
                                is_main: false,
                            })
                        );
                    }
                    // Set new main image
                    imagePromises.push(
                        updateProductImage(
                            productResponse.id,
                            imageActions.mainImageIdentifier,
                            {
                                is_main: true,
                            }
                        )
                    );
                }
            } else if (typeof imageActions.mainImageIdentifier === "string") {
                if (isUpdate) {
                    const currentMainId = selectedProduct?.images.find(
                        (img) => img.is_main
                    )?.id;
                    if (currentMainId) {
                        imagePromises.push(
                            updateProductImage(productResponse.id, currentMainId, {
                                is_main: false,
                            })
                        );
                    }
                }
            }

            await Promise.all(imagePromises);

            toast.success(
                isUpdate
                    ? "Product updated successfully!"
                    : "Product created successfully!",
                { id: toastId }
            );
            refetchCurrentPage();

            const updatedProductData = await getProduct(productResponse.id);
            setSelectedProduct(updatedProductData);
            setIsEditMode(false);
            if (!isUpdate) setIsCreateDialogOpen(false);
        } catch (error: any) {
            toast.error(
                isUpdate ? "Failed to update product" : "Failed to create product",
                { id: toastId, description: error.message }
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteProduct = async (productId: number) => {
        const toastId = toast.loading("Deleting product...");
        try {
            await deleteProduct(productId);
            toast.success("Product deleted successfully!", { id: toastId });
            setSelectedProduct(null);
            if (products.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error("Failed to delete product.", {
                id: toastId,
                description: error.message,
            });
        }
    };

    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);

            if (currentPage > 3) {
                pages.push("...");
            }
            let startPage = Math.max(2, currentPage - 1);
            let endPage = Math.min(totalPages - 1, currentPage + 1);

            if (currentPage <= 3) {
                endPage = 4;
            }
            if (currentPage >= totalPages - 2) {
                startPage = totalPages - 3;
            }
            for (let i = startPage; i <= endPage; i++) {
                if (i > 1 && i < totalPages) {
                    pages.push(i);
                }
            }

            if (currentPage < totalPages - 2) {
                pages.push("...");
            }
            pages.push(totalPages);
        }

        return pages;
    };

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-foreground">
                    Product Management
                </h1>

                <div className="mb-6 flex flex-col gap-4 md:flex-row">
                    <div className="flex gap-2">
                        <Dialog
                            open={isCreateDialogOpen}
                            onOpenChange={setIsCreateDialogOpen}
                        >
                            <DialogTrigger asChild>
                                <Button>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Product
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-2xl">
                                <DialogHeader>
                                    <DialogTitle>Add New Product</DialogTitle>
                                </DialogHeader>
                                <ProductForm
                                    brands={brands}
                                    categories={categories}
                                    isSubmitting={isSubmitting}
                                    onSubmit={handleSubmission}
                                    onCancel={() => setIsCreateDialogOpen(false)}
                                />
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <SkeletonCard key={i} className="h-64" />
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {products.map((product) => (
                                <Card key={product.id} className="flex flex-col">
                                    <div className="relative">
                                        {product.main_image_url ? (
                                            <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center">
                                                <Image
                                                    src={product.main_image_url}
                                                    alt={product.product_name}
                                                    fill
                                                    className="h-full w-full object-cover rounded-t-lg"
                                                />
                                            </div>
                                        ) : (
                                            <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center">
                                                <Package2 className="h-8 w-8 text-gray-500" />
                                            </div>
                                        )}
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white shadow-md"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleProductClick(product);
                                            }}
                                        >
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <CardHeader className="flex-1 pb-3 pt-3">
                                        <CardTitle className="text-base line-clamp-1">
                                            {product.product_name}
                                        </CardTitle>
                                        <p className="text-xs text-gray-500">
                                            SKU: {product.product_sku}
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            Qty: {product.total_stock_quantity}
                                        </p>
                                        <p className="mt-1 font-semibold">
                                            {formatCurrency(Number(product.current_selling_price))}
                                        </p>
                                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                                            {product.product_description || "No description"}
                                        </p>
                                    </CardHeader>
                                    <CardFooter className="flex justify-between items-center pt-2 pb-3">
                                        <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                                            {product.product_category.category_name}
                                        </span>
                                        <div className="flex gap-1">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 w-8 p-0"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleProductClick(product);
                                                }}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 w-8 p-0"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedProduct(product);
                                                    setIsEditMode(true);
                                                }}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        className="h-8 w-8 p-0"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>
                                                            Are you absolutely sure?
                                                        </AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will
                                                            permanently delete the product.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            Cancel
                                                        </AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteProduct(product.id);
                                                            }}
                                                        >
                                                            Continue
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    )}
                    {totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-between border-t py-4">
                            <div className="text-sm text-muted-foreground">
                                Showing{" "}
                                <strong>
                                    {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                                    {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                                </strong>{" "}
                                of <strong>{totalCount}</strong> products
                            </div>
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage > 1) setCurrentPage(currentPage - 1);
                                            }}
                                            aria-disabled={currentPage === 1}
                                            className={
                                                currentPage === 1
                                                    ? "pointer-events-none opacity-50"
                                                    : ""
                                            }
                                        />
                                    </PaginationItem>
                                    {getPageNumbers().map((page, index) => (
                                        <PaginationItem key={index}>
                                            {page === "..." ? (
                                                <span className="px-2 text-muted-foreground">...</span>
                                            ) : (
                                                <PaginationLink
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        setCurrentPage(page as number);
                                                    }}
                                                    isActive={currentPage === page}
                                                    className={
                                                        currentPage === page
                                                            ? "bg-primary text-primary-foreground"
                                                            : ""
                                                    }
                                                >
                                                    {page}
                                                </PaginationLink>
                                            )}
                                        </PaginationItem>
                                    ))}

                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage < totalPages)
                                                    setCurrentPage(currentPage + 1);
                                            }}
                                            aria-disabled={currentPage === totalPages}
                                            className={
                                                currentPage === totalPages
                                                    ? "pointer-events-none opacity-50"
                                                    : ""
                                            }
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </div>
                {selectedProduct && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>
                                    {isEditMode ? (
                                        "Edit Product"
                                    ) : (
                                        <Link
                                            href={`/inventory/products/${selectedProduct.id}`}
                                            className="hover:underline"
                                        >
                                            {selectedProduct.product_name}
                                        </Link>
                                    )}
                                </CardTitle>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setSelectedProduct(null)}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {isEditMode ? (
                                    <ProductForm
                                        initialData={selectedProduct}
                                        brands={brands}
                                        categories={categories}
                                        isSubmitting={isSubmitting}
                                        onSubmit={handleSubmission}
                                        onCancel={() => setIsEditMode(false)}
                                    />
                                ) : (
                                    <div className="space-y-6">
                                        <ProductCarousel
                                            images={selectedProduct.images}
                                            productName={selectedProduct.product_name}
                                        />
                                        <div className="prose dark:prose-invert max-w-none">
                                            <p>
                                                {selectedProduct.product_description ||
                                                    "No description provided."}
                                            </p>
                                        </div>
                                        {selectedProduct.attributes.some(
                                            (a) => a.is_specification
                                        ) && (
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
                                        {selectedProduct.attributes.some(
                                            (a) => !a.is_specification
                                        ) && (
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
                                                <h3 className="font-medium">Buying Price</h3>
                                                <p className="text-muted-foreground">
                                                    {formatCurrency(
                                                        Number(selectedProduct.current_buying_price)
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <h3 className="font-medium">Selling Price</h3>
                                                <p className="text-muted-foreground">
                                                    {formatCurrency(
                                                        Number(selectedProduct.current_selling_price)
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <h3 className="text-xs font-bold uppercase text-muted-foreground">
                                                    Created
                                                </h3>
                                                <p className="text-sm flex items-center gap-1">
                                                    <Clock className="h-4 w-4" />{" "}
                                                    {formatDate(selectedProduct.product_created_at)}
                                                </p>
                                            </div>
                                            <div>
                                                <h3 className="text-xs font-bold uppercase text-muted-foreground">
                                                    Last Updated
                                                </h3>
                                                <p className="text-sm flex items-center gap-1">
                                                    <Clock className="h-4 w-4" />{" "}
                                                    {formatDate(selectedProduct.product_updated_at)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}
