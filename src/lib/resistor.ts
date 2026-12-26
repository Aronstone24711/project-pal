/** 4-band resistor colour code. A band's digit is its index in this list. */
export const BANDS = [
  { name: "Black", hex: "#111827" }, { name: "Brown", hex: "#7c4a21" }, { name: "Red", hex: "#dc2626" },
  { name: "Orange", hex: "#f97316" }, { name: "Yellow", hex: "#facc15" }, { name: "Green", hex: "#16a34a" },
  { name: "Blue", hex: "#2563eb" }, { name: "Violet", hex: "#7c3aed" }, { name: "Grey", hex: "#9ca3af" }, { name: "White", hex: "#ffffff" },
];

export const ohms = (first: number, second: number, multiplier: number) => (first * 10 + second) * 10 ** multiplier;

export const formatOhms = (v: number) =>
  v >= 1e9 ? `${+(v / 1e9).toFixed(1)} GΩ` : v >= 1e6 ? `${+(v / 1e6).toFixed(1)} MΩ` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)} kΩ` : `${v} Ω`;
