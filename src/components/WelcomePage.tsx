import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Wrench, ScanLine, ArrowRight, Cpu, Plus, Trash2, Wifi, WifiOff, GraduationCap } from "lucide-react";
import MyWorkspace from "@/components/MyWorkspace";
import AddBoardDialog from "@/components/AddBoardDialog";
import HowItWorks from "@/components/home/HowItWorks";
import SectionNav from "@/components/home/SectionNav";
import FeatureGrid from "@/components/home/FeatureGrid";
import HomeFaq from "@/components/home/HomeFaq";
import FeaturedProjects from "@/components/FeaturedProjects";
import LearningTracks from "@/components/LearningTracks";
import BuildJournal from "@/components/BuildJournal";
import BoardKnowledge from "@/components/BoardKnowledge";
import { useCustomBoards } from "@/hooks/useCustomBoards";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { StarterProject } from "@/data/starterProjects";
import SkillLevelPicker from "@/components/SkillLevelPicker";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import type { HomeAction } from "@/data/skillLevels";

interface WelcomePageProps {
  onContinue: () => void;
  onDebug: () => void;
  language?: string;
  englishLevel?: string;
  onAskPal: (question: string, context: string) => void;
  onStartProject: (project: StarterProject, board: string) => void;
}

const boards = ["Arduino", "ESP32", "Raspberry Pi", "STM32"];

const WelcomePage = ({ onContinue, onDebug, language = "en", englishLevel = "easy", onAskPal, onStartProject }: WelcomePageProps) => {
  const { boards: customBoards, removeBoard } = useCustomBoards();
  const online = useOnlineStatus();
  const [addBoardOpen, setAddBoardOpen] = useState(false);
  const goToLearn = () => document.getElementById("learn")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const { level, profile } = useSkillLevel();
  const actions: Record<HomeAction, { icon: typeof Wrench; title: string; text: string; cta: string; onClick: () => void }> = {
    learn: {
      icon: GraduationCap,
      title: level === "expert" ? "Advanced lessons" : "Learn the basics",
      text: level === "expert" ? "Power budgets, buses, interrupts and state machines." : "Short lessons with a quick quiz. No parts needed.",
      cta: "Start learning",
      onClick: goToLearn,
    },
    build: {
      icon: ScanLine,
      title: "Build from my parts",
      text: "Take a photo of what you have and get project ideas.",
      cta: "Scan my parts",
      onClick: onContinue,
    },
    debug: {
      icon: Wrench,
      title: "Fix my project",
      text: "Find out what is wrong with a project or its code.",
      cta: "Get help",
      onClick: onDebug,
    },
  };
  const actionOrder: HomeAction[] = profile?.homeOrder ?? ["learn", "build", "debug"];

  return (
    <div className="relative">
      <section className="max-w-5xl mx-auto pt-8 md:pt-14">
        <p className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
          {online ? (
            <>
              <Wifi className="w-4 h-4 text-primary" aria-hidden="true" /> Online
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4" aria-hidden="true" /> Offline: lessons and saved projects still work
            </>
          )}
        </p>

        <h1 className="mt-6 max-w-3xl text-balance font-display text-4xl md:text-6xl font-bold leading-[1.1]">
          Build electronics projects with the parts you already have
        </h1>

        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          New to electronics? Start with a short lesson. Already have parts on your desk? Take a photo
          and we will suggest what to build, show you how to wire it, and give you the code.
        </p>

        <SkillLevelPicker className="mt-12" />

        <h2 className="mt-12 text-xl font-semibold">What would you like to do?</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {actionOrder.map((id, index) => {
            const action = actions[id];
            const Icon = action.icon;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={action.onClick}
                  className={`flex h-full w-full flex-col items-start rounded-xl p-5 text-left transition-colors hover:border-primary ${index === 0 ? "glass-strong" : "glass"}`}
                >
                  <Icon className="h-7 w-7 text-primary" aria-hidden="true" />
                  <span className="mt-3 text-xl font-semibold">{action.title}</span>
                  <span className="mt-1 text-base text-muted-foreground">{action.text}</span>
                  <span className="mt-4 inline-flex items-center gap-2 font-medium text-primary">
                    {action.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <h2 className="mt-14 text-xl font-semibold">Pick your board</h2>
        <p className="mt-1 text-base text-muted-foreground">A board is the small computer your project runs on. Not sure? Choose Arduino.</p>
        <ul className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          {boards.map((board) => (
            <li key={board}>
              <button
                type="button"
                onClick={onContinue}
                className="w-full h-full min-h-[104px] text-left rounded-lg glass p-4 hover:border-primary transition-colors"
              >
                <Cpu className="w-5 h-5 text-primary" aria-hidden="true" />
                <span className="mt-3 block font-display text-lg font-semibold">{board}</span>
                <span className="mt-1 block text-sm text-muted-foreground">Wiring and code</span>
              </button>
            </li>
          ))}

          {customBoards.map((board) => (
            <li key={board.id} className="rounded-lg glass p-4 relative">
              <div className="flex items-start justify-between gap-2">
                <Cpu className="w-5 h-5 text-primary" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => removeBoard(board.id)}
                  className="flex h-11 w-11 -m-3 items-center justify-center text-muted-foreground hover:text-destructive"
                  aria-label={`Remove ${board.name}`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-3 font-display text-lg font-semibold leading-tight">{board.name}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {board.details?.mcu || (board.source === "offline" ? "Saved offline" : "Wiring and code")}
              </p>
              {board.details?.logicVoltage && (
                <p className="text-sm font-mono text-primary mt-2">{board.details.logicVoltage}</p>
              )}
            </li>
          ))}

          <li>
            <button
              type="button"
              onClick={() => setAddBoardOpen(true)}
              className="w-full h-full min-h-[104px] rounded-lg border border-dashed border-muted-foreground/60 bg-transparent p-4 text-left hover:border-primary transition-colors"
            >
              <Plus className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="mt-3 block font-display text-lg font-semibold">Add a board</span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {online ? "We look up its details online" : "Save it now, add details later"}
              </span>
            </button>
          </li>
        </ul>
      </section>

      <SectionNav />

      {/* Learn */}
      <LearningTracks englishLevel={englishLevel} onStartProject={onStartProject} onAskPal={onAskPal} />

      {/* Build */}
      <FeaturedProjects onStartProject={onStartProject} />

      <BoardKnowledge englishLevel={englishLevel} customBoards={customBoards} onAskPal={onAskPal} />

      {/* Make your own */}
      <MyWorkspace language={language} englishLevel={englishLevel} />

      <BuildJournal />

      {/* About */}
      <HowItWorks />

      <FeatureGrid />

      <HomeFaq />

      <section className="max-w-5xl mx-auto pt-20">
        <div className="rounded-lg glass-strong p-8 md:p-10 text-center">
          <h2 className="mt-3 font-display text-2xl md:text-3xl font-bold">
            Ready to build something?
          </h2>
          <p className="mt-3 text-base text-muted-foreground max-w-xl mx-auto">
            Lessons, board notes, saved plans, your own ideas and Build Journal entries remain available offline. AI scans and new plans, live weather, and community features need internet.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" onClick={onContinue} className="gap-2">
              <ScanLine className="w-5 h-5" aria-hidden="true" /> Scan my parts <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button size="lg" variant="outline" onClick={onDebug} className="gap-2">
              <Wrench className="w-5 h-5" aria-hidden="true" /> Fix my project
            </Button>
          </div>
        </div>
      </section>

      <AddBoardDialog open={addBoardOpen} onOpenChange={setAddBoardOpen} language={language} />
    </div>
  );
};

export default WelcomePage;
