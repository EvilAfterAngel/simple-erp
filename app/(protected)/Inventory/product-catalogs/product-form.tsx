//app\(protected)\Inventory\product-catalogs\product-form.tsx
"use client";

import { useState, useEffect } from 'react';
import { Product, ProductImage as ProductImageType } from './ProductTypes/ProductType';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

import { Attribute } from './components/inventory/types';
import { formatCurrency } from "@/lib/utils/utils";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, ShieldX } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AttributeManager } from './components/inventory/attribute-manager';
import { ImageManager } from './components/inventory/image-manager';
import { Card } from "@/components/ui/card";

type ProductFormData = {
    product_name: string;
    product_sku: string;
    product_description: string;
    product_brand_id: string;
    product_category_id: string;
    unit_cost?: string;
    product_price?: string;
    effective_date?: string;
    is_active?: boolean;
};

export interface ImageActions {
    newFiles: File[];
    mainImageIdentifier: string | number | null;
    toDelete: number[];
}

export interface FormSubmitPayload extends ProductFormData {
    attributes: Attribute[];
    imageActions: ImageActions;
    unit_cost?: string;
    product_price?: string;
    effective_date?: string;
}

interface ProductFormProps {
    initialData?: Product;
    brands: any[];
    categories: any[];
    isSubmitting: boolean;
    onCancel: () => void;
    onSubmit: (payload: FormSubmitPayload) => void;
    onSoftDelete?: () => void;
    onRestore?: () => void;
}

const getInitialFormData = (product?: Product): ProductFormData => {
    if (product) {
        return {
            product_name: product.product_name,
            product_sku: product.product_sku || '',
            product_description: product.product_description || '',
            product_brand_id: String(product.product_brand.id),
            product_category_id: String(product.product_category.id),
            is_active: product.is_active ?? true,
        };
    }
    return {
        product_name: '',
        product_sku: '',
        product_description: '',
        product_brand_id: '',
        product_category_id: '',
        unit_cost: '',
        product_price: '',
        effective_date: new Date().toISOString().split('T')[0],
        is_active: true,
    };
};

// Helper function to filter active images
const getActiveImages = (images: ProductImageType[] = []): ProductImageType[] => {
    return images.filter(img => img.is_active !== false);
};

