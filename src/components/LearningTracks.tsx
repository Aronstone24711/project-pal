import { Suspense, lazy, useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { allLessons, tracks, type Lesson, type Level } from "@/data/lessons";
import type { StarterProject } from "@/data/starterProjects";
import { useLessonProgress } from "@/hooks/useLessonProgress";
import { useSkillLevel } from "@/hooks/useSkillLevel";

const LessonDialog = lazy(() => import("@/components/lessons/LessonDialog"));

interface Props {
  englishLevel?: string;
  onStartProject: (p: StarterProject, board: string) => void;
  onAskPal: (q: string, ctx: string) => void;
}

const LearningTracks = ({ englishLevel = "easy", onStartProject, onAskPal }: Props) => {
  const progress = useLessonProgress();
  const { profile } = useSkillLevel();
  const [openId, setOpenId] = useState<string | null>(null);
  const level = (["easy", "medium", "hard"].includes(englishLevel) ? englishLevel : "easy") as Level;

  const isDone = (id: string) => progress.completed.includes(id);
  const doneCount = allLessons.filter((l) => isDone(l.id)).length;
  const expertFirst = profile?.openTrack === "expert";
  const trackFirst = tracks.find((t) => t.id === (expertFirst ? "expert" : "beginner"));
  const upNext: Lesson =
    trackFirst?.lessons.find((l) => !isDone(l.id)) ?? allLessons.find((l) => !isDone(l.id)) ?? allLessons[0];
  const started = doneCount > 0 || progress.lastLesson !== null;

  const basics = tracks.find((t) => t.id === "beginner");
  const advanced = tracks.find((t) => t.id === "expert");

  const open = (id: string | null) => {
    setOpenId(id);
    if (id) progress.setLastLesson(id);
  };

  useEffect(() => {
    const handler = () => open(upNext.id);
    window.addEventListener("searchall:open-learn", handler);
    return () => window.removeEventListener("searchall:open-learn", handler);
  });

  const LessonRow = ({ lesson, number }: { lesson: Lesson; number: number }) => (
    <li>
      <button
        type="button"
        onClick={() => open(lesson.id)}
        className="flex min-h-14 w-full items-center gap-4 rounded-lg px-3 py-2 text-left hover:bg-muted/50"
      >
        {isDone(lesson.id)
          ? <CheckCircle2 className="h-6 w-6 shrink-0 text-primary" aria-label="Done" />
          : <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-muted-foreground text-sm" aria-hidden="true">{number}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-base font-medium">{lesson.title}</span>
          <span className="block text-sm text-muted-foreground">{lesson.summary}</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <section id="learn" className="max-w-3xl mx-auto pt-20 scroll-mt-24" aria-labelledby="learning-tracks">
      <h2 id="learning-tracks" className="text-3xl md:text-4xl font-bold">Learn electronics, one small step at a time</h2>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">
        Short lessons with a quick check at the end. No parts needed, and they work without internet.
      </p>

      <div className="mt-8 rounded-xl glass-strong p-6">
        <p className="text-sm font-medium text-primary">{started ? "Up next" : "Start here"}</p>
        <h3 className="mt-1 text-2xl font-semibold">{upNext.title}</h3>
        <p className="mt-2 max-w-prose text-base text-muted-foreground">{upNext.summary}</p>
        <Button size="lg" className="mt-5 h-12 gap-2 text-base" onClick={() => open(upNext.id)}>
          <PlayCircle className="h-5 w-5" aria-hidden="true" />{started ? "Continue learning" : "Start the first lesson"}
        </Button>
        <div className="mt-5">
          <div className="mb-1 flex justify-between text-sm text-muted-foreground">
            <span>{doneCount} of {allLessons.length} lessons done</span>
          </div>
          <Progress value={Math.round((doneCount / allLessons.length) * 100)} className="h-2 bg-muted-foreground/30" aria-label="Lessons finished" />
        </div>
      </div>

      {basics && (
        <div className="mt-10">
          <h3 className="text-xl font-semibold">{basics.title}</h3>
          <p className="mt-1 text-base text-muted-foreground">Go in order, or pick any lesson.</p>
          <ol className="mt-3 space-y-1">
            {basics.lessons.map((lesson, i) => <LessonRow key={lesson.id} lesson={lesson} number={i + 1} />)}
          </ol>
        </div>
      )}

      {advanced && (
        <details className="group mt-8 rounded-xl border border-border">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-lg font-semibold">
            <span>
              {advanced.title}
              <span className="block text-sm font-normal text-muted-foreground">{advanced.lessons.length} lessons for when the basics feel easy</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 transition-transform group-open:rotate-90" aria-hidden="true" />
          </summary>
          <ol className="space-y-1 px-1 pb-3">
            {advanced.lessons.map((lesson, i) => <LessonRow key={lesson.id} lesson={lesson} number={i + 1} />)}
          </ol>
        </details>
      )}

      {openId && (
        <Suspense fallback={null}>
          <LessonDialog
            lessonId={openId}
            onLessonChange={open}
            level={level}
            completed={progress.completed}
            board={progress.board}
            onBoardChange={progress.setBoard}
            onToggleComplete={progress.toggleComplete}
            onStartProject={(p, b) => { setOpenId(null); onStartProject(p, b); }}
            onAskPal={onAskPal}
          />
        </Suspense>
      )}
    </section>
  );
};

export default LearningTracks;
