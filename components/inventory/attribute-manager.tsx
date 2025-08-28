// components/inventory/attribute-manager.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, XCircle } from "lucide-react";

export interface Attribute {
  id?: number; // Optional because new attributes won't have an ID yet
  title: string;
  content: string;
  is_specification: boolean;
  display_order: number;
}

interface AttributeManagerProps {
  title: string;
  attributes: Attribute[];
  setAttributes: React.Dispatch<React.SetStateAction<Attribute[]>>;
  isSpecification: boolean;
}

export function AttributeManager({ title, attributes, setAttributes, isSpecification }: AttributeManagerProps) {

  const handleAdd = () => {
    setAttributes(prev => [
      ...prev,
      { title: '', content: '', is_specification: isSpecification, display_order: prev.length }
    ]);
  };

  const handleRemove = (index: number) => {
    setAttributes(prev => prev.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: 'title' | 'content', value: string) => {
    setAttributes(prev =>
      prev.map((attr, i) =>
        i === index ? { ...attr, [field]: value } : attr
      )
    );
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add
        </Button>
      </div>
      <div className="space-y-4">
        {attributes.map((attr, index) => (
          <div key={index} className="flex items-start gap-2 rounded-md border bg-zinc-50 dark:bg-zinc-900 p-2">
            <div className="grid flex-1 gap-2">
              <Input
                placeholder={isSpecification ? "Specification Name (e.g., Size)" : "Section Title (e.g., Design)"}
                value={attr.title}
                onChange={(e) => handleChange(index, 'title', e.target.value)}
              />
              <Textarea
                placeholder={isSpecification ? "Value (e.g., H: 102mm x L: 203mm)" : "Section content..."}
                value={attr.content}
                onChange={(e) => handleChange(index, 'content', e.target.value)}
              />
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => handleRemove(index)}>
              <XCircle className="h-5 w-5 text-red-500" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}