import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { QrCode, Users, BookOpen, BarChart3, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-indigo-100 via-purple-50 to-blue-100">
      <header className="container mx-auto flex h-20 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-2">
          <QrCode className="h-8 w-8 text-indigo-600" />
          <span className="text-xl font-bold text-indigo-600">
            Smart Attendance
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login">
            <Button
              variant="outline"
              className="border-indigo-200 bg-white/50 text-indigo-700 hover:bg-indigo-50"
            >
              Login
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12 md:px-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
            Smart QR-Based Attendance System
          </h1>
          <p className="mx-auto mt-4 max-w-[700px] text-slate-600 md:text-xl">
            A modern, secure, and efficient way to track attendance using QR
            codes and multi-factor verification.
          </p>
        </div>

        <div className="grid w-full max-w-5xl gap-6 md:grid-cols-3">
          <Card className="overflow-hidden border-none bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg">
            <CardContent className="p-6">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold">For Students</h3>
              <p className="mb-4 text-indigo-100">
                Scan QR codes, verify with OTP, and check your attendance
                history with ease.
              </p>
              <Link href="/login/student">
                <Button className="w-full bg-white text-indigo-600 hover:bg-black hover:text-white">
                  Student Login
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-none bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg">
            <CardContent className="p-6">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                <BookOpen className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold">For Faculty</h3>
              <p className="mb-4 text-purple-100">
                Generate QR codes, view real-time attendance, and manage your
                class records.
              </p>
              <Link href="/login/faculty">
                <Button className="w-full bg-white text-purple-600  hover:bg-black hover:text-white">
                  Faculty Login
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-none bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
            <CardContent className="p-6">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                <Shield className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold">For Admin</h3>
              <p className="mb-4 text-blue-100">
                Manage departments, faculty, students, and view comprehensive
                attendance analytics.
              </p>
              <Link href="/login/admin">
                <Button className="w-full bg-white text-blue-600  hover:bg-black hover:text-white">
                  Admin Login
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 grid w-full max-w-5xl gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <QrCode className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-lg font-semibold">QR-Based</h3>
            <p className="text-slate-600">
              Quick and secure attendance marking with dynamic QR codes
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-purple-600">
              <Shield className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-lg font-semibold">Secure</h3>
            <p className="text-slate-600">
              Multi-factor verification with OTP and geolocation
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <BarChart3 className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-lg font-semibold">Analytics</h3>
            <p className="text-slate-600">
              Comprehensive attendance reports and analytics
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-lg font-semibold">User-Friendly</h3>
            <p className="text-slate-600">
              Intuitive interface for students, faculty, and administrators
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t bg-white py-8">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
          <div className="flex items-center gap-2">
            <QrCode className="h-6 w-6 text-indigo-600" />
            <span className="text-lg font-semibold text-indigo-600">
              Smart Attendance
            </span>
          </div>
          <p className="text-center text-sm text-slate-600">
            © {new Date().getFullYear()} Smart Attendance System. All rights
            reserved.
          </p>
          <nav className="flex gap-4 text-sm text-slate-600">
            <Link href="#" className="hover:text-indigo-600 hover:underline">
              About
            </Link>
            <Link href="#" className="hover:text-indigo-600 hover:underline">
              Privacy
            </Link>
            <Link href="#" className="hover:text-indigo-600 hover:underline">
              Contact
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
