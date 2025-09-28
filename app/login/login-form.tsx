"use client";

import { useState, useEffect, FormEvent } from "react";
import { EyeIcon, EyeOffIcon, ImageOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { API_MEDIA_URL } from "@/config/defaults";
import { Skeleton } from "@/components/ui/skeleton";
import ModeToggle from "@/components/ui/toggle-theme";
import { Checkbox } from "@/components/ui/checkbox";
// Assuming this is the new function from the previous step
import { getPublicOrganization } from "../Settings/organization/actions/organization"; 

// Define your default logo path here
const DEFAULT_LOGIN_LOGO = "/images/default-company-logo.png"; // Adjust path as needed

// Helper to construct the full URL from the backend path
const getFullLogoUrl = (logoPath: string | undefined): string | null => {
    if (!logoPath) return null;
    
    // Check if the path is already a full URL (e.g., from Django dev server)
    if (logoPath.startsWith('http://') || logoPath.startsWith('https://')) {
        return logoPath;
    }
    
    // If it's a relative path, prepend the media URL.
    // Ensure API_MEDIA_URL ends with a slash if logoPath doesn't start with one.
    const baseUrl = API_MEDIA_URL.endsWith('/') ? API_MEDIA_URL : `${API_MEDIA_URL}/`;
    const cleanPath = logoPath.startsWith('/') ? logoPath.slice(1) : logoPath;
    
    return `${baseUrl}${cleanPath}`;
};


export function LoginForm() {
    const { isAuthenticated, login } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loginLoading, setLoginLoading] = useState<boolean>(false); // Renamed from 'loading'
    const [formError, setFormError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    
    // Combined and simplified logo states
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [logoLoading, setLogoLoading] = useState<boolean>(true); // Combined 'isFetchingLogo' and 'isLoading'
    const [rememberMe, setRememberMe] = useState<boolean>(false);


    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/clockIn");
        }
    }, [isAuthenticated, router]);

    useEffect(() => {
        // --- Remember Me Logic ---
        const savedEmail = localStorage.getItem("rememberedEmail");
        const savedPassword = localStorage.getItem("rememberedPassword");

        if (savedEmail && savedPassword) {
            setEmail(savedEmail);
            setPassword(savedPassword);
            setRememberMe(true);
        }

        // --- Logo Fetch Logic ---
        const fetchLogo = async () => {
            setLogoLoading(true);
            try {
                const organization = await getPublicOrganization();
                if (organization?.logo) {
                    // Correctly process the logo URL from the backend
                    const fullUrl = getFullLogoUrl(organization.logo);
                    setLogoUrl(fullUrl);
                } else {
                    console.warn("Public organization or its logo not found.");
                    setLogoUrl(DEFAULT_LOGIN_LOGO); // Use the local default if not found
                }
            } catch (error) {
                console.error("Failed to fetch public organization logo:", error);
                // On any fetch error, fall back to the local default logo
                setLogoUrl(DEFAULT_LOGIN_LOGO); 
            } finally {
                setLogoLoading(false);
            }
        };

        fetchLogo();
    }, []);

    const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        if (!email || !password) {
            setFormError("Email and password are required.");
            return;
        }

        setLoginLoading(true);

        try {
            await login(email, password);

            // Save to localStorage if "Remember Me" is checked
            if (rememberMe) {
                localStorage.setItem("rememberedEmail", email);
                localStorage.setItem("rememberedPassword", password);
            } else {
                // Clear saved credentials if "Remember Me" is not checked
                localStorage.removeItem("rememberedEmail");
                localStorage.removeItem("rememberedPassword");
            }

            router.replace("/");
        } catch (error) {
            console.error("Login failed:", error);
            setFormError(
                "Login failed. Please check your credentials and try again."
            );
        } finally {
            setLoginLoading(false);
        }
    };

    // Determine the final source for the Image component
    const finalLogoSrc = logoUrl || DEFAULT_LOGIN_LOGO;

    // Check if the logo source is the default local one, 
    // which also acts as the fallback for failed fetches.
    const isLocalDefaultLogo = finalLogoSrc === DEFAULT_LOGIN_LOGO;

    // If logo fetch failed and we're falling back to the local default, 
    // check if we want to show the 'ImageOffIcon' instead of the local default image.
    const shouldShowImageOffIcon = !logoLoading && isLocalDefaultLogo && logoUrl === DEFAULT_LOGIN_LOGO;

    return (
        <Card className="mx-auto max-w-sm relative bg-card text-card-foreground">
            <CardHeader className="text-center">
                {logoLoading ? (
                    // 1. Skeleton while loading
                    <Skeleton className="mx-auto mb-4 h-26 w-36 rounded-md bg-muted" />
                ) : (
                    // 2. Display fetched logo or default
                    <div className="mx-auto mb-4 h-26 w-36">
                        {shouldShowImageOffIcon ? (
                             // Display ImageOffIcon if logo fetch failed and we're falling back
                            <div className="flex items-center justify-center h-full w-full rounded-md bg-muted text-muted-foreground">
                                <ImageOffIcon className="h-12 w-12" />
                            </div>
                        ) : (
                            // Display fetched logo or the local default logo
                            <Image
                                src={finalLogoSrc} 
                                alt="Organization Logo"
                                width={144}
                                height={104}
                                className="object-contain h-full w-full dark:invert dark:brightness-0 dark:hue-rotate-180"
                                unoptimized
                                // Use priority for the login page main logo
                                priority
                            />
                        )}
                    </div>
                )}
                <CardTitle className="text-2xl">Login</CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your email and password to access your account.
                </CardDescription>
            </CardHeader>
            <CardContent className="relative pb-12">
                <form onSubmit={handleLogin} className="grid gap-4">
                    {formError && (
                        <div className="text-red-600 text-sm text-center">
                            {formError}
                        </div>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="example@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="bg-background border-input text-foreground focus-visible:ring-ring"
                        />
                    </div>
                    <div className="grid gap-2 relative">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="bg-background border-input text-foreground focus-visible:ring-ring"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-2 top-7 hover:bg-accent focus:bg-accent"
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? (
                                <EyeOffIcon className="h-5 w-5 text-muted-foreground" />
                            ) : (
                                <EyeIcon className="h-5 w-5 text-muted-foreground" />
                            )}
                        </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="rememberMe"
                            checked={rememberMe}
                            onCheckedChange={(checked) => setRememberMe(!!checked)}
                        />
                        <Label htmlFor="rememberMe" className="cursor-pointer">Remember me</Label>
                    </div>
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={loginLoading || !email || !password}
                    >
                        {loginLoading ? "Logging in..." : "Login"}
                    </Button>
                </form>
            </CardContent>
            <div className="absolute left-1 bottom-1 pt-0">
                <ModeToggle />
            </div>
        </Card>
    );
}