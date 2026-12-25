import { describe, expect, it, vi } from "vitest";
import { mountLab } from "./lab";
import { LAB_MARKUP } from "./markup";

describe("PCB Lab", () => {
  it("shows safety checks for a generated design", async () => {
    const root = document.createElement("div");
    root.innerHTML = LAB_MARKUP;
    document.body.appendChild(root);
    const design = vi.fn().mockResolvedValue({
      name: "Blink", summary: "", logic_v: 5, nets: [{ from: "U1.D9", to: "D1.A", signal: "digital" }],
      parts: [{ ref: "U1", name: "Arduino", role: "mcu", qty: 1 }, { ref: "D1", name: "LED", role: "output", qty: 1 }],
      leds: [{ ref: "D1", supply_v: 5, vf: 2, if_ma: 10, resistor_ohms: 150 }], code: { filename: "a.ino", source: "" },
    });
    const cleanup = mountLab(root, { analyze: vi.fn(), design });
    root.querySelector<HTMLTextAreaElement>("#idea")!.value = "Blink an LED";
    root.querySelector<HTMLButtonElement>("#gen")!.click();
    await vi.waitFor(() => expect(root.querySelector("#outG")!.textContent).toContain("Blink"));
    expect(root.querySelector("#outG")!.textContent).toMatch(/150/);
    cleanup();
    root.remove();
  });
});
