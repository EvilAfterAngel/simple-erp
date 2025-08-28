import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProduct } from '../actions/products';
import { Product, ProductImage as ProductImageType } from '../ProductTypes/ProductType';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { Separator } from "@/components/ui/separator";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from '@/components/ui/button';
import { Package as PackageIcon,Clock,Star,ArrowLeft,Warehouse,PackageX,Truck,Tag,Layers,User,Building,Info} from "lucide-react";
import type { Metadata } from 'next';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/utils';


export const metadata: Metadata = {
  title: 'Product Detail',
  description: 'Product In Details',
};


function ProductCarousel({ images, productName }: { images: ProductImageType[], productName: string }) {
    if (!images || images.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 md:h-96 rounded-lg bg-secondary">
                <PackageIcon className="h-24 w-24 text-muted-foreground" />
            </div>
        );
    }
    return (
        <Carousel className="w-full max-w-xl mx-auto">
            <CarouselContent>
                {images.map((img) => (
                    <CarouselItem key={img.id}>
                        <div className="p-1">
                            <Card>
                                <CardContent className="flex aspect-square items-center justify-center p-0 relative bg-secondary">
                                    <Image src={img.image} alt={img.alt_text || productName} fill style={{ objectFit: 'contain' }} className="rounded-md p-4" />
                                    {img.is_main && (
                                        <div className="absolute top-3 right-3 bg-blue-500 text-white p-2 rounded-full shadow-lg"><Star size={16} fill="white" /></div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious className="ml-12" />
            <CarouselNext className="mr-12" />
        </Carousel>
    );
}

export default async function ProductDetailsPage({ params }: { params: { id: string } }) {
    let product: Product;

    try {
        product = await getProduct(Number(params.id));
    } catch (error) {
        console.error("Failed to fetch product:", error);
        notFound();
    }

    const specifications = product.attributes.filter(a => a.is_specification);
    const accordionItems = product.attributes.filter(a => !a.is_specification);

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto bg-background text-foreground">
            <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                 <div>
                     <Button asChild variant="outline" size="sm" className="mb-4">
                        <Link href="/inventory/products">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to All Products
                        </Link>
                    </Button>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <PackageIcon className="h-8 w-8 text-muted-foreground" />
                        {product.product_name}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Details for product SKU: <span className="font-semibold text-primary">{product.product_sku}</span>
                    </p>
                </div>
                {/* REMOVED Print Label BUTTON */}
            </header>

            <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left/Main Column: Images and Product Info */}
                <div className="lg:col-span-2 space-y-8">
                    <ProductCarousel images={product.images} productName={product.product_name} />

                    <Card className="bg-card text-card-foreground">
                        <CardHeader><CardTitle>Product Information</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                            <div className="prose dark:prose-invert max-w-none"><p>{product.product_description || "No description provided."}</p></div>
                            {specifications.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-lg mb-2">Specifications</h3>
                                    <ul className="list-disc list-inside space-y-1 pl-2 text-muted-foreground">{specifications.map(attr => (<li key={attr.id}><strong>{attr.title}:</strong> {attr.content}</li>))}</ul>
                                </div>
                            )}
                            {accordionItems.length > 0 && (
                                <Accordion type="single" collapsible className="w-full">{accordionItems.map(attr => (<AccordionItem value={`item-${attr.id}`} key={attr.id}><AccordionTrigger>{attr.title}</AccordionTrigger><AccordionContent>{attr.content}</AccordionContent></AccordionItem>))}</Accordion>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Inventory, Pricing, and Metadata */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="bg-card text-card-foreground">
                        <CardHeader><CardTitle>Inventory Status</CardTitle></CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Warehouse className="h-4 w-4" />In Stock</div><span className="-semibold">{product.total_stock_quantity}</span></div>
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><PackageIcon className="h-4 w-4" />Incoming</div><span className="-semibold">{product.total_incoming_quantity}</span></div>
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><PackageX className="h-4 w-4" />Damaged</div><span className="-semibold">{product.total_damaged_quantity}</span></div>
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Truck className="h-4 w-4" />Next Delivery</div><span className="font-semibold">{formatDate(product.earliest_delivery_date)}</span></div>
                        </CardContent>
                    </Card>

                    <Card className="bg-card text-card-foreground">
                        <CardHeader><CardTitle>Pricing</CardTitle></CardHeader>
                        <CardContent className="space-y-3">
                            {/* --- MODIFICATION 1: Price styling changed --- */}
                             <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-2 text-muted-foreground"><Tag className="h-4 w-4" />Buying Price</div>
                                 <span className="semibold">{formatCurrency(product.current_buying_price)}</span>
                             </div>
                             <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-2 text-muted-foreground"><Tag className="h-4 w-4" />Selling Price</div>
                                 <span className="semibold">{formatCurrency(product.current_selling_price)}</span>
                             </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-card text-card-foreground">
                        <CardHeader><CardTitle>Classification & History</CardTitle></CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Layers className="h-4 w-4" />Category</div><Badge variant="outline">{product.product_category.category_name}</Badge></div>
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Info className="h-4 w-4" />Brand</div><span>{product.product_brand.brand_name}</span></div>

                            {/* --- MODIFICATION 2: Supplier name is now a link --- */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-muted-foreground"><Building className="h-4 w-4" />Supplier</div>
                                <Link href={`/inventory/supplier/${product.product_brand.supplier}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                                    {product.product_brand.supplier_name}
                                </Link>
                            </div>

                            <Separator className="my-3"/>

                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-4 w-4" />Created On</div><span>{formatDateTime(product.product_created_at)}</span></div>
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-4 w-4" />Last Updated</div><span>{formatDateTime(product.product_updated_at)}</span></div>

                            {/* --- MODIFICATION 3: Creator's email is now a link --- */}
                            {product.created_by && product.created_by_email && (
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-muted-foreground"><User className="h-4 w-4" />Created By</div>
                                    <Link href={`/users/${product.created_by}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                                        {product.created_by_email}
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}