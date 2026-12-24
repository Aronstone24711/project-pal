import { describe, it, expect } from "vitest";
import { pcbCsv, pcbParts, pcbResultSchema, type PCBResult, preparePcbPhoto } from "./pcb";
const result: PCBResult = { status: "ok", boardSummary: { likelyPurpose: "Unknown", confidence: "low" },
  components: [{ designator: "R1", type: "Resistor", markingRead: null, value: null, package: null, function: "Current limiting", side: "top", confidence: "low" }], visibleIssues: [], safetyWarnings: [] };
describe("PCB analyzer rules", () => {
  it("keeps unreadable values null in the result contract", () => {
    expect(pcbResultSchema.parse(result).components[0].value).toBeNull();
    expect(pcbResultSchema.safeParse({ ...result, components: [{ ...result.components[0], confidence: "certain" }] }).success).toBe(false);
  });
  it("escapes spreadsheet formulas even with leading whitespace", () => {
    for (const value of ["=1+1", "+1", "-1", "@SUM(A1)", "  =1", "\t=1"]) {
      const csv = pcbCsv({ ...result, components: [{ ...result.components[0], markingRead: value }] });
      expect(csv).toContain(`"'${value}"`);
    }
  });
  it("quotes commas and embedded quotes in CSV", () => {
    expect(pcbCsv({ ...result, components: [{ ...result.components[0], function: 'a,b "c"' }] })).toContain('"a,b ""c"""');
  });
  it("groups physical parts without inventing values and marks mounted provenance", () => {
    const parts = pcbParts({ ...result, components: [...result.components, { ...result.components[0], designator: "R2" }] });
    expect(parts).toHaveLength(1); expect(parts[0].quantity).toBe(2); expect(parts[0].name).toBe("Resistor (value unverified)");
    expect(parts[0].description).toContain("Mounted on PCB");
  });
  it("rejects unsupported image formats", async () => {
    await expect(preparePcbPhoto(new File(["x"], "board.svg", { type: "image/svg+xml" }))).rejects.toThrow("JPG, PNG or WebP");
  });
});
