// app\(protected)\Inventory\productlist\products.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Image from 'next/image';
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { z, ZodIssue } from 'zod';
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
import { Switch } from "@/components/ui/switch";
import { MoreHorizontal, Trash2, Plus, X, Search, UploadCloud, Star, CheckCircle, ArrowUpDown, Loader2, ShieldX, Download, Archive, ArchiveRestore } from "lucide-react";
import {
    getProducts,
    updateProduct,
    deleteProduct,
    createProduct,
    uploadProductImage,
    deleteProductImage,
    updateProductImage,
    createProductPrice,
    updateProductPrice,
    getProductPriceById,
    softDeleteProduct,
    restoreProduct
} from "../product-catalogs/actions/products";
import { getAllBrands } from '../brand/actions/Brandsactions';
import { getAllCategories } from '../category/actions/Categoryactions';
import * as T from "../product-catalogs/ProductTypes/ProductType";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Can } from "@/components/Can";

const ITEMS_PER_PAGE = 10;

const initialFormData: T.ProductCreatePayload & { attributes: T.ProductAttributePayload[] } = {
    product_sku: "",
    product_name: "",
    product_brand_id: 0,
    product_category_id: 0,
    product_description: "",
    unit_cost: "",
    product_price: "",
    effective_date: new Date().toISOString().split('T')[0],
    is_active: true,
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
    is_active: boolean;
    attributes: T.ProductAttributePayload[];
}

// Type guard to check if an item is a File
const isFile = (item: File | T.ProductImage): item is File => {
    return item instanceof File;
};

