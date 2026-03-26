// app/(protected)/Inventory/product-catalogs/components/inventory/image-manager.tsx

import { useState, useRef } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, Star, Trash2 } from "lucide-react";
import { ImageManagerProps } from './types'; // Import from types.ts
import { getAbsoluteImageUrl } from '@/lib/utils/image-utils';

export function ImageManager({
    existingImages = [],
    toDeleteIds,
    onNewFiles,
    onSetMain,
    onDeleteExisting,
    mainImageIdentifier,
    disabled = false
}: ImageManagerProps) {
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [newFilePreviews, setNewFilePreviews] = useState<{ file: File; preview: string }[]>([]);
    
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        
        // Create previews
        const previews = files.map(file => ({
            file,
            preview: URL.createObjectURL(file)
        }));
        
        setNewFilePreviews(prev => [...prev, ...previews]);
        onNewFiles([...newFilePreviews.map(p => p.file), ...files]);
        
        // Auto-select first image as main if no main selected
        if (newFilePreviews.length === 0 && existingImages.length === 0 && !mainImageIdentifier) {
            onSetMain(files[0].name);
        }
        
        // Reset input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };
    
    const removeNewFile = (index: number) => {
        // Revoke object URL to avoid memory leaks
        URL.revokeObjectURL(newFilePreviews[index].preview);
        
        const updatedPreviews = newFilePreviews.filter((_, i) => i !== index);
        setNewFilePreviews(updatedPreviews);
        onNewFiles(updatedPreviews.map(p => p.file));
        
        // Update main image if needed
        if (mainImageIdentifier === newFilePreviews[index].file.name) {
            if (updatedPreviews.length > 0) {
                onSetMain(updatedPreviews[0].file.name);
            } else if (existingImages.length > 0) {
                const firstExisting = existingImages.find(img => !toDeleteIds.includes(img.id));
                onSetMain(firstExisting?.id || null);
            } else {
                onSetMain(null);
            }
        }
    };
    
    const isExistingImageDeleted = (id: number) => toDeleteIds.includes(id);
    
    const visibleExistingImages = existingImages.filter(img => !isExistingImageDeleted(img.id));
    
    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Product Images</h3>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled}
                >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Images
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                    disabled={disabled}
                />
            </div>
            
            {(visibleExistingImages.length > 0 || newFilePreviews.length > 0) ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Existing Images */}
                    {visibleExistingImages.map((img) => (
                        <div key={img.id} className="relative group">
                            <div className="aspect-square relative border rounded-lg overflow-hidden bg-muted">
                                <Image
                                    src={getAbsoluteImageUrl(img.image)}
                                    alt={img.alt_text || 'Product image'}
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            
                            {/* Main Image Badge */}
                            {mainImageIdentifier === img.id && (
                                <div className="absolute top-2 left-2 bg-primary text-primary-foreground p-1 rounded-full">
                                    <Star className="h-3 w-3 fill-current" />
                                </div>
                            )}
                            
                            {/* Action Buttons */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8"
                                    onClick={() => onSetMain(img.id)}
                                    disabled={disabled}
                                >
                                    <Star className="h-4 w-4" />
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8"
                                    onClick={() => onDeleteExisting(img.id)}
                                    disabled={disabled}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                    
                    {/* New Image Previews */}
                    {newFilePreviews.map((preview, index) => (
                        <div key={`new-${index}`} className="relative group">
                            <div className="aspect-square relative border rounded-lg overflow-hidden bg-muted">
                                <Image
                                    src={preview.preview}
                                    alt={`New image ${index + 1}`}
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            
                            {/* Main Image Badge */}
                            {mainImageIdentifier === preview.file.name && (
                                <div className="absolute top-2 left-2 bg-primary text-primary-foreground p-1 rounded-full">
                                    <Star className="h-3 w-3 fill-current" />
                                </div>
                            )}
                            
                            {/* Action Buttons */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8"
                                    onClick={() => onSetMain(preview.file.name)}
                                    disabled={disabled}
                                >
                                    <Star className="h-4 w-4" />
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8"
                                    onClick={() => removeNewFile(index)}
                                    disabled={disabled}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="border-2 border-dashed rounded-lg p-8 text-center text-muted-foreground">
                    <Upload className="h-8 w-8 mx-auto mb-2" />
                    <p>No images uploaded yet</p>
                    <p className="text-sm">Click the button above to add images</p>
                </div>
            )}
            
            {/* Help text */}
            <p className="text-xs text-muted-foreground">
                Click the star icon to set the main image. Maximum 5 images recommended.
            </p>
        </div>
    );
}