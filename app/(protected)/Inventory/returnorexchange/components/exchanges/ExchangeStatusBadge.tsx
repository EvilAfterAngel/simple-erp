// components/exchanges/ExchangeStatusBadge.tsx
import { Badge } from "@/components/ui/badge";

interface ExchangeStatusBadgeProps {
  exchanged: boolean;
  isActive?: boolean;
}

export function ExchangeStatusBadge({ exchanged, isActive = true }: ExchangeStatusBadgeProps) {
  if (!isActive) {
    return <Badge variant="destructive">Deleted</Badge>;
  }
  
  return (
    <Badge variant={exchanged ? "default" : "secondary"}>
      {exchanged ? "Completed" : "Processing"}
    </Badge>
  );
}