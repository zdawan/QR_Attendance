"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
export function LoginForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    // Demo credentials
    const demoUsers = [
        { email: "faculty@institution.edu", password: "faculty123", role: "faculty" },
        { email: "admin@institution.edu", password: "admin123", role: "admin" },
    ];
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            // Simulate authentication delay
            await new Promise((resolve) => setTimeout(resolve, 1000));
            // Check credentials against demo users
            const user = demoUsers.find((user) => user.email === email && user.password === password);
            if (user) {
                // Store user data in localStorage (in a real app, this would be a secure HTTP-only cookie)
                localStorage.setItem("user", JSON.stringify({
                    email: user.email,
                    role: user.role,
                    name: user.role === "admin" ? "Admin User" : "Faculty User",
                }));
                toast({
                    title: "Login successful",
                    description: `Welcome back, ${user.role === "admin" ? "Admin" : "Faculty"}!`,
                });
                // Redirect to dashboard
                router.push("/dashboard");
            }
            else {
                toast({
                    title: "Login failed",
                    description: "Invalid email or password. Try the demo credentials.",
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
    return (<form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" placeholder="faculty@institution.edu" value={email} onChange={(e) => setEmail(e.target.value)} required/>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required/>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "Logging in..." : "Login"}
      </Button>

      <div className="mt-4 text-center text-sm text-slate-600">
        <p>Demo Credentials:</p>
        <p>Faculty: faculty@institution.edu / faculty123</p>
        <p>Admin: admin@institution.edu / admin123</p>
      </div>
    </form>);
}
