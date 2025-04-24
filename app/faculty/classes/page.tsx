"use client"

import { useState } from "react"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BookOpen,
  Calendar,
  Clock,
  Download,
  Edit,
  MoreHorizontal,
  Plus,
  QrCode,
  Search,
  Trash2,
  Upload,
  Users,
} from "lucide-react"
import { getClasses, getStudents } from "@/lib/virtual-storage"

export default function FacultyClasses() {
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddClassOpen, setIsAddClassOpen] = useState(false)

  const classes = getClasses()
  const facultyClasses = classes.filter((c) => c.facultyId === "F001")
  const students = getStudents()

  const filteredClasses = facultyClasses.filter(
    (cls) =>
      cls.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.code.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Sample class schedule data
  const scheduleData = [
    {
      day: "Monday",
      classes: [
        { id: "CS101", name: "Database Management", time: "10:00 AM - 11:30 AM", room: "CS-101" },
        { id: "CS102", name: "Data Structures", time: "01:30 PM - 03:00 PM", room: "CS-203" },
      ],
    },
    {
      day: "Tuesday",
      classes: [{ id: "CS103", name: "Computer Networks", time: "09:00 AM - 10:30 AM", room: "CS-102" }],
    },
    {
      day: "Wednesday",
      classes: [
        { id: "CS101", name: "Database Management", time: "10:00 AM - 11:30 AM", room: "CS-101" },
        { id: "CS104", name: "Operating Systems", time: "02:00 PM - 03:30 PM", room: "CS-205" },
      ],
    },
    {
      day: "Thursday",
      classes: [
        { id: "CS103", name: "Computer Networks", time: "09:00 AM - 10:30 AM", room: "CS-102" },
        { id: "CS102", name: "Data Structures", time: "01:30 PM - 03:00 PM", room: "CS-203" },
      ],
    },
    {
      day: "Friday",
      classes: [{ id: "CS104", name: "Operating Systems", time: "02:00 PM - 03:30 PM", room: "CS-205" }],
    },
  ]

  return (
    <FacultyLayout>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4 md:mb-0">My Classes</h1>
        <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
            <Input
              type="search"
              placeholder="Search classes..."
              className="pl-8 w-full sm:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button onClick={() => setIsAddClassOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Class
          </Button>
        </div>
      </div>

      <Tabs defaultValue="grid" className="mb-6">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-700">Class List</h2>
          <TabsList>
            <TabsTrigger value="grid">Grid</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="grid" className="mt-4">
          {filteredClasses.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">No classes found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? "Try a different search term" : "Start by adding a new class"}
              </p>
              <div className="mt-6">
                <Button onClick={() => setIsAddClassOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Class
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredClasses.map((cls) => (
                <Card
                  key={cls.id}
                  className="overflow-hidden border-gray-200 hover:border-purple-300 transition-colors"
                >
                  <CardHeader className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{cls.name}</CardTitle>
                        <CardDescription className="text-purple-100">
                          {cls.code} • {cls.department}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
                            <MoreHorizontal className="h-5 w-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>
                            <QrCode className="mr-2 h-4 w-4" />
                            Generate QR Code
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Class
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Users className="mr-2 h-4 w-4" />
                            Manage Students
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Class
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center text-sm">
                        <Users className="mr-2 h-4 w-4 text-gray-500" />
                        <span>{cls.students.length} Students</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Clock className="mr-2 h-4 w-4 text-gray-500" />
                        <span>Mon, Wed • 10:00 AM - 11:30 AM</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Calendar className="mr-2 h-4 w-4 text-gray-500" />
                        <span>Room CS-101</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="bg-gray-50 p-4 flex justify-between">
                    <Button variant="outline" size="sm">
                      <Users className="mr-2 h-4 w-4" />
                      View Students
                    </Button>
                    <Button size="sm">
                      <QrCode className="mr-2 h-4 w-4" />
                      Generate QR
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="schedule" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-200">
                {scheduleData.map((day) => (
                  <div key={day.day} className="p-4">
                    <h3 className="text-md font-medium text-gray-900 mb-3">{day.day}</h3>
                    <div className="space-y-3">
                      {day.classes.map((cls) => (
                        <div
                          key={`${day.day}-${cls.id}`}
                          className="flex items-center p-3 rounded-lg bg-gray-50 border border-gray-100"
                        >
                          <div className="mr-4 flex-shrink-0 h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                            <BookOpen className="h-5 w-5 text-indigo-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{cls.name}</p>
                            <div className="flex flex-wrap items-center text-xs text-gray-500">
                              <span>{cls.time}</span>
                              <span className="mx-1">•</span>
                              <span>Room {cls.room}</span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon">
                            <QrCode className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      {day.classes.length === 0 && <p className="text-sm text-gray-500 italic">No classes scheduled</p>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-8">
        <h2 className="text-lg font-medium text-gray-700 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                <QrCode className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="font-medium text-green-800 mb-1">Generate QR Code</h3>
              <p className="text-sm text-green-600 mb-4">Create QR codes for attendance</p>
              <Button variant="outline" className="border-green-200 text-green-700 hover:bg-green-100">
                Generate
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                <Upload className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-medium text-blue-800 mb-1">Import Students</h3>
              <p className="text-sm text-blue-600 mb-4">Bulk upload student data</p>
              <Button variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-100">
                Import
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center mb-3">
                <Download className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-medium text-purple-800 mb-1">Export Attendance</h3>
              <p className="text-sm text-purple-600 mb-4">Download attendance reports</p>
              <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-100">
                Export
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center mb-3">
                <Calendar className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="font-medium text-amber-800 mb-1">Schedule Class</h3>
              <p className="text-sm text-amber-600 mb-4">Create or update class schedule</p>
              <Button variant="outline" className="border-amber-200 text-amber-700 hover:bg-amber-100">
                Schedule
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Class Dialog */}
      <Dialog open={isAddClassOpen} onOpenChange={setIsAddClassOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Class</DialogTitle>
            <DialogDescription>Create a new class and assign students to it.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="className" className="text-right">
                Class Name
              </Label>
              <Input id="className" placeholder="e.g. Database Management" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="classCode" className="text-right">
                Class Code
              </Label>
              <Input id="classCode" placeholder="e.g. CS101" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="department" className="text-right">
                Department
              </Label>
              <Input id="department" placeholder="e.g. Computer Science" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="schedule" className="text-right">
                Schedule
              </Label>
              <Input id="schedule" placeholder="e.g. Mon, Wed 10:00 AM - 11:30 AM" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="room" className="text-right">
                Room
              </Label>
              <Input id="room" placeholder="e.g. CS-101" className="col-span-3" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddClassOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setIsAddClassOpen(false)}>Create Class</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FacultyLayout>
  )
}
