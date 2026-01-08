
import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';

interface CameraViewProps {
  onCapture?: (base64: string) => void;
  isActive: boolean;
}

export interface CameraHandle {
  capture: () => string | null;
}

const CameraView = forwardRef<CameraHandle, CameraViewProps>(({ isActive }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError("无法访问摄像头，请检查权限。");
        console.error("Camera access error:", err);
      }
    };

    if (isActive) {
      startCamera();
    } else if (stream) {
      (stream as MediaStream).getTracks().forEach(track => track.stop());
    }

    return () => {
      if (stream) {
        (stream as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [isActive]);

  useImperativeHandle(ref, () => ({
    capture: () => {
      if (!videoRef.current || !canvasRef.current) return null;
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    }
  }));

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl ring-1 ring-slate-200">
      {isActive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-500">
          <i className="fas fa-video-slash text-4xl mb-2"></i>
          <span className="ml-4 font-medium">摄像头未开启</span>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-500/10 backdrop-blur-sm text-red-600 p-4 text-center">
          <div>
            <i className="fas fa-exclamation-circle text-2xl mb-2"></i>
            <p className="font-semibold">{error}</p>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
      
      {/* Scanning Overlay Animation */}
      {isActive && (
         <div className="absolute inset-0 pointer-events-none">
            <div className="w-full h-1 bg-blue-500/50 absolute top-0 animate-[scan_3s_linear_infinite]"></div>
            <div className="absolute top-4 left-4 border-t-2 border-l-2 border-blue-500 w-8 h-8"></div>
            <div className="absolute top-4 right-4 border-t-2 border-r-2 border-blue-500 w-8 h-8"></div>
            <div className="absolute bottom-4 left-4 border-b-2 border-l-2 border-blue-500 w-8 h-8"></div>
            <div className="absolute bottom-4 right-4 border-b-2 border-r-2 border-blue-500 w-8 h-8"></div>
         </div>
      )}
      <style>{`
        @keyframes scan {
          0% { top: 0; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
});

export default CameraView;
