"use client";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { QrCode, Camera, Smartphone, MapPin, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { markAttendance } from "@/lib/virtual-storage";
export function QrScanner({ studentId }) {
    const [isScanning, setIsScanning] = useState(false);
    const [manualEntry, setManualEntry] = useState(false);
    const [sessionId, setSessionId] = useState("");
    const [otp, setOtp] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [location, setLocation] = useState(null);
    const [locationError, setLocationError] = useState(null);
    const [cameraError, setCameraError] = useState(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const { toast } = useToast();
    // Get user's location
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                setLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });
            }, (error) => {
                console.error("Error getting location:", error);
                setLocationError("Unable to access your location. Please enable location services to mark attendance accurately.");
            });
        }
        else {
            setLocationError("Geolocation is not supported by your browser.");
        }
    }, []);
    // Clean up camera resources when component unmounts
    useEffect(() => {
        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                const tracks = videoRef.current.srcObject.getTracks();
                tracks.forEach((track) => track.stop());
            }
        };
    }, []);
    const startScanner = async () => {
        setCameraError(null);
        setIsScanning(true);
        try {
            // Request camera access
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "environment" },
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
                // Start scanning for QR codes
                scanQRCode();
            }
        }
        catch (error) {
            console.error("Error accessing camera:", error);
            setCameraError("Unable to access camera. Please check your camera permissions.");
            setIsScanning(false);
        }
    };
    const scanQRCode = () => {
        if (!videoRef.current || !canvasRef.current)
            return;
        const canvas = canvasRef.current;
        const video = videoRef.current;
        const context = canvas.getContext("2d");
        if (!context)
            return;
        // Check if video is ready
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            // Set canvas dimensions to match video
            canvas.height = video.videoHeight;
            canvas.width = video.videoWidth;
            // Draw video frame to canvas
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            // In a real implementation, we would use a QR code scanning library here
            // For demo purposes, we'll simulate finding a QR code after 3 seconds
            setTimeout(() => {
                stopScanner();
                const demoSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
                setSessionId(demoSessionId);
                toast({
                    title: "QR Code Scanned",
                    description: "Please enter the OTP sent to your email to verify your attendance.",
                });
            }, 3000);
        }
        // Continue scanning
        requestAnimationFrame(scanQRCode);
    };
    const stopScanner = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
            videoRef.current.srcObject = null;
        }
        setIsScanning(false);
    };
    const handleManualEntry = () => {
        setManualEntry(true);
        setIsScanning(false);
        stopScanner();
    };
    const submitAttendance = async () => {
        if (!sessionId) {
            toast({
                title: "Session ID Required",
                description: "Please scan a QR code or enter a session ID.",
                variant: "destructive",
            });
            return;
        }
        if (!manualEntry && !otp) {
            toast({
                title: "OTP Required",
                description: "Please enter the OTP sent to your email.",
                variant: "destructive",
            });
            return;
        }
        if (!location) {
            toast({
                title: "Location Required",
                description: "Please enable location services to mark attendance.",
                variant: "destructive",
            });
            return;
        }
        setIsSubmitting(true);
        try {
            // Mark attendance with location
            const method = manualEntry ? "fallback" : "qr";
            const record = markAttendance(sessionId, studentId, method, location);
            toast({
                title: "Attendance Marked",
                description: record.status === "present"
                    ? "Your attendance has been successfully marked."
                    : "Your attendance has been marked but flagged for verification.",
            });
            // Reset form
            setSessionId("");
            setOtp("");
            setManualEntry(false);
        }
        catch (error) {
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to mark attendance. Please try again.",
                variant: "destructive",
            });
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (<div className="w-full max-w-md">
      {locationError && (<Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4"/>
          <AlertTitle>Location Error</AlertTitle>
          <AlertDescription>{locationError}</AlertDescription>
        </Alert>)}

      {!isScanning && !sessionId && !manualEntry ? (<div className="flex flex-col items-center space-y-4">
          <div className="flex h-64 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50">
            <QrCode className="mb-2 h-16 w-16 text-slate-400"/>
            <p className="text-center text-slate-500">Scan the QR code displayed by your instructor</p>
            {location && (<div className="mt-2 flex items-center text-xs text-green-600">
                <MapPin className="mr-1 h-3 w-3"/>
                <span>Location detected</span>
              </div>)}
          </div>
          <div className="flex w-full gap-4">
            <Button onClick={startScanner} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              <Camera className="mr-2 h-4 w-4"/>
              Scan QR Code
            </Button>
            <Button variant="outline" onClick={handleManualEntry} className="flex-1">
              <Smartphone className="mr-2 h-4 w-4"/>
              Enter Manually
            </Button>
          </div>
        </div>) : isScanning ? (<div className="flex flex-col items-center space-y-4">
          <div className="relative h-64 w-full overflow-hidden rounded-lg border-2 border-slate-300 bg-slate-50">
            {cameraError ? (<div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                <AlertCircle className="mb-2 h-10 w-10 text-red-500"/>
                <p className="text-red-500">{cameraError}</p>
              </div>) : (<>
                <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted></video>
                <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover opacity-0"></canvas>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-48 w-48 animate-pulse rounded-md border-4 border-indigo-500"></div>
                </div>
                <div className="absolute bottom-2 left-0 right-0 text-center text-sm text-white">
                  <p className="bg-black/50 p-1">Scanning for QR code...</p>
                </div>
              </>)}
          </div>
          <Button variant="outline" onClick={stopScanner}>
            Cancel
          </Button>
        </div>) : manualEntry ? (<div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sessionId">Session ID</Label>
            <Input id="sessionId" placeholder="Enter the session ID provided by your instructor" value={sessionId} onChange={(e) => setSessionId(e.target.value)}/>
          </div>
          <div className="flex gap-4">
            <Button onClick={submitAttendance} disabled={!sessionId || isSubmitting || !location} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
            <Button variant="outline" onClick={() => {
                setManualEntry(false);
                setSessionId("");
            }} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>) : (<div className="space-y-4">
          <div className="rounded-md border border-green-200 bg-green-50 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <QrCode className="h-5 w-5 text-green-600"/>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">QR Code Scanned Successfully</h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>Session ID: {sessionId}</p>
                  {location && (<p className="mt-1 flex items-center text-xs">
                      <MapPin className="mr-1 h-3 w-3"/>
                      Location: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </p>)}
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="otp">Enter OTP</Label>
            <Input id="otp" placeholder="Enter the OTP sent to your email" value={otp} onChange={(e) => setOtp(e.target.value)}/>
            <p className="text-xs text-slate-500">For demo purposes, you can enter any value as OTP.</p>
          </div>
          <div className="flex gap-4">
            <Button onClick={submitAttendance} disabled={!otp || isSubmitting || !location} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {isSubmitting ? "Submitting..." : "Verify & Submit"}
            </Button>
            <Button variant="outline" onClick={() => {
                setSessionId("");
                setOtp("");
            }} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>)}
    </div>);
}
