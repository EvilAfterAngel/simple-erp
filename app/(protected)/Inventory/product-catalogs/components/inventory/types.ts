// app/(protected)/Inventory/product-catalogs/components/inventory/types.ts

import { ProductImage } from '../../ProductTypes/ProductType';

export interface Attribute {
    id?: number;
    tempId?: string;
    title: string;
    content: string;
    is_specification: boolean;
    display_order: number;
}

export interface AttributeManagerProps {
    title: string;
    attributes: Attribute[];
    setAttributes: (attributes: Attribute[]) => void;
    isSpecification: boolean;
    disabled?: boolean;
}

export interface ImageManagerProps {
    existingImages?: ProductImage[];
    toDeleteIds: number[];
    onNewFiles: (files: File[]) => void;
    onSetMain: (identifier: number | string | null) => void;
    onDeleteExisting: (id: number) => void;
    mainImageIdentifier: number | string | null;
    disabled?: boolean;
}