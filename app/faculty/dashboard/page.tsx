"use client"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { BookOpen, Calendar, CheckCircle2, Clock, Users } from "lucide-react"
import { getClasses, getAttendanceByFaculty } from "@/lib/virtual-storage"

// Sample data for charts
const attendanceData = [
  { name: "Mon", present: 42, absent: 8 },
  { name: "Tue", present: 38, absent: 12 },
  { name: "Wed", present: 45, absent: 5 },
  { name: "Thu", present: 40, absent: 10 },
  { name: "Fri", present: 35, absent: 15 },
]

const pieData = [
  { name: "Present", value: 75 },
  { name: "Absent", value: 15 },
  { name: "Late", value: 10 },
]

const COLORS = ["#4ade80", "#f87171", "#facc15"]

export default function FacultyDashboard() {
  const classes = getClasses()
  const facultyClasses = classes.filter((c) => c.facultyId === "F001")
  const attendanceRecords = getAttendanceByFaculty("F001")

  // Calculate statistics
  const totalStudents = facultyClasses.reduce((acc, cls) => acc + cls.students.length, 0)
  const totalClasses = facultyClasses.length
  const totalAttendance = attendanceRecords.length
  const presentPercentage =
    Math.round((attendanceRecords.filter((a) => a.status === "present").length / totalAttendance) * 100) || 0

  // Upcoming classes
  const upcomingClasses = [
    { id: 1, name: "Database Management", time: "10:00 AM", date: "Today", room: "CS-101" },
    { id: 2, name: "Data Structures", time: "01:30 PM", date: "Today", room: "CS-203" },
    { id: 3, name: "Computer Networks", time: "09:00 AM", date: "Tomorrow", room: "CS-102" },
  ]

  return (
    <FacultyLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Faculty Dashboard</h1>
        <div className="text-sm text-gray-500">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Students</p>
                <p className="text-3xl font-bold text-blue-700">{totalStudents}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Total Classes</p>
                <p className="text-3xl font-bold text-purple-700">{totalClasses}</p>
              </div>
              <div className="h-12 w-12 bg-purple-100 rounded-full flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Attendance Rate</p>
                <p className="text-3xl font-bold text-green-700">{presentPercentage}%</p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-600">Upcoming Classes</p>
                <p className="text-3xl font-bold text-amber-700">{upcomingClasses.length}</p>
              </div>
              <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center">
                <Calendar className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Weekly Attendance Overview</CardTitle>
            <CardDescription>Student attendance for the current week</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="present" stackId="a" fill="#4ade80" name="Present" />
                  <Bar dataKey="absent" stackId="a" fill="#f87171" name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Distribution</CardTitle>
            <CardDescription>Overall attendance status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Classes and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Classes</CardTitle>
            <CardDescription>Your schedule for today and tomorrow</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingClasses.map((cls) => (
                <div key={cls.id} className="flex items-center p-3 rounded-lg bg-gray-50 border border-gray-100">
                  <div className="mr-4 flex-shrink-0 h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                    <Clock className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{cls.name}</p>
                    <div className="flex items-center text-xs text-gray-500">
                      <span>{cls.time}</span>
                      <span className="mx-1">•</span>
                      <span>{cls.date}</span>
                      <span className="mx-1">•</span>
                      <span>Room {cls.room}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <Tabs defaultValue="today">
            <CardHeader className="pb-0">
              <div className="flex items-center justify-between">
                <CardTitle>Recent Activity</CardTitle>
                <TabsList>
                  <TabsTrigger value="today">Today</TabsTrigger>
                  <TabsTrigger value="week">This Week</TabsTrigger>
                </TabsList>
              </div>
              <CardDescription>Recent attendance and class activities</CardDescription>
            </CardHeader>
            <CardContent>
              <TabsContent value="today" className="mt-4 space-y-4">
                <div className="relative pl-6 pb-6 border-l-2 border-green-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-green-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">Database Management - Attendance Marked</div>
                  <div className="text-xs text-gray-500">10:15 AM • 45 students present, 5 absent</div>
                </div>
                <div className="relative pl-6 pb-6 border-l-2 border-blue-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-blue-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">QR Code Generated - Data Structures</div>
                  <div className="text-xs text-gray-500">09:30 AM • For today's class</div>
                </div>
                <div className="relative pl-6 border-l-2 border-purple-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-purple-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">Class Schedule Updated</div>
                  <div className="text-xs text-gray-500">08:45 AM • Computer Networks moved to Room CS-102</div>
                </div>
              </TabsContent>
              <TabsContent value="week" className="mt-4 space-y-4">
                <div className="relative pl-6 pb-6 border-l-2 border-amber-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-amber-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">Weekly Report Generated</div>
                  <div className="text-xs text-gray-500">Yesterday • All classes</div>
                </div>
                <div className="relative pl-6 pb-6 border-l-2 border-red-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-red-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">Low Attendance Alert - Operating Systems</div>
                  <div className="text-xs text-gray-500">2 days ago • Below 75% threshold</div>
                </div>
                <div className="relative pl-6 border-l-2 border-green-200">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-green-500"></div>
                  <div className="mb-1 text-sm font-medium text-gray-900">New Student Added - Data Structures</div>
                  <div className="text-xs text-gray-500">3 days ago • Total students: 50</div>
                </div>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </FacultyLayout>
  )
}
