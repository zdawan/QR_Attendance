"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CalendarIcon, CheckCircle2, Clock, XCircle, Search, Download, Filter } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { StudentLayout } from "@/components/student-layout"
import { getStudentAttendanceHistory } from "@/lib/virtual-storage"

export default function StudentHistoryPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([])
  const [filteredHistory, setFilteredHistory] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [date, setDate] = useState<Date | undefined>(undefined)
  const router = useRouter()

  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/login/student")
      return
    }

    const parsedUser = JSON.parse(userData)
    if (parsedUser.role !== "student") {
      router.push("/")
      return
    }

    setUser(parsedUser)

    // Get attendance history for the student
    const history = getStudentAttendanceHistory(parsedUser.id)
    setAttendanceHistory(history)
    setFilteredHistory(history)

    setLoading(false)
  }, [router])

  useEffect(() => {
    // Filter attendance history based on search query, status filter, and date
    let filtered = [...attendanceHistory]

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (record) =>
          record.className.toLowerCase().includes(searchQuery.toLowerCase()) ||
          record.classCode.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((record) => record.status === statusFilter)
    }

    // Filter by date
    if (date) {
      const selectedDate = format(date, "yyyy-MM-dd")
      filtered = filtered.filter((record) => {
        const recordDate = new Date(record.timestamp)
        return format(recordDate, "yyyy-MM-dd") === selectedDate
      })
    }

    setFilteredHistory(filtered)
  }, [searchQuery, statusFilter, date, attendanceHistory])

  const resetFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
    setDate(undefined)
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-600"></div>
      </div>
    )
  }

  return (
    <StudentLayout user={user}>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Attendance History</h2>
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>My Attendance Records</CardTitle>
            <CardDescription>View and filter your attendance history</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="list" className="space-y-4">
              <TabsList>
                <TabsTrigger value="list">List View</TabsTrigger>
                <TabsTrigger value="calendar">Calendar View</TabsTrigger>
              </TabsList>

              <div className="flex flex-col gap-4 md:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                  <Input
                    placeholder="Search by class name or code..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="present">Present</SelectItem>
                    <SelectItem value="absent">Absent</SelectItem>
                    <SelectItem value="flagged">Flagged</SelectItem>
                  </SelectContent>
                </Select>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal md:w-[240px]",
                        !date && "text-slate-500",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, "PPP") : "Filter by date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                  </PopoverContent>
                </Popover>

                {(searchQuery || statusFilter !== "all" || date) && (
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="w-full md:w-auto">
                    Reset Filters
                  </Button>
                )}
              </div>

              <TabsContent value="list" className="space-y-4">
                {filteredHistory.length > 0 ? (
                  filteredHistory.map((record, index) => (
                    <AttendanceHistoryItem
                      key={index}
                      className={record.className}
                      classCode={record.classCode}
                      date={record.formattedDate}
                      status={record.status}
                      method={record.method}
                    />
                  ))
                ) : (
                  <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50">
                    <p className="text-slate-500">No attendance records found</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="calendar">
                <div className="h-[400px] rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                  <p className="text-slate-500">Calendar view will be implemented here</p>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  )
}

interface AttendanceHistoryItemProps {
  className: string
  classCode: string
  date: string
  status: "present" | "absent" | "flagged"
  method: string
}

function AttendanceHistoryItem({ className, classCode, date, status, method }: AttendanceHistoryItemProps) {
  return (
    <div className="flex flex-col items-start justify-between gap-2 rounded-md border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-medium">
          {className} <span className="text-sm font-normal text-slate-500">({classCode})</span>
        </h3>
        <p className="text-sm text-slate-500">{date}</p>
      </div>
      <div className="flex w-full flex-row items-center justify-between gap-4 sm:w-auto sm:justify-end">
        <div className="text-sm text-slate-600">{method}</div>
        <div
          className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
            status === "present"
              ? "bg-green-100 text-green-800"
              : status === "flagged"
                ? "bg-amber-100 text-amber-800"
                : "bg-red-100 text-red-800"
          }`}
        >
          {status === "present" ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              Present
            </>
          ) : status === "flagged" ? (
            <>
              <Clock className="h-3 w-3" />
              Flagged
            </>
          ) : (
            <>
              <XCircle className="h-3 w-3" />
              Absent
            </>
          )}
        </div>
      </div>
    </div>
  )
}
