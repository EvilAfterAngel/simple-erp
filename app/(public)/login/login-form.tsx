"use client";

import { useState, useEffect, FormEvent } from "react";
import { EyeIcon, EyeOffIcon, ImageOffIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { API_MEDIA_URL } from "@/config/defaults";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { ModeToggle } from "@/components/ui/toggle-theme";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";



const DEFAULT_LOGIN_LOGO = "/images/default-company-logo.png";
const getFullLogoUrl = (logoPath: string | undefined): string | null => {
    if (!logoPath) return null;
    if (logoPath.startsWith('http')) return logoPath;
    const baseUrl = API_MEDIA_URL.endsWith('/') ? API_MEDIA_URL : `${API_MEDIA_URL}/`;
    const cleanPath = logoPath.startsWith('/') ? logoPath.slice(1) : logoPath;
    return `${baseUrl}${cleanPath}`;
};


export function LoginForm() {
    const { isAuthenticated, login } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loginLoading, setLoginLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [logoLoading, setLogoLoading] = useState<boolean>(true);
    const [rememberMe, setRememberMe] = useState<boolean>(false);

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/");
        }
    }, [isAuthenticated, router]);

    useEffect(() => {
        const savedEmail = localStorage.getItem("rememberedEmail");
        const savedPassword = localStorage.getItem("rememberedPassword");

        if (savedEmail && savedPassword) {
            setEmail(savedEmail);
            setPassword(savedPassword);
            setRememberMe(true);
        }
        
        const fetchLogo = async () => {
        setLogoLoading(true);
        try {
            // Fetch from your NEW Next.js API route
            const response = await fetch('/api/public-organization');
            if (!response.ok) {
                throw new Error('Failed to fetch logo');
            }
            const organization = await response.json();
            setLogoUrl(organization?.logo ? getFullLogoUrl(organization.logo) : DEFAULT_LOGIN_LOGO);
        } catch (error) {
            console.error("Failed to fetch public organization logo:", error);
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
            if (rememberMe) {
                localStorage.setItem("rememberedEmail", email);
                localStorage.setItem("rememberedPassword", password);
            } else {
                localStorage.removeItem("rememberedEmail");
                localStorage.removeItem("rememberedPassword");
            }
            router.replace("/");
        } catch (error) {
            setFormError("Login failed. Please check your credentials.");
        } finally {
            setLoginLoading(false);
        }
    };

    const finalLogoSrc = logoUrl || DEFAULT_LOGIN_LOGO;

    return (
        // We use a relative container to position the theme toggles
        <div className="relative min-h-screen flex items-center justify-center">
            
            {/* --- THEME TOGGLES CONTAINER --- */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
                <ThemeSwitcher />
                <ModeToggle />
            </div>

            <Card className="mx-auto max-w-sm w-full bg-card text-card-foreground">
                <CardHeader className="text-center">
                    {logoLoading ? (
                        <Skeleton className="mx-auto mb-4 h-24 w-36 rounded-md bg-muted" />
                    ) : (
                        <div className="mx-auto mb-4 h-24 w-36">
                            {finalLogoSrc === DEFAULT_LOGIN_LOGO ? (
                                <div className="flex items-center justify-center h-full w-full rounded-md bg-muted text-muted-foreground">
                                    <ImageOffIcon className="h-12 w-12" />
                                </div>
                            ) : (
                                <Image
                                    src={finalLogoSrc} 
                                    alt="Organization Logo"
                                    width={144}
                                    height={96}
                                    className="object-contain h-full w-full dark:invert dark:brightness-0 dark:hue-rotate-180"
                                    unoptimized
                                    priority
                                    onError={() => setLogoUrl(DEFAULT_LOGIN_LOGO)}
                                />
                            )}
                        </div>
                    )}
                    <CardTitle className="text-2xl">Login</CardTitle>
                    <CardDescription className="text-muted-foreground">
                        Enter your credentials to access your account.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="grid gap-4">
                        {formError && (
                            <div className="text-sm text-center text-destructive">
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
                                className="absolute right-2 top-7 h-7 w-7"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Toggle password visibility"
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
            </Card>
        </div>
    );
}