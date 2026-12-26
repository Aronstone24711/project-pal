import { describe, expect, it } from "vitest";
import { FAULTS } from "./faults";

describe("fault puzzles", () => {
  it("each has four distinct choices and a valid answer", () => {
    for (const f of FAULTS) {
      expect(new Set(f.choices).size).toBe(4);
      expect(f.choices[f.answer]).toBeTruthy();
    }
  });
});
