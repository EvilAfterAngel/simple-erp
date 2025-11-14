//app\v1\customers\[id]\CustomerDetailPageClient.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface CustomerDetailPageClientProps {
  children: React.ReactNode;
}

export default function CustomerDetailPageClient({ children }: CustomerDetailPageClientProps) {
  const params = useParams();
  const router = useRouter();

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto bg-background text-foreground">
      <Button variant="outline" size="sm" onClick={() => router.push('/Sale/customers')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Customers
      </Button>
      {children}
    </div>
  );
}