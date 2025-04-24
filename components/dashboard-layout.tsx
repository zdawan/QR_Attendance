"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Calendar,
  Clock,
  LogOut,
  QrCode,
  Settings,
  Users,
  BookOpen,
  Building,
  Home,
  Upload,
  FileText,
  Bell,
  Search,
  Menu,
  X,
  User,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { SidebarInset } from "@/components/ui/sidebar"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"

interface DashboardLayoutProps {
  children: React.ReactNode
  user: {
    name: string
    email: string
    role: string
  }
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [activeItem, setActiveItem] = useState("overview")
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState(3)

  const handleLogout = () => {
    localStorage.removeItem("user")
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    })
    router.push("/")
  }

  const isAdmin = user.role === "admin"
  const isFaculty = user.role === "faculty"

  // Define menu items based on user role
  const menuItems = [
    { id: "overview", label: "Dashboard", icon: Home, path: "/dashboard", color: "text-indigo-500" },
    {
      id: "qr-generator",
      label: "QR Generator",
      icon: QrCode,
      path: "/dashboard/qr-generator",
      color: "text-purple-500",
    },
    { id: "classes", label: "Classes", icon: Calendar, path: "/dashboard/classes", color: "text-blue-500" },
    {
      id: "manage-classes",
      label: "Manage Classes",
      icon: BookOpen,
      path: "/dashboard/classes/manage",
      color: "text-cyan-500",
    },
    { id: "students", label: "Students", icon: Users, path: "/dashboard/students", color: "text-teal-500" },
    {
      id: "manage-students",
      label: "Manage Students",
      icon: Users,
      path: "/dashboard/students/manage",
      color: "text-green-500",
    },
    ...(isAdmin
      ? [
          {
            id: "departments",
            label: "Departments",
            icon: Building,
            path: "/dashboard/departments",
            color: "text-amber-500",
          },
        ]
      : []),
    { id: "attendance", label: "Attendance", icon: Clock, path: "/dashboard/attendance", color: "text-orange-500" },
    { id: "reports", label: "Reports", icon: FileText, path: "/dashboard/reports", color: "text-red-500" },
    { id: "bulk-upload", label: "Bulk Upload", icon: Upload, path: "/dashboard/bulk-upload", color: "text-pink-500" },
    { id: "settings", label: "Settings", icon: Settings, path: "/dashboard/settings", color: "text-gray-500" },
  ]

  // Effect to close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [router.pathname])

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-slate-50">
        {/* Mobile menu overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />
        )}

        {/* Mobile menu */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-64 transform bg-white shadow-lg transition-transform duration-300 ease-in-out md:hidden ${
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <QrCode className="h-6 w-6 text-indigo-600" />
              <span className="text-lg font-semibold text-indigo-600">Smart Attendance</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>
          <div className="flex flex-col p-4">
            <div className="mb-6 flex items-center gap-3 border-b pb-4">
              <Avatar className="h-10 w-10 bg-indigo-100 text-indigo-600">
                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{user.name}</p>
                <p className="text-xs text-slate-500 capitalize">{user.role}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    activeItem === item.id
                      ? "bg-indigo-50 font-medium text-indigo-600"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  onClick={() => {
                    setActiveItem(item.id)
                    router.push(item.path)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  <item.icon className={`h-5 w-5 ${item.color}`} />
                  <span>{item.label}</span>
                </button>
              ))}
              <button
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={handleLogout}
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Desktop sidebar */}
        <Sidebar className="hidden md:flex" variant="floating">
          <SidebarHeader className="flex h-16 items-center border-b px-6">
            <div className="flex items-center gap-2">
              <QrCode className="h-6 w-6 text-indigo-600" />
              <span className="text-lg font-semibold text-indigo-600">Smart Attendance</span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={activeItem === item.id}
                    onClick={() => {
                      setActiveItem(item.id)
                      router.push(item.path)
                    }}
                    tooltip={item.label}
                  >
                    <item.icon className={`h-5 w-5 ${activeItem === item.id ? "text-indigo-600" : item.color}`} />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="border-t p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 bg-indigo-100 text-indigo-600">
                  <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-white px-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)} className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
              <SidebarTrigger className="hidden md:flex" />
              <div className="ml-0 md:ml-4">
                <h1 className="text-xl font-semibold text-slate-800">
                  {menuItems.find((item) => item.id === activeItem)?.label || "Dashboard"}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative hidden md:block">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search..."
                  className="w-[200px] rounded-full border-slate-200 bg-slate-50 pl-8 text-sm focus-visible:ring-indigo-500 lg:w-[300px]"
                />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5 text-slate-500" />
                    {notifications > 0 && (
                      <Badge
                        className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-indigo-600 p-0"
                        variant="secondary"
                      >
                        {notifications}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[300px]">
                  <div className="flex items-center justify-between p-2">
                    <p className="text-sm font-medium">Notifications</p>
                    <Button variant="ghost" size="sm" className="h-auto p-1 text-xs text-indigo-600">
                      Mark all as read
                    </Button>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto">
                    <DropdownMenuItem className="flex flex-col items-start p-3 hover:bg-slate-50">
                      <div className="flex w-full items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                          <Users className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">New student registered</p>
                          <p className="text-xs text-slate-500">10 minutes ago</p>
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="flex flex-col items-start p-3 hover:bg-slate-50">
                      <div className="flex w-full items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-600">
                          <Clock className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Attendance report ready</p>
                          <p className="text-xs text-slate-500">1 hour ago</p>
                        </div>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="flex flex-col items-start p-3 hover:bg-slate-50">
                      <div className="flex w-full items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                          <Bell className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">System update completed</p>
                          <p className="text-xs text-slate-500">Yesterday</p>
                        </div>
                      </div>
                    </DropdownMenuItem>
                  </div>
                  <div className="border-t p-2">
                    <Button variant="ghost" size="sm" className="w-full justify-center text-indigo-600">
                      View all notifications
                    </Button>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8 bg-indigo-100 text-indigo-600">
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => router.push("/dashboard/profile")}>
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
