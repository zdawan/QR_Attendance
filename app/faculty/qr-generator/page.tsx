"use client"

import type React from "react"
import { useState, useRef } from "react"
import { FacultyLayout } from "@/components/faculty-layout"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Calendar, Check, Clock, Download, ImageIcon, Loader2, QrCode, RefreshCw, Share2, Upload } from "lucide-react"
import { getClasses } from "@/lib/virtual-storage"

export default function FacultyQRGenerator() {
  const [selectedClass, setSelectedClass] = useState<string | null>(null)
  const [qrType, setQrType] = useState("attendance")
  const [qrValue, setQrValue] = useState("")
  const [qrImage, setQrImage] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [expiryEnabled, setExpiryEnabled] = useState(false)
  const [expiryTime, setExpiryTime] = useState("30")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const classes = getClasses()
  const facultyClasses = classes.filter((c) => c.facultyId === "F001")

  // Generate QR code
  const generateQR = () => {
    setIsGenerating(true)

    // Create QR data based on selected type and class
    let qrData = {}

    if (qrType === "attendance") {
      const selectedClassData = facultyClasses.find((c) => c.id === selectedClass)
      qrData = {
        type: "attendance",
        classId: selectedClass,
        className: selectedClassData?.name,
        facultyId: "F001",
        timestamp: new Date().toISOString(),
        expiry: expiryEnabled ? Date.now() + Number.parseInt(expiryTime) * 60 * 1000 : null,
      }
    } else if (qrType === "custom") {
      qrData = {
        type: "custom",
        value: qrValue,
        facultyId: "F001",
        timestamp: new Date().toISOString(),
      }
    }

    // Convert to JSON string
    const qrDataString = JSON.stringify(qrData)
    setQrValue(qrDataString)

    // Simulate QR code generation
    setTimeout(() => {
      // In a real app, you would generate an actual QR code image
      // For now, we'll use a placeholder
      setQrImage(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrDataString)}`)
      setIsGenerating(false)
    }, 1500)
  }

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)

    // Read the file as a data URL
    const reader = new FileReader()
    reader.onload = () => {
      setUploadedImage(reader.result as string)
      setIsUploading(false)
    }
    reader.readAsDataURL(file)
  }

  // Trigger file input click
  const triggerFileUpload = () => {
    fileInputRef.current?.click()
  }

  // Download QR code
  const downloadQR = () => {
    if (!qrImage) return

    const link = document.createElement("a")
    link.href = qrImage
    link.download = `qr-code-${selectedClass || "custom"}-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <FacultyLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">QR Code Generator</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>QR Code Settings</CardTitle>
              <CardDescription>Configure your QR code</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="generate" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="generate">Generate</TabsTrigger>
                  <TabsTrigger value="upload">Upload</TabsTrigger>
                </TabsList>

                <TabsContent value="generate" className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="qrType">QR Code Type</Label>
                    <Select value={qrType} onValueChange={setQrType}>
                      <SelectTrigger id="qrType">
                        <SelectValue placeholder="Select QR type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="attendance">Class Attendance</SelectItem>
                        <SelectItem value="custom">Custom Data</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {qrType === "attendance" ? (
                    <div className="space-y-2">
                      <Label htmlFor="class">Select Class</Label>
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

                      <div className="pt-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="expiry" className="text-sm">
                            Enable Expiry Time
                          </Label>
                          <Switch id="expiry" checked={expiryEnabled} onCheckedChange={setExpiryEnabled} />
                        </div>

                        {expiryEnabled && (
                          <div className="mt-2">
                            <Label htmlFor="expiryTime" className="text-sm">
                              Expires after (minutes)
                            </Label>
                            <Input
                              id="expiryTime"
                              type="number"
                              value={expiryTime}
                              onChange={(e) => setExpiryTime(e.target.value)}
                              min="1"
                              max="1440"
                              className="mt-1"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="customData">Custom Data</Label>
                      <Textarea
                        id="customData"
                        placeholder="Enter custom data for QR code"
                        value={qrValue}
                        onChange={(e) => setQrValue(e.target.value)}
                        className="min-h-[100px]"
                      />
                    </div>
                  )}

                  <Button
                    onClick={generateQR}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                    disabled={
                      isGenerating || (qrType === "attendance" && !selectedClass) || (qrType === "custom" && !qrValue)
                    }
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <QrCode className="mr-2 h-4 w-4" />
                        Generate QR Code
                      </>
                    )}
                  </Button>
                </TabsContent>

                <TabsContent value="upload" className="space-y-4 pt-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="hidden"
                    />

                    {isUploading ? (
                      <div className="py-4">
                        <Loader2 className="h-10 w-10 text-gray-400 mx-auto animate-spin" />
                        <p className="mt-2 text-sm text-gray-500">Uploading...</p>
                      </div>
                    ) : uploadedImage ? (
                      <div className="py-2">
                        <div className="relative w-32 h-32 mx-auto">
                          <img
                            src={uploadedImage || "/placeholder.svg"}
                            alt="Uploaded QR Code"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <p className="mt-2 text-sm text-gray-500">QR code uploaded</p>
                        <Button variant="outline" size="sm" className="mt-2" onClick={triggerFileUpload}>
                          <RefreshCw className="mr-2 h-3 w-3" />
                          Change
                        </Button>
                      </div>
                    ) : (
                      <div className="py-4" onClick={triggerFileUpload}>
                        <ImageIcon className="h-10 w-10 text-gray-400 mx-auto" />
                        <p className="mt-2 text-sm text-gray-500">Click to upload a QR code image</p>
                        <p className="text-xs text-gray-400">PNG, JPG or GIF up to 5MB</p>
                      </div>
                    )}
                  </div>

                  <Button onClick={triggerFileUpload} className="w-full" disabled={isUploading}>
                    <Upload className="mr-2 h-4 w-4" />
                    {uploadedImage ? "Upload Another QR Code" : "Upload QR Code"}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>QR Code History</CardTitle>
              <CardDescription>Recently generated QR codes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center p-2 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="h-10 w-10 bg-gray-100 rounded flex items-center justify-center mr-3">
                      <QrCode className="h-5 w-5 text-gray-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {["Database Management", "Data Structures", "Computer Networks"][i - 1]}
                      </p>
                      <p className="text-xs text-gray-500">Generated {["2 hours", "1 day", "3 days"][i - 1]} ago</p>
                    </div>
                    <Button variant="ghost" size="icon" className="ml-2">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="border-t pt-4 flex justify-center">
              <Button variant="link" className="text-sm">
                View All History
              </Button>
            </CardFooter>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>QR Code Preview</CardTitle>
              <CardDescription>
                {qrImage || uploadedImage
                  ? "Your QR code is ready to use"
                  : "Generate or upload a QR code to see preview"}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center p-6">
              {qrImage || uploadedImage ? (
                <div className="text-center">
                  <div className="bg-white p-4 rounded-xl shadow-md inline-block mb-6">
                    <img src={qrImage || uploadedImage} alt="QR Code" className="w-64 h-64 object-contain" />
                  </div>

                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      {qrType === "attendance" && selectedClass
                        ? facultyClasses.find((c) => c.id === selectedClass)?.name
                        : "Custom QR Code"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {qrType === "attendance" && selectedClass
                        ? `${facultyClasses.find((c) => c.id === selectedClass)?.code} • Generated on ${new Date().toLocaleString()}`
                        : `Generated on ${new Date().toLocaleString()}`}
                    </p>

                    {qrType === "attendance" && expiryEnabled && (
                      <div className="mt-2 flex items-center justify-center text-amber-600 text-sm">
                        <Clock className="h-4 w-4 mr-1" />
                        Expires after {expiryTime} minutes
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-center gap-3">
                    <Button onClick={downloadQR}>
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>

                    <Button variant="outline">
                      <Share2 className="mr-2 h-4 w-4" />
                      Share
                    </Button>

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <Calendar className="mr-2 h-4 w-4" />
                          Schedule
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Schedule QR Code</DialogTitle>
                          <DialogDescription>
                            Set a time for this QR code to be automatically generated and shared.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="scheduleDate" className="text-right">
                              Date
                            </Label>
                            <Input
                              id="scheduleDate"
                              type="date"
                              className="col-span-3"
                              min={new Date().toISOString().split("T")[0]}
                            />
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="scheduleTime" className="text-right">
                              Time
                            </Label>
                            <Input id="scheduleTime" type="time" className="col-span-3" />
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="repeatOption" className="text-right">
                              Repeat
                            </Label>
                            <Select defaultValue="none">
                              <SelectTrigger id="repeatOption" className="col-span-3">
                                <SelectValue placeholder="Select repeat option" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Do not repeat</SelectItem>
                                <SelectItem value="daily">Daily</SelectItem>
                                <SelectItem value="weekly">Weekly</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="submit">
                            <Check className="mr-2 h-4 w-4" />
                            Schedule
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <QrCode className="mx-auto h-16 w-16 text-gray-300" />
                  <h3 className="mt-4 text-lg font-medium text-gray-500">No QR Code Generated</h3>
                  <p className="mt-1 text-sm text-gray-400">Use the settings panel to generate or upload a QR code</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </FacultyLayout>
  )
}