export default function ProductsPage() {
    const [products, setProducts] = useState<T.Product[]>([]);
    const [brands, setBrands] = useState<T.SimpleBrand[]>([]);
    const [categories, setCategories] = useState<T.SimpleCategory[]>([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [showEditDialog, setShowEditDialog] = useState(false);
    const [addFormData, setAddFormData] = useState(initialFormData);
    const [addImages, setAddImages] = useState<File[]>([]);
    const [addImagePreviews, setAddImagePreviews] = useState<string[]>([]);
    const [addMainImageFileName, setAddMainImageFileName] = useState<string | null>(null);
    const [editFormData, setEditFormData] = useState<EditFormState>({
        id: 0,
        product_sku: "",
        product_name: "",
        product_brand_id: 0,
        product_category_id: 0,
        product_description: "",
        unit_cost: "",
        product_price: "",
        product_price_id: null,
        is_active: true,
        attributes: []
    });
    const [editNewImages, setEditNewImages] = useState<File[]>([]);
    const [editNewImagePreviews, setEditNewImagePreviews] = useState<string[]>([]);
    const [editExistingImages, setEditExistingImages] = useState<T.ProductImage[]>([]);
    const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);
    const [editMainImageIdentifier, setEditMainImageIdentifier] = useState<number | string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
    const { can, user, loading } = useAuth();

    useEffect(() => {
        const fetchDropdownData = async () => {
            try {
                const [brandsData, categoriesData] = await Promise.all([
                    getAllBrands(),
                    getAllCategories()
                ]);
                setBrands(brandsData);
                const transformedCategories = categoriesData.map(category => ({
                    ...category,
                    created_at_local: category.created_at_local ?? undefined,
                    updated_at_local: category.updated_at_local ?? undefined,
                    deleted_at: category.deleted_at ?? undefined,
                    created_by: category.created_by ?? undefined,
                    created_by_email: category.created_by_email ?? undefined,
                    updated_by: category.updated_by ?? undefined,
                    updated_by_email: category.updated_by_email ?? undefined,
                }));

                setCategories(transformedCategories);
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

    // Reset to page 1 when search or sort changes
    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering]);

    const refetchCurrentPage = () => fetchProducts(currentPage, ordering, debouncedSearchTerm);

    // Export functionality
    const handleExport = async () => {
        if (!can('export')) {
            toast.error("You don't have permission to export products.");
            return;
        }

        try {
            toast.loading("Preparing export...");

            // Fetch all products without pagination
            const { results } = await getProducts({ page_size: 10000 });

            // Convert to CSV
            const csvData = results.map(product => ({
                'SKU': product.product_sku || 'N/A',
                'Product Name': product.product_name,
                'Brand': product.product_brand.brand_name,
                'Category': product.product_category.category_name,
                'Selling Price': product.current_selling_price,
                'Cost Price': product.current_buying_price,
                'Status': product.is_active ? 'Active' : 'Inactive',
                'Stock Quantity': product.total_stock_quantity,
                'Created At': new Date(product.created_at).toLocaleString(),
                'Created By': product.created_by_email || 'N/A',
                'Last Updated': new Date(product.updated_at).toLocaleString(),
            }));

            if (csvData.length === 0) {
                toast.dismiss();
                toast.warning("No data to export");
                return;
            }

            // Convert to CSV string
            const headers = Object.keys(csvData[0]);
            const csvRows = [
                headers.join(','),
                ...csvData.map(row => headers.map(header => JSON.stringify(row[header as keyof typeof row] || '')).join(','))
            ];
            const csvString = csvRows.join('\n');

            // Download CSV
            const blob = new Blob([csvString], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `products-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            toast.dismiss();
            toast.success(`Exported ${results.length} products successfully!`);
        } catch (error) {
            toast.dismiss();
            toast.error(`Failed to export: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };

    const resetAddForm = () => {
        setAddFormData(initialFormData);
        setAddImages([]);
        addImagePreviews.forEach(URL.revokeObjectURL);
        setAddImagePreviews([]);
        setAddMainImageFileName(null);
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
        if (addMainImageFileName === removedFileName) {
            setAddMainImageFileName(updatedImages[0]?.name || null);
        }
    };

    const handleSetAddMainImage = (fileName: string) => {
        setAddMainImageFileName(fileName);
    };

    useEffect(() => () => addImagePreviews.forEach(URL.revokeObjectURL), [addImagePreviews]);

    const handleAddSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Check 'add' permission (User, Manager, Administrator)
        if (!can('add')) {
            toast.error("You don't have permission to add products.");
            return;
        }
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
                const formattedErrors = error.issues.map((err: ZodIssue) => `${err.path.join('.')}: ${err.message}`).join('; ');
                toast.error(`Validation failed: ${formattedErrors}`);
            } else {
                toast.error(`Creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetEditForm = () => {
        setEditFormData({
            id: 0,
            product_sku: "",
            product_name: "",
            product_brand_id: 0,
            product_category_id: 0,
            product_description: "",
            unit_cost: "",
            product_price: "",
            product_price_id: null,
            is_active: true,
            attributes: []
        });
        setEditNewImages([]);
        editNewImagePreviews.forEach(URL.revokeObjectURL);
        setEditNewImagePreviews([]);
        setEditExistingImages([]);
        setDeletedImageIds([]);
        setEditMainImageIdentifier(null);
    };

    const startEditing = (product: T.Product) => {
        // Check 'edit' permission (Manager, Administrator) - FIXED from 'change' to 'edit'
        if (!can('edit')) {
            toast.error("You don't have permission to edit products.");
            return;
        }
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
            is_active: product.is_active ?? true,
            attributes: product.attributes.map(attr => ({ ...attr, id: attr.id }))
        });
        setEditExistingImages(product.images);
        setDeletedImageIds([]);
        setEditNewImages([]);
        editNewImagePreviews.forEach(URL.revokeObjectURL);
        setEditNewImagePreviews([]);

        const currentMain = product.images.find(img => img.is_main);
        setEditMainImageIdentifier(currentMain?.id || null);
        setShowEditDialog(true);
    };

    // Soft Delete (Archive)
    const handleSoftDelete = async (id: number, productName: string) => {
        if (!can('delete')) {
            toast.error("You don't have permission to archive products.");
            return;
        }
        setIsSubmitting(true);
        try {
            await softDeleteProduct(id);
            toast.success(`Product "${productName}" archived successfully!`);
            if (products.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error) {
            toast.error("Failed to archive product");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Restore
    const handleRestore = async (id: number, productName: string) => {
        // Restore requires 'edit' permission (Manager, Administrator)
        if (!can('edit')) {
            toast.error("You don't have permission to restore products.");
            return;
        }
        setIsSubmitting(true);
        try {
            await restoreProduct(id);
            toast.success(`Product "${productName}" restored successfully!`);
            refetchCurrentPage();
        } catch (error) {
            toast.error("Failed to restore product");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Permanent Delete
    const handlePermanentDelete = async (id: number, productName: string) => {
        if (!can('delete')) {
            toast.error("You don't have permission to permanently delete products.");
            return;
        }
        setIsSubmitting(true);
        try {
            await deleteProduct(id);
            toast.success(`Product "${productName}" permanently deleted!`);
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
            const remainingImages = [...editExistingImages, ...updatedNewImages];
            const firstRemainingImage = remainingImages[0];
            if (firstRemainingImage) {
                if (isFile(firstRemainingImage)) {
                    setEditMainImageIdentifier(firstRemainingImage.name);
                } else {
                    setEditMainImageIdentifier(firstRemainingImage.id);
                }
            } else {
                setEditMainImageIdentifier(null);
            }
        }
    };

    const handleEditRemoveExistingImage = (imageId: number) => {
        setDeletedImageIds(prev => [...prev, imageId]);
        const updatedExistingImages = editExistingImages.filter(img => img.id !== imageId);
        setEditExistingImages(updatedExistingImages);

        if (editMainImageIdentifier === imageId) {
            const remainingImages = [...updatedExistingImages, ...editNewImages];
            const firstRemainingImage = remainingImages[0];
            if (firstRemainingImage) {
                if (isFile(firstRemainingImage)) {
                    setEditMainImageIdentifier(firstRemainingImage.name);
                } else {
                    setEditMainImageIdentifier(firstRemainingImage.id);
                }
            } else {
                setEditMainImageIdentifier(null);
            }
        }
    };

    const handleSetEditMainImage = (identifier: number | string) => {
        setEditMainImageIdentifier(identifier);
    };

    useEffect(() => () => editNewImagePreviews.forEach(URL.revokeObjectURL), [editNewImagePreviews]);

    const handleUpdateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Check 'edit' permission (Manager, Administrator) - FIXED from 'change' to 'edit'
        if (!can('edit')) {
            toast.error("You don't have permission to update products.");
            return;
        }
        setIsSubmitting(true);

        try {
            const productId = editFormData.id;
            const originalProduct = products.find(p => p.id === productId);

            const productUpdatePayload: T.ProductUpdatePayload = T.productUpdatePayloadSchema.parse({
                product_sku: editFormData.product_sku,
                product_name: editFormData.product_name,
                product_brand_id: editFormData.product_brand_id,
                product_category_id: editFormData.product_category_id,
                product_description: editFormData.product_description,
                is_active: editFormData.is_active,
                attributes: editFormData.attributes,
            });

            toast.info("Updating product details...");
            await updateProduct(productId, productUpdatePayload);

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
                    effective_date: new Date().toISOString().split('T')[0],
                };

                try {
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

            const imagePromises: Promise<any>[] = [];
            const allImagesBeforeDeletion = [...originalProduct?.images || []];
            const originalMainImageId = allImagesBeforeDeletion.find(img => img.is_main)?.id || null;

            if (deletedImageIds.length > 0) {
                toast.info(`Deleting ${deletedImageIds.length} image(s)...`);
                imagePromises.push(...deletedImageIds.map(imgId => deleteProductImage(productId, imgId)));
            }

            if (editMainImageIdentifier !== originalMainImageId) {
                if (originalMainImageId && typeof originalMainImageId === 'number' && !deletedImageIds.includes(originalMainImageId) && originalMainImageId !== editMainImageIdentifier) {
                    toast.info(`Demoting old main image (ID: ${originalMainImageId})...`);
                    imagePromises.push(updateProductImage(productId, originalMainImageId, { is_main: false }));
                }

                if (typeof editMainImageIdentifier === 'number' && !deletedImageIds.includes(editMainImageIdentifier)) {
                    toast.info(`Promoting existing image (ID: ${editMainImageIdentifier}) as main...`);
                    imagePromises.push(updateProductImage(productId, editMainImageIdentifier, { is_main: true }));
                }
            }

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

            await Promise.all(imagePromises);
            toast.success("Product updated successfully!");
            setShowEditDialog(false);
            resetEditForm();
            refetchCurrentPage();

        } catch (error) {
            if (error instanceof z.ZodError) {
                const formattedErrors = error.issues.map((err: ZodIssue) => `${err.path.join('.')}: ${err.message}`).join('; ');
                toast.error(`Validation failed: ${formattedErrors}`);
            } else {
                toast.error(`Update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Pagination handlers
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

    const generatePageNumbers = () => {
        const pages: (number | string)[] = [];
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

    const toggleSortOrder = (field: string) => {
        let newOrdering = ordering === field ? `-${field}` : field;
        setOrdering(newOrdering);
    };

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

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
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Product Management</h1>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Products ({totalCount})</CardTitle>
                        <div className="flex gap-2">
                            {/* Export button - requires 'export' permission */}
                            {can('export') && (
                                <Button variant="outline" size="sm" onClick={handleExport}>
                                    <Download className="mr-2 h-4 w-4" />
                                    Export
                                </Button>
                            )}
                            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                                {/* Add button - requires 'add' permission */}
                                {can('add') && (
                                    <DialogTrigger asChild>
                                        <Button size="sm" onClick={() => resetAddForm()}>
                                            <Plus className="mr-2 h-4 w-4" /> Add New Product
                                        </Button>
                                    </DialogTrigger>
                                )}
                                <DialogContent className="sm:max-w-full md:max-w-full lg:max-w-5xl xl:max-w-7xl w-[95vw] h-[95vh] flex flex-col">
                                    <DialogHeader>
                                        <DialogTitle>Add a New Product</DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleAddSubmit} className="flex-1 flex flex-col min-h-0">
                                        <div className="flex-1 overflow-y-auto p-1 grid grid-cols-1 lg:grid-cols-2 gap-8">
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

                                                <div className="flex items-center justify-between pt-2">
                                                    <Label htmlFor="add_is_active">Active Status</Label>
                                                    <div className="flex items-center space-x-2">
                                                        <Switch
                                                            id="add_is_active"
                                                            checked={addFormData.is_active ?? true}
                                                            onCheckedChange={(checked) =>
                                                                setAddFormData(prev => ({ ...prev, is_active: checked }))
                                                            }
                                                        />
                                                        <span className="text-sm text-muted-foreground">
                                                            {addFormData.is_active ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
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
                    </div>
                </CardHeader>
                <div className="px-6 pb-4 border-t">
                    <div className="relative mt-4">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-gray-400" />
                        </div>
                        <Input type="text" placeholder="Search products by name, SKU, brand..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-muted">
                            <TableRow>
                                <TableHead className="font-semibold text-foreground py-3 w-16">SL#</TableHead>
                                <TableHead className="font-semibold text-foreground py-3">
                                    <Button
                                        variant="ghost"
                                        onClick={() => toggleSortOrder('product_name')}
                                        className="px-1 font-semibold"
                                    >
                                        Product
                                        <ArrowUpDown className="ml-2 h-4 w-4" />
                                    </Button>
                                </TableHead>
                                <TableHead className="font-semibold text-foreground py-3">Brand</TableHead>
                                <TableHead className="font-semibold text-foreground py-3">Category</TableHead>
                                <TableHead className="font-semibold text-foreground py-3">
                                    <Button
                                        variant="ghost"
                                        onClick={() => toggleSortOrder('is_active')}
                                        className="px-1 font-semibold"
                                    >
                                        Status
                                        <ArrowUpDown className="ml-2 h-4 w-4" />
                                    </Button>
                                </TableHead>
                                <TableHead className="font-semibold text-foreground py-3">
                                    <Button
                                        variant="ghost"
                                        onClick={() => toggleSortOrder('current_selling_price')}
                                        className="px-1 font-semibold"
                                    >
                                        Selling Price
                                        <ArrowUpDown className="ml-2 h-4 w-4" />
                                    </Button>
                                </TableHead>
                                <TableHead className="font-semibold text-foreground py-3 text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                        <span className="ml-2">Loading products...</span>
                                    </TableCell>
                                </TableRow>
                            ) : products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        {searchTerm ? "No products match your search." : "No products found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product, index) => (
                                    <TableRow key={product.id} className={`border-b hover:bg-muted/50 transition-colors ${!product.is_active ? "opacity-60 bg-muted/30" : ""}`}>
                                        <TableCell className="py-4 text-center font-medium">
                                            {startIndex + index + 1}
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <div className="font-medium">{product.product_name}</div>
                                            <div className="text-sm text-muted-foreground">{product.product_sku || "N/A"}</div>
                                        </TableCell>
                                        <TableCell className="py-4">{product.product_brand.brand_name}</TableCell>
                                        <TableCell className="py-4">{product.product_category.category_name}</TableCell>
                                        <TableCell className="py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${product.is_active
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-red-100 text-red-800'
                                                }`}>
                                                {product.is_active ? 'Active' : 'Archived'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="py-4">TK {product.current_selling_price || "0.00"}</TableCell>
                                        <TableCell className="py-4 text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted rounded-full" disabled={isSubmitting}>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-48">
                                                    {/* View - all authenticated users */}
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/Inventory/productlist/${product.id}`}>View Details</Link>
                                                    </DropdownMenuItem>

                                                    {/* Edit - requires 'edit' permission */}
                                                    {can('edit') && (
                                                        <DropdownMenuItem onClick={() => startEditing(product)}>
                                                            Edit
                                                        </DropdownMenuItem>
                                                    )}

                                                    {/* Archive/Restore based on active status */}
                                                    {product.is_active ? (
                                                        // Archive - requires 'delete' permission
                                                        can('delete') && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <DropdownMenuItem className="text-amber-600" onSelect={(e) => e.preventDefault()}>
                                                                        <Archive className="mr-2 h-4 w-4" />
                                                                        Archive
                                                                    </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Archive {product.product_name}?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            This product will be archived and won't appear in the main catalog.
                                                                            You can restore it later if needed.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleSoftDelete(product.id, product.product_name)}>
                                                                            Archive
                                                                        </AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        )
                                                    ) : (
                                                        <>
                                                            {/* Restore - requires 'edit' permission */}
                                                            {can('edit') && (
                                                                <DropdownMenuItem
                                                                    className="text-green-600"
                                                                    onClick={() => handleRestore(product.id, product.product_name)}
                                                                >
                                                                    <ArchiveRestore className="mr-2 h-4 w-4" />
                                                                    Restore
                                                                </DropdownMenuItem>
                                                            )}
                                                            {/* Permanent Delete - requires 'delete' permission */}
                                                            {can('delete') && (
                                                                <AlertDialog>
                                                                    <AlertDialogTrigger asChild>
                                                                        <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}>
                                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                                            Delete Permanently
                                                                        </DropdownMenuItem>
                                                                    </AlertDialogTrigger>
                                                                    <AlertDialogContent>
                                                                        <AlertDialogHeader>
                                                                            <AlertDialogTitle>Permanently Delete {product.product_name}?</AlertDialogTitle>
                                                                            <AlertDialogDescription>
                                                                                This action cannot be undone. This will permanently delete the product.
                                                                            </AlertDialogDescription>
                                                                        </AlertDialogHeader>
                                                                        <AlertDialogFooter>
                                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                            <AlertDialogAction onClick={() => handlePermanentDelete(product.id, product.product_name)}>
                                                                                Delete
                                                                            </AlertDialogAction>
                                                                        </AlertDialogFooter>
                                                                    </AlertDialogContent>
                                                                </AlertDialog>
                                                            )}
                                                        </>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                            Showing{" "}
                            <strong>
                                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                            </strong>{" "}
                            of <strong>{totalCount}</strong> products
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                                        aria-disabled={currentPage === 1}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? (
                                            <span className="px-4 py-2">...</span>
                                        ) : (
                                            <PaginationLink
                                                href="#"
                                                isActive={currentPage === page}
                                                onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                                            >
                                                {page}
                                            </PaginationLink>
                                        )}
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                                        aria-disabled={currentPage === totalPages}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
            <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
                <DialogTrigger asChild>
                    <Button className="hidden"></Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-full md:max-w-full lg:max-w-5xl xl:max-w-7xl w-[95vw] h-[95vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Edit Product: {editFormData.product_name}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUpdateSubmit} className="flex-1 flex flex-col min-h-0">
                        <div className="flex-1 overflow-y-auto p-1 grid grid-cols-1 lg:grid-cols-2 gap-8">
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

                                <div className="flex items-center justify-between pt-2">
                                    <Label htmlFor="edit_is_active">Active Status</Label>
                                    <div className="flex items-center space-x-2">
                                        <Switch
                                            id="edit_is_active"
                                            checked={editFormData.is_active ?? true}
                                            onCheckedChange={(checked) =>
                                                setEditFormData(prev => ({ ...prev, is_active: checked }))
                                            }
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            {editFormData.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <Label>Images</Label>
                                    <div className="mt-1 flex flex-wrap gap-2">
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