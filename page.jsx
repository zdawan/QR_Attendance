"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Clock, QrCode, History, CheckCircle2, XCircle, BookOpen, BarChart3 } from "lucide-react";
import { StudentLayout } from "@/components/student-layout";
import { QrScanner } from "@/components/qr-scanner";
import { getStudentAttendanceHistory, getStudentAttendanceStats, getStudentClasses } from "@/lib/virtual-storage";
import { createAttendanceInsights } from "@/lib/attendance-insights";
import AttendanceInsightsPanel from "@/components/attendance-insights-panel";
import { getAttendanceWorkflowHealth } from "./attendanceWorkflowRegistry";

const workflowHealth = getAttendanceWorkflowHealth();

export default function StudentDashboardPage() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalClasses: 0,
        attendedClasses: 0,
        attendanceRate: 0,
        lastAttendance: "",
    });
    const [classes, setClasses] = useState([]);
    const [insights, setInsights] = useState(null);
    const router = useRouter();
    useEffect(() => {
        // Check if user is logged in
        const userData = localStorage.getItem("user");
        if (!userData) {
            router.push("/login/student");
            return;
        }
        const parsedUser = JSON.parse(userData);
        if (parsedUser.role !== "student") {
            router.push("/");
            return;
        }
        setUser(parsedUser);
        // Get attendance statistics for the student
        const attendanceStats = getStudentAttendanceStats(parsedUser.id);
        setStats(attendanceStats);
        setInsights(createAttendanceInsights(getStudentAttendanceHistory(parsedUser.id)));
        // Get student classes
        const studentClasses = getStudentClasses(parsedUser.id);
        setClasses(studentClasses);
        setLoading(false);
    }, [router]);
    if (loading) {
        return (<div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-600"></div>
      </div>);
    }
    return (<StudentLayout user={user}>
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="overflow-hidden border-none bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>Total Classes</span>
                <Calendar className="h-4 w-4 text-indigo-100"/>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClasses}</div>
              <p className="text-xs text-indigo-100">Enrolled classes</p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-none bg-gradient-to-br from-green-500 to-green-600 text-white shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>Attended Classes</span>
                <CheckCircle2 className="h-4 w-4 text-green-100"/>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.attendedClasses}</div>
              <p className="text-xs text-green-100">Classes attended</p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-none bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>Attendance Rate</span>
                <BarChart3 className="h-4 w-4 text-blue-100"/>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.attendanceRate}%</div>
              <p className="text-xs text-blue-100">Overall attendance</p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-none bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>Last Attendance</span>
                <History className="h-4 w-4 text-purple-100"/>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.lastAttendance || "N/A"}</div>
              <p className="text-xs text-purple-100">Last marked attendance</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-indigo-100 bg-indigo-50/70 shadow-sm">
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-indigo-950">Attendance workflow ready</p>
              <p className="text-xs text-indigo-700">
                QR scanning, checklist recovery, privacy review, and local reporting are connected.
              </p>
            </div>
            <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-sm">
              {workflowHealth.readyModules}/{workflowHealth.totalModules} modules active
            </span>
          </CardContent>
        </Card>

        <AttendanceInsightsPanel insights={insights} />

        <Tabs defaultValue="scan" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="scan" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-600">
              <QrCode className="mr-2 h-4 w-4"/>
              Scan QR Code
            </TabsTrigger>
            <TabsTrigger value="classes" className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-600">
              <BookOpen className="mr-2 h-4 w-4"/>
              Today's Classes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scan" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                <CardTitle>Mark Attendance</CardTitle>
                <CardDescription className="text-indigo-100">
                  Scan the QR code displayed by your instructor to mark your attendance
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4 p-6">
                <QrScanner studentId={user.id}/>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="classes" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white">
                <CardTitle>Today's Classes</CardTitle>
                <CardDescription className="text-blue-100">Your scheduled classes for today</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                {classes.length > 0 ? (<div className="space-y-4">
                    {classes.slice(0, 3).map((cls) => (<div key={cls.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <BookOpen className="h-6 w-6"/>
                          </div>
                          <div>
                            <h3 className="font-medium">{cls.name}</h3>
                            <p className="text-sm text-slate-500">{cls.time || "Schedule not available"}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                            Upcoming
                          </span>
                        </div>
                      </div>))}
                  </div>) : (<div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50">
                    <p className="text-slate-500">No classes scheduled for today</p>
                  </div>)}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="border-none shadow-md">
          <CardHeader className="bg-gradient-to-r from-amber-500 to-orange-600 text-white">
            <CardTitle>Recent Attendance</CardTitle>
            <CardDescription className="text-amber-100">Your recent attendance records</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <AttendanceHistoryItem className="Web Development" date="Today, 09:15 AM" status="present" method="QR Code"/>
              <AttendanceHistoryItem className="Data Structures" date="Yesterday, 11:05 AM" status="present" method="Register Number"/>
              <AttendanceHistoryItem className="Database Systems" date="Apr 18, 2025, 02:10 PM" status="absent" method="N/A"/>
            </div>
          </CardContent>
        </Card>
      </div>
    </StudentLayout>);
}
function AttendanceHistoryItem({ className, date, status, method }) {
    return (<div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h3 className="font-medium">{className}</h3>
        <p className="text-sm text-slate-500">{date}</p>
      </div>
      <div className="flex items-center gap-4 mt-2 sm:mt-0">
        <div className="text-sm text-slate-600">{method}</div>
        <div className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${status === "present"
            ? "bg-green-100 text-green-800"
            : status === "flagged"
                ? "bg-amber-100 text-amber-800"
                : "bg-red-100 text-red-800"}`}>
          {status === "present" ? (<>
              <CheckCircle2 className="h-3 w-3"/>
              Present
            </>) : status === "flagged" ? (<>
              <Clock className="h-3 w-3"/>
              Flagged
            </>) : (<>
              <XCircle className="h-3 w-3"/>
              Absent
            </>)}
        </div>
      </div>
    </div>);
}
