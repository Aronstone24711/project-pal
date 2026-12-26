import { Link } from "react-router-dom";
import { BookOpen, Check, CircuitBoard, Hammer, Users, Zap } from "lucide-react";
import { allLessons } from "@/data/lessons";
import { useLessonProgress } from "@/hooks/useLessonProgress";
import { useBuildJournal } from "@/hooks/useBuildJournal";
import { readStats } from "@/lib/makerStats";

const LEVELS = [[0, "Spark"], [60, "Tinkerer"], [160, "Builder"], [320, "Board maker"]] as const;

/** The whole app as one route, showing how far this person has come. */
const MakerPath = ({ openTab }: { openTab: (tab: "learn" | "build" | "ideas") => void }) => {
  const { completed } = useLessonProgress();
  const { posts } = useBuildJournal();
  const stats = readStats();
  const xp = completed.length * 20 + posts.length * 30 + stats.points + (stats.designed ? 50 : 0);
  const level = [...LEVELS].reverse().find(([min]) => xp >= min)![1];
  const next = LEVELS.find(([min]) => xp < min);
  const stops = [
    { title: "Learn", note: `${completed.length} of ${allLessons.length} lessons`, done: completed.length > 0, icon: BookOpen, tone: "bg-blue-600", go: () => openTab("learn") },
    { title: "Build", note: "Pick a board and project", done: posts.length > 0, icon: Hammer, tone: "bg-emerald-700", go: () => openTab("build") },
    { title: "Record", note: `${posts.length} journal ${posts.length === 1 ? "entry" : "entries"}`, done: posts.length > 0, icon: Zap, tone: "bg-amber-700", go: () => openTab("ideas") },
    { title: "Make a PCB", note: stats.designed ? "First board designed" : "Turn a circuit into a board", done: stats.designed, icon: CircuitBoard, tone: "bg-violet-600", to: "/pcb-lab" },
    { title: "Share", note: "Post it for other makers", done: false, icon: Users, tone: "bg-rose-600", to: "/community" },
  ];

  return (
    <section aria-labelledby="path" className="mx-auto mt-8 max-w-5xl rounded-2xl bg-gradient-to-r from-sky-100 via-amber-100 to-pink-100 p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="path" className="text-2xl font-bold">Your learning path</h2>
        <p className="text-muted-foreground"><strong className="text-foreground">{level}</strong>, {xp} XP{next ? `. ${next[0] - xp} XP to ${next[1]}` : ""}</p>
      </div>
      <ol className="relative mt-4 grid gap-3 md:grid-cols-5">
        <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-8 hidden h-1 bg-gradient-to-r from-blue-600 via-amber-500 to-rose-600 md:block" />
        {stops.map(({ title, note, done, icon: Icon, tone, go, to }) => {
          const body = (
            <>
              <span className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-white ring-4 ring-white ${tone}`}>
                <Icon className="h-7 w-7" aria-hidden="true" />
                {done && <span className="absolute -right-1 -top-1 rounded-full bg-white p-0.5 text-emerald-700 shadow"><Check className="h-4 w-4" aria-label="Done" /></span>}
              </span>
              <span><span className="block font-semibold">{title}</span><span className="block text-sm text-muted-foreground">{note}</span></span>
            </>
          );
          const cls = "relative flex w-full items-center gap-3 rounded-xl p-2 text-left transition-transform hover:-translate-y-1 md:flex-col md:text-center";
          return <li key={title}>{to ? <Link to={to} className={cls}>{body}</Link> : <button type="button" onClick={go} className={cls}>{body}</button>}</li>;
        })}
      </ol>
    </section>
  );
};

export default MakerPath;
