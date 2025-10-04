// path: app/inventory/products/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Image from 'next/image';
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MoreHorizontal, Trash2, Plus, X, Search, UploadCloud, Star, CheckCircle } from "lucide-react"; // Added CheckCircle for visual feedback
import {
    getProducts, updateProduct, deleteProduct, createProduct,
    uploadProductImage, deleteProductImage, updateProductImage,
    createProductPrice, updateProductPrice, getProductPriceById
} from "../product-catalogs/actions/products";
import { getAllBrands } from '../brand/actions/Brandsactions';
import { getAllCategories } from '../category/actions/Categoryactions';
import * as T from "../product-catalogs/ProductTypes/ProductType";

const ITEMS_PER_PAGE = 10;

// Initial state for the Add Product form
const initialFormData: T.ProductCreatePayload & { attributes: T.ProductAttributePayload[] } = {
    product_sku: "",
    product_name: "",
    product_brand_id: 0,
    product_category_id: 0,
    product_description: "",
    unit_cost: "",
    product_price: "",
    effective_date: new Date().toISOString().split('T')[0],
    attributes: []
};

interface EditFormState {
    id: number;
    product_sku: string | null;
    product_name: string;
    product_brand_id: number;
    product_category_id: number;
    product_description: string | null;
    unit_cost: string;
    product_price: string;
    product_price_id: number | null;
    attributes: T.ProductAttributePayload[];
}

