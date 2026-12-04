"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, FileText, CheckCircle, AlertCircle, Download, Users, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createStudent, createClass, getDepartments } from "@/lib/virtual-storage";
export default function BulkUploadPage() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("students");
    const [departments, setDepartments] = useState([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState("idle");
    const [uploadedData, setUploadedData] = useState([]);
    const [uploadSummary, setUploadSummary] = useState({
        total: 0,
        success: 0,
        error: 0,
        errors: [],
    });
    const fileInputRef = useRef(null);
    const router = useRouter();
    const { toast } = useToast();
    useEffect(() => {
        // Check if user is logged in
        const userData = localStorage.getItem("user");
        if (!userData) {
            router.push("/");
            return;
        }
        setUser(JSON.parse(userData));
        // Get departments
        const departmentData = getDepartments();
        setDepartments(departmentData);
        setLoading(false);
    }, [router]);
    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        // Check file type (should be CSV)
        if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
            toast({
                title: "Invalid File Type",
                description: "Please upload a CSV file.",
                variant: "destructive",
            });
            return;
        }
        setIsUploading(true);
        setUploadStatus("processing");
        setUploadProgress(0);
        // Simulate file reading and processing
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const csvData = event.target?.result;
                const rows = csvData.split("\n");
                const headers = rows[0].split(",").map((header) => header.trim());
                // Process data based on active tab
                const parsedData = [];
                const errors = [];
                let successCount = 0;
                // Simulate progress
                let progress = 10;
                setUploadProgress(progress);
                const progressInterval = setInterval(() => {
                    progress += 5;
                    if (progress >= 90) {
                        clearInterval(progressInterval);
                    }
                    setUploadProgress(progress);
                }, 100);
                // Process each row
                for (let i = 1; i < rows.length; i++) {
                    if (!rows[i].trim())
                        continue;
                    const values = rows[i].split(",").map((value) => value.trim());
                    const rowData = {};
                    // Map CSV columns to object properties
                    headers.forEach((header, index) => {
                        rowData[header] = values[index] || "";
                    });
                    // Validate required fields based on tab
                    if (activeTab === "students") {
                        if (!rowData.name || !rowData.registerNumber || !rowData.email) {
                            errors.push(`Row ${i}: Missing required fields (name, registerNumber, or email)`);
                            continue;
                        }
                    }
                    else if (activeTab === "classes") {
                        if (!rowData.name || !rowData.code || !rowData.departmentId) {
                            errors.push(`Row ${i}: Missing required fields (name, code, or departmentId)`);
                            continue;
                        }
                    }
                    parsedData.push(rowData);
                    successCount++;
                }
                // Simulate completion
                setTimeout(() => {
                    clearInterval(progressInterval);
                    setUploadProgress(100);
                    setUploadedData(parsedData);
                    setUploadSummary({
                        total: rows.length - 1,
                        success: successCount,
                        error: errors.length,
                        errors,
                    });
                    setUploadStatus(errors.length > 0 ? "error" : "success");
                    setIsUploading(false);
                    toast({
                        title: errors.length > 0 ? "Upload Completed with Errors" : "Upload Successful",
                        description: `${successCount} out of ${rows.length - 1} records processed successfully.`,
                        variant: errors.length > 0 ? "destructive" : "default",
                    });
                }, 1500);
            }
            catch (error) {
                setUploadStatus("error");
                setIsUploading(false);
                setUploadProgress(0);
                toast({
                    title: "Error Processing File",
                    description: "An error occurred while processing the CSV file. Please check the format and try again.",
                    variant: "destructive",
                });
            }
        };
        reader.readAsText(file);
    };
    const handleImport = () => {
        setIsUploading(true);
        setUploadProgress(0);
        // Simulate progress
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += 5;
            if (progress >= 90) {
                clearInterval(progressInterval);
            }
            setUploadProgress(progress);
        }, 100);
        // Simulate importing data
        setTimeout(() => {
            try {
                if (activeTab === "students") {
                    // Import students
                    uploadedData.forEach((student) => {
                        createStudent({
                            name: student.name,
                            registerNumber: student.registerNumber,
                            email: student.email,
                            department: student.departmentId || departments[0].id,
                            year: Number.parseInt(student.year || "1"),
                            section: student.section || "A",
                        });
                    });
                }
                else if (activeTab === "classes") {
                    // Import classes
                    uploadedData.forEach((classData) => {
                        createClass({
                            name: classData.name,
                            code: classData.code,
                            departmentId: classData.departmentId,
                            facultyId: user.id,
                            studentCount: Number.parseInt(classData.studentCount || "0"),
                            students: [],
                        });
                    });
                }
                clearInterval(progressInterval);
                setUploadProgress(100);
                toast({
                    title: "Import Successful",
                    description: `${uploadedData.length} records have been imported successfully.`,
                });
                // Reset state
                setTimeout(() => {
                    setUploadedData([]);
                    setUploadStatus("idle");
                    setUploadProgress(0);
                    setIsUploading(false);
                    // Redirect to appropriate page
                    if (activeTab === "students") {
                        router.push("/dashboard/students/manage");
                    }
                    else {
                        router.push("/dashboard/classes/manage");
                    }
                }, 1000);
            }
            catch (error) {
                clearInterval(progressInterval);
                setUploadStatus("error");
                setIsUploading(false);
                setUploadProgress(0);
                toast({
                    title: "Import Failed",
                    description: "An error occurred while importing the data. Please try again.",
                    variant: "destructive",
                });
            }
        }, 2000);
    };
    const downloadTemplate = () => {
        let csvContent = "";
        if (activeTab === "students") {
            csvContent = "name,registerNumber,email,departmentId,year,section\n";
            csvContent += "John Doe,71812205101,john@example.com,dept1,1,A\n";
            csvContent += "Jane Smith,71812205102,jane@example.com,dept1,2,B";
        }
        else {
            csvContent = "name,code,departmentId,studentCount\n";
            csvContent += "Web Development,CS301,dept1,40\n";
            csvContent += "Data Structures,CS201,dept1,45";
        }
        const blob = new Blob([csvContent], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = activeTab === "students" ? "students_template.csv" : "classes_template.csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };
    if (loading) {
        return (<div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-600"></div>
      </div>);
    }
    return (<div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Bulk Upload</h2>
        <Button variant="outline" onClick={downloadTemplate}>
          <Download className="mr-2 h-4 w-4"/>
          Download Template
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Import Data</CardTitle>
          <CardDescription>Upload CSV files to bulk import students or classes</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="students" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="students" disabled={isUploading || uploadedData.length > 0}>
                <Users className="mr-2 h-4 w-4"/>
                Students
              </TabsTrigger>
              <TabsTrigger value="classes" disabled={isUploading || uploadedData.length > 0}>
                <BookOpen className="mr-2 h-4 w-4"/>
                Classes
              </TabsTrigger>
            </TabsList>

            <TabsContent value="students" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="student-csv">Upload Student CSV</Label>
                <div className="flex flex-col gap-4">
                  <input ref={fileInputRef} type="file" id="student-csv" accept=".csv" className="hidden" onChange={handleFileUpload} disabled={isUploading}/>

                  {uploadStatus === "idle" && (<div className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center hover:bg-slate-100" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="mb-4 h-12 w-12 text-slate-400"/>
                      <h3 className="mb-2 text-lg font-medium">Click to upload or drag and drop</h3>
                      <p className="text-sm text-slate-500">CSV files only (max 10MB)</p>
                    </div>)}

                  {uploadStatus === "processing" && (<div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
                      <div className="flex items-center gap-4">
                        <FileText className="h-8 w-8 text-indigo-500"/>
                        <div className="flex-1">
                          <p className="font-medium">Processing file...</p>
                          <p className="text-sm text-slate-500">This may take a moment</p>
                        </div>
                      </div>
                      <Progress value={uploadProgress} className="h-2 w-full"/>
                    </div>)}

                  {uploadStatus === "success" && (<Alert className="border-green-200 bg-green-50">
                      <CheckCircle className="h-5 w-5 text-green-600"/>
                      <AlertTitle className="text-green-800">Upload Successful</AlertTitle>
                      <AlertDescription className="text-green-700">
                        {uploadSummary.success} records were successfully processed.
                      </AlertDescription>
                    </Alert>)}

                  {uploadStatus === "error" && (<Alert className="border-red-200 bg-red-50">
                      <AlertCircle className="h-5 w-5 text-red-600"/>
                      <AlertTitle className="text-red-800">Upload Completed with Errors</AlertTitle>
                      <AlertDescription className="text-red-700">
                        {uploadSummary.success} records were successfully processed. {uploadSummary.error} records had
                        errors.
                      </AlertDescription>
                    </Alert>)}

                  {uploadedData.length > 0 && (<div className="mt-4 rounded-lg border border-slate-200">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Register Number</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Year</TableHead>
                            <TableHead>Section</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {uploadedData.slice(0, 5).map((student, index) => (<TableRow key={index}>
                              <TableCell>{student.name}</TableCell>
                              <TableCell>{student.registerNumber}</TableCell>
                              <TableCell>{student.email}</TableCell>
                              <TableCell>
                                {departments.find((d) => d.id === student.departmentId)?.name || "Unknown"}
                              </TableCell>
                              <TableCell>{student.year || "1"}</TableCell>
                              <TableCell>{student.section || "A"}</TableCell>
                            </TableRow>))}
                          {uploadedData.length > 5 && (<TableRow>
                              <TableCell colSpan={6} className="text-center text-sm text-slate-500">
                                + {uploadedData.length - 5} more records
                              </TableCell>
                            </TableRow>)}
                        </TableBody>
                      </Table>
                    </div>)}

                  {uploadSummary.errors.length > 0 && (<div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
                      <h4 className="mb-2 font-medium text-red-800">Errors</h4>
                      <ul className="ml-6 list-disc text-sm text-red-700">
                        {uploadSummary.errors.slice(0, 5).map((error, index) => (<li key={index}>{error}</li>))}
                        {uploadSummary.errors.length > 5 && <li>+ {uploadSummary.errors.length - 5} more errors</li>}
                      </ul>
                    </div>)}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="classes" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="class-csv">Upload Class CSV</Label>
                <div className="flex flex-col gap-4">
                  <input ref={fileInputRef} type="file" id="class-csv" accept=".csv" className="hidden" onChange={handleFileUpload} disabled={isUploading}/>

                  {uploadStatus === "idle" && (<div className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center hover:bg-slate-100" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="mb-4 h-12 w-12 text-slate-400"/>
                      <h3 className="mb-2 text-lg font-medium">Click to upload or drag and drop</h3>
                      <p className="text-sm text-slate-500">CSV files only (max 10MB)</p>
                    </div>)}

                  {uploadStatus === "processing" && (<div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
                      <div className="flex items-center gap-4">
                        <FileText className="h-8 w-8 text-indigo-500"/>
                        <div className="flex-1">
                          <p className="font-medium">Processing file...</p>
                          <p className="text-sm text-slate-500">This may take a moment</p>
                        </div>
                      </div>
                      <Progress value={uploadProgress} className="h-2 w-full"/>
                    </div>)}

                  {uploadStatus === "success" && (<Alert className="border-green-200 bg-green-50">
                      <CheckCircle className="h-5 w-5 text-green-600"/>
                      <AlertTitle className="text-green-800">Upload Successful</AlertTitle>
                      <AlertDescription className="text-green-700">
                        {uploadSummary.success} records were successfully processed.
                      </AlertDescription>
                    </Alert>)}

                  {uploadStatus === "error" && (<Alert className="border-red-200 bg-red-50">
                      <AlertCircle className="h-5 w-5 text-red-600"/>
                      <AlertTitle className="text-red-800">Upload Completed with Errors</AlertTitle>
                      <AlertDescription className="text-red-700">
                        {uploadSummary.success} records were successfully processed. {uploadSummary.error} records had
                        errors.
                      </AlertDescription>
                    </Alert>)}

                  {uploadedData.length > 0 && (<div className="mt-4 rounded-lg border border-slate-200">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Code</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Student Count</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {uploadedData.slice(0, 5).map((classData, index) => (<TableRow key={index}>
                              <TableCell>{classData.name}</TableCell>
                              <TableCell>{classData.code}</TableCell>
                              <TableCell>
                                {departments.find((d) => d.id === classData.departmentId)?.name || "Unknown"}
                              </TableCell>
                              <TableCell>{classData.studentCount || "0"}</TableCell>
                            </TableRow>))}
                          {uploadedData.length > 5 && (<TableRow>
                              <TableCell colSpan={4} className="text-center text-sm text-slate-500">
                                + {uploadedData.length - 5} more records
                              </TableCell>
                            </TableRow>)}
                        </TableBody>
                      </Table>
                    </div>)}

                  {uploadSummary.errors.length > 0 && (<div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
                      <h4 className="mb-2 font-medium text-red-800">Errors</h4>
                      <ul className="ml-6 list-disc text-sm text-red-700">
                        {uploadSummary.errors.slice(0, 5).map((error, index) => (<li key={index}>{error}</li>))}
                        {uploadSummary.errors.length > 5 && <li>+ {uploadSummary.errors.length - 5} more errors</li>}
                      </ul>
                    </div>)}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => {
            setUploadedData([]);
            setUploadStatus("idle");
            setUploadProgress(0);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }} disabled={isUploading || uploadStatus === "idle"}>
            Cancel
          </Button>
          <Button onClick={handleImport} disabled={isUploading || uploadedData.length === 0} className="bg-indigo-600 hover:bg-indigo-700">
            {isUploading ? "Importing..." : "Import Data"}
          </Button>
        </CardFooter>
      </Card>
    </div>);
}
