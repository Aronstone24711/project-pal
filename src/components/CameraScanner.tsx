import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, Loader2, ScanLine, ImageIcon, Keyboard, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { invokeFunction } from "@/lib/invokeFunction";
import { Component } from "@/types/arduino";

export const MAX_PHOTOS = 10;
const MAX_EDGE = 1280;
const CONCURRENCY = 3;

interface Photo { id: string; dataUrl: string }

/** Shrinks a picture so each one stays far below the server's size limit. */
const compressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode")); };
    img.src = url;
  });

const keyOf = (n: string) => n.trim().toLowerCase();

/** Same part seen in several photos is counted once (highest quantity wins). */
const mergeComponents = (lists: Component[][]): Component[] => {
  const map = new Map<string, Component>();
  for (const list of lists) {
    for (const c of list) {
      if (!c?.name) continue;
      const k = keyOf(c.name);
      const qty = Math.max(1, Number(c.quantity) || 1);
      const prev = map.get(k);
      if (!prev) map.set(k, { ...c, quantity: qty });
      else if (qty > prev.quantity) prev.quantity = qty;
    }
  }
  return [...map.values()];
};

interface CameraScannerProps {
  onComponentsIdentified: (components: Component[]) => void;
  language: string;
}

const CameraScanner = ({ onComponentsIdentified, language }: CameraScannerProps) => {
  const [mode, setMode] = useState<"select" | "camera" | "manual">("select");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [manualComponents, setManualComponents] = useState<string[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Set video srcObject when stream is available and video element is mounted
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, mode]);

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 1280, height: 720 }
      });
      setStream(mediaStream);
      setMode("camera");
    } catch (error) {
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please check permissions.",
        variant: "destructive"
      });
    }
  }, [toast]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const addPhotos = useCallback((urls: string[]) => {
    setPhotos(prev => {
      const room = MAX_PHOTOS - prev.length;
      if (urls.length > room) {
        toast({
          title: `Up to ${MAX_PHOTOS} photos`,
          description: room > 0
            ? `Only the first ${room} were added.`
            : "Remove a photo to add another.",
          variant: "destructive"
        });
      }
      const stamp = Date.now();
      return [...prev, ...urls.slice(0, Math.max(0, room)).map((dataUrl, i) => ({ id: `${stamp}-${prev.length + i}`, dataUrl }))];
    });
  }, [toast]);

  const captureImage = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL("image/jpeg", 0.8);
        addPhotos([imageData]);
        stopCamera();
        setMode("select");
      }
    }
  }, [stopCamera, addPhotos]);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter(f => f.type.startsWith("image/"));
    event.target.value = ""; // allow choosing the same file again
    if (files.length === 0) return;
    const results = await Promise.allSettled(files.slice(0, MAX_PHOTOS).map(compressImage));
    const ok = results.flatMap(r => (r.status === "fulfilled" ? [r.value] : []));
    const bad = results.length - ok.length;
    if (bad > 0) {
      toast({
        title: "Some pictures could not be read",
        description: `${bad} file${bad > 1 ? "s were" : " was"} skipped. Try JPG or PNG.`,
        variant: "destructive"
      });
    }
    // Files beyond the 10 cap are reported too.
    if (files.length > MAX_PHOTOS) {
      toast({ title: `Up to ${MAX_PHOTOS} photos`, description: "Extra pictures were ignored.", variant: "destructive" });
    }
    if (ok.length) addPhotos(ok);
  }, [addPhotos, toast]);

  const removePhoto = (id: string) => setPhotos(prev => prev.filter(p => p.id !== id));

  const analyzeImages = async () => {
    if (photos.length === 0) return;
    setIsAnalyzing(true);
    setProgress(0);
    const results: (Component[] | null)[] = new Array(photos.length).fill(null);
    let next = 0;
    let done = 0;
    let lastError = "";
    const worker = async () => {
      while (next < photos.length) {
        const i = next++;
        try {
          const { data, error } = await invokeFunction<{ components?: Component[] }>("analyze-components", {
            body: { imageBase64: photos[i].dataUrl, action: "identify" }
          });
          if (error) throw error;
          results[i] = Array.isArray(data?.components) ? data.components : [];
        } catch (e: unknown) {
          lastError = (e instanceof Error ? e.message : "") || lastError;
        } finally {
          done++;
          setProgress(done);
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, photos.length) }, worker));
      const succeeded = results.filter((r): r is Component[] => r !== null);
      const failed = photos.length - succeeded.length;
      if (succeeded.length === 0) {
        toast({ title: "Analysis Failed", description: lastError || "Please try again.", variant: "destructive" });
        return;
      }
      const merged = mergeComponents(succeeded);
      if (merged.length === 0) {
        toast({
          title: "No Components Found",
          description: "Try clearer photos with better lighting.",
          variant: "destructive"
        });
        return;
      }
      toast({
        title: "Components Identified!",
        description: `Found ${merged.length} parts across ${succeeded.length} photo${succeeded.length > 1 ? "s" : ""}.` +
          (failed ? ` ${failed} photo${failed > 1 ? "s" : ""} could not be analyzed.` : "")
      });
      onComponentsIdentified(merged);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addManualComponent = () => {
    const trimmed = manualInput.trim();
    if (trimmed && !manualComponents.includes(trimmed)) {
      setManualComponents(prev => [...prev, trimmed]);
      setManualInput("");
    }
  };

  const removeManualComponent = (item: string) => {
    setManualComponents(prev => prev.filter(c => c !== item));
  };

  const handleManualKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addManualComponent();
    }
  };

  const submitManualComponents = () => {
    if (manualComponents.length === 0) {
      toast({
        title: "No Components",
        description: "Please add at least one component.",
        variant: "destructive"
      });
      return;
    }

    const components: Component[] = manualComponents.map((name, idx) => ({
      name,
      type: "other",
      quantity: 1,
      description: `Manually entered: ${name}`,
    }));

    toast({
      title: "Components Added!",
      description: `${components.length} components ready.`
    });
    onComponentsIdentified(components);
  };

  const resetCapture = () => {
    setPhotos([]);
    setMode("select");
    stopCamera();
  };

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Scan Your Items</h2>
        <p className="text-muted-foreground">
          Take photos, upload up to 10 pictures, or type in what you have!
        </p>
      </div>

      {mode === "select" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card 
            className="cursor-pointer hover:border-primary transition-all hover:shadow-lg group"
            onClick={() => !full && startCamera()}
            aria-disabled={full}
          >
            <CardContent className="p-6 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Camera className="w-7 h-7 text-primary" />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-foreground text-sm">Live Camera</h3>
                <p className="text-xs text-muted-foreground">Capture in real-time</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:border-primary transition-all hover:shadow-lg group"
            onClick={() => !full && fileInputRef.current?.click()}
            aria-disabled={full}
          >
            <CardContent className="p-6 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Upload className="w-7 h-7 text-primary" />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-foreground text-sm">Upload Photo</h3>
                <p className="text-xs text-muted-foreground">Up to {MAX_PHOTOS} pictures</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:border-primary transition-all hover:shadow-lg group"
            onClick={() => setMode("manual")}
          >
            <CardContent className="p-6 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Keyboard className="w-7 h-7 text-primary" />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-foreground text-sm">Type Manually</h3>
                <p className="text-xs text-muted-foreground">Enter components</p>
              </div>
            </CardContent>
          </Card>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label={`Upload up to ${MAX_PHOTOS} photos`}
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {mode === "manual" && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Arduino Uno, LED, Resistor, Cardboard..."
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={handleManualKeyDown}
                className="flex-1"
                maxLength={100}
              />
              <Button onClick={addManualComponent} size="icon" disabled={!manualInput.trim()}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {manualComponents.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {manualComponents.map((item) => (
                  <Badge key={item} variant="secondary" className="gap-1 px-3 py-1.5 text-sm">
                    {item}
                    <button onClick={() => removeManualComponent(item)} className="ml-1 hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="flex gap-3 justify-center pt-2">
              <Button variant="outline" onClick={resetCapture}>
                Cancel
              </Button>
              <Button onClick={submitManualComponents} disabled={manualComponents.length === 0} className="gap-2">
                <ScanLine className="w-4 h-4" />
                Find Projects ({manualComponents.length})
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {mode === "camera" && (
        <Card className="overflow-hidden">
          <CardContent className="p-0 relative">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full aspect-video object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-3/4 h-3/4 border-2 border-dashed border-primary/50 rounded-lg flex items-center justify-center">
                <ScanLine className="w-12 h-12 text-primary/50 animate-pulse" />
              </div>
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
              <Button variant="outline" onClick={resetCapture}>
                Cancel
              </Button>
              <Button onClick={captureImage} className="gap-2">
                <Camera className="w-4 h-4" />
                Capture
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {photos.length > 0 && mode !== "camera" && mode !== "manual" && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm">Your photos</h3>
              <span className="text-sm text-muted-foreground" aria-live="polite">
                {photos.length} / {MAX_PHOTOS} photos{full ? " (maximum)" : ""}
              </span>
            </div>
            <ul className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {photos.map((p, i) => (
                <li key={p.id} className="relative">
                  <img src={p.dataUrl} alt={`Photo ${i + 1} of your parts`} className="w-full aspect-square object-cover rounded-md" />
                  <button
                    type="button"
                    onClick={() => removePhoto(p.id)}
                    disabled={isAnalyzing}
                    aria-label={`Remove photo ${i + 1}`}
                    className="absolute top-1 right-1 rounded-full bg-background/90 p-1 shadow hover:text-destructive disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <p role="status" aria-live="polite" className="text-sm text-muted-foreground text-center min-h-5">
              {isAnalyzing ? `Analyzing photo ${Math.min(progress + 1, photos.length)} of ${photos.length}...` : ""}
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button variant="outline" onClick={resetCapture} disabled={isAnalyzing}>
                <ImageIcon className="w-4 h-4 mr-2" />
                Clear all
              </Button>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isAnalyzing || full}>
                <Plus className="w-4 h-4 mr-2" />
                Add more
              </Button>
              <Button onClick={analyzeImages} disabled={isAnalyzing} className="gap-2">
                {isAnalyzing ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Analyzing...</>
                ) : (
                  <><ScanLine className="w-4 h-4" />Identify Components ({photos.length})</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <canvas ref={canvasRef} className="hidden" />

      <div className="text-center text-sm text-muted-foreground">
        <p>📸 Tip: Good lighting, items spread apart. More photos from different angles help find every part</p>
      </div>
    </div>
  );
};

export default CameraScanner;
