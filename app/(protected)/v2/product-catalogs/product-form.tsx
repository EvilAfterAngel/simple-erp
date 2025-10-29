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

type ProductFormData = {
    product_name: string;
    product_sku: string;
    product_description: string;
    product_brand_id: string;
    product_category_id: string;
    unit_cost?: string;
    product_price?: string;
    effective_date?: string;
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
        unit_cost: '',
        product_price: '',
        effective_date: new Date().toISOString().split('T')[0],
    };
};

export function ProductForm({ initialData, brands, categories, isSubmitting, onCancel, onSubmit }: ProductFormProps) {
    const isEditMode = !!initialData;
    const [formData, setFormData] = useState<ProductFormData>(() => getInitialFormData(initialData));
    const [imageActions, setImageActions] = useState<ImageActions>({ newFiles: [], mainImageIdentifier: null, toDelete: [] });
    const [specifications, setSpecifications] = useState<Attribute[]>([]);
    const [accordionItems, setAccordionItems] = useState<Attribute[]>([]);

    useEffect(() => {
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

        const payload: FormSubmitPayload = {
            ...formData,
            attributes: [...specifications, ...accordionItems],
            imageActions,
        };

        if (!isEditMode) {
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
        }
        onSubmit(payload);
    };
    
    const handleImageDeletion = (idToDelete: number) => {
        setImageActions(currentActions => {
            const newToDelete = Array.from(new Set([...currentActions.toDelete, idToDelete]));
            let newMainIdentifier = currentActions.mainImageIdentifier;
            if (currentActions.mainImageIdentifier === idToDelete) {
                const remainingImages = initialData?.images?.filter(
                    (img) => !newToDelete.includes(img.id)
                ) || [];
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
                  onValueChange={(v) => handleSelectChange('product_brand_id', v)}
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
                  onValueChange={(v) => handleSelectChange('product_category_id', v)}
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
                    value={formData.unit_cost || ''}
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
                    value={formData.product_price || ''}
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
                onDeleteExisting={handleImageDeletion}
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