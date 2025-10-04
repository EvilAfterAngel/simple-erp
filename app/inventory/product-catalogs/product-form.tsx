// e.g., @/components/inventory/product-form.tsx
"use client";

import { useState, useEffect } from 'react';
import { Product, ProductImage as ProductImageType } from './ProductTypes/ProductType';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageManager } from '@/components/inventory/image-manager';
import { AttributeManager, Attribute } from '@/components/inventory/attribute-manager';
import { formatCurrency } from "@/lib/utils/utils";

// Type definitions
type ProductFormData = {
    product_name: string;
    product_sku: string;
    product_description: string;
    product_brand_id: string; // Keep as string for form inputs
    product_category_id: string; // Keep as string for form inputs
    // These are only for creation form, and stored as strings from input
    unit_cost?: string;
    product_price?: string;
    effective_date?: string;
};

export interface ImageActions {
    newFiles: File[];
    mainImageIdentifier: string | number | null;
    toDelete: number[];
}

// Extend ProductFormData with attributes and imageActions,
// and make unit_cost, product_price, effective_date conditionally required
export interface FormSubmitPayload extends ProductFormData {
    attributes: Attribute[];
    imageActions: ImageActions;
    // When creating, these fields must be present. When updating, they are not expected directly by product update action.
    unit_cost?: string; // Still optional here, handled by submission logic
    product_price?: string; // Still optional here, handled by submission logic
    effective_date?: string; // Still optional here, handled by submission logic
}

interface ProductFormProps {
    initialData?: Product;
    brands: any[];
    categories: any[];
    isSubmitting: boolean;
    onCancel: () => void;
    // The onSubmit handler now receives FormSubmitPayload
    onSubmit: (payload: FormSubmitPayload) => void;
}

const getInitialFormData = (product?: Product): ProductFormData => {
    if (product) {
        return {
            product_name: product.product_name,
            product_sku: product.product_sku || '',
            product_description: product.product_description || '',
            product_brand_id: String(product.product_brand.id),
            product_category_id: String(product.product_category.id),
        };
    }
    return {
        product_name: '',
        product_sku: '',
        product_description: '',
        product_brand_id: '',
        product_category_id: '',
        unit_cost: '', // Default empty string for new product
        product_price: '', // Default empty string for new product
        effective_date: new Date().toISOString().split('T')[0], // Default today for new product
    };
};

