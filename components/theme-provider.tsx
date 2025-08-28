// src/components/ui/theme-provider.tsx

"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Custom theme provider to avoid hydration issues with next-themes
export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  const [mounted, setMounted] = React.useState(false);

  // Only enable the theme provider after the component is mounted on the client
  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Don't render the theme provider or children until mounted to prevent SSR hydration mismatch
  if (!mounted) {
    return null;
  }

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
