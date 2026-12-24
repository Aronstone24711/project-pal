import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { analyzePCB, pcbRequestSchema } from "./pcb.ts";
const image = "data:image/jpeg;base64,YWJj";
Deno.test("PCB accepts one or two distinctly labelled photos", () => {
  assertEquals(pcbRequestSchema.safeParse({ images: [image], sides: ["top"] }).success, true);
  assertEquals(pcbRequestSchema.safeParse({ images: [image, image], sides: ["top", "bottom"] }).success, true);
  assertEquals(pcbRequestSchema.safeParse({ images: [image, image], sides: ["top", "top"] }).success, false);
});
Deno.test("PCB rejects empty, too many, unsupported and oversize images", () => {
  assertEquals(pcbRequestSchema.safeParse({ images: [], sides: [] }).success, false);
  assertEquals(pcbRequestSchema.safeParse({ images: [image, image, image], sides: ["top", "bottom", "top"] }).success, false);
  assertEquals(pcbRequestSchema.safeParse({ images: ["https://example.com/board.jpg"], sides: ["top"] }).success, false);
  assertEquals(pcbRequestSchema.safeParse({ images: ["data:image/jpeg;base64," + "A".repeat(6_000_000)], sides: ["top"] }).success, false);
});
Deno.test("PCB returns validation errors and holds inference until replacement approval", async () => {
  assertEquals((await analyzePCB({ images: [] }, "en", {})).status, 400);
  assertEquals((await analyzePCB({ images: [image], sides: ["top"] }, "en", {})).status, 503);
});
