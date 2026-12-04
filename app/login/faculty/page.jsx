"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getFacultyLoginReadiness } from "./FacultyLoginPolicy";
import { getFacultyLoginModuleStatus } from "./FacultyLoginModuleRegistry";

const facultyLoginPolicy = getFacultyLoginReadiness();
const facultyLoginModules = getFacultyLoginModuleStatus();

export default function FacultyLoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    // Demo credentials
    const demoUsers = [
        {
            email: "faculty@institution.edu",
            password: "faculty123",
            role: "faculty",
        },
    ];
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            // Simulate authentication delay
            await new Promise((resolve) => setTimeout(resolve, 1000));
            // Check credentials against demo users
            const user = demoUsers.find((user) => user.email === email.trim() && user.password === password);
            if (user) {
                localStorage.setItem("user", JSON.stringify({
                    email: user.email,
                    role: user.role,
                    name: "Faculty User",
                }));
                toast({
                    title: "Login successful",
                    description: "Welcome back, Faculty! Opening your dashboard now.",
                });
                // Redirect to dashboard
                router.push("/dashboard");
            }
            else {
                toast({
                    title: "Login failed",
                    description: "Please check your email and password, then try again.",
                    variant: "destructive",
                });
            }
        }
        catch (error) {
            toast({
                title: "Login error",
                description: "An error occurred during login. Please try again.",
                variant: "destructive",
            });
        }
        finally {
            setIsLoading(false);
        }
    };
    return (<div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-50 via-white to-slate-100 p-4">
      <Card className="w-full max-w-md bg-white/95 px-1 shadow-md transition-shadow duration-200 hover:shadow-lg motion-reduce:transition-none sm:px-2">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <Link href="/" className="inline-flex items-center rounded px-1 text-sm text-slate-700 transition-colors duration-200 motion-reduce:transition-none hover:bg-slate-50 hover:text-slate-900" aria-label="Return to the home page">
              <ArrowLeft className="mr-2 h-4 w-4"/>
              Back to home
            </Link>
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-slate-800" aria-hidden="true"/>
            </div>
          </div>
          <CardTitle className="text-2xl tracking-tight">Faculty Account Login</CardTitle>
          <CardDescription id="faculty-login-help" className="text-slate-700 leading-relaxed">
            Enter your email and password to access your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" aria-label="Faculty login form" aria-describedby="faculty-login-help" data-login-role={facultyLoginPolicy.role} data-access-rules={facultyLoginPolicy.access.total} data-login-modules={facultyLoginModules.total} data-login-policy-status={facultyLoginPolicy.routeGuard.supportsRoles ? "ready" : "review"}>
            <div className="space-y-2">
              <Label htmlFor="email" className="font-medium">Faculty email</Label>
              <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" enterKeyHint="next" spellCheck={false} placeholder="faculty@institution.edu" value={email} onChange={(e) => setEmail(e.target.value)} required aria-required="true"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="font-medium">Faculty password</Label>
              <div className="relative rounded-md focus-within:ring-2 focus-within:ring-slate-200">
                <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" enterKeyHint="done" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" required aria-required="true"/>
                <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide faculty password" : "Show faculty password"} title={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true"/> : <Eye className="h-4 w-4" aria-hidden="true"/>}
                </button>
              </div>
            </div>
            <Button type="submit" className="min-h-11 w-full rounded-md transition-colors duration-200 motion-reduce:transition-none" disabled={isLoading} aria-busy={isLoading} aria-live="polite">
              {isLoading ? "Signing in..." : "Login"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4">
          <div className="text-center text-sm text-slate-700" aria-label="Faculty demo credentials">
            <p>Demo Credentials (testing only):</p>
            <p className="select-text font-mono text-xs">Email: faculty@institution.edu</p>
            <p className="select-text font-mono text-xs">Password: faculty123</p>
          </div>
        </CardFooter>
      </Card>
    </div>);
}
// Faculty authentication page with accessible navigation and form controls.
// The page uses the shared dashboard redirect after successful faculty authentication.
// Faculty login keeps authentication feedback visible through the shared toast system.
