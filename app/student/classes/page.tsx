"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Users, BookOpen, ArrowRight } from "lucide-react"
import { StudentLayout } from "@/components/student-layout"
import { getStudentClasses } from "@/lib/virtual-storage"

export default function StudentClassesPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState<any[]>([])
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

    // Get classes for the student
    const studentClasses = getStudentClasses(parsedUser.id)
    setClasses(studentClasses)

    setLoading(false)
  }, [router])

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
          <h2 className="text-2xl font-bold tracking-tight">My Classes</h2>
          <p className="text-sm text-slate-500">
            You are enrolled in <span className="font-medium">{classes.length}</span> classes
          </p>
        </div>

        {classes.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => (
              <ClassCard key={cls.id} classData={cls} />
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="mb-4 h-12 w-12 text-slate-300" />
              <p className="text-center text-slate-500">You are not enrolled in any classes yet.</p>
              <p className="text-center text-sm text-slate-400">
                Contact your faculty or administrator to be added to classes.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </StudentLayout>
  )
}

interface ClassCardProps {
  classData: any
}

function ClassCard({ classData }: ClassCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">{classData.name}</CardTitle>
          <Badge variant="outline" className="bg-slate-100 text-xs font-medium text-slate-800">
            {classData.code}
          </Badge>
        </div>
        <CardDescription>{classData.schedule || "Schedule not available"}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="space-y-3">
          <div className="flex items-center text-sm text-slate-500">
            <Users className="mr-2 h-4 w-4" />
            <span>{classData.studentCount} students</span>
          </div>
          <div className="flex items-center text-sm text-slate-500">
            <Calendar className="mr-2 h-4 w-4" />
            <span>{classData.day || "Day not specified"}</span>
          </div>
          <div className="flex items-center text-sm text-slate-500">
            <Clock className="mr-2 h-4 w-4" />
            <span>{classData.time || "Time not specified"}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="outline" className="w-full" size="sm">
          View Details
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  )
}
