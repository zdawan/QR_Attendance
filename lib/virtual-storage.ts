// This is a virtual storage module to simulate a database
// In a real application, this would be replaced with actual database calls

// Types
export interface User {
  id: string
  name: string
  email: string
  role: "student" | "faculty" | "admin"
  department?: string
  year?: number
  profileImage?: string
  registerNumber?: string
}

export interface Class {
  id: string
  name: string
  code: string
  departmentId: string
  facultyId: string
  students: string[] // Array of student IDs
  schedule?: {
    days: string[]
    startTime: string
    endTime: string
    room: string
  }
  studentCount: number
}

export interface Department {
  id: string
  name: string
  code: string
  hod: string
}

export interface Attendance {
  id: string
  studentId: string
  classId: string
  date: string
  status: "present" | "absent" | "late" | "flagged"
  markedBy: string
  method: string
  location?: {
    latitude: number
    longitude: number
  }
}

// Sample data
let students: User[] = [
  {
    id: "S001",
    name: "Ashwin Kumar",
    email: "ashwin@example.com",
    role: "student",
    department: "D001",
    year: 3,
    registerNumber: "71812205101",
  },
  {
    id: "S002",
    name: "Deepankumar Rajendran",
    email: "deepan@example.com",
    role: "student",
    department: "D001",
    year: 3,
    registerNumber: "71812205102",
  },
  {
    id: "S003",
    name: "Dharshankumar Selvam",
    email: "dharshan@example.com",
    role: "student",
    department: "D001",
    year: 2,
    registerNumber: "71812205103",
  },
  {
    id: "S004",
    name: "Karthikeyan Murugan",
    email: "karthik@example.com",
    role: "student",
    department: "D002",
    year: 3,
    registerNumber: "71812205104",
  },
  {
    id: "S005",
    name: "Priya Lakshmi",
    email: "priya@example.com",
    role: "student",
    department: "D002",
    year: 2,
    registerNumber: "71812205105",
  },
  {
    id: "S006",
    name: "Vijay Prakash",
    email: "vijay@example.com",
    role: "student",
    department: "D003",
    year: 4,
    registerNumber: "71812205106",
  },
  {
    id: "S007",
    name: "Arun Subramanian",
    email: "arun@example.com",
    role: "student",
    department: "D004",
    year: 3,
    registerNumber: "71812205107",
  },
  {
    id: "S008",
    name: "Kavitha Raman",
    email: "kavitha@example.com",
    role: "student",
    department: "D005",
    year: 2,
    registerNumber: "71812205108",
  },
  {
    id: "S009",
    name: "Surya Narayanan",
    email: "surya@example.com",
    role: "student",
    department: "D001",
    year: 1,
    registerNumber: "71812205109",
  },
  {
    id: "S010",
    name: "Tamilselvan Murugesan",
    email: "tamil@example.com",
    role: "student",
    department: "D002",
    year: 1,
    registerNumber: "71812205110",
  },
]

const faculty: User[] = [
  { id: "F001", name: "Rajesh Kumar", email: "rajesh@example.com", role: "faculty", department: "D001" },
  { id: "F002", name: "Lakshmi Narayanan", email: "lakshmi@example.com", role: "faculty", department: "D002" },
  { id: "F003", name: "Senthil Murugan", email: "senthil@example.com", role: "faculty", department: "D003" },
]

const admins: User[] = [{ id: "A001", name: "Admin User", email: "admin@example.com", role: "admin" }]

let departments: Department[] = [
  { id: "D001", name: "Computer Science", code: "CS", hod: "F001" },
  { id: "D002", name: "Information Technology", code: "IT", hod: "F002" },
  { id: "D003", name: "Electrical Engineering", code: "EE", hod: "F003" },
  { id: "D004", name: "Mechanical Engineering", code: "ME", hod: "F003" },
  { id: "D005", name: "Civil Engineering", code: "CE", hod: "F002" },
]

