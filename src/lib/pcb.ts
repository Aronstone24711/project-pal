import { z } from "zod";
import type { Component } from "@/types/arduino";

const confidence = z.enum(["high", "medium", "low"]);
const nullableText = z.string().max(500).nullable();
export const pcbResultSchema = z.object({
  status: z.enum(["ok", "no_board", "blurry"]),
  boardSummary: z.object({ likelyPurpose: z.string().max(2000), confidence }),
  components: z.array(z.object({
    designator: nullableText, type: z.string().min(1).max(80), markingRead: nullableText,
    value: nullableText, package: nullableText, function: z.string().max(1000),
    side: z.enum(["top", "bottom"]), confidence,
  })).max(300),
  visibleIssues: z.array(z.string().max(1000)).max(30),
  safetyWarnings: z.array(z.string().max(1000)).max(30),
});
export type PCBResult = z.infer<typeof pcbResultSchema>;
export const PCB_IMAGE_LIMIT = 4_400_000; // Two photos stay below the 9M-character aggregate limit.

export function pcbCsv(result: PCBResult): string {
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    const leadingClean = [...text].filter(ch => ch.charCodeAt(0) > 31).join("").trimStart();
    if (/^[=+@-]/.test(leadingClean) || /^[\t\r\n]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return [
    ["Designator", "Type", "Marking", "Value / part number", "Package", "Function", "Side", "Confidence"],
    ...result.components.map(c => [c.designator, c.type, c.markingRead, c.value, c.package, c.function, c.side, c.confidence]),
  ].map(row => row.map(cell).join(",")).join("\r\n");
}

export function pcbParts(result: PCBResult): Component[] {
  const groups = new Map<string, Component>();
  for (const c of result.components) {
    const name = `${c.type}${c.value ? ` ${c.value}` : " (value unverified)"}`.slice(0, 120);
    const key = name.toLowerCase();
    const found = groups.get(key);
    if (found) found.quantity++;
    else groups.set(key, { name, type: "electronic", quantity: 1,
      description: `Mounted on PCB; ${c.confidence} confidence. Verify value, condition and safe removal before reuse. ${c.function}` });
  }
  return [...groups.values()].slice(0, 100);
}

/** Dedicated high-detail path: never reuse the ordinary scanner's 1280px compression. */
export async function preparePcbPhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Use a JPG, PNG or WebP photo.");
  if (file.size > 30_000_000) throw new Error("This photo is too large. Use a photo under 30MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const edge = Math.max(image.naturalWidth, image.naturalHeight);
    if (edge < 2000) throw new Error("Photo resolution is too low for chip markings. Use a photo at least 2000px on its long edge.");
    for (const target of [3000, 2500, 2000]) {
      const scale = Math.min(1, target / edge);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare this photo.");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.96, 0.92, 0.88]) {
        const data = canvas.toDataURL("image/jpeg", quality);
        if (data.length <= PCB_IMAGE_LIMIT) return data;
      }
    }
    throw new Error("Photo is too large to send without losing chip detail. Crop closely around the board and try again.");
  } finally { URL.revokeObjectURL(url); }
}
