import { useState } from "react";
import { FAULTS } from "@/data/faults";

/** Fault-finding practice: read the symptom and the meter, then pick the repair. */
const FaultFinder = () => {
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const f = FAULTS[index];
  const fixed = pick === f.answer;
  const is = (kind: string) => f.kind === kind && !fixed;

  const choose = (i: number) => {
    if (fixed) return;
    if (i === f.answer && pick === null) setScore((s) => s + 1);
    setPick(i);
  };
  const next = () => {
    setPick(null);
    if (index === FAULTS.length - 1) setDone(true);
    else setIndex(index + 1);
  };
  const restart = () => { setIndex(0); setPick(null); setScore(0); setDone(false); };

  return (
    <section aria-labelledby="fault" className="rounded-2xl bg-gradient-to-br from-rose-700 via-red-700 to-orange-700 p-5 text-white md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="fault" className="text-2xl font-bold">Fault diagnosis</h2>
        <p>{done ? "Finished" : `Circuit ${index + 1} of ${FAULTS.length}`} · {score} right first time</p>
      </div>
      {done ? (
        <div className="mt-6">
          <p className="text-xl font-semibold">You diagnosed {score} of {FAULTS.length} on the first try.</p>
          <button type="button" onClick={restart} className="mt-4 min-h-12 rounded-md bg-white px-5 font-semibold text-slate-900">Start again</button>
        </div>
      ) : (
        <div className="mt-4 grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl bg-slate-900 p-3">
            <svg viewBox="0 0 420 230" role="img" aria-label={fixed ? "Repaired circuit, LED lit" : `Faulty circuit. ${f.symptom}`} className="w-full">
              <path d={`M50 90V40H150M210 40H330V80M330 150V190${is("broken") ? "H230M165 190H50" : "H50"}V140`} fill="none" stroke="#64748b" strokeWidth="5" />
              {fixed && <path d="M50 90V40H150M210 40H330V80M330 150V190H50V140" fill="none" stroke="#fde047" strokeWidth="5" strokeDasharray="2 18" strokeLinecap="round" className="motion-reduce:hidden" style={{ animation: "current 0.7s linear infinite" }} />}
              {is("broken") && <path d="M230 190l-18 22" stroke="#f87171" strokeWidth="5" strokeLinecap="round" />}
              <path d="M28 90h44M38 140h24" stroke="#fff" strokeWidth="6" />
              <text x="50" y="121" textAnchor="middle" fill="#fff" fontSize="15">5 V</text>
              <circle cx="150" cy="40" r="6" fill="#fff" /><circle cx="210" cy="40" r="6" fill="#fff" />
              <path d={is("open") ? "M150 40L200 10" : "M150 40H210"} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
              {!is("noR") && <>
                <rect x="232" y="27" width="74" height="26" rx="9" fill="#d9b88f" />
                <path d="M248 27v26" stroke={is("bigR") ? "#7c4a21" : "#f97316"} strokeWidth="6" />
                <path d="M262 27v26" stroke={is("bigR") ? "#111827" : "#f97316"} strokeWidth="6" />
                <path d="M276 27v26" stroke={is("bigR") ? "#f97316" : "#7c4a21"} strokeWidth="6" />
              </>}
              {fixed && <circle cx="330" cy="115" r="60" fill="#4ade80" opacity="0.3" />}
              <circle cx="330" cy="115" r="35" fill={fixed ? "#4ade80" : f.kind === "noR" ? "#1f2937" : "#14532d"} stroke="#fff" strokeWidth="3" />
              <path d={is("reversed") ? "M345 128H315L330 102ZM315 102h30" : "M315 102H345L330 128ZM315 128h30"} fill="#fff" stroke="#fff" strokeWidth="4" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-semibold">{f.symptom}</p>
            <p className="mt-1">{f.reading}</p>
            <div className="mt-3 grid gap-2">
              {f.choices.map((c, i) => (
                <button key={c} type="button" onClick={() => choose(i)} aria-pressed={pick === i}
                  className={`min-h-12 rounded-md px-4 text-left font-medium ${pick === i ? (i === f.answer ? "bg-emerald-300 text-slate-900" : "bg-slate-900 text-white line-through") : "bg-white text-slate-900 hover:bg-amber-100"}`}>
                  {c}
                </button>
              ))}
            </div>
            <p aria-live="polite" className="mt-3 min-h-12">{fixed ? `Fixed. ${f.why}` : pick !== null ? "Not that one. Look at the reading again." : ""}</p>
            {fixed && <button type="button" onClick={next} className="min-h-12 w-full rounded-md bg-amber-300 font-semibold text-slate-900">{index === FAULTS.length - 1 ? "See my score" : "Next circuit"}</button>}
          </div>
        </div>
      )}
    </section>
  );
};

export default FaultFinder;
