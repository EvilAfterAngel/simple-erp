// app/layout.tsx

import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// Theme and Auth Providers
import { ThemeProvider } from "@/components/app-theme-provider";
import { AuthProvider } from "@/context/AuthContext";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Providers } from "./providers"; // TanStack Query, etc.

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* 1. AuthProvider is the top-level logic source */}
          <AuthProvider>
            {/* 2. Providers (React Query) sits inside Auth */}
            <Providers>
              {/* 3. SidebarProvider handles the UI layout state */}
              <SidebarProvider defaultOpen={defaultOpen}>
                {children}
              </SidebarProvider>
            </Providers>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}