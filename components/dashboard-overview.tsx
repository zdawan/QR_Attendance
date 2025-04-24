"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { CheckCircle2, Clock, Users, AlertTriangle, BarChart3, Calendar } from "lucide-react"
import { initializeVirtualStorage, getAttendanceStats } from "@/lib/virtual-storage"

export function DashboardOverview() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalClasses: 0,
    presentToday: 0,
    absentToday: 0,
    flaggedAttendance: 0,
    attendanceRate: 0,
  })

  useEffect(() => {
    // Initialize virtual storage with demo data if not already initialized
    initializeVirtualStorage()

    // Get attendance statistics
    const attendanceStats = getAttendanceStats()
    setStats(attendanceStats)
  }, [])

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-slate-500">Across all classes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.presentToday}</div>
            <p className="text-xs text-slate-500">
              {stats.totalStudents > 0
                ? `${Math.round((stats.presentToday / stats.totalStudents) * 100)}% of total`
                : "No students registered"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Absent Today</CardTitle>
            <Clock className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.absentToday}</div>
            <p className="text-xs text-slate-500">
              {stats.totalStudents > 0
                ? `${Math.round((stats.absentToday / stats.totalStudents) * 100)}% of total`
                : "No students registered"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Flagged Attendance</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.flaggedAttendance}</div>
            <p className="text-xs text-slate-500">Requires verification</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="classes">
        <TabsList>
          <TabsTrigger value="classes">
            <Calendar className="mr-2 h-4 w-4" />
            Classes
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="mr-2 h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="classes" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ClassCard
              name="Web Development"
              code="CS301"
              time="09:00 - 10:30"
              attendance={85}
              total={40}
              present={34}
            />
            <ClassCard
              name="Data Structures"
              code="CS201"
              time="11:00 - 12:30"
              attendance={92}
              total={45}
              present={41}
            />
            <ClassCard
              name="Database Systems"
              code="CS401"
              time="14:00 - 15:30"
              attendance={78}
              total={38}
              present={30}
            />
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Analytics</CardTitle>
              <CardDescription>Overall attendance trends for the past week</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                <p className="text-slate-500">Analytics charts will be displayed here</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface ClassCardProps {
  name: string
  code: string
  time: string
  attendance: number
  total: number
  present: number
}

function ClassCard({ name, code, time, attendance, total, present }: ClassCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">{name}</CardTitle>
          <span className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-800">{code}</span>
        </div>
        <CardDescription>{time}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-slate-500">Attendance Rate</span>
          <span className="text-sm font-medium">{attendance}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-green-500" style={{ width: `${attendance}%` }}></div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{present} present</span>
          <span>{total - present} absent</span>
        </div>
        <div className="mt-4">
          <Button variant="outline" className="w-full">
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
