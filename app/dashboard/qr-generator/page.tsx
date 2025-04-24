"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Clock, RefreshCw, Download, Users, Upload, ImageIcon, QrCodeIcon } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { getClasses, createAttendanceSession } from "@/lib/virtual-storage"

export default function QRGeneratorPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [classes, setClasses] = useState<any[]>([])
  const [selectedClass, setSelectedClass] = useState("")
  const [expiryTime, setExpiryTime] = useState(2) // minutes
  const [qrData, setQrData] = useState<any>(null)
  const [qrExpiry, setQrExpiry] = useState<Date | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [enableFallback, setEnableFallback] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [uploadedQrImage, setUploadedQrImage] = useState<string | null>(null)
  const [uploadedQrName, setUploadedQrName] = useState("")
  const qrRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/")
      return
    }

    setUser(JSON.parse(userData))

    // Get classes from virtual storage
    const classData = getClasses()
    setClasses(classData)

    setLoading(false)
  }, [router])

  useEffect(() => {
    // Countdown timer for QR code expiry
    if (qrExpiry) {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }

      timerRef.current = setInterval(() => {
        const now = new Date()
        const diff = qrExpiry.getTime() - now.getTime()

        if (diff <= 0) {
          setTimeLeft(0)
          setQrData(null)
          setQrExpiry(null)
          if (timerRef.current) clearInterval(timerRef.current)
          toast({
            title: "QR Code Expired",
            description: "The QR code has expired. Generate a new one to continue.",
          })
        } else {
          setTimeLeft(Math.floor(diff / 1000))
        }
      }, 1000)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [qrExpiry, toast])

  const generateQRCode = () => {
    if (!selectedClass) {
      toast({
        title: "Class Required",
        description: "Please select a class before generating a QR code.",
        variant: "destructive",
      })
      return
    }

    setIsGenerating(true)

    // Simulate API call delay
    setTimeout(() => {
      try {
        // Generate session ID and QR data
        const classObj = classes.find((c) => c.id === selectedClass)
        const sessionData = createAttendanceSession(selectedClass, expiryTime, enableFallback)

        // Set QR data and expiry time
        setQrData(sessionData)
        const expiry = new Date()
        expiry.setMinutes(expiry.getMinutes() + expiryTime)
        setQrExpiry(expiry)

        toast({
          title: "QR Code Generated",
          description: `Attendance session created for ${classObj?.name}. QR code will expire in ${expiryTime} minute${expiryTime > 1 ? "s" : ""}.`,
        })
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to generate QR code. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsGenerating(false)
      }
    }, 1000)
  }

  const downloadQRCode = () => {
    if (qrRef.current) {
      // In a real implementation, this would use a library to generate a downloadable image
      toast({
        title: "Download Started",
        description: "QR code image download started.",
      })
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Check if file is an image
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid File",
          description: "Please upload an image file.",
          variant: "destructive",
        })
        return
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
          variant: "destructive",
        })
        return
      }

      setUploadedQrName(file.name)

      // Read the file and convert to data URL
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          setUploadedQrImage(event.target.result as string)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const triggerFileInput = () => {
    fileInputRef.current?.click()
  }

  const useUploadedQR = () => {
    if (!selectedClass) {
      toast({
        title: "Class Required",
        description: "Please select a class before using the uploaded QR code.",
        variant: "destructive",
      })
      return
    }

    if (!uploadedQrImage) {
      toast({
        title: "No Image",
        description: "Please upload a QR code image first.",
        variant: "destructive",
      })
      return
    }

    // Create a session with the uploaded QR code
    try {
      const classObj = classes.find((c) => c.id === selectedClass)
      const sessionData = createAttendanceSession(selectedClass, expiryTime, enableFallback)

      // Set QR data and expiry time
      setQrData({
        ...sessionData,
        uploadedQrImage,
      })
      const expiry = new Date()
      expiry.setMinutes(expiry.getMinutes() + expiryTime)
      setQrExpiry(expiry)

      toast({
        title: "Custom QR Code Activated",
        description: `Attendance session created for ${classObj?.name} with your custom QR code. It will expire in ${expiryTime} minute${expiryTime > 1 ? "s" : ""}.`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to activate custom QR code. Please try again.",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-600"></div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>QR Code Generator</CardTitle>
          <CardDescription>Generate or upload a QR code for students to scan and mark their attendance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs defaultValue="generate">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="generate">
                <QrCodeIcon className="mr-2 h-4 w-4" />
                Generate QR Code
              </TabsTrigger>
              <TabsTrigger value="upload">
                <Upload className="mr-2 h-4 w-4" />
                Upload QR Code
              </TabsTrigger>
            </TabsList>

            <TabsContent value="generate" className="space-y-6 pt-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="class">Select Class</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger id="class">
                        <SelectValue placeholder="Select a class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((cls) => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.name} ({cls.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiry">QR Code Expiry Time (minutes)</Label>
                    <div className="flex items-center gap-4">
                      <Slider
                        id="expiry"
                        min={1}
                        max={5}
                        step={1}
                        value={[expiryTime]}
                        onValueChange={(value) => setExpiryTime(value[0])}
                        disabled={!!qrData}
                      />
                      <span className="w-8 text-center">{expiryTime}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="fallback"
                      checked={enableFallback}
                      onCheckedChange={setEnableFallback}
                      disabled={!!qrData}
                    />
                    <Label htmlFor="fallback">Enable Register Number Fallback</Label>
                  </div>

                  <Button
                    onClick={generateQRCode}
                    disabled={isGenerating || !selectedClass || !!qrData}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : qrData ? (
                      "QR Code Active"
                    ) : (
                      "Generate QR Code"
                    )}
                  </Button>

                  {qrData && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQrData(null)
                        setQrExpiry(null)
                        if (timerRef.current) clearInterval(timerRef.current)
                      }}
                      className="w-full"
                    >
                      Cancel Session
                    </Button>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center space-y-4">
                  {qrData ? (
                    <>
                      <div
                        ref={qrRef}
                        className="flex h-64 w-64 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-2"
                      >
                        {/* In a real implementation, this would be a QR code image */}
                        <div className="text-center">
                          <div className="mb-2 text-sm font-medium text-slate-500">Session ID: {qrData.sessionId}</div>
                          <div className="h-48 w-48 bg-white p-4">
                            <div className="flex h-full w-full flex-col items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                              <span className="text-xs text-slate-500">QR Code</span>
                              <div className="mt-2 h-32 w-32 bg-slate-800"></div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center text-sm text-slate-500">
                          <Clock className="mr-1 h-4 w-4" />
                          {timeLeft > 0 ? (
                            <span>
                              Expires in: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
                            </span>
                          ) : (
                            <span>Expired</span>
                          )}
                        </div>

                        <Button variant="outline" size="sm" onClick={downloadQRCode} disabled={timeLeft <= 0}>
                          <Download className="mr-1 h-4 w-4" />
                          Download
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-64 w-64 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50">
                      <div className="text-center text-slate-500">
                        <RefreshCw className="mx-auto mb-2 h-10 w-10" />
                        <p>Generate a QR code to start an attendance session</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="upload" className="space-y-6 pt-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="upload-class">Select Class</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger id="upload-class">
                        <SelectValue placeholder="Select a class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((cls) => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.name} ({cls.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="upload-expiry">QR Code Expiry Time (minutes)</Label>
                    <div className="flex items-center gap-4">
                      <Slider
                        id="upload-expiry"
                        min={1}
                        max={5}
                        step={1}
                        value={[expiryTime]}
                        onValueChange={(value) => setExpiryTime(value[0])}
                        disabled={!!qrData}
                      />
                      <span className="w-8 text-center">{expiryTime}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="upload-fallback"
                      checked={enableFallback}
                      onCheckedChange={setEnableFallback}
                      disabled={!!qrData}
                    />
                    <Label htmlFor="upload-fallback">Enable Register Number Fallback</Label>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileUpload}
                  />

                  <Button onClick={triggerFileInput} disabled={!!qrData} variant="outline" className="w-full">
                    <Upload className="mr-2 h-4 w-4" />
                    Upload QR Code Image
                  </Button>

                  {uploadedQrImage && (
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-sm text-slate-500">
                      <div className="flex items-center">
                        <ImageIcon className="mr-2 h-4 w-4" />
                        <span className="truncate">{uploadedQrName}</span>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={useUploadedQR}
                    disabled={!uploadedQrImage || !selectedClass || !!qrData}
                    className="w-full"
                  >
                    Activate Custom QR Code
                  </Button>

                  {qrData && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQrData(null)
                        setQrExpiry(null)
                        if (timerRef.current) clearInterval(timerRef.current)
                      }}
                      className="w-full"
                    >
                      Cancel Session
                    </Button>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center space-y-4">
                  {qrData && qrData.uploadedQrImage ? (
                    <>
                      <div
                        ref={qrRef}
                        className="flex h-64 w-64 items-center justify-center rounded-lg border-2 border-slate-300 bg-slate-50 p-2 overflow-hidden"
                      >
                        <div className="text-center">
                          <div className="mb-2 text-sm font-medium text-slate-500">Session ID: {qrData.sessionId}</div>
                          <img
                            src={qrData.uploadedQrImage || "/placeholder.svg"}
                            alt="Custom QR Code"
                            className="h-48 w-48 object-contain"
                          />
                        </div>
                      </div>

                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center text-sm text-slate-500">
                          <Clock className="mr-1 h-4 w-4" />
                          {timeLeft > 0 ? (
                            <span>
                              Expires in: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
                            </span>
                          ) : (
                            <span>Expired</span>
                          )}
                        </div>
                      </div>
                    </>
                  ) : uploadedQrImage ? (
                    <div className="flex h-64 w-64 flex-col items-center justify-center rounded-lg border-2 border-slate-300 bg-slate-50 p-2 overflow-hidden">
                      <img
                        src={uploadedQrImage || "/placeholder.svg"}
                        alt="Uploaded QR Code"
                        className="h-48 w-48 object-contain"
                      />
                      <p className="mt-2 text-xs text-slate-500">Click "Activate Custom QR Code" to start session</p>
                    </div>
                  ) : (
                    <div className="flex h-64 w-64 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50">
                      <div className="text-center text-slate-500">
                        <Upload className="mx-auto mb-2 h-10 w-10" />
                        <p>Upload a custom QR code image</p>
                        <p className="mt-2 text-xs">Supported formats: JPG, PNG, GIF</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="border-t bg-slate-50 px-6 py-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center text-sm text-slate-500">
              <Users className="mr-2 h-4 w-4" />
              {selectedClass ? (
                <span>{classes.find((c) => c.id === selectedClass)?.studentCount || 0} students in this class</span>
              ) : (
                <span>Select a class to see student count</span>
              )}
            </div>

            {qrData && (
              <div className="text-sm">
                <span className="font-medium text-green-600">
                  {qrData.attendanceCount || 0} students marked present
                </span>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>

      {qrData && (
        <Card>
          <CardHeader>
            <CardTitle>Live Attendance</CardTitle>
            <CardDescription>Students who have marked their attendance in this session</CardDescription>
          </CardHeader>
          <CardContent>
            {qrData.attendanceCount > 0 ? (
              <div className="space-y-2">
                {/* This would be populated with real data in a production app */}
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100"></div>
                    <div>
                      <p className="text-sm font-medium">John Doe</p>
                      <p className="text-xs text-slate-500">71812205101 • Marked at 10:15 AM</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                      Present
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100"></div>
                    <div>
                      <p className="text-sm font-medium">Jane Smith</p>
                      <p className="text-xs text-slate-500">71812205102 • Marked at 10:16 AM</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
                      Flagged
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50">
                <p className="text-slate-500">No students have marked attendance yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
