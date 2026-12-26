import { describe, expect, it } from "vitest";
import { formatOhms, ohms } from "./resistor";

describe("resistor colour code", () => {
  it("reads common values", () => {
    expect(formatOhms(ohms(3, 3, 1))).toBe("330 Ω");
    expect(formatOhms(ohms(4, 7, 2))).toBe("4.7 kΩ");
    expect(formatOhms(ohms(1, 0, 5))).toBe("1 MΩ");
  });
});
