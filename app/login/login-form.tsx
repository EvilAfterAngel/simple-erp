"use client";

import { useState, useEffect, FormEvent } from "react";
import { EyeIcon, EyeOffIcon, ImageOffIcon } from "lucide-react"; // Import ImageOffIcon
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { API_MEDIA_URL } from "@/config/defaults";
import { Skeleton } from "@/components/ui/skeleton";
import ModeToggle from "@/components/ui/toggle-theme";
import { Checkbox } from "@/components/ui/checkbox";
import { getActiveOrganization } from "../Settings/organization/actions/organization";

// Define your default logo path here
const DEFAULT_LOGIN_LOGO = "/images/default-company-logo.png"; // Adjust path as needed

export function LoginForm() {
    const { isAuthenticated, login } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [isFetchingLogo, setIsFetchingLogo] = useState<boolean>(true);
    const [logoFetchFailed, setLogoFetchFailed] = useState<boolean>(false); // New state for logo fetch failure
    const [rememberMe, setRememberMe] = useState<boolean>(false);

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/clockIn");
        }
    }, [isAuthenticated, router]);

    useEffect(() => {
        // Check if there are saved credentials in localStorage
        const savedEmail = localStorage.getItem("rememberedEmail");
        const savedPassword = localStorage.getItem("rememberedPassword");

        if (savedEmail && savedPassword) {
            setEmail(savedEmail);
            setPassword(savedPassword);
            setRememberMe(true);
        }

        const fetchLogo = async () => {
            try {
                const organization = await getActiveOrganization();
                if (organization?.logo) {
                    setLogoUrl(`${API_MEDIA_URL}${organization.logo}`);
                    setLogoFetchFailed(false); // Reset on success
                } else {
                    // Organization has no logo, use default
                    console.warn("Organization has no logo. Using default login image.");
                    setLogoUrl(DEFAULT_LOGIN_LOGO);
                    setLogoFetchFailed(false); // Not a fetch error, just no logo provided
                }
            } catch (error) {
                // This block executes if getActiveOrganization() itself throws an error
                console.error("Failed to fetch organization logo:", error);
                setFormError("Failed to load organization logo. Please try again later.");
                setLogoUrl(null); // Clear logoUrl so ImageOffIcon can be shown
                setLogoFetchFailed(true); // Set flag to indicate fetch failure
            } finally {
                setIsFetchingLogo(false);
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

        setLoading(true);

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
            setLoading(false);
        }
    };

    return (
        <Card className="mx-auto max-w-sm relative bg-card text-card-foreground">
            <CardHeader className="text-center">
                {isFetchingLogo ? (
                    // Skeleton for loading state, matching final image dimensions
                    <Skeleton className="mx-auto mb-4 h-26 w-36 rounded-md bg-muted" />
                ) : logoFetchFailed ? (
                    // Display ImageOffIcon if logo fetch failed
                    <div className="mx-auto mb-4 flex items-center justify-center h-26 w-36 rounded-md bg-muted text-muted-foreground">
                        <ImageOffIcon className="h-12 w-12" />
                    </div>
                ) : (
                    // Display fetched logo or default logo with dark mode classes
                    <Image
                        src={logoUrl || DEFAULT_LOGIN_LOGO} // Fallback to default, though logoUrl should be set
                        alt="Organization Logo"
                        width={144}
                        height={104}
                        className="mx-auto mb-4 h-26 w-36 object-contain dark:invert dark:brightness-0 dark:hue-rotate-180" // Add this line
                        unoptimized
                    />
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
                        disabled={loading || !email || !password}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </Button>
                </form>
            </CardContent>
            <div className="absolute left-1 bottom-1 pt-0">
                <ModeToggle />
            </div>
        </Card>
    );
}