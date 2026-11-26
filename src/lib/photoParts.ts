import { invokeFunction } from "@/lib/invokeFunction";
import { Component } from "@/types/arduino";

export const MAX_PHOTOS = 10;
const MAX_EDGE = 1280;
const CONCURRENCY = 4;

/** Shrinks a picture so each one stays far below the server's size limit. */
export const compressImage = (file: File): Promise<string> =>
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
      URL.revokeObjectURL(url);
      if (!ctx) { reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode")); };
    img.src = url;
  });

/** Same part seen in several photos is counted once (highest quantity wins). */
export const mergeComponents = (lists: Component[][]): Component[] => {
  const map = new Map<string, Component>();
  for (const list of lists) {
    for (const c of list) {
      if (!c?.name) continue;
      const k = c.name.trim().toLowerCase();
      const qty = Math.max(1, Number(c.quantity) || 1);
      const prev = map.get(k);
      if (!prev) map.set(k, { ...c, quantity: qty });
      else if (qty > prev.quantity) prev.quantity = qty;
    }
  }
  return [...map.values()];
};

/** Identifies parts in every photo (3 at a time). null = that photo failed. */
export async function identifyPhotos(urls: string[], onProgress?: (done: number) => void) {
  const results: (Component[] | null)[] = new Array(urls.length).fill(null);
  let next = 0, done = 0, lastError = "";
  const worker = async () => {
    while (next < urls.length) {
      const i = next++;
      try {
        const { data, error } = await invokeFunction<{ components?: Component[] }>("analyze-components", {
          body: { imageBase64: urls[i], action: "identify" },
        });
        if (error) throw error;
        results[i] = Array.isArray(data?.components) ? data.components : [];
      } catch (e: unknown) {
        lastError = (e instanceof Error ? e.message : "") || lastError;
      } finally {
        done++; onProgress?.(done);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));
  return { results, lastError };
}
