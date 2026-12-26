import { describe, expect, it } from "vitest";
import { ledCircuit } from "./ledCircuit";

describe("LED bench", () => {
  it("follows Ohm's law and burns out without a resistor", () => {
    expect(ledCircuit(true, 2, 300).ma).toBeCloseTo(10);
    expect(ledCircuit(true, 2, 100).state).toBe("high");
    expect(ledCircuit(true, 2, 0).state).toBe("burnt");
    expect(ledCircuit(false, 2, 0).state).toBe("off");
  });
});
