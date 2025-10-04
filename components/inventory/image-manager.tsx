// components/image-manager.tsx

"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Star, UploadCloud } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { ProductImage as ProductImageType } from '../../app/inventory/product-catalogs/ProductTypes/ProductType';

type FileWithPreview = File & { preview: string };

interface ImageManagerProps {
  existingImages?: ProductImageType[];
  toDeleteIds?: number[];
  onNewFiles: (files: File[]) => void;
  onSetMain: (identifier: number | string) => void;
  onDeleteExisting: (id: number) => void;
  mainImageIdentifier: number | string | null;
}

export function ImageManager({
  existingImages = [],
  toDeleteIds = [],
  onNewFiles,
  onSetMain,
  onDeleteExisting,
  mainImageIdentifier,
}: ImageManagerProps) {
  const [previews, setPreviews] = useState<FileWithPreview[]>([]);

  const displayedExistingImages = existingImages.filter(img => !toDeleteIds.includes(img.id));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const newFiles = Array.from(e.target.files);
        if (newFiles.length === 0) return;

        const newPreviews = newFiles.map(file => Object.assign(file, {
            preview: URL.createObjectURL(file)
        }));
        const updatedPreviews = [...previews, ...newPreviews];
        setPreviews(updatedPreviews); 
        onNewFiles(updatedPreviews);
    }
  };

  const removePreview = (fileName: string) => {
    const updatedPreviews = previews.filter(file => file.name !== fileName);
    setPreviews(updatedPreviews);
    onNewFiles(updatedPreviews);
    if (mainImageIdentifier === fileName) {
      onSetMain('');
    }
  };

  useEffect(() => {
    return () => {
      previews.forEach(file => URL.revokeObjectURL(file.preview));
    };
  }, [previews]);

  const allImages = [...displayedExistingImages, ...previews];

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="image-upload" className="font-semibold">Product Images</Label>
        <Card className="mt-2 border-dashed">
          <CardContent className="p-6">
            <label htmlFor="image-upload" className="flex flex-col items-center justify-center space-y-2 cursor-pointer">
              <UploadCloud className="w-10 h-10 text-gray-400" />
              <p className="text-sm text-gray-500">Drag & drop or click to upload</p>
              <p className="text-xs text-gray-400">Add multiple images at once</p>
            </label>
            <Input id="image-upload" type="file" multiple accept="image/*" onChange={handleFileChange} className="hidden" />
          </CardContent>
        </Card>
      </div>

      {allImages.length > 0 && (
        <div>
          <h4 className="text-sm font-medium mb-2">Image Previews ({allImages.length})</h4>
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayedExistingImages.map((img) => (
              <div key={img.id} className="relative group">
                <Image src={img.image} alt={img.alt_text || 'Product Image'} width={120} height={120} className="rounded-md object-cover aspect-square" />
                {mainImageIdentifier === img.id && (
                  <div className="absolute top-1 left-1 bg-blue-500 text-white p-1 rounded-full shadow-md"><Star size={12} fill="white" /></div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 dark:group-hover:bg-white/20 group-hover:backdrop-blur-sm transition-all duration-200 flex items-center justify-center gap-1 rounded-md">
                  {mainImageIdentifier !== img.id && (
                    <Button variant="outline" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => onSetMain(img.id)}>
                      <Star size={14} />
                    </Button>
                  )}
                  <Button variant="destructive" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => onDeleteExisting(img.id)}>
                    <X size={14} />
                  </Button>
                </div>
              </div>
            ))}

            {previews.map((file) => (
              <div key={file.name} className="relative group">
                <Image src={file.preview} alt={file.name} width={120} height={120} className="rounded-md object-cover aspect-square" />
                {mainImageIdentifier === file.name && (
                  <div className="absolute top-1 left-1 bg-blue-500 text-white p-1 rounded-full shadow-md"><Star size={12} fill="white" /></div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 dark:group-hover:bg-white/20 group-hover:backdrop-blur-sm transition-all duration-200 flex items-center justify-center gap-1 rounded-md">
                  {mainImageIdentifier !== file.name && (
                    <Button variant="outline" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => onSetMain(file.name)}>
                      <Star size={14} />
                    </Button>
                  )}
                  <Button variant="destructive" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => removePreview(file.name)}>
                    <X size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}