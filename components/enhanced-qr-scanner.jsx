"use client";
import { useState, useEffect, useRef } from "react";
import { Camera, FlipHorizontal, Loader2, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { markAttendance } from "@/lib/virtual-storage";
import { useToast } from "@/hooks/use-toast";
export function EnhancedQRScanner({ onSuccess, onError, className }) {
    const [scanning, setScanning] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [location, setLocation] = useState(null);
    const [locationError, setLocationError] = useState(null);
    const [locationLoading, setLocationLoading] = useState(false);
    const [cameraPermission, setCameraPermission] = useState(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const { toast } = useToast();
    // Function to get user's location
    const getLocation = () => {
        setLocationLoading(true);
        setLocationError(null);
        if (!navigator.geolocation) {
            setLocationError("Geolocation is not supported by your browser");
            setLocationLoading(false);
            return;
        }
        navigator.geolocation.getCurrentPosition((position) => {
            setLocation(position.coords);
            setLocationLoading(false);
            toast({
                title: "Location captured",
                description: `Lat: ${position.coords.latitude.toFixed(4)}, Long: ${position.coords.longitude.toFixed(4)}`,
            });
        }, (error) => {
            setLocationError(`Unable to retrieve your location: ${error.message}`);
            setLocationLoading(false);
            toast({
                variant: "destructive",
                title: "Location error",
                description: "Unable to get your location. Please enable location services.",
            });
        });
    };
    // Start camera
    const startCamera = async () => {
        setError(null);
        setResult(null);
        try {
            const constraints = {
                video: { facingMode: "environment" },
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setCameraPermission(true);
                setScanning(true);
                scanQRCode();
            }
        }
        catch (err) {
            setCameraPermission(false);
            setError("Camera access denied or not available");
            if (onError)
                onError("Camera access denied or not available");
        }
    };
    // Stop camera
    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
            videoRef.current.srcObject = null;
        }
        setScanning(false);
    };
    // Scan QR code from video stream
    const scanQRCode = async () => {
        if (!scanning)
            return;
        // Import jsQR dynamically
        const jsQR = (await import("jsqr")).default;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            const ctx = canvas.getContext("2d");
            if (!ctx)
                return;
            canvas.height = video.videoHeight;
            canvas.width = video.videoWidth;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "dontInvert",
            });
            if (code) {
                setResult(code.data);
                stopCamera();
                if (onSuccess) {
                    onSuccess(code.data, location || undefined);
                }
                // Mark attendance with location if available
                try {
                    const attendanceData = JSON.parse(code.data);
                    if (attendanceData.studentId && attendanceData.classId) {
                        const locationData = location
                            ? {
                                latitude: location.latitude,
                                longitude: location.longitude,
                                accuracy: location.accuracy,
                            }
                            : undefined;
                        markAttendance(attendanceData.studentId, attendanceData.classId, locationData);
                        toast({
                            title: "Attendance marked",
                            description: `Successfully marked attendance for ${attendanceData.studentId}`,
                        });
                    }
                }
                catch (err) {
                    console.error("Invalid QR code data format", err);
                }
            }
            else {
                // Continue scanning if no QR code found
                requestAnimationFrame(scanQRCode);
            }
        }
        else {
            requestAnimationFrame(scanQRCode);
        }
    };
    // Flip camera (front/back)
    const flipCamera = async () => {
        stopCamera();
        try {
            const currentFacingMode = videoRef.current?.srcObject
                ? videoRef.current.srcObject.getVideoTracks()[0].getSettings().facingMode
                : null;
            const newFacingMode = currentFacingMode === "user" ? "environment" : "user";
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: newFacingMode },
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setScanning(true);
                scanQRCode();
            }
        }
        catch (err) {
            setError("Failed to flip camera");
        }
    };
    // Clean up on unmount
    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, []);
    return (<Card className={`w-full max-w-md mx-auto overflow-hidden ${className}`}>
      <CardHeader className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
        <CardTitle className="flex items-center justify-between">
          <span>QR Code Scanner</span>
          {scanning && (<Button variant="ghost" size="icon" onClick={stopCamera} className="text-white hover:bg-white/20">
              <X className="h-5 w-5"/>
            </Button>)}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 flex flex-col items-center">
        {!scanning && !result && (<div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Camera className="h-16 w-16 text-gray-400"/>
            <p className="text-center text-gray-500">Click the button below to scan a QR code using your camera</p>
          </div>)}

        {scanning && (<div className="relative w-full aspect-square max-w-xs mx-auto rounded-lg overflow-hidden">
            <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover"/>
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover opacity-0"/>
            <div className="absolute inset-0 border-2 border-white/50 rounded-lg pointer-events-none"></div>

            <Button variant="secondary" size="icon" onClick={flipCamera} className="absolute bottom-2 right-2 bg-white/80 hover:bg-white">
              <FlipHorizontal className="h-4 w-4"/>
            </Button>
          </div>)}

        {result && (<div className="w-full mt-4">
            <Alert className="bg-green-50 border-green-200">
              <AlertTitle className="text-green-800">QR Code Scanned Successfully</AlertTitle>
              <AlertDescription className="text-green-700 break-all">{result}</AlertDescription>
            </Alert>
          </div>)}

        {error && (<Alert variant="destructive" className="mt-4">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>)}

        <div className="w-full mt-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="h-4 w-4 text-gray-500"/>
            <span className="text-sm font-medium">Location Status:</span>
          </div>

          {location ? (<div className="space-y-2">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Location Captured
              </Badge>
              <p className="text-xs text-gray-500">
                Latitude: {location.latitude.toFixed(6)}, Longitude: {location.longitude.toFixed(6)}
              </p>
              <p className="text-xs text-gray-500">Accuracy: ±{location.accuracy.toFixed(1)}m</p>
            </div>) : locationLoading ? (<div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-gray-500"/>
              <span className="text-sm text-gray-500">Getting location...</span>
            </div>) : locationError ? (<div>
              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                Location Error
              </Badge>
              <p className="text-xs text-gray-500 mt-1">{locationError}</p>
            </div>) : (<p className="text-sm text-gray-500">Location not captured yet</p>)}
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-2 p-4 pt-0">
        {!scanning && (<Button onClick={startCamera} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700">
            <Camera className="mr-2 h-4 w-4"/>
            Scan QR Code
          </Button>)}

        <Button onClick={getLocation} variant="outline" className="w-full" disabled={locationLoading}>
          {locationLoading ? (<>
              <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
              Getting Location...
            </>) : (<>
              <MapPin className="mr-2 h-4 w-4"/>
              {location ? "Update Location" : "Get Location"}
            </>)}
        </Button>
      </CardFooter>
    </Card>);
}
