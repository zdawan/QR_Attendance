"use client"

import type React from "react"
import { useState } from "react"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { AtSign, Building, Calendar, Edit, GraduationCap, Key, Phone, Save, User } from "lucide-react"
import { getFacultyById } from "@/lib/virtual-storage"

export default function FacultyProfile() {
  const [isEditing, setIsEditing] = useState(false)

  // Get faculty data
  const faculty = getFacultyById("F001")

  // Form state
  const [formData, setFormData] = useState({
    name: faculty?.name || "",
    email: faculty?.email || "",
    phone: "9876543210",
    department: faculty?.department || "",
    designation: "Assistant Professor",
    joinDate: "2018-06-15",
    qualification: "Ph.D in Computer Science",
    specialization: "Database Systems, Machine Learning",
    bio: "Experienced faculty member with expertise in database systems and machine learning. Published several research papers in international journals.",
  })

  // Handle form input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // In a real app, you would save the data to the server
    setIsEditing(false)
  }

  return (
    <FacultyLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
        <Button onClick={() => setIsEditing(!isEditing)} variant={isEditing ? "outline" : "default"}>
          {isEditing ? (
            <>Cancel</>
          ) : (
            <>
              <Edit className="mr-2 h-4 w-4" />
              Edit Profile
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center">
                <Avatar className="h-32 w-32 mb-4">
                  <AvatarImage src="/placeholder.svg?height=128&width=128" alt="Faculty" />
                  <AvatarFallback className="text-2xl bg-purple-200 text-purple-800">RK</AvatarFallback>
                </Avatar>
                <h2 className="text-xl font-bold text-gray-900">{faculty?.name}</h2>
                <p className="text-gray-500">{faculty?.department}</p>
                <div className="mt-2">
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    Faculty
                  </Badge>
                </div>

                <Separator className="my-4" />

                <div className="w-full space-y-3">
                  <div className="flex items-center text-sm">
                    <AtSign className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-gray-600">{faculty?.email}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Phone className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-gray-600">+91 9876543210</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Building className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-gray-600">{faculty?.department}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <GraduationCap className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-gray-600">Ph.D in Computer Science</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-gray-600">Joined: June 15, 2018</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Security</CardTitle>
              <CardDescription>Manage your account security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Key className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Password</span>
                  </div>
                  <Button variant="ghost" size="sm">
                    Change
                  </Button>
                </div>
                <div className="text-xs text-gray-500">Last changed: 3 months ago</div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <AtSign className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Email Verification</span>
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    Verified
                  </Badge>
                </div>
                <div className="text-xs text-gray-500">Your email has been verified</div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Phone className="mr-2 h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Phone Verification</span>
                  </div>
                  <Button variant="ghost" size="sm">
                    Verify
                  </Button>
                </div>
                <div className="text-xs text-gray-500">Add an extra layer of security</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                {isEditing ? "Edit your profile information below" : "View and manage your profile information"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="personal">
                <TabsList className="mb-4">
                  <TabsTrigger value="personal">Personal Info</TabsTrigger>
                  <TabsTrigger value="academic">Academic Info</TabsTrigger>
                </TabsList>

                <TabsContent value="personal">
                  <form onSubmit={handleSubmit}>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Full Name</Label>
                          <div className="relative">
                            <User className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                            <Input
                              id="name"
                              name="name"
                              placeholder="Full Name"
                              className="pl-8"
                              value={formData.name}
                              onChange={handleChange}
                              readOnly={!isEditing}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="email">Email Address</Label>
                          <div className="relative">
                            <AtSign className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                            <Input
                              id="email"
                              name="email"
                              type="email"
                              placeholder="Email Address"
                              className="pl-8"
                              value={formData.email}
                              onChange={handleChange}
                              readOnly={!isEditing}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone Number</Label>
                          <div className="relative">
                            <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                            <Input
                              id="phone"
                              name="phone"
                              placeholder="Phone Number"
                              className="pl-8"
                              value={formData.phone}
                              onChange={handleChange}
                              readOnly={!isEditing}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="department">Department</Label>
                          <div className="relative">
                            <Building className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                            <Input
                              id="department"
                              name="department"
                              placeholder="Department"
                              className="pl-8"
                              value={formData.department}
                              onChange={handleChange}
                              readOnly={!isEditing}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="bio">Bio</Label>
                        <textarea
                          id="bio"
                          name="bio"
                          placeholder="Tell us about yourself"
                          className={`w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ${!isEditing ? "opacity-70" : ""}`}
                          value={formData.bio}
                          onChange={handleChange}
                          readOnly={!isEditing}
                        />
                      </div>

                      {isEditing && (
                        <div className="flex justify-end">
                          <Button type="submit">
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                          </Button>
                        </div>
                      )}
                    </div>
                  </form>
                </TabsContent>

                <TabsContent value="academic">
                  <form onSubmit={handleSubmit}>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="designation">Designation</Label>
                          <Input
                            id="designation"
                            name="designation"
                            placeholder="Designation"
                            value={formData.designation}
                            onChange={handleChange}
                            readOnly={!isEditing}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="joinDate">Join Date</Label>
                          <Input
                            id="joinDate"
                            name="joinDate"
                            type="date"
                            value={formData.joinDate}
                            onChange={handleChange}
                            readOnly={!isEditing}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="qualification">Qualification</Label>
                          <Input
                            id="qualification"
                            name="qualification"
                            placeholder="Highest Qualification"
                            value={formData.qualification}
                            onChange={handleChange}
                            readOnly={!isEditing}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="specialization">Specialization</Label>
                          <Input
                            id="specialization"
                            name="specialization"
                            placeholder="Areas of Specialization"
                            value={formData.specialization}
                            onChange={handleChange}
                            readOnly={!isEditing}
                          />
                        </div>
                      </div>

                      {isEditing && (
                        <div className="flex justify-end">
                          <Button type="submit">
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                          </Button>
                        </div>
                      )}
                    </div>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
            <CardFooter className="border-t pt-6">
              <p className="text-xs text-gray-500">Last updated: {new Date().toLocaleDateString()}</p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </FacultyLayout>
  )
}
