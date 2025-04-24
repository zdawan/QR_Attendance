"use client"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Bell,
  Clock,
  Download,
  Globe,
  Lock,
  LogOut,
  Mail,
  Moon,
  Palette,
  QrCode,
  Shield,
  Smartphone,
  Sun,
  User,
} from "lucide-react"

export default function FacultySettings() {
  return (
    <FacultyLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="privacy">Privacy & Security</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Manage your account preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Language</Label>
                    <p className="text-sm text-gray-500">Select your preferred language</p>
                  </div>
                  <Select defaultValue="en">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="ta">Tamil</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                      <SelectItem value="te">Telugu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Time Zone</Label>
                    <p className="text-sm text-gray-500">Set your local time zone</p>
                  </div>
                  <Select defaultValue="asia-kolkata">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select time zone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asia-kolkata">Asia/Kolkata (GMT+5:30)</SelectItem>
                      <SelectItem value="america-new_york">America/New York (GMT-4)</SelectItem>
                      <SelectItem value="europe-london">Europe/London (GMT+1)</SelectItem>
                      <SelectItem value="asia-tokyo">Asia/Tokyo (GMT+9)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Globe className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Location Services</Label>
                    </div>
                    <p className="text-sm text-gray-500">Allow the app to access your location for attendance</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <QrCode className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">QR Code Settings</Label>
                    </div>
                    <p className="text-sm text-gray-500">Set default expiry time for generated QR codes</p>
                  </div>
                  <Select defaultValue="30">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select expiry time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                      <SelectItem value="0">No expiry</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Download className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Export Data</Label>
                    </div>
                    <p className="text-sm text-gray-500">Download your data in CSV format</p>
                  </div>
                  <Button variant="outline">Export</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Management</CardTitle>
              <CardDescription>Manage your account settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <User className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Account Information</Label>
                    </div>
                    <p className="text-sm text-gray-500">Update your account details and profile</p>
                  </div>
                  <Button variant="outline">Edit Profile</Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Lock className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Change Password</Label>
                    </div>
                    <p className="text-sm text-gray-500">Update your password regularly for security</p>
                  </div>
                  <Button variant="outline">Change</Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center text-red-600">
                      <LogOut className="mr-2 h-4 w-4" />
                      <Label className="text-base text-red-600">Sign Out</Label>
                    </div>
                    <p className="text-sm text-gray-500">Sign out from your account</p>
                  </div>
                  <Button variant="destructive">Sign Out</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Manage how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Bell className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Push Notifications</Label>
                    </div>
                    <p className="text-sm text-gray-500">Receive push notifications on your device</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Mail className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Email Notifications</Label>
                    </div>
                    <p className="text-sm text-gray-500">Receive email notifications for important updates</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Smartphone className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">SMS Notifications</Label>
                    </div>
                    <p className="text-sm text-gray-500">Receive SMS notifications for critical alerts</p>
                  </div>
                  <Switch />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-base mb-2 block">Notification Types</Label>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Attendance Updates</Label>
                      <p className="text-sm text-gray-500">Notifications about student attendance</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Class Schedule Changes</Label>
                      <p className="text-sm text-gray-500">Notifications about changes to class schedules</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>System Announcements</Label>
                      <p className="text-sm text-gray-500">Important announcements from administrators</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Report Generation</Label>
                      <p className="text-sm text-gray-500">Notifications when reports are generated</p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Privacy & Security</CardTitle>
              <CardDescription>Manage your privacy and security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Shield className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Two-Factor Authentication</Label>
                    </div>
                    <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
                  </div>
                  <Button variant="outline">Enable</Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Clock className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Session Timeout</Label>
                    </div>
                    <p className="text-sm text-gray-500">Automatically log out after a period of inactivity</p>
                  </div>
                  <Select defaultValue="30">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select timeout" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                      <SelectItem value="0">Never</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Globe className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Location Privacy</Label>
                    </div>
                    <p className="text-sm text-gray-500">Control how your location data is used</p>
                  </div>
                  <Select defaultValue="attendance">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="always">Always Share</SelectItem>
                      <SelectItem value="attendance">Only for Attendance</SelectItem>
                      <SelectItem value="ask">Ask Every Time</SelectItem>
                      <SelectItem value="never">Never Share</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Lock className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Login History</Label>
                    </div>
                    <p className="text-sm text-gray-500">View your recent login activity</p>
                  </div>
                  <Button variant="outline">View History</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance Settings</CardTitle>
              <CardDescription>Customize how the application looks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-base">Theme</Label>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 rounded-full bg-white border-2 border-gray-200"
                    >
                      <Sun className="h-5 w-5 text-yellow-500" />
                      <span className="sr-only">Light</span>
                    </Button>
                    <span className="text-sm">Light</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 rounded-full bg-gray-950 border-2 border-gray-800"
                    >
                      <Moon className="h-5 w-5 text-blue-400" />
                      <span className="sr-only">Dark</span>
                    </Button>
                    <span className="text-sm">Dark</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 rounded-full bg-gradient-to-br from-white to-gray-950 border-2 border-gray-200"
                    >
                      <span className="sr-only">System</span>
                    </Button>
                    <span className="text-sm">System</span>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-base">Color Scheme</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="outline"
                    className="justify-start border-2 border-purple-200 bg-gradient-to-r from-purple-600 to-indigo-600"
                  >
                    <span className="sr-only">Purple</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="justify-start border-2 border-blue-200 bg-gradient-to-r from-blue-600 to-cyan-600"
                  >
                    <span className="sr-only">Blue</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="justify-start border-2 border-green-200 bg-gradient-to-r from-green-600 to-emerald-600"
                  >
                    <span className="sr-only">Green</span>
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center">
                      <Palette className="mr-2 h-4 w-4 text-gray-500" />
                      <Label className="text-base">Custom Accent Color</Label>
                    </div>
                    <p className="text-sm text-gray-500">Choose a custom accent color for the interface</p>
                  </div>
                  <input type="color" defaultValue="#7c3aed" className="h-8 w-8 rounded-md border border-gray-300" />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Font Size</Label>
                    <p className="text-sm text-gray-500">Adjust the text size for better readability</p>
                  </div>
                  <Select defaultValue="medium">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select font size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                      <SelectItem value="xlarge">Extra Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </FacultyLayout>
  )
}
