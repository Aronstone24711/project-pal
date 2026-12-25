import { invokeFunction } from "@/lib/invokeFunction";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LabAI {
  analyze(images: Blob[], signal: AbortSignal): Promise<any>;
  design(request: Record<string, unknown>, images: Blob[], signal: AbortSignal): Promise<any>;
}

/** Shrinks a photo so five of them fit comfortably in one request. */
async function toDataUrl(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

async function call(body: Record<string, unknown>, images: Blob[], signal: AbortSignal) {
  const urls = await Promise.all(images.map(toDataUrl));
  signal.throwIfAborted();
  const { data, error } = await invokeFunction("pcb-lab", { body: { ...body, images: urls }, timeoutMs: 150_000 });
  signal.throwIfAborted();
  // Waiting longer will not help with these, so the photo loop stops.
  if (error) throw Object.assign(error, { fatal: ["offline", "busy", "credits"].includes(error.kind) });
  return data;
}

export const labAI: LabAI = {
  analyze: (images, signal) => call({ action: "analyze" }, images, signal),
  design: (request, images, signal) => call({ action: "design", ...request }, images, signal),
};
