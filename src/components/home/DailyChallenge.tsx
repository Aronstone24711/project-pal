import { useState } from "react";
import { Flame } from "lucide-react";
import { dailyQuestions } from "@/data/dailyQuestions";
import { dayNumber, readStats, recordAnswer } from "@/lib/makerStats";

/** One question a day; answering on consecutive days builds a streak. */
const DailyChallenge = () => {
  const day = dayNumber();
  const item = dailyQuestions[day % dailyQuestions.length];
  const [stats, setStats] = useState(readStats);
  const answered = stats.day === day;
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <section aria-labelledby="daily" className="mx-auto mt-10 max-w-5xl rounded-2xl bg-gradient-to-br from-amber-200 via-pink-200 to-violet-200 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="daily" className="text-xl font-bold">Today's spark question</h2>
        <p className="inline-flex items-center gap-1.5 font-semibold text-rose-800"><Flame className="h-5 w-5" aria-hidden="true" />{stats.streak} day streak</p>
      </div>
      <p className="mt-2 text-lg">{item.q}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.a.map((text, i) => (
          <button key={text} type="button" disabled={answered} onClick={() => { setPicked(i); setStats(recordAnswer(day, i === item.right)); }}
            className={`min-h-11 rounded-md border px-4 font-medium ${answered && i === item.right ? "border-emerald-700 bg-emerald-700 text-white" : picked === i ? "border-rose-700 bg-rose-700 text-white" : "border-rose-300 bg-white hover:border-rose-600"}`}>
            {text}
          </button>
        ))}
      </div>
      {answered && <p aria-live="polite" className="mt-3">{item.why} Come back tomorrow for the next one.</p>}
    </section>
  );
};

export default DailyChallenge;