let classes: Class[] = [
  {
    id: "C001",
    name: "Database Management",
    code: "CS101",
    departmentId: "D001",
    facultyId: "F001",
    students: ["S001", "S002", "S003", "S009"],
    schedule: {
      days: ["Monday", "Wednesday"],
      startTime: "10:00",
      endTime: "11:30",
      room: "CS-101",
    },
    studentCount: 4,
  },
  {
    id: "C002",
    name: "Data Structures",
    code: "CS102",
    departmentId: "D001",
    facultyId: "F001",
    students: ["S001", "S002", "S003"],
    schedule: {
      days: ["Tuesday", "Thursday"],
      startTime: "13:30",
      endTime: "15:00",
      room: "CS-203",
    },
    studentCount: 3,
  },
  {
    id: "C003",
    name: "Computer Networks",
    code: "CS103",
    departmentId: "D001",
    facultyId: "F001",
    students: ["S001", "S002", "S009"],
    schedule: {
      days: ["Tuesday", "Thursday"],
      startTime: "09:00",
      endTime: "10:30",
      room: "CS-102",
    },
    studentCount: 3,
  },
  {
    id: "C004",
    name: "Web Development",
    code: "IT101",
    departmentId: "D002",
    facultyId: "F002",
    students: ["S004", "S005", "S010"],
    schedule: {
      days: ["Monday", "Wednesday"],
      startTime: "14:00",
      endTime: "15:30",
      room: "IT-201",
    },
    studentCount: 3,
  },
  {
    id: "C005",
    name: "Electric Circuits",
    code: "EE101",
    departmentId: "D003",
    facultyId: "F003",
    students: ["S006"],
    schedule: {
      days: ["Friday"],
      startTime: "10:00",
      endTime: "12:00",
      room: "EE-101",
    },
    studentCount: 1,
  },
]

const attendance: Attendance[] = [
  {
    id: "A001",
    studentId: "S001",
    classId: "C001",
    date: "2023-05-01T10:00:00Z",
    status: "present",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A002",
    studentId: "S002",
    classId: "C001",
    date: "2023-05-01T10:00:00Z",
    status: "present",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A003",
    studentId: "S003",
    classId: "C001",
    date: "2023-05-01T10:00:00Z",
    status: "absent",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A004",
    studentId: "S001",
    classId: "C002",
    date: "2023-05-02T13:30:00Z",
    status: "present",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A005",
    studentId: "S002",
    classId: "C002",
    date: "2023-05-02T13:30:00Z",
    status: "late",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A006",
    studentId: "S003",
    classId: "C002",
    date: "2023-05-02T13:30:00Z",
    status: "present",
    markedBy: "F001",
    method: "qr",
  },
  {
    id: "A007",
    studentId: "S004",
    classId: "C004",
    date: "2023-05-01T14:00:00Z",
    status: "present",
    markedBy: "F002",
    method: "qr",
  },
  {
    id: "A008",
    studentId: "S005",
    classId: "C004",
    date: "2023-05-01T14:00:00Z",
    status: "absent",
    markedBy: "F002",
    method: "qr",
  },
  {
    id: "A009",
    studentId: "S006",
    classId: "C005",
    date: "2023-05-05T10:00:00Z",
    status: "present",
    markedBy: "F003",
    method: "qr",
  },
]

let isInitialized = false

export const initializeVirtualStorage = () => {
  if (isInitialized) return
  // Add any initialization logic here if needed
  isInitialized = true
}

// Add the missing getClasses function
export const getClasses = () => {
  return [...classes]
}

// Add the missing getStudents function
export const getStudents = () => {
  return [...students]
}

export const getAttendanceStats = () => {
  const presentToday = attendance.filter(
    (record) => record.status === "present" && new Date(record.date).toDateString() === new Date().toDateString(),
  ).length
  const absentToday = attendance.filter(
    (record) => record.status === "absent" && new Date(record.date).toDateString() === new Date().toDateString(),
  ).length
  const flaggedAttendance = attendance.filter((record) => record.status === "flagged").length

  return {
    totalStudents: students.length,
    totalClasses: classes.length,
    presentToday: presentToday,
    absentToday: absentToday,
    flaggedAttendance: flaggedAttendance,
    attendanceRate: students.length > 0 ? Math.round((presentToday / students.length) * 100) : 0,
  }
}

export const getStudentByRegisterNumber = (registerNumber: string) => {
  return students.find((student) => student.registerNumber === registerNumber)
}

export const createStudent = (studentData: Omit<User, "id" | "role">) => {
  const newId = `S${(students.length + 1).toString().padStart(3, "0")}`
  const newStudent = { ...studentData, id: newId, role: "student" as const }
  students.push(newStudent)
  return newStudent
}

export const createClass = (classData: Omit<Class, "id">) => {
  const newId = `C${(classes.length + 1).toString().padStart(3, "0")}`
  const newClass = { ...classData, id: newId }
  classes.push(newClass)
  return newClass
}

export const createDepartment = (departmentData: Omit<Department, "id">) => {
  const newId = `D${(departments.length + 1).toString().padStart(3, "0")}`
  const newDepartment = { ...departmentData, id: newId }
  departments.push(newDepartment)
  return newDepartment
}

