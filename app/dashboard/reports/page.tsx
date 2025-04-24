"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart3, PieChart, LineChart, Download, Calendar, Filter, Users, Clock } from "lucide-react"
import { getClasses, getDepartments, getAttendanceStats } from "@/lib/virtual-storage"

export default function ReportsPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [selectedClass, setSelectedClass] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState("")
  const [selectedPeriod, setSelectedPeriod] = useState("week")
  const [stats, setStats] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/")
      return
    }

    setUser(JSON.parse(userData))

    // Get classes and departments
    const classData = getClasses()
    const departmentData = getDepartments()
    const attendanceStats = getAttendanceStats()

    setClasses(classData)
    setDepartments(departmentData)
    setStats(attendanceStats)

    if (classData.length > 0) {
      setSelectedClass(classData[0].id)
    }

    if (departmentData.length > 0) {
      setSelectedDepartment(departmentData[0].id)
    }

    setLoading(false)
  }, [router])

  const exportReport = () => {
    // In a real app, this would generate and download a report
    alert("Report export functionality would be implemented here")
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Attendance Reports</h2>
        <Button onClick={exportReport}>
          <Download className="mr-2 h-4 w-4" />
          Export Report
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-indigo-100" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalStudents || 0}</div>
            <p className="text-xs text-indigo-100">Across all classes</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <Users className="h-4 w-4 text-green-100" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.presentToday || 0}</div>
            <p className="text-xs text-green-100">
              {stats?.totalStudents > 0
                ? `${Math.round((stats.presentToday / stats.totalStudents) * 100)}% of total`
                : "No students registered"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Absent Today</CardTitle>
            <Users className="h-4 w-4 text-red-100" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.absentToday || 0}</div>
            <p className="text-xs text-red-100">
              {stats?.totalStudents > 0
                ? `${Math.round((stats.absentToday / stats.totalStudents) * 100)}% of total`
                : "No students registered"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Flagged Attendance</CardTitle>
            <Clock className="h-4 w-4 text-amber-100" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.flaggedAttendance || 0}</div>
            <p className="text-xs text-amber-100">Requires verification</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attendance Analytics</CardTitle>
          <CardDescription>View and analyze attendance data</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="overview">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <TabsList>
                <TabsTrigger value="overview">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="trends">
                  <LineChart className="mr-2 h-4 w-4" />
                  Trends
                </TabsTrigger>
                <TabsTrigger value="distribution">
                  <PieChart className="mr-2 h-4 w-4" />
                  Distribution
                </TabsTrigger>
              </TabsList>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-full sm:w-[150px]">
                    <Calendar className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="semester">This Semester</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name} ({cls.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <TabsContent value="overview">
              <div className="h-[400px] rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="mx-auto mb-4 h-16 w-16 text-slate-300" />
                  <p className="text-slate-500">Attendance overview chart will be displayed here</p>
                  <p className="text-sm text-slate-400">
                    Showing data for{" "}
                    {selectedPeriod === "week"
                      ? "this week"
                      : selectedPeriod === "month"
                        ? "this month"
                        : selectedPeriod === "semester"
                          ? "this semester"
                          : "this year"}
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="trends">
              <div className="h-[400px] rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                <div className="text-center">
                  <LineChart className="mx-auto mb-4 h-16 w-16 text-slate-300" />
                  <p className="text-slate-500">Attendance trends chart will be displayed here</p>
                  <p className="text-sm text-slate-400">
                    Showing data for{" "}
                    {selectedPeriod === "week"
                      ? "this week"
                      : selectedPeriod === "month"
                        ? "this month"
                        : selectedPeriod === "semester"
                          ? "this semester"
                          : "this year"}
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="distribution">
              <div className="h-[400px] rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                <div className="text-center">
                  <PieChart className="mx-auto mb-4 h-16 w-16 text-slate-300" />
                  <p className="text-slate-500">Attendance distribution chart will be displayed here</p>
                  <p className="text-sm text-slate-400">
                    Showing data for{" "}
                    {selectedPeriod === "week"
                      ? "this week"
                      : selectedPeriod === "month"
                        ? "this month"
                        : selectedPeriod === "semester"
                          ? "this semester"
                          : "this year"}
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attendance Summary</CardTitle>
          <CardDescription>Summary of attendance by class</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {classes.slice(0, 3).map((cls) => (
              <div key={cls.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{cls.name}</h3>
                    <p className="text-sm text-slate-500">{cls.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{Math.floor(70 + Math.random() * 20)}%</p>
                    <p className="text-sm text-slate-500">Attendance Rate</p>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.floor(70 + Math.random() * 20)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{Math.floor(cls.studentCount * 0.8)} present</span>
                  <span>{Math.floor(cls.studentCount * 0.2)} absent</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
