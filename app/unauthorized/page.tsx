"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowLeft, Home } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation"; // 1. Import useRouter
import { useEffect, useState } from "react";

export default function UnauthorizedPage() {
  const router = useRouter(); // 2. Get the router instance
  const [canGoBack, setCanGoBack] = useState(false);

  // 3. Check if there's a history to go back to after the component mounts
  useEffect(() => {
    // window.history.length > 2 is a good way to check if the user
    // has navigated within the site before landing here.
    if (window.history.length > 2) {
      setCanGoBack(true);
    }
  }, []);

  // 4. Create a handler that intelligently decides where to go
  const handleGoBack = () => {
    if (canGoBack) {
      router.back(); // Go to the previous page in history
    } else {
      router.push('/'); // Fallback to the homepage if no history exists
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
      <div className="w-full max-w-2xl mx-auto">
        <Card className="bg-muted/50 text-foreground">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-red-100 p-4 dark:bg-red-900/20">
                <AlertTriangle className="h-12 w-12 text-red-600 dark:text-red-400" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Access Denied</CardTitle>
            <CardDescription className="text-lg mt-2">
              You don't have permission to access this page
            </CardDescription>
          </CardHeader>
          
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              The page you are trying to access requires special permissions or you may need to sign in with a different account.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 dark:bg-yellow-900/20 dark:border-yellow-800">
              <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                If you believe this is an error, please contact your system administrator.
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex justify-center gap-4 py-6">
            {/* 5. Update the "Go Back" button to use the new handler */}
            <Button onClick={handleGoBack} variant="outline" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </Button>
            
            <Button asChild>
              <Link href="/" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                Return Home
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}