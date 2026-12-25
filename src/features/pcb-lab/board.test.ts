import { describe, expect, it } from "vitest";
import { boardKicad, layoutBoard, type Board } from "./board";

const wire = (from: string, to: string, signal = "digital") => ({ from, to, signal });
const angleMeter = {
  parts: [
    { ref: "U1", name: "Arduino Nano" }, { ref: "S1", name: "MPU6050", role: "input" },
    { ref: "OLED1", name: "OLED", role: "output" }, { ref: "D1", name: "LED", role: "output" },
    { ref: "SW1", name: "Button", role: "input" },
  ],
  leds: [{ ref: "D1", resistor_ohms: 330 }],
  nets: [
    wire("U1.5V", "S1.VCC", "power"), wire("U1.GND", "S1.GND", "ground"), wire("U1.A4", "S1.SDA"), wire("U1.A5", "S1.SCL"),
    wire("U1.5V", "OLED1.VCC", "power"), wire("U1.GND", "OLED1.GND", "ground"), wire("U1.A4", "OLED1.SDA"), wire("U1.A5", "OLED1.SCL"),
    wire("U1.D9", "D1.A"), wire("U1.GND", "D1.K", "ground"), wire("U1.D2", "SW1.1"), wire("U1.GND", "SW1.2", "ground"),
  ],
};

/** Every grid point used by copper, per layer, must belong to one net only. */
function shorts(b: Board) {
  const seen = new Map<string, number>();
  let bad = 0;
  const use = (key: string, net: number) => { if (seen.has(key) && seen.get(key) !== net) bad++; seen.set(key, net); };
  b.pads.forEach((p) => [0, 1].forEach((l) => use(`${l}:${p.x},${p.y}`, p.net)));
  b.vias.forEach((v) => [0, 1].forEach((l) => use(`${l}:${v.x},${v.y}`, v.net)));
  b.segments.forEach((s) => [s.a, s.b].forEach(([x, y]) => use(`${s.layer}:${x},${y}`, s.net)));
  return bad;
}

describe("PCB layout", () => {
  it("routes an angle meter without joining different nets", () => {
    const board = layoutBoard(angleMeter);
    expect(board.failed).toEqual([]);
    expect(shorts(board)).toBe(0);
    expect(board.parts.map((p) => p.ref)).toContain("R_D1");
    expect(boardKicad(board)).toContain("Edge.Cuts");
  });
});
