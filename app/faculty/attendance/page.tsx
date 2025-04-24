"use client"

import { useState } from "react"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EnhancedQRScanner } from "@/components/enhanced-qr-scanner"
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Filter,
  QrCode,
  Search,
  Upload,
  X,
} from "lucide-react"
import { getClasses, getStudents, getAttendanceByFaculty } from "@/lib/virtual-storage"

export default function FacultyAttendance() {
  const [selectedClass, setSelectedClass] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0])
  const [searchTerm, setSearchTerm] = useState("")
  const [showScanner, setShowScanner] = useState(false)

  const classes = getClasses()
  const facultyClasses = classes.filter((c) => c.facultyId === "F001")
  const students = getStudents()
  const attendanceRecords = getAttendanceByFaculty("F001")

  // Filter students by selected class
  const classStudents = selectedClass
    ? students.filter((student) => classes.find((c) => c.id === selectedClass)?.students.includes(student.id))
    : []

  // Filter students by search term
  const filteredStudents = classStudents.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.id.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Generate dates for the week view
  const generateWeekDates = () => {
    const today = new Date()
    const day = today.getDay() // 0 is Sunday, 1 is Monday, etc.
    const diff = today.getDate() - day + (day === 0 ? -6 : 1) // Adjust to get Monday

    const monday = new Date(today.setDate(diff))
    const weekDates = []

    for (let i = 0; i < 5; i++) {
      // Monday to Friday
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      weekDates.push(date)
    }

    return weekDates
  }

  const weekDates = generateWeekDates()

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  // Check if a student was present on a specific date
  const wasPresent = (studentId: string, date: Date) => {
    const dateStr = date.toISOString().split("T")[0]
    return attendanceRecords.some(
      (record) =>
        record.studentId === studentId && record.date.split("T")[0] === dateStr && record.status === "present",
    )
  }

  // Handle QR scan success
  const handleQRSuccess = (result: string, location?: GeolocationCoordinates) => {
    console.log("QR Scanned:", result)
    console.log("Location:", location)
    setShowScanner(false)
    // Here you would process the QR code data and mark attendance
  }

  return (
    <FacultyLayout>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4 md:mb-0">Attendance Management</h1>
        <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3">
          <Button variant="outline" onClick={() => setShowScanner(true)} className="bg-white">
            <QrCode className="mr-2 h-4 w-4" />
            Scan QR Code
          </Button>
          <Button>
            <Download className="mr-2 h-4 w-4" />
            Export Attendance
          </Button>
        </div>
      </div>

      {showScanner ? (
        <div className="mb-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Scan QR Code</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowScanner(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <CardDescription>Scan a student's QR code to mark attendance</CardDescription>
            </CardHeader>
            <CardContent>
              <EnhancedQRScanner onSuccess={handleQRSuccess} onError={(error) => console.error(error)} />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Select class and date</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="class">Class</Label>
              <Select value={selectedClass || ""} onValueChange={setSelectedClass}>
                <SelectTrigger id="class">
                  <SelectValue placeholder="Select a class" />
                </SelectTrigger>
                <SelectContent>
                  {facultyClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} ({cls.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
            </div>

            <div className="pt-4">
              <Button variant="outline" className="w-full">
                <Filter className="mr-2 h-4 w-4" />
                Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <CardTitle>
                  {selectedClass
                    ? facultyClasses.find((c) => c.id === selectedClass)?.name || "Class Attendance"
                    : "Class Attendance"}
                </CardTitle>
                <CardDescription>
                  {selectedClass
                    ? `${facultyClasses.find((c) => c.id === selectedClass)?.code || ""} • ${filteredStudents.length} students`
                    : "Select a class to view attendance"}
                </CardDescription>
              </div>
              <div className="mt-2 sm:mt-0 w-full sm:w-auto">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                  <Input
                    type="search"
                    placeholder="Search students..."
                    className="pl-8 w-full"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="daily">
              <TabsList className="mb-4">
                <TabsTrigger value="daily">Daily View</TabsTrigger>
                <TabsTrigger value="weekly">Weekly View</TabsTrigger>
              </TabsList>

              <TabsContent value="daily">
                {!selectedClass ? (
                  <div className="text-center py-12">
                    <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No class selected</h3>
                    <p className="mt-1 text-sm text-gray-500">Please select a class to view attendance</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="text-center py-12">
                    <Search className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No students found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {searchTerm ? "Try a different search term" : "This class has no students"}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[50px]">#</TableHead>
                          <TableHead>Student ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredStudents.map((student, index) => (
                          <TableRow key={student.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell>{student.id}</TableCell>
                            <TableCell>{student.name}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={
                                  wasPresent(student.id, new Date(selectedDate))
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-red-50 text-red-700 border-red-200"
                                }
                              >
                                {wasPresent(student.id, new Date(selectedDate)) ? "Present" : "Absent"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" size="icon" className="h-8 w-8 text-green-600">
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" className="h-8 w-8 text-red-600">
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="weekly">
                {!selectedClass ? (
                  <div className="text-center py-12">
                    <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No class selected</h3>
                    <p className="mt-1 text-sm text-gray-500">Please select a class to view attendance</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="text-center py-12">
                    <Search className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No students found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {searchTerm ? "Try a different search term" : "This class has no students"}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <Button variant="outline" size="sm">
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous Week
                      </Button>
                      <h3 className="text-sm font-medium">
                        Week of {formatDate(weekDates[0])} - {formatDate(weekDates[4])}
                      </h3>
                      <Button variant="outline" size="sm">
                        Next Week
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>

                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[50px]">#</TableHead>
                            <TableHead>Student ID</TableHead>
                            <TableHead>Name</TableHead>
                            {weekDates.map((date) => (
                              <TableHead key={date.toISOString()} className="text-center">
                                {formatDate(date)}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredStudents.map((student, index) => (
                            <TableRow key={student.id}>
                              <TableCell className="font-medium">{index + 1}</TableCell>
                              <TableCell>{student.id}</TableCell>
                              <TableCell>{student.name}</TableCell>
                              {weekDates.map((date) => (
                                <TableCell key={date.toISOString()} className="text-center">
                                  {wasPresent(student.id, date) ? (
                                    <Check className="h-5 w-5 text-green-600 mx-auto" />
                                  ) : (
                                    <X className="h-5 w-5 text-red-600 mx-auto" />
                                  )}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-medium text-gray-700 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                <QrCode className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="font-medium text-green-800 mb-1">Scan QR Code</h3>
              <p className="text-sm text-green-600 mb-4">Mark attendance via QR</p>
              <Button
                variant="outline"
                className="border-green-200 text-green-700 hover:bg-green-100"
                onClick={() => setShowScanner(true)}
              >
                Scan Now
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                <Upload className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-medium text-blue-800 mb-1">Manual Entry</h3>
              <p className="text-sm text-blue-600 mb-4">Mark attendance manually</p>
              <Button variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-100">
                Enter Data
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center mb-3">
                <Download className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-medium text-purple-800 mb-1">Export Report</h3>
              <p className="text-sm text-purple-600 mb-4">Download attendance data</p>
              <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-100">
                Export
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-100">
            <CardContent className="p-6 flex flex-col items-center text-center">
              <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center mb-3">
                <Clock className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="font-medium text-amber-800 mb-1">Set Schedule</h3>
              <p className="text-sm text-amber-600 mb-4">Configure attendance times</p>
              <Button variant="outline" className="border-amber-200 text-amber-700 hover:bg-amber-100">
                Configure
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </FacultyLayout>
  )
}
