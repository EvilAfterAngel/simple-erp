// app/(protected)/Inventory/product-catalogs/components/inventory/attribute-manager.tsx

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { Attribute, AttributeManagerProps } from './types';

export function AttributeManager({ 
    title, 
    attributes, 
    setAttributes, 
    isSpecification,
    disabled = false
}: AttributeManagerProps) {
    
    const addAttribute = () => {
        const newAttribute: Attribute = {
            tempId: `temp-${Date.now()}-${Math.random()}`,
            title: '',
            content: '',
            is_specification: isSpecification,
            display_order: attributes.length,
        };
        setAttributes([...attributes, newAttribute]);
    };

    const updateAttribute = (index: number, field: keyof Attribute, value: string) => {
        const updated = [...attributes];
        updated[index] = { ...updated[index], [field]: value };
        setAttributes(updated);
    };

    const removeAttribute = (index: number) => {
        const updated = attributes.filter((_, i) => i !== index);
        // Update display_order for remaining items
        updated.forEach((attr, i) => {
            attr.display_order = i;
        });
        setAttributes(updated);
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">{title}</h3>
                <Button 
                    type="button" 
                    onClick={addAttribute} 
                    variant="outline" 
                    size="sm"
                    disabled={disabled}
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add {isSpecification ? 'Specification' : 'Section'}
                </Button>
            </div>
            
            {attributes.length === 0 ? (
                <p className="text-sm text-muted-foreground italic p-4 border rounded-lg bg-muted/50">
                    No {isSpecification ? 'specifications' : 'accordion sections'} added yet.
                </p>
            ) : (
                <div className="space-y-3">
                    {attributes.map((attr, index) => (
                        <div 
                            key={attr.id || attr.tempId} 
                            className="flex gap-3 p-4 border rounded-lg bg-background"
                        >
                            <div className="flex items-center text-muted-foreground">
                                <GripVertical className="h-5 w-5" />
                            </div>
                            <div className="flex-1 space-y-3">
                                <Input
                                    placeholder="Title"
                                    value={attr.title}
                                    onChange={(e) => updateAttribute(index, 'title', e.target.value)}
                                    disabled={disabled}
                                />
                                <Textarea
                                    placeholder="Content"
                                    value={attr.content}
                                    onChange={(e) => updateAttribute(index, 'content', e.target.value)}
                                    rows={3}
                                    disabled={disabled}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeAttribute(index)}
                                className="text-destructive hover:text-destructive/90"
                                disabled={disabled}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// Export the Attribute type for use in other files
export type { Attribute };