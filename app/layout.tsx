// app/layout.tsx (Corrected Version)

import { cookies } from "next/headers";
import { Geist } from "next/font/google";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/AuthContext";
import { SidebarProvider } from "@/components/ui/sidebar";
// 1. IMPORT YOUR NEW PROVIDERS COMPONENT
import { Providers } from "./providers"; 

// The sonner Toaster is now in providers.tsx, so we can remove this import
// import { Toaster } from "@/components/ui/sonner"; 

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
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            {/* 2. WRAP YOUR COMPONENT TREE WITH THE PROVIDERS COMPONENT */}
            <Providers>
              <SidebarProvider defaultOpen={defaultOpen}>
                {children}
              </SidebarProvider>
            </Providers>
          </AuthProvider>
          {/* 3. REMOVE THE DUPLICATE TOASTER FROM HERE */}
        </ThemeProvider>
      </body>
    </html>
  );
}