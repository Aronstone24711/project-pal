import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, MessageCircle, Play, ShieldAlert, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { allLessons, tracks, type Level } from "@/data/lessons";
import { BOARDS, starterProjects, type StarterProject } from "@/data/starterProjects";
import { cn } from "@/lib/utils";

interface Props {
  lessonId: string | null;
  onLessonChange: (id: string | null) => void;
  level: Level;
  completed: string[];
  board: string;
  onBoardChange: (b: string) => void;
  onToggleComplete: (id: string) => void;
  onStartProject: (p: StarterProject, board: string) => void;
  onAskPal: (q: string, ctx: string) => void;
}

/** A lesson is shown one small step at a time. */
type Step =
  | { kind: "intro" }
  | { kind: "idea"; index: number }
  | { kind: "terms" }
  | { kind: "quiz"; index: number }
  | { kind: "build" };

const LessonDialog = ({ lessonId, onLessonChange, level, completed, board, onBoardChange, onToggleComplete, onStartProject, onAskPal }: Props) => {
  const lesson = allLessons.find((l) => l.id === lessonId) ?? null;
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  const steps = useMemo<Step[]>(() => {
    if (!lesson) return [];
    const list: Step[] = [{ kind: "intro" }];
    lesson.sections.forEach((_, index) => list.push({ kind: "idea", index }));
    if (lesson.keyTerms.length) list.push({ kind: "terms" });
    lesson.quiz.forEach((_, index) => list.push({ kind: "quiz", index }));
    if (lesson.projects.length) list.push({ kind: "build" });
    return list;
  }, [lesson]);

  // Start every lesson at the first step.
  useEffect(() => { setStepIndex(0); setAnswers({}); }, [lessonId]);
  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  useEffect(() => { headingRef.current?.focus(); }, [stepIndex, lessonId]);

  if (!lesson || steps.length === 0) return null;

  const track = tracks.find((t) => t.lessons.some((l) => l.id === lesson.id))!;
  const lessonNumber = track.lessons.findIndex((l) => l.id === lesson.id) + 1;
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLast = stepIndex >= steps.length - 1;
  const percent = Math.round(((stepIndex + 1) / steps.length) * 100);
  const nextLesson = allLessons[allLessons.findIndex((l) => l.id === lesson.id) + 1];

  const finish = () => {
    if (!completed.includes(lesson.id)) onToggleComplete(lesson.id);
    onLessonChange(null);
  };

  const heading =
    step.kind === "intro" ? "What you will learn"
    : step.kind === "idea" ? lesson.sections[step.index].title
    : step.kind === "terms" ? "Words to know"
    : step.kind === "quiz" ? `Quick check ${step.index + 1} of ${lesson.quiz.length}`
    : "Try it yourself";

  return (
    <Dialog open onOpenChange={(open) => !open && onLessonChange(null)}>
      <DialogContent className="max-w-2xl w-[calc(100vw-1rem)] max-h-[92vh] p-0 gap-0 flex flex-col overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-border pr-14">
          <DialogTitle className="text-base font-medium text-muted-foreground">
            {track.title}, lesson {lessonNumber}: <span className="text-foreground">{lesson.title}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Step {stepIndex + 1} of {steps.length}. Use the Next and Back buttons to move through the lesson.
          </DialogDescription>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={percent} className="h-2 bg-muted-foreground/30" aria-label="Lesson progress" />
            <span className="shrink-0 text-sm text-muted-foreground" aria-hidden="true">{stepIndex + 1} / {steps.length}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          <div className="mx-auto max-w-prose">
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl sm:text-3xl font-semibold outline-none">{heading}</h2>

            {step.kind === "intro" && (
              <div className="mt-4 space-y-5">
                <p className="text-lg leading-relaxed">{lesson.intro[level]}</p>
                <ul className="space-y-2">
                  {lesson.sections.map((s) => (
                    <li key={s.title} className="flex gap-3 text-base">
                      <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{s.title}</span>
                    </li>
                  ))}
                </ul>
                {lesson.safety && (
                  <div className="flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-base">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                    <p><strong>Stay safe: </strong>{lesson.safety}</p>
                  </div>
                )}
              </div>
            )}

            {step.kind === "idea" && (
              <div className="mt-4 space-y-5">
                <p className="text-sm text-muted-foreground">Idea {step.index + 1} of {lesson.sections.length}</p>
                <p className="text-lg leading-relaxed">{lesson.sections[step.index].body}</p>
                {lesson.sections[step.index].analogy && (
                  <p className="flex gap-3 rounded-lg border border-primary/30 bg-primary/10 p-4 text-base">
                    <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{lesson.sections[step.index].analogy}</span>
                  </p>
                )}
              </div>
            )}

            {step.kind === "terms" && (
              <dl className="mt-4 space-y-3">
                {lesson.keyTerms.map((k) => (
                  <div key={k.term} className="rounded-lg border border-border p-4">
                    <dt className="font-mono text-base text-primary">{k.term}</dt>
                    <dd className="mt-1 text-base">{k.meaning}</dd>
                  </div>
                ))}
              </dl>
            )}

            {step.kind === "quiz" && (() => {
              const qq = lesson.quiz[step.index];
              const picked = answers[step.index];
              return (
                <fieldset className="mt-4">
                  <legend className="text-lg leading-relaxed">{qq.question}</legend>
                  <div className="mt-4 grid gap-3">
                    {qq.options.map((option, oi) => {
                      const isPicked = picked === oi;
                      const isRight = oi === qq.answer;
                      return (
                        <Button
                          key={option}
                          type="button"
                          variant="outline"
                          size="lg"
                          aria-pressed={isPicked}
                          onClick={() => setAnswers((a) => ({ ...a, [step.index]: oi }))}
                          className={cn(
                            "h-auto min-h-12 justify-start whitespace-normal py-3 text-left text-base",
                            isPicked && isRight && "border-primary bg-primary/15",
                            isPicked && !isRight && "border-destructive bg-destructive/15",
                          )}
                        >
                          {option}
                        </Button>
                      );
                    })}
                  </div>
                  <div role="status" aria-live="polite" className="mt-4 min-h-[3.5rem]">
                    {picked !== undefined && (
                      <p className="flex gap-3 text-base">
                        {picked === qq.answer
                          ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                          : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />}
                        <span><strong>{picked === qq.answer ? "Correct. " : "Not quite. "}</strong>{qq.explanation}</span>
                      </p>
                    )}
                  </div>
                </fieldset>
              );
            })()}

            {step.kind === "build" && (
              <div className="mt-4 space-y-5">
                <p className="text-lg leading-relaxed">Put the lesson to work. Pick your board, then start a project that uses it.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="lesson-board" className="text-base">Your board</label>
                  <Select value={board} onValueChange={onBoardChange}>
                    <SelectTrigger id="lesson-board" className="h-11 w-48 text-base"><SelectValue /></SelectTrigger>
                    <SelectContent>{BOARDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <ul className="grid gap-4">
                  {lesson.projects.map((pid) => starterProjects[pid]).filter(Boolean).map((p) => (
                    <li key={p.id} className="overflow-hidden rounded-lg glass sm:flex">
                      <img src={p.image} alt={`Wiring sketch for ${p.name}`} loading="lazy" className="aspect-[4/3] w-full bg-[#0f1613] object-contain sm:aspect-auto sm:w-52 sm:shrink-0" />
                      <div className="p-4">
                        <p className="text-lg font-semibold">{p.name}</p>
                        <p className="mt-1 text-base text-muted-foreground">{p.description}</p>
                        <p className="mt-1 text-sm text-muted-foreground">About {p.time}</p>
                        <Button className="mt-3 h-11 gap-2" onClick={() => onStartProject(p, board)}>
                          <Play className="h-4 w-4" aria-hidden="true" />Start this project
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-border px-4 py-3 sm:px-6">
          <Button variant="ghost" className="h-11 gap-2 text-base" onClick={() => setStepIndex((i) => Math.max(0, i - 1))} disabled={stepIndex === 0}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back
          </Button>
          <Button
            variant="ghost"
            className="h-11 gap-2 text-base"
            onClick={() => onAskPal(`Help me understand "${lesson.title}". `, `Lesson: ${lesson.title} — ${lesson.summary}. Key ideas: ${lesson.sections.map((s) => s.title).join(", ")}. Board: ${board}`)}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />Ask Pal
          </Button>
          {isLast ? (
            <div className="ml-auto flex gap-2">
              {nextLesson && (
                <Button variant="outline" className="hidden h-11 text-base sm:inline-flex" onClick={() => { if (!completed.includes(lesson.id)) onToggleComplete(lesson.id); onLessonChange(nextLesson.id); }}>
                  Next lesson
                </Button>
              )}
              <Button className="h-11 gap-2 text-base" onClick={finish}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />Finish lesson
              </Button>
            </div>
          ) : (
            <Button className="ml-auto h-11 min-w-28 gap-2 text-base" onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}>
              Next<ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LessonDialog;
