import { useState } from "react";
import { ledCircuit } from "@/lib/ledCircuit";

const RESISTORS = [0, 100, 220, 330, 1000, 10000];
const LEDS = [{ name: "Red", vf: 2, colour: "#ff4d4d" }, { name: "Yellow", vf: 2.1, colour: "#ffc940" }, { name: "Green", vf: 2.8, colour: "#2dfc7a" }, { name: "Blue", vf: 3.1, colour: "#4da3ff" }];
const chip = (on: boolean) => `min-h-11 rounded-md border px-3 text-sm font-medium ${on ? "border-amber-300 bg-amber-300 text-slate-900" : "border-white/30 text-white hover:bg-white/10"}`;

/** A live LED circuit you can play with: no parts, no sign-in. */
const CircuitBench = () => {
  const [closed, setClosed] = useState(false);
  const [r, setR] = useState(330);
  const [led, setLed] = useState(0);
  const { ma, state } = ledCircuit(closed, LEDS[led].vf, r);
  const glow = state === "burnt" || !closed ? 0 : Math.min(1, ma / 14);
  const solved = closed && ma >= 8 && ma <= 12;
  const message = !closed ? "Close the switch to power the circuit."
    : state === "burnt" ? "Pop! With no resistor the LED takes far too much current and dies. Add one back."
    : state === "high" ? `${ma.toFixed(1)} mA is more than this LED or an Arduino pin should give. Use a bigger resistor.`
    : solved ? `${ma.toFixed(1)} mA. Challenge solved: bright and safe.`
    : `${ma.toFixed(1)} mA through the LED. Challenge: get it between 8 and 12 mA.`;

  return (
    <section aria-labelledby="bench" className="mx-auto mt-10 max-w-5xl rounded-2xl bg-slate-900 p-5 text-white md:p-8">
      <h2 id="bench" className="text-2xl font-bold">Try it now: light an LED</h2>
      <div className="mt-4 grid items-center gap-6 lg:grid-cols-[1.4fr_1fr]">
        <svg viewBox="0 0 420 230" role="img" aria-label={`LED circuit. ${message}`} className="w-full">
          <path d="M50 90V40H150M210 40H330V80M330 150V190H50V140" fill="none" stroke="#64748b" strokeWidth="5" />
          {closed && state !== "burnt" && <path d="M50 90V40H150M210 40H330V80M330 150V190H50V140" fill="none" stroke="#fde047" strokeWidth="5" strokeDasharray="2 18" strokeLinecap="round"
            className="motion-reduce:hidden" style={{ animation: `current ${Math.max(0.3, 6 / Math.max(ma, 1))}s linear infinite` }} />}
          <path d="M28 90h44M38 140h24" stroke="#fff" strokeWidth="6" />
          <text x="50" y="121" textAnchor="middle" fill="#fff" fontSize="15">5 V</text>
          <circle cx="150" cy="40" r="6" fill="#fff" /><circle cx="210" cy="40" r="6" fill="#fff" />
          <path d={closed ? "M150 40H210" : "M150 40L200 10"} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
          {r ? <><rect x="240" y="27" width="66" height="26" rx="9" fill="#d9b88f" /><path d="M255 27v26M268 27v26M281 27v26" stroke="#7c2d12" strokeWidth="5" /></> : null}
          <text x="273" y="74" textAnchor="middle" fill="#cbd5e1" fontSize="14">{r ? `${r} Ω` : "no resistor"}</text>
          <circle cx="330" cy="115" r={38 + glow * 30} fill={LEDS[led].colour} opacity={glow * 0.35} />
          <circle cx="330" cy="115" r="35" fill={state === "burnt" ? "#1f2937" : LEDS[led].colour} opacity={state === "burnt" ? 1 : 0.25 + glow * 0.75} stroke="#fff" strokeWidth="3" />
          {state === "burnt" && <path d="M314 99l32 32M346 99l-32 32" stroke="#f87171" strokeWidth="6" />}
        </svg>
        <div className="space-y-4">
          <button type="button" aria-pressed={closed} onClick={() => setClosed(!closed)} className="min-h-12 w-full rounded-md bg-emerald-400 font-semibold text-slate-900">
            {closed ? "Open the switch" : "Close the switch"}
          </button>
          <div role="group" aria-label="Resistor" className="flex flex-wrap gap-2">{RESISTORS.map((v) => <button key={v} type="button" aria-pressed={r === v} onClick={() => setR(v)} className={chip(r === v)}>{v ? (v >= 1000 ? `${v / 1000}k` : `${v}`) : "None"}</button>)}</div>
          <div role="group" aria-label="LED colour" className="flex flex-wrap gap-2">{LEDS.map((l, i) => <button key={l.name} type="button" aria-pressed={led === i} onClick={() => setLed(i)} className={chip(led === i)}>{l.name}</button>)}</div>
          <p aria-live="polite" className={`min-h-12 text-sm ${state === "burnt" || state === "high" ? "text-red-300" : solved ? "text-emerald-300" : "text-slate-200"}`}>{message}</p>
        </div>
      </div>
    </section>
  );
};

export default CircuitBench;
