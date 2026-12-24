import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { invokeFunction } from "@/lib/invokeFunction";
import { pcbCsv, pcbParts, pcbResultSchema, preparePcbPhoto, type PCBResult } from "@/lib/pcb";
import type { Component } from "@/types/arduino";

export default function PCBAnalyzer({ language, onBack, onFindProjects }: {
  language: string; onBack: () => void; onFindProjects: (parts: Component[]) => void;
}) {
  const [photos, setPhotos] = useState<Partial<Record<"top" | "bottom", string>>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [result, setResult] = useState<PCBResult | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraSide, setCameraSide] = useState<"top" | "bottom">("top");
  const video = useRef<HTMLVideoElement>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach(t => t.stop());
  }, [stream]);
  const add = async (file: File, side: "top" | "bottom") => {
    setPreparing(true); setError(""); setResult(null);
    try { const data = await preparePcbPhoto(file); if (mounted.current) setPhotos(p => ({ ...p, [side]: data })); }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : "Could not read this photo."); }
    finally { if (mounted.current) setPreparing(false); }
  };
  const camera = async (side: "top" | "bottom") => {
    setError("");
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 3840 }, height: { ideal: 2160 } } });
      if (!mounted.current) { next.getTracks().forEach(t => t.stop()); return; }
      setCameraSide(side); setStream(next);
    } catch { setError("Camera access is unavailable. Allow camera permission or upload a high-resolution photo."); }
  };
  const capture = async () => {
    const v = video.current; if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas"); canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.98));
    stream?.getTracks().forEach(t => t.stop()); setStream(null);
    if (blob) await add(new File([blob], "pcb-camera.jpg", { type: "image/jpeg" }), cameraSide);
  };
  const analyze = async () => {
    setBusy(true); setError(""); setResult(null);
    const sides = (["top", "bottom"] as const).filter(side => photos[side]);
    // This call runs to completion: the loading notice never aborts a billed generation.
    const { data, error: failure } = await invokeFunction("analyze-components", {
      body: { action: "analyze_pcb", images: sides.map(side => photos[side]), sides, language }, timeoutMs: null,
    });
    if (!mounted.current) return;
    if (failure) setError(failure.message);
    else {
      const parsed = pcbResultSchema.safeParse(data);
      if (!parsed.success) setError("The analyzer returned an incomplete result. Your photos are kept; please try again.");
      else if (parsed.data.status === "no_board") setError("No circuit board detected. Fill the frame with a flat board and try again.");
      else if (parsed.data.status === "blurry") setError("This photo is too blurry to read chip markings. Refocus, avoid glare and retake it.");
      else setResult(parsed.data);
    }
    setBusy(false);
  };
  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob(["\uFEFF", pcbCsv(result)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "pcb-bill-of-materials.csv";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const groups = result ? [...new Set(result.components.map(c => c.type))] : [];
  return <section className="max-w-3xl mx-auto space-y-4" aria-label="PCB Analyzer">
    <Button variant="outline" onClick={onBack} disabled={busy || preparing}>Back to scanner</Button>
    <h2 className="text-2xl font-bold">PCB Analyzer</h2>
    <p className="text-muted-foreground">Upload or photograph 1–2 sides of a circuit board. Keep the board flat, use bright even light, avoid glare, and fill the frame.</p>
    <p className="text-sm text-muted-foreground">Use photos at least 2000px on the long edge. Disconnect power first. Never handle exposed mains, damaged lithium batteries or charged capacitors.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      {(["top", "bottom"] as const).map(side => <Card key={side}><CardContent className="p-4 space-y-3">
        <h3 className="font-semibold">{side === "top" ? "Top side" : "Bottom side"} (optional)</h3>
        {photos[side] && <img src={photos[side]} alt={`PCB ${side} side`} className="w-full max-h-64 object-contain rounded" />}
        <label className="block text-sm">Upload {side} photo<input aria-label={`Upload ${side} PCB photo`} type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm mt-2" disabled={busy || preparing || !!stream} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void add(f, side); }} /></label>
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy || preparing || !!stream} onClick={() => camera(side)}>Camera: {side}</Button>
          {photos[side] && <Button variant="ghost" disabled={busy || preparing} onClick={() => { setPhotos(p => ({ ...p, [side]: undefined })); setResult(null); }}>Remove {side} photo</Button>}</div>
      </CardContent></Card>)}
    </div>
    {stream && <div className="space-y-2"><video ref={video} autoPlay playsInline muted className="w-full rounded" aria-label="PCB camera preview" /><Button onClick={capture}>Capture {cameraSide} photo</Button><Button variant="outline" onClick={() => setStream(null)}>Close camera</Button></div>}
    {preparing && <p role="status">Preparing high-resolution photo…</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button onClick={analyze} disabled={busy || preparing || !!stream || !Object.values(photos).some(Boolean)}>{busy ? "Analyzing PCB…" : "Analyze PCB"}</Button>
    {busy && <p role="status">Reading chip markings and checking visible issues. This may take a few minutes; keep this screen open.</p>}
    <p className="text-sm text-muted-foreground">AI identification can be wrong. Verify parts with a multimeter or datasheet. A photo cannot confirm electrical safety or hidden faults.</p>
    {result && <>
      <Card><CardContent className="p-4 space-y-2"><h3 className="font-semibold">Board summary</h3><p>{result.boardSummary.likelyPurpose}</p><Badge variant="secondary">{result.boardSummary.confidence} confidence</Badge></CardContent></Card>
      {groups.map(type => { const parts = result.components.filter(c => c.type === type); return <Card key={type}><CardContent className="p-4 space-y-3"><h3 className="font-semibold">{type} · {parts.length}</h3><ul className="space-y-3">{parts.map((c, i) => <li key={i} className="border border-border rounded p-3 space-y-1 break-words"><div className="flex flex-wrap gap-2 items-center"><strong>{c.designator || "No visible designator"}</strong><Badge variant={c.confidence === "low" ? "outline" : "secondary"}>{c.confidence} confidence</Badge><span>{c.side}</span></div><p>Marking: {c.markingRead ?? "Unreadable"}</p><p>Value / part: {c.value ?? "Unknown"} · Package: {c.package ?? "Unknown"}</p><p>{c.function}</p></li>)}</ul></CardContent></Card>; })}
      {!result.components.length && <p>No mounted components could be identified confidently. Try a closer, sharper photo.</p>}
      <Card><CardContent className="p-4 space-y-2"><h3 className="font-semibold">Visible issues</h3>{result.visibleIssues.length ? <ul className="list-disc pl-5">{result.visibleIssues.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p>No visible issues identified; this does not mean the board is fault-free.</p>}<h3 className="font-semibold">Safety warnings</h3><ul className="list-disc pl-5">{result.safetyWarnings.map((s, i) => <li key={i}>{s}</li>)}<li>Do not power or desolder an unknown board until its hazards are assessed.</li></ul></CardContent></Card>
      <p className="text-sm text-muted-foreground">These parts are mounted, not loose supplies. Project suggestions are exploratory: verify values and safe recovery before reuse.</p>
      <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={download} disabled={!result.components.length}>Download CSV</Button><Button onClick={() => onFindProjects(pcbParts(result))} disabled={!result.components.length}>Find projects with these parts</Button></div>
    </>}
  </section>;
}
