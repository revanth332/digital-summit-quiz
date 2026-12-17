import { Camera, AlertCircle, LogOut, Mail,Loader2, ArrowLeft,ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import QrScanner from "qr-scanner";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import API from "@/services/API";


export default function QrCodeScanner({handleUserData} : {handleUserData : (data : any) => void}) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const scannerRef = useRef<QrScanner | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const { toast } = useToast();
    const [fetchingState, setFetchingState] = useState("idle");


  useEffect(() => {
    startScanning();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.destroy();
      }
    };
  }, []);

  const handlefetchingDetails = async (qrId : string) => {
    // console.log(qrId);
    try {
      setFetchingState("fetching details...");
      const result = await API.get.getUserDetails(qrId);
      if(result){
        handleUserData(result);
      }
      else{
        toast({
          variant : "destructive",
          title: "User details not found",
          duration: 3500
        })
      }
    } catch (err) {
      console.log(err);
      toast({
        variant : "destructive",
        title: "Something wen wrong!"+err,
        description:"Error while feching details",
        duration: 3500
      })
    }
    finally{
      setFetchingState("idle")
    }
  };

  const startScanning = async (): Promise<void> => {
    setIsScanning(true);

    try {
      if (!videoRef.current) return;

      scannerRef.current = new QrScanner(
        videoRef.current,
        (result) => {
          try {
            const parsedData = JSON.parse(result.data);
            handlefetchingDetails(parsedData)
          } catch (err) {
            toast({
                variant : "destructive",
                title: "Something wen wrong!",
                description:"Invalid QR code data format",
                duration: 1500
              })
          }
          setIsScanning(false);
          scannerRef.current?.stop();
        },
        {
          returnDetailedScanResult: true,
          highlightScanRegion: false,
          highlightCodeOutline: false,
        }
      );

      await scannerRef.current.start();
    } catch (err) {
        toast({
            variant : "destructive",
            title: "Something wen wrong!",
            description:"Unable to access Camera",
            duration: 1500
          })
      setIsScanning(false);
    }
  };

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.destroy();
    }
    setIsScanning(false);
  };

  
  return (
    <div className="max-w-md w-full">
                <div className="relative aspect-video bg-black rounded-lg h-[400px] w-[330px] overflow-hidden">
                <video ref={videoRef} className="w-full h-full object-cover" />
                {isScanning && <div className="absolute inset-0 flex items-center justify-center bg-miracle-lightBlue h-[2px] w-[93%] mx-auto animate-upDown"></div> }
                {!isScanning && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black">
                    <Camera className="w-16 h-16 text-miracle-white opacity-50" />
                  </div>
                )}
              </div>

              <Button
                  onClick={isScanning ? stopScanning : startScanning}
                  className="mt-5 w-[330px] bg-[#0d416b] hover:bg-[#0d416b]/90"
                  disabled={fetchingState !== "idle"}
                >
                  {isScanning
                    ? "Stop Scan"
                    : fetchingState.includes("fetching")
                    ? <span className="flex items-center"><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Fetching Details...</span> 
                    : <span className="flex items-center"> <ScanLine className="h-5 w-5 inline mr-2" /> <span>Scan QR Code</span> </span>}
                </Button>
          </div>
  )
}