export const createAttendanceSession = (classId: string, expiryTime: number, enableFallback: boolean) => {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  return {
    sessionId,
    classId,
    expiryTime,
    enableFallback,
    attendanceCount: 0,
  }
}

export const getStudentClasses = (studentId: string) => {
  return classes.filter((cls) => cls.students.includes(studentId))
}

export const getStudentAttendanceStats = (studentId: string) => {
  const attendedClasses = attendance.filter((record) => record.studentId === studentId).length
  const totalClasses = classes.filter((cls) => cls.students.includes(studentId)).length
  const lastAttendanceRecord = attendance
    .filter((record) => record.studentId === studentId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
  const lastAttendance = lastAttendanceRecord ? new Date(lastAttendanceRecord.date).toLocaleDateString() : "N/A"

  return {
    totalClasses: totalClasses,
    attendedClasses: attendedClasses,
    attendanceRate: totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0,
    lastAttendance: lastAttendance,
  }
}

export const getStudentAttendanceHistory = (studentId: string) => {
  return attendance
    .filter((record) => record.studentId === studentId)
    .map((record) => ({
      ...record,
      className: classes.find((cls) => cls.id === record.classId)?.name || "Unknown Class",
      classCode: classes.find((cls) => cls.id === record.classId)?.code || "N/A",
      formattedDate: new Date(record.date).toLocaleDateString(),
    }))
}

export const updateDepartment = (id: string, data: Partial<Omit<Department, "id">>) => {
  const index = departments.findIndex((dept) => dept.id === id)
  if (index !== -1) {
    departments[index] = { ...departments[index], ...data }
    return departments[index]
  }
  return null
}

export const deleteDepartment = (id: string) => {
  const index = departments.findIndex((dept) => dept.id === id)
  if (index !== -1) {
    const deleted = departments[index]
    departments = departments.filter((dept) => dept.id !== id)
    return deleted
  }
  return null
}

export const getDepartments = () => {
  return [...departments]
}

export const updateStudent = (id: string, data: Partial<Omit<User, "id" | "role">>) => {
  const index = students.findIndex((student) => student.id === id)
  if (index !== -1) {
    students[index] = { ...students[index], ...data }
    return students[index]
  }
  return null
}

export const deleteStudent = (id: string) => {
  const index = students.findIndex((student) => student.id === id)
  if (index !== -1) {
    const deleted = students[index]
    students = students.filter((student) => student.id !== id)

    // Also remove student from classes
    classes = classes.map((cls) => ({
      ...cls,
      students: cls.students.filter((studentId) => studentId !== id),
    }))

    return deleted
  }
  return null
}

export const updateClass = (id: string, data: Partial<Omit<Class, "id">>) => {
  const index = classes.findIndex((cls) => cls.id === id)
  if (index !== -1) {
    classes[index] = { ...classes[index], ...data }
    return classes[index]
  }
  return null
}

export const deleteClass = (id: string) => {
  const index = classes.findIndex((cls) => cls.id === id)
  if (index !== -1) {
    const deleted = classes[index]
    classes = classes.filter((cls) => cls.id !== id)
    return deleted
  }
  return null
}

export const markAttendance = (
  sessionId: string,
  studentId: string,
  method: string,
  location?: { latitude: number; longitude: number },
) => {
  const newId = `A${(attendance.length + 1).toString().padStart(3, "0")}`
  const classId = sessionId.split("_")[1]
  const classData = classes.find((cls) => cls.id === classId)

  if (!classData) {
    throw new Error("Class not found")
  }

  const newAttendance: Attendance = {
    id: newId,
    studentId,
    classId,
    date: new Date().toISOString(),
    status: "present",
    markedBy: classData.facultyId,
    method: method,
    location,
  }

  attendance.push(newAttendance)
  return newAttendance
}

export const getStudentById = (id: string) => {
  return students.find((student) => student.id === id)
}

export const getAttendanceSessions = () => {
  // Create a simulated attendance sessions array based on classes
  return classes.map((cls) => ({
    sessionId: `session_${cls.id}`,
    classId: cls.id,
    createdAt: new Date().toISOString(),
    expiryTime: 30, // 30 minutes
    enableFallback: true,
    attendanceCount: Math.floor(cls.studentCount * 0.8), // Simulate 80% attendance
    attendanceRecords: [],
  }))
}

export const getFacultyById = (id: string) => {
  return faculty.find((faculty) => faculty.id === id)
}

export const getAttendanceByFaculty = (facultyId: string) => {
  return attendance.filter((record) => record.markedBy === facultyId)
}