export function ProductForm({
    initialData,
    brands,
    categories,
    isSubmitting,
    onCancel,
    onSubmit,
    onSoftDelete,
    onRestore
}: ProductFormProps) {
    const { can, loading: authLoading } = useAuth();
    const isEditMode = !!initialData;
    const [formData, setFormData] = useState<ProductFormData>(() => getInitialFormData(initialData));
    const [imageActions, setImageActions] = useState<ImageActions>({ newFiles: [], mainImageIdentifier: null, toDelete: [] });
    const [specifications, setSpecifications] = useState<Attribute[]>([]);
    const [accordionItems, setAccordionItems] = useState<Attribute[]>([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [margin, setMargin] = useState<number | null>(null);

    // Get active images from initialData
    const activeImages = initialData ? getActiveImages(initialData.images) : [];

    // Check permissions
    const canCreate = can('add');
    const canEdit = can('edit');
    const canDelete = can('delete');

    // If in edit mode but user doesn't have edit permission, show access denied
    if (isEditMode && !canEdit && !authLoading) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to edit products.</p>
                        <Button variant="outline" onClick={onCancel}>
                            Go Back
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    // If in create mode but user doesn't have create permission, show access denied
    if (!isEditMode && !canCreate && !authLoading) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to create products.</p>
                        <Button variant="outline" onClick={onCancel}>
                            Go Back
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    useEffect(() => {
        setFormData(getInitialFormData(initialData));

        if (initialData) {
            // Only consider active images for the main image
            const activeImgs = getActiveImages(initialData.images);
            const mainImg = activeImgs.find(img => img.is_main);

            setImageActions({
                newFiles: [],
                toDelete: [],
                mainImageIdentifier: mainImg ? mainImg.id : (activeImgs[0]?.id || null)
            });
            setSpecifications(initialData.attributes.filter(attr => attr.is_specification));
            setAccordionItems(initialData.attributes.filter(attr => !attr.is_specification));
        } else {
            setImageActions({ newFiles: [], mainImageIdentifier: null, toDelete: [] });
            setSpecifications([]);
            setAccordionItems([]);
        }
    }, [initialData]);

    // Calculate margin when both prices are available
    useEffect(() => {
        if (formData.unit_cost && formData.product_price) {
            const cost = Number(formData.unit_cost);
            const price = Number(formData.product_price);
            if (cost > 0 && price > 0) {
                const marginValue = ((price - cost) / price) * 100;
                setMargin(marginValue);
            } else {
                setMargin(null);
            }
        } else {
            setMargin(null);
        }
    }, [formData.unit_cost, formData.product_price]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name: keyof ProductFormData, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSwitchChange = (checked: boolean) => {
        setFormData(prev => ({ ...prev, is_active: checked }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Check edit permission for updates
        if (isEditMode && !canEdit) {
            console.error("You don't have permission to edit products.");
            return;
        }

        // Check create permission for new products
        if (!isEditMode && !canCreate) {
            console.error("You don't have permission to create products.");
            return;
        }

        // Validate required fields
        if (!formData.product_name) {
            console.error("Product name is required");
            return;
        }
        if (!formData.product_brand_id) {
            console.error("Brand is required");
            return;
        }
        if (!formData.product_category_id) {
            console.error("Category is required");
            return;
        }

        const payload: FormSubmitPayload = {
            ...formData,
            attributes: [...specifications, ...accordionItems],
            imageActions,
        };

        if (!isEditMode) {
            // Validate price fields for new products
            if (!payload.unit_cost || payload.unit_cost === '') {
                console.error("Unit cost is required for new products.");
                return;
            }
            if (!payload.product_price || payload.product_price === '') {
                console.error("Selling price is required for new products.");
                return;
            }
            if (!payload.effective_date || payload.effective_date === '') {
                console.error("Effective date is required for new products.");
                return;
            }

            // Validate price formats
            const costNum = Number(payload.unit_cost);
            const priceNum = Number(payload.product_price);

            if (isNaN(costNum) || costNum <= 0) {
                console.error("Unit cost must be a positive number");
                return;
            }
            if (isNaN(priceNum) || priceNum <= 0) {
                console.error("Selling price must be a positive number");
                return;
            }
        }

        onSubmit(payload);
    };

    const handleImageDeletion = (idToDelete: number) => {
        // Check edit permission for image deletion
        if (isEditMode && !canEdit) {
            console.error("You don't have permission to delete product images.");
            return;
        }

        setImageActions(currentActions => {
            const newToDelete = Array.from(new Set([...currentActions.toDelete, idToDelete]));
            let newMainIdentifier = currentActions.mainImageIdentifier;

            // Only consider active images for recalculating main image
            if (currentActions.mainImageIdentifier === idToDelete) {
                const remainingImages = activeImages.filter(
                    (img) => !newToDelete.includes(img.id)
                );

                if (remainingImages.length > 0) {
                    newMainIdentifier = remainingImages[0].id;
                }
                else if (currentActions.newFiles.length > 0) {
                    newMainIdentifier = currentActions.newFiles[0].name;
                }
                else {
                    newMainIdentifier = null;
                }
            }

            return {
                ...currentActions,
                toDelete: newToDelete,
                mainImageIdentifier: newMainIdentifier,
            };
        });
    };

    const handleSoftDelete = () => {
        // Check delete permission for archive
        if (!canDelete) {
            console.error("You don't have permission to archive products.");
            return;
        }
        if (onSoftDelete) {
            onSoftDelete();
        }
    };

    const handleRestore = () => {
        // Check edit permission for restore
        if (!canEdit) {
            console.error("You don't have permission to restore products.");
            return;
        }
        if (onRestore) {
            onRestore();
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            {/* Active Status Toggle - Only show in edit mode with edit permission */}
            {isEditMode && canEdit && (
                <>
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                        <div className="space-y-0.5">
                            <Label htmlFor="active-status" className="text-base">Product Status</Label>
                            <p className="text-sm text-muted-foreground">
                                {formData.is_active
                                    ? "Product is active and visible in catalog"
                                    : "Product is archived and hidden from catalog"}
                            </p>
                        </div>
                        <Switch
                            id="active-status"
                            checked={formData.is_active}
                            onCheckedChange={handleSwitchChange}
                            disabled={isSubmitting}
                        />
                    </div>

                    {/* Warning for inactive products */}
                    {!formData.is_active && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Archived Product</AlertTitle>
                            <AlertDescription>
                                This product is archived and won't appear in the main catalog.
                                You can restore it at any time.
                            </AlertDescription>
                        </Alert>
                    )}
                    <Separator />
                </>
            )}

            {/* Basic Information - Read-only for users without edit permission */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="product_name">Product Name *</Label>
                    <Input
                        id="product_name"
                        name="product_name"
                        value={formData.product_name}
                        onChange={handleInputChange}
                        required
                        disabled={isSubmitting || (isEditMode && !canEdit)}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="product_sku">Product SKU</Label>
                    <Input
                        id="product_sku"
                        name="product_sku"
                        value={formData.product_sku}
                        onChange={handleInputChange}
                        disabled={isSubmitting || (isEditMode && !canEdit)}
                    />
                </div>
            </div>

            {/* Brand and Category - Read-only for users without edit permission */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Brand *</Label>
                    <Select
                        name="product_brand_id"
                        value={formData.product_brand_id}
                        onValueChange={(v) => handleSelectChange('product_brand_id', v)}
                        required
                        disabled={isSubmitting || (isEditMode && !canEdit)}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select brand" />
                        </SelectTrigger>
                        <SelectContent>
                            {brands.map(b => (
                                <SelectItem key={b.id} value={String(b.id)}>
                                    {b.brand_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select
                        name="product_category_id"
                        value={formData.product_category_id}
                        onValueChange={(v) => handleSelectChange('product_category_id', v)}
                        required
                        disabled={isSubmitting || (isEditMode && !canEdit)}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(c => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                    {c.category_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Description - Read-only for users without edit permission */}
            <div className="space-y-2">
                <Label htmlFor="product_description">Description</Label>
                <Textarea
                    id="product_description"
                    name="product_description"
                    value={formData.product_description}
                    onChange={handleInputChange}
                    rows={4}
                    disabled={isSubmitting || (isEditMode && !canEdit)}
                />
            </div>

            {/* Price Fields - Only for new products */}
            {!isEditMode && canCreate && (
                <>
                    <Separator />
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium">Pricing Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Buying Price (TK) *</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    name="unit_cost"
                                    value={formData.unit_cost || ''}
                                    onChange={handleInputChange}
                                    required
                                    disabled={isSubmitting}
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Selling Price (TK) *</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    name="product_price"
                                    value={formData.product_price || ''}
                                    onChange={handleInputChange}
                                    required
                                    disabled={isSubmitting}
                                    placeholder="0.00"
                                />
                            </div>
                        </div>

                        {/* Price Summary */}
                        {(formData.unit_cost || formData.product_price) && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
                                {formData.unit_cost && (
                                    <div>
                                        <Label className="text-xs text-muted-foreground">Buying Price</Label>
                                        <p className="font-medium">{formatCurrency(Number(formData.unit_cost))}</p>
                                    </div>
                                )}
                                {formData.product_price && (
                                    <div>
                                        <Label className="text-xs text-muted-foreground">Selling Price</Label>
                                        <p className="font-medium">{formatCurrency(Number(formData.product_price))}</p>
                                    </div>
                                )}
                                {margin !== null && (
                                    <div>
                                        <Label className="text-xs text-muted-foreground">Margin</Label>
                                        <p className={`font-medium ${margin >= 20 ? 'text-green-600' : margin >= 10 ? 'text-yellow-600' : 'text-red-600'}`}>
                                            {margin.toFixed(1)}%
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Effective Date *</Label>
                            <Input
                                type="date"
                                name="effective_date"
                                value={formData.effective_date || ''}
                                onChange={handleInputChange}
                                required
                                disabled={isSubmitting}
                            />
                            <p className="text-xs text-muted-foreground">
                                Date from which these prices become effective
                            </p>
                        </div>
                    </div>
                </>
            )}

            {/* Attributes - Only show for users with edit/create permission */}
            {(canEdit || canCreate) && (
                <>
                    <Separator />
                    <AttributeManager
                        title="Specifications"
                        attributes={specifications}
                        setAttributes={setSpecifications}
                        isSpecification={true}
                        disabled={isSubmitting}
                    />

                    <AttributeManager
                        title="Accordion Sections"
                        attributes={accordionItems}
                        setAttributes={setAccordionItems}
                        isSpecification={false}
                        disabled={isSubmitting}
                    />
                </>
            )}

            {/* Images - Only show for users with edit/create permission */}
            {(canEdit || canCreate) && (
                <>
                    <Separator />
                    <ImageManager
                        existingImages={activeImages}
                        toDeleteIds={imageActions.toDelete}
                        onNewFiles={(f) => setImageActions(p => ({ ...p, newFiles: f }))}
                        onSetMain={(id) => setImageActions(p => ({ ...p, mainImageIdentifier: id }))}
                        onDeleteExisting={handleImageDeletion}
                        mainImageIdentifier={imageActions.mainImageIdentifier}
                        disabled={isSubmitting}
                    />
                </>
            )}

            {/* Form Actions */}
            <div className="flex justify-between items-center pt-4 border-t">
                <div>
                    {/* Archive button - only for edit mode with delete permission */}
                    {isEditMode && canDelete && onSoftDelete && formData.is_active && (
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={isSubmitting}
                        >
                            Archive Product
                        </Button>
                    )}

                    {/* Restore button - only for edit mode with edit permission */}
                    {isEditMode && canEdit && onRestore && !formData.is_active && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleRestore}
                            disabled={isSubmitting}
                            className="text-green-600 border-green-600 hover:bg-green-50"
                        >
                            Restore Product
                        </Button>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                        Cancel
                    </Button>

                    {/* Submit button - only show if user has appropriate permission */}
                    {(canCreate || canEdit) && (
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : (isEditMode ? 'Update Product' : 'Create Product')}
                        </Button>
                    )}
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-background p-6 rounded-lg max-w-md">
                        <h3 className="text-lg font-semibold mb-2">Archive Product?</h3>
                        <p className="text-muted-foreground mb-4">
                            This product will be archived and won't appear in the main catalog.
                            You can restore it later if needed.
                        </p>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={() => {
                                    handleSoftDelete();
                                    setShowDeleteConfirm(false);
                                }}
                                disabled={isSubmitting}
                            >
                                Archive
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </form>
    );
}