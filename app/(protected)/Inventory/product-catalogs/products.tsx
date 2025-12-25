"use client";

import Image from "next/image";
import { getAllCategories } from "../category/actions/Categoryactions";
import { useState, useEffect, useCallback, useRef } from "react";
import { Card,CardHeader,CardTitle,CardContent,CardFooter,} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Accordion,AccordionContent,AccordionItem,AccordionTrigger,} from "@/components/ui/accordion";
import { Package2, Clock, X } from "lucide-react";
import { Product,ProductImage as ProductImageType,} from "./ProductTypes/ProductType";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Carousel,CarouselContent,CarouselItem,CarouselNext,CarouselPrevious,} from "@/components/ui/carousel";
import { getProducts } from "./actions/products";
import { getBrands } from "../brand/actions/Brandsactions";
import { formatCurrency } from "@/lib/utils/utils";
import { API_MEDIA_URL } from "@/config/defaults"; // Import the URL

const ITEMS_PER_PAGE = 10;

// Add this helper function
function getAbsoluteImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl) {
    return '';
  }
  
  // If already absolute
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  
  // If starts with /media/
  if (imageUrl.startsWith('/media/')) {
    return `${API_MEDIA_URL}${imageUrl}`;
  }
  
  // Default case
  return `${API_MEDIA_URL}${imageUrl}`;
}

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
    const [products, setProducts] = useState<Product[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [brands, setBrands] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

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

    const fetchData = useCallback(async (page: number) => {
        setLoading(true);
        try {
            const queryParams = { page: page, page_size: ITEMS_PER_PAGE };
            const data = await getProducts(queryParams);
            setProducts((prevProducts) => [...prevProducts, ...data.results]);

            if (data.results.length === 0 || (page * ITEMS_PER_PAGE) >= data.count) {
                setHasMore(false);
            }
        } catch (error: any) {
            toast.error("Error fetching products", { description: error.message });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData(currentPage);
    }, [currentPage, fetchData]);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastProductElementRef = useCallback(
        (node: HTMLDivElement) => {
            if (loading) return;
            if (observer.current) observer.current.disconnect();

            observer.current = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && hasMore) {
                    setCurrentPage((prevPage) => prevPage + 1);
                }
            });

            if (node) observer.current.observe(node);
        },
        [loading, hasMore]
    );

    const handleProductClick = (product: Product) => {
        setSelectedProduct(product);
    };

    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8 text-foreground">
                    Product Catalogue
                </h1>
                <div className="lg:col-span-2">
                    {loading && products.length === 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <SkeletonCard key={i} className="h-64" />
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {products.map((product, index) => {
                                if (products.length === index + 1) {
                                    return (
                                        <div ref={lastProductElementRef} key={`${product.id}-${index}`}>
                                            <Card className="flex flex-col h-full">
                                                <div className="relative">
                                                    {product.main_image_url ? (
                                                        <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center overflow-hidden cursor-pointer" onClick={() => handleProductClick(product)}>
                                                            <Image 
                                                                src={getAbsoluteImageUrl(product.main_image_url)}
                                                                alt={product.product_name} 
                                                                fill 
                                                                style={{ objectFit: "cover" }} 
                                                                className="rounded-t-lg hover:opacity-90 transition-opacity" 
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center cursor-pointer" onClick={() => handleProductClick(product)}>
                                                            <Package2 className="h-8 w-8 text-gray-500" />
                                                        </div>
                                                    )}
                                                </div>
                                                <CardHeader className="flex-1 pb-3 pt-3">
                                                    <CardTitle className="text-base line-clamp-1 cursor-pointer hover:underline" onClick={() => handleProductClick(product)}>{product.product_name}</CardTitle>
                                                    <p className="text-xs text-gray-500">SKU: {product.product_sku}</p>
                                                    <p className="mt-1 font-semibold">{formatCurrency(Number(product.current_selling_price))}</p>
                                                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">{product.product_description || "No description"}</p>
                                                </CardHeader>
                                                <CardFooter className="flex justify-start items-center pt-2 pb-3">
                                                    <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">{product.product_category.category_name}</span>
                                                </CardFooter>
                                            </Card>
                                        </div>
                                    );
                                } else {
                                    return (
                                        <Card key={`${product.id}-${index}`} className="flex flex-col h-full">
                                            <div className="relative">
                                                {product.main_image_url ? (
                                                    <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center overflow-hidden cursor-pointer" onClick={() => handleProductClick(product)}>
                                                        <Image 
                                                            src={getAbsoluteImageUrl(product.main_image_url)} 
                                                            alt={product.product_name} 
                                                            fill 
                                                            style={{ objectFit: "cover" }} 
                                                            className="rounded-t-lg hover:opacity-90 transition-opacity" 
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="bg-gray-200 border-2 border-dashed rounded-t-lg w-full h-40 flex items-center justify-center cursor-pointer" onClick={() => handleProductClick(product)}>
                                                        <Package2 className="h-8 w-8 text-gray-500" />
                                                    </div>
                                                )}
                                            </div>
                                            <CardHeader className="flex-1 pb-3 pt-3">
                                                <CardTitle className="text-base line-clamp-1 cursor-pointer hover:underline" onClick={() => handleProductClick(product)}>{product.product_name}</CardTitle>
                                                <p className="text-xs text-gray-500">SKU: {product.product_sku}</p>
                                                <p className="mt-1 font-semibold">{formatCurrency(Number(product.current_selling_price))}</p>
                                                <p className="mt-1 text-sm text-gray-600 line-clamp-2">{product.product_description || "No description"}</p>
                                            </CardHeader>
                                            <CardFooter className="flex justify-start items-center pt-2 pb-3">
                                                <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">{product.product_category.category_name}</span>
                                            </CardFooter>
                                        </Card>
                                    );
                                }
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
                            You've reached the end!
                        </p>
                    )}

                </div>

                {selectedProduct && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>{selectedProduct.product_name}</CardTitle>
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
                                            <h3 className="font-medium">Price</h3>
                                            <p className="text-muted-foreground">
                                                {formatCurrency(
                                                    Number(selectedProduct.current_selling_price)
                                                )}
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
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}