export default function ProductsPage() {
    // Data State
    const [products, setProducts] = useState<T.Product[]>([]);
    const [brands, setBrands] = useState<T.SimpleBrand[]>([]);
    const [categories, setCategories] = useState<T.SimpleCategory[]>([]);

    // UI State
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [showEditDialog, setShowEditDialog] = useState(false);

    // Add Form State
    const [addFormData, setAddFormData] = useState(initialFormData);
    const [addImages, setAddImages] = useState<File[]>([]);
    const [addImagePreviews, setAddImagePreviews] = useState<string[]>([]);
    const [addMainImageFileName, setAddMainImageFileName] = useState<string | null>(null); // For new product: filename of main image

    // Edit Form State
    const [editFormData, setEditFormData] = useState<EditFormState>({
        id: 0, product_sku: "", product_name: "", product_brand_id: 0, product_category_id: 0,
        product_description: "", unit_cost: "", product_price: "", product_price_id: null, attributes: []
    });
    const [editNewImages, setEditNewImages] = useState<File[]>([]);
    const [editNewImagePreviews, setEditNewImagePreviews] = useState<string[]>([]);
    const [editExistingImages, setEditExistingImages] = useState<T.ProductImage[]>([]);
    const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
    const [editMainImageIdentifier, setEditMainImageIdentifier] = useState<number | string | null>(null); // For existing product: image ID (number) or filename (string)

    // Pagination & Filtering State
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    // Calculate serial number starting point
    const startSerialNumber = (currentPage - 1) * ITEMS_PER_PAGE + 1;

    // Fetch brands and categories for dropdowns
    useEffect(() => {
        const fetchDropdownData = async () => {
            try {
                const [brandsData, categoriesData] = await Promise.all([
                    getAllBrands(),
                    getAllCategories()
                ]);
                setBrands(brandsData);
                setCategories(categoriesData);
            } catch (error) {
                toast.error("Failed to load brands and categories");
            }
        };
        fetchDropdownData();
    }, []);

    const fetchProducts = useCallback(async (page: number, order: string, search: string) => {
        setPageLoading(true);
        try {
            const params: { [key: string]: string | number } = { page, page_size: ITEMS_PER_PAGE };
            if (order) params.ordering = order;
            if (search) params.search = search;

            const { results, count } = await getProducts(params);
            setProducts(results);
            setTotalCount(count);
            setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
        } catch (error) {
            toast.error(`Failed to fetch products: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setPageLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts(currentPage, ordering, debouncedSearchTerm);
    }, [currentPage, ordering, debouncedSearchTerm, fetchProducts]);

    const refetchCurrentPage = () => fetchProducts(currentPage, ordering, debouncedSearchTerm);

    // --- ADD PRODUCT FORM HANDLERS ---
    const resetAddForm = () => {
        setAddFormData(initialFormData);
        setAddImages([]);
        addImagePreviews.forEach(URL.revokeObjectURL);
        setAddImagePreviews([]);
        setAddMainImageFileName(null); // Reset main image identifier
    };

    const handleAddInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setAddFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleAddSelectChange = (name: string, value: string) => {
        setAddFormData(prev => ({ ...prev, [name]: Number(value) }));
    };

    const handleAddAttribute = () => {
        setAddFormData(prev => ({
            ...prev,
            attributes: [...prev.attributes, { title: '', content: '', is_specification: false, display_order: prev.attributes.length }]
        }));
    };

    const handleAddAttributeChange = (index: number, field: keyof T.ProductAttributePayload, value: string | boolean) => {
        const newAttributes = [...addFormData.attributes];
        (newAttributes[index] as any)[field] = value;
        setAddFormData(prev => ({ ...prev, attributes: newAttributes }));
    };

    const handleAddRemoveAttribute = (index: number) => {
        setAddFormData(prev => ({ ...prev, attributes: prev.attributes.filter((_, i) => i !== index) }));
    };

    const handleAddImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            setAddImages(prev => [...prev, ...files]);
            setAddImagePreviews(prev => {
                const newPreviews = [...prev, ...files.map(file => URL.createObjectURL(file))];
                // If this is the very first image being added, set it as main by default
                if (addMainImageFileName === null && newPreviews.length === files.length) {
                    setAddMainImageFileName(files[0].name);
                }
                return newPreviews;
            });
        }
    };

    const handleAddRemoveImage = (index: number) => {
        const removedFileName = addImages[index].name;
        URL.revokeObjectURL(addImagePreviews[index]);

        const updatedImages = addImages.filter((_, i) => i !== index);
        const updatedPreviews = addImagePreviews.filter((_, i) => i !== index);

        setAddImages(updatedImages);
        setAddImagePreviews(updatedPreviews);

        // If the removed image was the main one, set a new main image or clear the identifier
        if (addMainImageFileName === removedFileName) {
            setAddMainImageFileName(updatedImages[0]?.name || null);
        }
    };

    // Callback for setting main image in Add Product form
    const handleSetAddMainImage = (fileName: string) => {
        setAddMainImageFileName(fileName);
    };

    useEffect(() => () => addImagePreviews.forEach(URL.revokeObjectURL), [addImagePreviews]);

    const handleAddSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const payload = T.productCreatePayloadSchema.parse(addFormData);

            toast.info("Creating product...");
            const newProduct = await createProduct(payload);

            if (addImages.length > 0) {
                toast.info(`Uploading ${addImages.length} image(s)...`);
                const uploadPromises = addImages.map((file) => {
                    const isMain = addMainImageFileName === file.name;
                    const imageData: T.ProductImagePayload = {
                        image: file,
                        is_main: isMain,
                        alt_text: newProduct.product_name,
                    };
                    return uploadProductImage(newProduct.id, imageData);
                });
                await Promise.all(uploadPromises);
            }

            toast.success("Product created successfully!");
            setShowAddDialog(false);
            resetAddForm();
            refetchCurrentPage();

        } catch (error) {
            if (error instanceof z.ZodError) {
                const formattedErrors = error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join('; ');
                toast.error(`Validation failed: ${formattedErrors}`);
            } else {
                toast.error(`Creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- EDIT PRODUCT FORM HANDLERS ---
    const resetEditForm = () => {
        setEditFormData({
            id: 0, product_sku: "", product_name: "", product_brand_id: 0, product_category_id: 0,
            product_description: "", unit_cost: "", product_price: "", product_price_id: null, attributes: []
        });
        setEditNewImages([]);
        editNewImagePreviews.forEach(URL.revokeObjectURL);
        setEditNewImagePreviews([]);
        setEditExistingImages([]);
        setDeletedImageIds([]);
        setEditMainImageIdentifier(null); // Reset main image identifier
    };

    const startEditing = (product: T.Product) => {
        setEditFormData({
            id: product.id,
            product_sku: product.product_sku || "",
            product_name: product.product_name,
            product_brand_id: product.product_brand.id,
            product_category_id: product.product_category.id,
            product_description: product.product_description || "",
            unit_cost: product.current_buying_price || "0.00",
            product_price: product.current_selling_price || "0.00",
            product_price_id: product.product_price_id || null,
            attributes: product.attributes.map(attr => ({ ...attr, id: attr.id }))
        });
        setEditExistingImages(product.images);
        setDeletedImageIds([]);
        setEditNewImages([]);
        editNewImagePreviews.forEach(URL.revokeObjectURL);
        setEditNewImagePreviews([]);

        const currentMain = product.images.find(img => img.is_main);
        setEditMainImageIdentifier(currentMain?.id || null); // Initialize with current main image ID
        setShowEditDialog(true);
    };

    const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setEditFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleEditSelectChange = (name: string, value: string) => {
        setEditFormData(prev => ({ ...prev, [name]: Number(value) }));
    };

    const handleEditAddAttribute = () => {
        setEditFormData(prev => ({
            ...prev,
            attributes: [...prev.attributes, { title: '', content: '', is_specification: false, display_order: prev.attributes.length }]
        }));
    };

    const handleEditAttributeChange = (index: number, field: keyof T.ProductAttributePayload, value: string | boolean) => {
        const newAttributes = [...editFormData.attributes];
        (newAttributes[index] as any)[field] = value;
        setEditFormData(prev => ({ ...prev, attributes: newAttributes }));
    };

    const handleEditRemoveAttribute = (index: number) => {
        setEditFormData(prev => ({ ...prev, attributes: prev.attributes.filter((_, i) => i !== index) }));
    };

    const handleEditNewImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            setEditNewImages(prev => [...prev, ...files]);
            setEditNewImagePreviews(prev => [...prev, ...files.map(file => URL.createObjectURL(file))]);
        }
    };

    const handleEditRemoveNewImage = (index: number) => {
        const removedFileName = editNewImages[index].name;
        URL.revokeObjectURL(editNewImagePreviews[index]);

        const updatedNewImages = editNewImages.filter((_, i) => i !== index);
        const updatedNewImagePreviews = editNewImagePreviews.filter((_, i) => i !== index);

        setEditNewImages(updatedNewImages);
        setEditNewImagePreviews(updatedNewImagePreviews);

        if (editMainImageIdentifier === removedFileName) {
            // If the removed new image was the main one, try to set another as main
            const remainingImages = [...editExistingImages, ...updatedNewImages];
            setEditMainImageIdentifier(remainingImages[0]?.id || remainingImages[0]?.name || null);
        }
    };

    const handleEditRemoveExistingImage = (imageId: number) => {
        setDeletedImageIds(prev => [...prev, imageId]);
        const updatedExistingImages = editExistingImages.filter(img => img.id !== imageId);
        setEditExistingImages(updatedExistingImages);

        if (editMainImageIdentifier === imageId) {
            // If the removed existing image was the main one, try to set another as main
            const remainingImages = [...updatedExistingImages, ...editNewImages];
            setEditMainImageIdentifier(remainingImages[0]?.id || remainingImages[0]?.name || null);
        }
    };

    // Callback for setting main image in Edit Product form
    const handleSetEditMainImage = (identifier: number | string) => {
        setEditMainImageIdentifier(identifier);
    };

    useEffect(() => () => editNewImagePreviews.forEach(URL.revokeObjectURL), [editNewImagePreviews]);

    const handleUpdateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const productId = editFormData.id;
            const originalProduct = products.find(p => p.id === productId);

            // 1. Validate and prepare product update payload
            const productUpdatePayload: T.ProductUpdatePayload = T.productUpdatePayloadSchema.parse({
                product_sku: editFormData.product_sku,
                product_name: editFormData.product_name,
                product_brand_id: editFormData.product_brand_id,
                product_category_id: editFormData.product_category_id,
                product_description: editFormData.product_description,
                attributes: editFormData.attributes,
            });

            toast.info("Updating product details...");
            await updateProduct(productId, productUpdatePayload);

            // 2. Handle Price Update
            const currentBuyingPrice = parseFloat(originalProduct?.current_buying_price || "0.00").toFixed(2);
            const currentSellingPrice = parseFloat(originalProduct?.current_selling_price || "0.00").toFixed(2);

            const newBuyingPrice = parseFloat(editFormData.unit_cost).toFixed(2);
            const newSellingPrice = parseFloat(editFormData.product_price).toFixed(2);

            const buyingPriceChanged = currentBuyingPrice !== newBuyingPrice;
            const sellingPriceChanged = currentSellingPrice !== newSellingPrice;

            if (buyingPriceChanged || sellingPriceChanged) {
                toast.info("Updating product prices...");
                const pricePayload: T.ProductPricePayload = {
                    product: productId,
                    unit_cost: editFormData.unit_cost,
                    product_price: editFormData.product_price,
                    effective_date: new Date().toISOString().split('T')[0], // Always for today
                };

                try {
                    // Check if an existing price record for today needs updating, otherwise create new
                    if (editFormData.product_price_id) {
                        const latestPriceRecord = await getProductPriceById(editFormData.product_price_id);
                        if (latestPriceRecord && latestPriceRecord.effective_date === pricePayload.effective_date) {
                            toast.info("Updating today's price record...");
                            await updateProductPrice(editFormData.product_price_id, pricePayload);
                        } else {
                            toast.info("Creating new price record effective today...");
                            await createProductPrice(pricePayload);
                        }
                    } else {
                        toast.info("No existing price record, creating a new one...");
                        await createProductPrice(pricePayload);
                    }
                } catch (priceError) {
                    console.error("Failed to update/create ProductPrice:", priceError);
                    toast.error(`Failed to update product price: ${priceError instanceof Error ? priceError.message : 'Unknown price error'}`);
                }
            }


            // 3. Handle image operations (deletions, main image updates, new uploads)
            const imagePromises: Promise<any>[] = [];
            const allImagesBeforeDeletion = [...originalProduct?.images || []];
            const originalMainImageId = allImagesBeforeDeletion.find(img => img.is_main)?.id || null;

            // Delete existing images
            if (deletedImageIds.length > 0) {
                toast.info(`Deleting ${deletedImageIds.length} image(s)...`);
                imagePromises.push(...deletedImageIds.map(imgId => deleteProductImage(productId, imgId)));
            }

            // Handle main image changes for existing images
            if (editMainImageIdentifier !== originalMainImageId) {
                // If the original main image is not among deleted, and it's different from the new main, demote it.
                if (originalMainImageId && typeof originalMainImageId === 'number' && !deletedImageIds.includes(originalMainImageId) && originalMainImageId !== editMainImageIdentifier) {
                    toast.info(`Demoting old main image (ID: ${originalMainImageId})...`);
                    imagePromises.push(updateProductImage(productId, originalMainImageId, { is_main: false }));
                }

                // If the new main is an existing image (by ID) and it's not deleted, promote it.
                if (typeof editMainImageIdentifier === 'number' && !deletedImageIds.includes(editMainImageIdentifier)) {
                    toast.info(`Promoting existing image (ID: ${editMainImageIdentifier}) as main...`);
                    imagePromises.push(updateProductImage(productId, editMainImageIdentifier, { is_main: true }));
                }
                // If editMainImageIdentifier is a string (new file name), it will be handled in the new image upload loop below
            }


            // Upload new images
            if (editNewImages.length > 0) {
                toast.info(`Uploading ${editNewImages.length} new image(s)...`);
                imagePromises.push(...editNewImages.map((file) => {
                    const isMain = typeof editMainImageIdentifier === 'string' && editMainImageIdentifier === file.name;
                    const imageData: T.ProductImagePayload = {
                        image: file,
                        is_main: isMain,
                        alt_text: editFormData.product_name,
                    };
                    return uploadProductImage(productId, imageData);
                }));
            }

            await Promise.all(imagePromises); // Execute all image-related promises

            toast.success("Product updated successfully!");
            setShowEditDialog(false);
            resetEditForm();
            refetchCurrentPage();

        } catch (error) {
            if (error instanceof z.ZodError) {
                const formattedErrors = error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join('; ');
                toast.error(`Validation failed: ${formattedErrors}`);
            } else {
                toast.error(`Update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };


    // --- DELETE HANDLER ---
    const handleDelete = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deleteProduct(id);
            toast.success("Product deleted!");
            if (products.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error) {
            toast.error("Failed to delete product");
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- PAGINATION HANDLERS ---
    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const handlePageClick = (page: number) => {
        setCurrentPage(page);
    };

    // Generate page numbers for pagination with ellipsis
    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);

            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);

            if (currentPage <= 2) {
                end = 4;
            }

            if (currentPage >= totalPages - 1) {
                start = totalPages - 3;
            }

            if (start > 2) {
                pages.push('...');
            }

            for (let i = start; i <= end; i++) {
                pages.push(i);
            }

            if (end < totalPages - 1) {
                pages.push('...');
            }

            if (totalPages > 1) {
                pages.push(totalPages);
            }
        }

        return pages;
    };

    // --- RENDER ---

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Product Management</h1>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Products ({totalCount})</CardTitle>

                        {/* --- ADD PRODUCT DIALOG --- */}
                        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                            <DialogTrigger asChild>
                                <Button size="sm" onClick={() => resetAddForm()}>
                                    <Plus className="mr-2 h-4 w-4" /> Add New Product
                                </Button>
                            </DialogTrigger>

                            <DialogContent className="sm:max-w-full md:max-w-full lg:max-w-5xl xl:max-w-7xl w-[95vw] h-[95vh] flex flex-col">
                                <DialogHeader>
                                    <DialogTitle>Add a New Product</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleAddSubmit} className="flex-1 flex flex-col min-h-0">
                                    <div className="flex-1 overflow-y-auto p-1 grid grid-cols-1 lg:grid-cols-2 gap-8">
                                        {/* Left Column */}
                                        <div className="space-y-6">
                                            <div>
                                                <Label htmlFor="product_name">Product Name *</Label>
                                                <Input id="product_name" name="product_name" value={addFormData.product_name} onChange={handleAddInputChange} className="mt-1" required />
                                            </div>
                                            <div>
                                                <Label htmlFor="product_sku">Product SKU</Label>
                                                <Input id="product_sku" name="product_sku" value={addFormData.product_sku || ''} onChange={handleAddInputChange} className="mt-1" />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <Label>Brand *</Label>
                                                    <Select name="product_brand_id" onValueChange={(v) => handleAddSelectChange("product_brand_id", v)} value={String(addFormData.product_brand_id)} required>
                                                        <SelectTrigger className="mt-1"><SelectValue placeholder="Select brand" /></SelectTrigger>
                                                        <SelectContent>{brands.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.brand_name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>
                                                <div>
                                                    <Label>Category *</Label>
                                                    <Select name="product_category_id" onValueChange={(v) => handleAddSelectChange("product_category_id", v)} value={String(addFormData.product_category_id)} required>
                                                        <SelectTrigger className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                                                        <SelectContent>{categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.category_name}</SelectItem>)}</SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <Label htmlFor="unit_cost">Buying Price (TK) *</Label>
                                                    <Input id="unit_cost" name="unit_cost" type="number" step="0.01" value={addFormData.unit_cost} onChange={handleAddInputChange} className="mt-1" required />
                                                </div>
                                                <div>
                                                    <Label htmlFor="product_price">Selling Price (TK) *</Label>
                                                    <Input id="product_price" name="product_price" type="number" step="0.01" value={addFormData.product_price} onChange={handleAddInputChange} className="mt-1" required />
                                                </div>
                                            </div>
                                            <div>
                                                <Label htmlFor="product_description">Description</Label>
                                                <Textarea id="product_description" name="product_description" value={addFormData.product_description || ''} onChange={handleAddInputChange} className="mt-1 h-32" />
                                            </div>
                                        </div>

                                        {/* Right Column */}
                                        <div className="space-y-6">
                                            <div>
                                                <Label>Images</Label>
                                                <Label htmlFor="file-upload" className="mt-1 flex justify-center px-6 pt-8 pb-8 border-2 border-dashed rounded-md cursor-pointer hover:bg-gray-50 transition-colors">
                                                    <div className="space-y-2 text-center">
                                                        <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                                                        <p className="text-sm font-medium">Click to upload or drag and drop</p>
                                                        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                                                    </div>
                                                </Label>
                                                <Input id="file-upload" name="file-upload" type="file" className="sr-only" multiple onChange={handleAddImageChange} accept="image/*" />
                                                <div className="mt-4 grid grid-cols-4 gap-4">
                                                    {addImagePreviews.map((preview, index) => (
                                                        <div key={addImages[index].name} className="relative group w-24 h-24">
                                                            <Image src={preview} alt="" width={100} height={100} className="w-full h-full object-cover rounded-md border" unoptimized />
                                                            <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity z-10" onClick={() => handleAddRemoveImage(index)}><X className="h-3 w-3" /></Button>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                className={`absolute bottom-1 left-1 h-6 w-6 rounded-full ${addMainImageFileName === addImages[index].name ? 'bg-blue-500 text-white' : 'bg-gray-700 text-gray-300 opacity-0 group-hover:opacity-100'} transition-opacity flex items-center justify-center`}
                                                                onClick={() => handleSetAddMainImage(addImages[index].name)}
                                                                title={addMainImageFileName === addImages[index].name ? "Main Image" : "Set as Main"}
                                                            >
                                                                {addMainImageFileName === addImages[index].name ? <Star size={14} fill="currentColor" /> : <Star size={14} />}
                                                            </Button>
                                                            {addMainImageFileName === addImages[index].name && (
                                                                <div className="absolute top-1 left-1 bg-blue-500 text-white rounded-full p-0.5 flex items-center justify-center">
                                                                    <CheckCircle size={14} />
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                                {addImages.length === 0 && (
                                                    <p className="mt-2 text-sm text-gray-500 text-center">No images selected</p>
                                                )}
                                            </div>

                                            <div>
                                                <div className="flex justify-between items-center mb-2">
                                                    <Label>Attributes</Label>
                                                    <Button type="button" variant="outline" size="sm" onClick={handleAddAttribute}><Plus className="mr-1 h-4 w-4" /> Add Attribute</Button>
                                                </div>
                                                <div className="space-y-3 max-h-60 overflow-y-auto p-3 border rounded-md">
                                                    {addFormData.attributes.map((attr, index) => (
                                                        <div key={index} className="p-3 border rounded-md space-y-3">
                                                            <div className="flex gap-2 items-start">
                                                                <Input placeholder="Title (e.g., Color)" value={attr.title} onChange={(e) => handleAddAttributeChange(index, 'title', e.target.value)} className="flex-1" />
                                                                <Button type="button" variant="ghost" size="icon" onClick={() => handleAddRemoveAttribute(index)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                                                            </div>
                                                            <Textarea placeholder="Content (e.g., Red)" value={attr.content} onChange={(e) => handleAddAttributeChange(index, 'content', e.target.value)} className="resize-none" />
                                                        </div>
                                                    ))}
                                                    {addFormData.attributes.length === 0 && (
                                                        <div className="text-center py-4 text-gray-500">No attributes added yet</div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <DialogFooter className="pt-6 border-t mt-6 flex-shrink-0">
                                        <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)} disabled={isSubmitting}>Cancel</Button>
                                        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create Product"}</Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardHeader>

                {/* --- SEARCH BAR --- */}
                <div className="px-6 pb-4 border-t">
                    <div className="relative mt-4">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-gray-400" />
                        </div>
                        <Input type="text" placeholder="Search products by name, SKU, brand..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                {/* --- PRODUCTS TABLE --- */}
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-16">SL#</TableHead>
                                <TableHead>Product</TableHead>
                                <TableHead>Brand</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Selling Price</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageLoading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8">
                                        Loading...
                                    </TableCell>
                                </TableRow>
                            ) : products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8">
                                        No products found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product, index) => (
                                    <TableRow key={product.id}>
                                        <TableCell className="font-medium">{startSerialNumber + index}</TableCell>
                                        <TableCell>
                                            <div className="font-medium">{product.product_name}</div>
                                            <div className="text-sm text-muted-foreground">{product.product_sku || "N/A"}</div>
                                        </TableCell>
                                        <TableCell>{product.product_brand.brand_name}</TableCell>
                                        <TableCell>{product.product_category.category_name}</TableCell>
                                        <TableCell>TK {product.current_selling_price || "0.00"}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}><MoreHorizontal className="h-4 w-4" /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => startEditing(product)}>Edit</DropdownMenuItem>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}>Delete</DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Delete {product.product_name}?</AlertDialogTitle>
                                                                <AlertDialogDescription>This action cannot be undone and will permanently delete the product.</AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDelete(product.id)}>Delete</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>

                {/* --- PAGINATION --- */}
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                            Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> products
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? (
                                            <span className="px-4 py-2">...</span>
                                        ) : (
                                            <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>
                                        )}
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>

            {/* --- EDIT PRODUCT DIALOG --- */}
            <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
                <DialogTrigger asChild>
                    {/* This trigger is hidden, as the dialog is opened programmatically */}
                    <Button className="hidden"></Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-full md:max-w-full lg:max-w-5xl xl:max-w-7xl w-[95vw] h-[95vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Edit Product: {editFormData.product_name}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUpdateSubmit} className="flex-1 flex flex-col min-h-0">
                        <div className="flex-1 overflow-y-auto p-1 grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Left Column (Product Details) */}
                            <div className="space-y-6">
                                <div>
                                    <Label htmlFor="edit_product_name">Product Name *</Label>
                                    <Input id="edit_product_name" name="product_name" value={editFormData.product_name} onChange={handleEditInputChange} className="mt-1" required />
                                </div>
                                <div>
                                    <Label htmlFor="edit_product_sku">Product SKU</Label>
                                    <Input id="edit_product_sku" name="product_sku" value={editFormData.product_sku || ''} onChange={handleEditInputChange} className="mt-1" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label>Brand *</Label>
                                        <Select name="product_brand_id" onValueChange={(v) => handleEditSelectChange("product_brand_id", v)} value={String(editFormData.product_brand_id)} required>
                                            <SelectTrigger className="mt-1"><SelectValue placeholder="Select brand" /></SelectTrigger>
                                            <SelectContent>{brands.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.brand_name}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Category *</Label>
                                        <Select name="product_category_id" onValueChange={(v) => handleEditSelectChange("product_category_id", v)} value={String(editFormData.product_category_id)} required>
                                            <SelectTrigger className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                                            <SelectContent>{categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.category_name}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="edit_unit_cost">Buying Price (TK) *</Label>
                                        <Input id="edit_unit_cost" name="unit_cost" type="number" step="0.01" value={editFormData.unit_cost} onChange={handleEditInputChange} className="mt-1" required />
                                    </div>
                                    <div>
                                        <Label htmlFor="edit_product_price">Selling Price (TK) *</Label>
                                        <Input id="edit_product_price" name="product_price" type="number" step="0.01" value={editFormData.product_price} onChange={handleEditInputChange} className="mt-1" required />
                                    </div>
                                </div>
                                <div>
                                    <Label htmlFor="edit_product_description">Description</Label>
                                    <Textarea id="edit_product_description" name="product_description" value={editFormData.product_description || ''} onChange={handleEditInputChange} className="mt-1 h-32" />
                                </div>
                            </div>

                            {/* Right Column (Images & Attributes) */}
                            <div className="space-y-6">
                                <div>
                                    <Label>Images</Label>
                                    <div className="mt-1 flex flex-wrap gap-2">
                                        {/* Existing Images */}
                                        {editExistingImages.map((img) => (
                                            <div key={img.id} className="relative group w-24 h-24">
                                                <Image src={img.image} alt={img.alt_text || 'Product image'} width={96} height={96} className="w-full h-full object-cover rounded-md border" />
                                                <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity z-10" onClick={() => handleEditRemoveExistingImage(img.id)}><X className="h-3 w-3" /></Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className={`absolute bottom-1 left-1 h-6 w-6 rounded-full ${editMainImageIdentifier === img.id ? 'bg-blue-500 text-white' : 'bg-gray-700 text-gray-300 opacity-0 group-hover:opacity-100'} transition-opacity flex items-center justify-center`}
                                                    onClick={() => handleSetEditMainImage(img.id)}
                                                    title={editMainImageIdentifier === img.id ? "Main Image" : "Set as Main"}
                                                >
                                                    {editMainImageIdentifier === img.id ? <Star size={14} fill="currentColor" /> : <Star size={14} />}
                                                </Button>
                                                {editMainImageIdentifier === img.id && (
                                                    <div className="absolute top-1 left-1 bg-blue-500 text-white rounded-full p-0.5 flex items-center justify-center">
                                                        <CheckCircle size={14} />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {/* New Images for Edit */}
                                        {editNewImagePreviews.map((preview, index) => (
                                            <div key={`new-${editNewImages[index].name}`} className="relative group w-24 h-24">
                                                <Image src={preview} alt="" width={96} height={96} className="w-full h-full object-cover rounded-md border" unoptimized />
                                                <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity z-10" onClick={() => handleEditRemoveNewImage(index)}><X className="h-3 w-3" /></Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className={`absolute bottom-1 left-1 h-6 w-6 rounded-full ${editMainImageIdentifier === editNewImages[index].name ? 'bg-blue-500 text-white' : 'bg-gray-700 text-gray-300 opacity-0 group-hover:opacity-100'} transition-opacity flex items-center justify-center`}
                                                    onClick={() => handleSetEditMainImage(editNewImages[index].name)}
                                                    title={editMainImageIdentifier === editNewImages[index].name ? "Main Image" : "Set as Main"}
                                                >
                                                    {editMainImageIdentifier === editNewImages[index].name ? <Star size={14} fill="currentColor" /> : <Star size={14} />}
                                                </Button>
                                                {editMainImageIdentifier === editNewImages[index].name && (
                                                    <div className="absolute top-1 left-1 bg-blue-500 text-white rounded-full p-0.5 flex items-center justify-center">
                                                        <CheckCircle size={14} />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {/* Add New Image Button */}
                                        <Label htmlFor="edit-file-upload" className="w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed rounded-md cursor-pointer hover:bg-gray-50 transition-colors text-gray-400">
                                            <Plus className="h-6 w-6" />
                                            <span className="text-xs">Add Image</span>
                                            <Input id="edit-file-upload" name="edit-file-upload" type="file" className="sr-only" multiple onChange={handleEditNewImageChange} accept="image/*" />
                                        </Label>
                                    </div>
                                    {(editExistingImages.length + editNewImages.length) === 0 && (
                                        <p className="mt-2 text-sm text-gray-500 text-center">No images currently uploaded.</p>
                                    )}
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <Label>Attributes</Label>
                                        <Button type="button" variant="outline" size="sm" onClick={handleEditAddAttribute}><Plus className="mr-1 h-4 w-4" /> Add Attribute</Button>
                                    </div>
                                    <div className="space-y-3 max-h-60 overflow-y-auto p-3 border rounded-md">
                                        {editFormData.attributes.map((attr, index) => (
                                            <div key={attr.id || `new-${index}`} className="p-3 border rounded-md space-y-3">
                                                <div className="flex gap-2 items-start">
                                                    <Input placeholder="Title (e.g., Color)" value={attr.title} onChange={(e) => handleEditAttributeChange(index, 'title', e.target.value)} className="flex-1" />
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => handleEditRemoveAttribute(index)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                                                </div>
                                                <Textarea placeholder="Content (e.g., Red)" value={attr.content} onChange={(e) => handleEditAttributeChange(index, 'content', e.target.value)} className="resize-none" />
                                            </div>
                                        ))}
                                        {editFormData.attributes.length === 0 && (
                                            <div className="text-center py-4 text-gray-500">No attributes added yet</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <DialogFooter className="pt-6 border-t mt-6 flex-shrink-0">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={isSubmitting} onClick={resetEditForm}>Cancel</Button>
                            </DialogClose>
                            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Changes"}</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}