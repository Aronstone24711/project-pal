import { useState } from "react";
import { BANDS, formatOhms, ohms } from "@/lib/resistor";

const GOALS = [330, 1000, 4700, 10000, 220, 100000];
const LABELS = ["First digit", "Second digit", "Zeros to add"];

/** Tap colours onto a resistor to read its value, or to build a target value. */
const ResistorDecoder = () => {
  const [bands, setBands] = useState([1, 0, 1]);
  const [goal, setGoal] = useState(0);
  const value = ohms(bands[0], bands[1], bands[2]);
  const hit = value === GOALS[goal];

  return (
    <section aria-labelledby="resistor" className="rounded-2xl bg-gradient-to-br from-cyan-100 via-white to-amber-100 p-5 md:p-8">
      <h2 id="resistor" className="text-2xl font-bold">Resistor colour code</h2>
      <p className="mt-1">Exercise: build a value of <strong>{formatOhms(GOALS[goal])}</strong>.</p>
      <svg viewBox="0 0 420 110" role="img" aria-label={`Resistor with bands ${bands.map((b) => BANDS[b].name).join(", ")}, gold: ${formatOhms(value)}`} className="mx-auto mt-3 w-full max-w-lg">
        <path d="M0 55h90M330 55h90" stroke="#94a3b8" strokeWidth="8" />
        <rect x="80" y="18" width="260" height="74" rx="30" fill="#e7c89d" />
        {bands.map((b, i) => <rect key={i} x={120 + i * 50} y="18" width="24" height="74" fill={BANDS[b].hex} stroke="#1f2937" strokeWidth="1" />)}
        <rect x="285" y="18" width="20" height="74" fill="#c9a227" />
      </svg>
      <p aria-live="polite" className="text-center font-display text-3xl font-extrabold">{formatOhms(value)} <span className="text-base font-medium">±5%</span></p>
      <div className="mt-4 space-y-3">
        {LABELS.map((label, i) => (
          <div key={label} role="group" aria-label={label}>
            <p className="text-sm font-medium">{label}: {BANDS[bands[i]].name} ({bands[i]})</p>
            <div className="mt-1 grid grid-cols-5 gap-2 sm:grid-cols-10">
              {BANDS.map((c, n) => (
                <button key={c.name} type="button" aria-label={`${label}: ${c.name}`} aria-pressed={bands[i] === n} title={c.name}
                  onClick={() => setBands(bands.map((v, k) => (k === i ? n : v)))}
                  className={`h-11 rounded-md border border-slate-400 ${bands[i] === n ? "ring-4 ring-slate-900" : ""}`} style={{ background: c.hex }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {hit && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-emerald-700 p-3 text-white">
          <p className="font-semibold">Correct, that is {formatOhms(GOALS[goal])}.</p>
          <button type="button" onClick={() => setGoal((goal + 1) % GOALS.length)} className="min-h-11 rounded-md bg-white px-4 font-semibold text-slate-900">Next value</button>
        </div>
      )}
    </section>
  );
};

export default ResistorDecoder;
