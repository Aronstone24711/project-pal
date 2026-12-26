/** Current through one LED and series resistor from 5 V (textbook model). */
export function ledCircuit(closed: boolean, vf: number, ohms: number) {
  if (!closed) return { ma: 0, state: "off" as const };
  if (!ohms) return { ma: 0, state: "burnt" as const };
  const ma = ((5 - vf) / ohms) * 1000;
  return { ma, state: ma > 20 ? ("high" as const) : ("ok" as const) };
}