export function ProductForm({ initialData, brands, categories, isSubmitting, onCancel, onSubmit }: ProductFormProps) {
    const isEditMode = !!initialData;

    // Form State
    const [formData, setFormData] = useState<ProductFormData>(() => getInitialFormData(initialData));
    const [imageActions, setImageActions] = useState<ImageActions>({ newFiles: [], mainImageIdentifier: null, toDelete: [] });
    const [specifications, setSpecifications] = useState<Attribute[]>([]);
    const [accordionItems, setAccordionItems] = useState<Attribute[]>([]);

    useEffect(() => {
        // Reset and populate form when initialData changes (e.g., when switching between products to edit)
        setFormData(getInitialFormData(initialData));

        if (initialData) {
            const mainImg = initialData.images.find(img => img.is_main);
            setImageActions({
                newFiles: [],
                toDelete: [],
                mainImageIdentifier: mainImg ? mainImg.id : (initialData.images[0]?.id || null)
            });
            setSpecifications(initialData.attributes.filter(attr => attr.is_specification));
            setAccordionItems(initialData.attributes.filter(attr => !attr.is_specification));
        } else {
            // Reset for create form
            setImageActions({ newFiles: [], mainImageIdentifier: null, toDelete: [] });
            setSpecifications([]);
            setAccordionItems([]);
        }
    }, [initialData]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name: keyof ProductFormData, value: string) => {
      setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Construct the payload with all necessary data
        const payload: FormSubmitPayload = {
            ...formData,
            attributes: [...specifications, ...accordionItems],
            imageActions,
        };

        // Ensure creation-specific fields are present if not in edit mode
        if (!isEditMode) {
            if (!payload.unit_cost || payload.unit_cost === '') {
                // You might want to show a validation error here instead of throwing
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
        }
        onSubmit(payload);
    };
    
    // --- START: FIX for Image Deletion Logic ---
    const handleImageDeletion = (idToDelete: number) => {
        setImageActions(currentActions => {
            // Add the ID to the deletion list, preventing duplicates.
            const newToDelete = Array.from(new Set([...currentActions.toDelete, idToDelete]));
            let newMainIdentifier = currentActions.mainImageIdentifier;

            // If the deleted image was the main one, we must select a new main image.
            if (currentActions.mainImageIdentifier === idToDelete) {
                // Get all existing images that are NOT marked for deletion.
                const remainingImages = initialData?.images?.filter(
                    (img) => !newToDelete.includes(img.id)
                ) || [];

                // If any existing images remain, make the first one the new main image.
                if (remainingImages.length > 0) {
                    newMainIdentifier = remainingImages[0].id;
                } 
                // Otherwise, check if there are any new files to be the main image.
                else if (currentActions.newFiles.length > 0) {
                    newMainIdentifier = currentActions.newFiles[0].name; // Assuming name is the identifier for new files
                } 
                // If no images are left, there is no main image.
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
    // --- END: FIX for Image Deletion Logic ---

    // Keep handleUnitCostChange and handleProductPriceChange as they are,
    // they just update formData which holds strings.

    return (
      <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product_name">Product Name</Label>
                <Input
                  id="product_name"
                  name="product_name"
                  value={formData.product_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product_sku">Product SKU</Label>
                <Input
                  id="product_sku"
                  name="product_sku"
                  value={formData.product_sku}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Brand</Label>
                <Select
                  name="product_brand_id"
                  value={formData.product_brand_id}
                  onValueChange={(v) => handleSelectChange('product_brand_id', v)} // Use handleSelectChange
                  required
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
                <Label>Category</Label>
                <Select
                  name="product_category_id"
                  value={formData.product_category_id}
                  onValueChange={(v) => handleSelectChange('product_category_id', v)} // Use handleSelectChange
                  required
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

            <div className="space-y-2">
              <Label htmlFor="product_description">Description</Label>
              <Textarea
                id="product_description"
                name="product_description"
                value={formData.product_description}
                onChange={handleInputChange}
                rows={4}
              />
            </div>

            {!isEditMode && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Buying Price (TK)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    name="unit_cost"
                    value={formData.unit_cost || ''} // Ensure it's never undefined for controlled input
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Selling Price (TK)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    name="product_price"
                    value={formData.product_price || ''} // Ensure it's never undefined for controlled input
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
            )}
            {!isEditMode && formData.unit_cost && (
              <div className="space-y-2">
                <Label>Formatted Buying Price</Label>
                <Input
                  type="text"
                  value={formatCurrency(Number(formData.unit_cost))}
                  readOnly
                  disabled
                />
              </div>
            )}
            {!isEditMode && formData.product_price && (
              <div className="space-y-2">
                <Label>Formatted Selling Price</Label>
                <Input
                  type="text"
                  value={formatCurrency(Number(formData.product_price))}
                  readOnly
                  disabled
                />
              </div>
            )}

            <AttributeManager title="Specifications" attributes={specifications} setAttributes={setSpecifications} isSpecification={true} />
            <AttributeManager title="Accordion Sections" attributes={accordionItems} setAttributes={setAccordionItems} isSpecification={false} />

            <ImageManager
                existingImages={initialData?.images}
                toDeleteIds={imageActions.toDelete}
                onNewFiles={(f) => setImageActions(p => ({ ...p, newFiles: f }))}
                onSetMain={(id) => setImageActions(p => ({ ...p, mainImageIdentifier: id }))}
                onDeleteExisting={handleImageDeletion} // FIX: Use the new robust handler
                mainImageIdentifier={imageActions.mainImageIdentifier}
            />

            <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : (isEditMode ? 'Update Product' : 'Save Product')}
                </Button>
            </div>
        </form>
    );
}