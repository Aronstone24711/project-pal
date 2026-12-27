import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { House, Hammer, Lightbulb, Info, Wrench, ScanLine, ArrowRight, Cpu, Plus, Trash2, Wifi, WifiOff, GraduationCap, MessageSquareText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MyWorkspace from "@/components/MyWorkspace";
import AddBoardDialog from "@/components/AddBoardDialog";
import HowItWorks from "@/components/home/HowItWorks";
import FeatureGrid from "@/components/home/FeatureGrid";
import HomeFaq from "@/components/home/HomeFaq";
import FeaturedProjects from "@/components/FeaturedProjects";
import LearningTracks from "@/components/LearningTracks";
import BuildJournal from "@/components/BuildJournal";
import BoardKnowledge from "@/components/BoardKnowledge";
import { useCustomBoards } from "@/hooks/useCustomBoards";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { StarterProject } from "@/data/starterProjects";
import MakerPath from "@/components/home/MakerPath";
import Playground from "@/components/home/Playground";
import DailyChallenge from "@/components/home/DailyChallenge";
import SkyDecor from "@/components/home/SkyDecor";
import { useTheme } from "@/contexts/ThemeContext";
import WeatherMaker from "@/components/home/WeatherMaker";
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

const TABS = [
  { id: "start", label: "Start", icon: House },
  { id: "learn", label: "Learn", icon: GraduationCap },
  { id: "build", label: "Build", icon: Hammer },
  { id: "ideas", label: "My ideas", icon: Lightbulb },
  { id: "about", label: "About", icon: Info },
] as const;
type HomeTab = (typeof TABS)[number]["id"];
const isHomeTab = (v: unknown): v is HomeTab => TABS.some((t) => t.id === v);
const tabFromHash = (): HomeTab => {
  const h = typeof window === "undefined" ? "" : window.location.hash.replace("#", "");
  return isHomeTab(h) ? h : "start";
};

const WelcomePage = ({ onContinue, onDebug, language = "en", englishLevel = "easy", onAskPal, onStartProject }: WelcomePageProps) => {
  const { boards: customBoards, removeBoard } = useCustomBoards();
  const online = useOnlineStatus();
  const { theme, weatherData } = useTheme();
  // The banner sky follows the live weather.
  const mood = !weatherData ? "default" : theme === "night" ? "night" : /rain|drizzle|thunder/.test(weatherData.main) ? "rainy"
    : /cloud|mist|haze|fog|smoke|snow/.test(weatherData.main) ? "cloudy" : "sunny";
  const [addBoardOpen, setAddBoardOpen] = useState(false);
  const [tab, setTab] = useState<HomeTab>(() => tabFromHash());
  const openTab = (next: HomeTab) => {
    setTab(next);
    try { window.history.replaceState(null, "", next === "start" ? window.location.pathname + window.location.search : `#${next}`); } catch { /* ignore */ }
  };
  // Other parts of the app (header, menu) can ask the home page to open a tab.
  useEffect(() => {
    const onGoto = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (isHomeTab(next)) openTab(next);
    };
    window.addEventListener("searchall:goto", onGoto);
    return () => window.removeEventListener("searchall:goto", onGoto);
  }, []);
  const goToLearn = () => {
    openTab("learn");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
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
      title: "Troubleshoot a project",
      text: "Find out what is wrong with a project or its code.",
      cta: "Get help",
      onClick: onDebug,
    },
  };
  // One colour per choice, so each is easy to find again.
  const tones: Record<HomeAction, { card: string; icon: string; cta: string }> = {
    learn: { card: "from-blue-600 to-indigo-700", icon: "bg-white/20", cta: "text-white" },
    build: { card: "from-emerald-700 to-teal-800", icon: "bg-white/20", cta: "text-white" },
    debug: { card: "from-orange-700 to-rose-700", icon: "bg-white/20", cta: "text-white" },
  };
  const actionOrder: HomeAction[] = profile?.homeOrder ?? ["learn", "build", "debug"];

  return (
    <div className="relative">
      <section className={`board-hero sky-${mood} relative overflow-hidden max-w-5xl mx-auto mt-2 rounded-2xl p-6 text-white md:p-12`}>
        <SkyDecor mood={mood} />
        <div className="relative">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/20 px-3 py-1 text-sm text-white">
          {online ? (
            <>
              <Wifi className="w-4 h-4 text-emerald-300" aria-hidden="true" /> Online
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4" aria-hidden="true" /> Offline: lessons and saved projects still work
            </>
          )}
        </p>

        <h1 className="mt-6 max-w-3xl text-balance font-display text-4xl md:text-5xl font-extrabold leading-[1.1]">
          Build electronics projects with the parts you already have
        </h1>

        <p className="mt-4 max-w-xl text-lg text-white/85">
          Learn the basics, build from your parts, fix what is broken, or draw your own circuit board.
        </p>

        <WeatherMaker />
        </div>

      </section>

      <Tabs value={tab} onValueChange={(v) => isHomeTab(v) && openTab(v)} className="mt-10">
        <TabsList aria-label="Sections" className="mx-auto grid h-auto w-full max-w-5xl grid-cols-5 gap-1 glass p-1.5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <TabsTrigger key={id} value={id} className="min-h-16 flex-col gap-1 px-1 text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Icon className="h-5 w-5" aria-hidden="true" />{label}
            </TabsTrigger>
          ))}
        </TabsList>

      <TabsContent value="start" forceMount className="data-[state=inactive]:hidden">
      <MakerPath openTab={openTab} />
      <section className="max-w-5xl mx-auto">
        <h2 className="mt-10 text-2xl font-bold">Choose an activity</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {actionOrder.map((id) => {
            const action = actions[id];
            const Icon = action.icon;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={action.onClick}
                  className={`flex h-full w-full flex-col items-start rounded-xl bg-gradient-to-br p-5 text-left text-white shadow-md transition-transform hover:-translate-y-1 hover:shadow-xl ${tones[id].card}`}
                >
                  <span className={`rounded-lg p-2.5 text-white ${tones[id].icon}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                  <span className="mt-3 text-xl font-semibold">{action.title}</span>
                  <span className="mt-1 text-base text-white/90">{action.text}</span>
                  <span className={`mt-4 inline-flex items-center gap-2 font-medium ${tones[id].cta}`}>
                    {action.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <Link to="/pcb-lab" className="flex h-full w-full flex-col items-start rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-700 p-5 text-left text-white shadow-md transition-transform hover:-translate-y-1 hover:shadow-xl">
              <span className="rounded-lg bg-white/20 p-2.5 text-white"><Cpu className="h-6 w-6" aria-hidden="true" /></span>
              <span className="mt-3 text-xl font-semibold">Make a circuit board</span>
              <span className="mt-1 text-base text-white/90">Design a circuit, get a draft PCB, or check a board from photos.</span>
              <span className="mt-4 inline-flex items-center gap-2 font-medium text-white">
                Open PCB Lab <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </li>
        </ul>

        <SkillLevelPicker className="mt-8" />

      </section>
      <Playground />
      <DailyChallenge />
      <FeaturedProjects onStartProject={onStartProject} />
      </TabsContent>

      <TabsContent value="learn" forceMount className="skin skin-learn data-[state=inactive]:hidden">
        <LearningTracks englishLevel={englishLevel} onStartProject={onStartProject} onAskPal={onAskPal} />
      </TabsContent>

      <TabsContent value="build" forceMount className="skin skin-build data-[state=inactive]:hidden">
        <section className="max-w-5xl mx-auto">
        <h2 className="mt-8 text-xl font-semibold">Pick your board</h2>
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
        <FeaturedProjects onStartProject={onStartProject} />
        <BoardKnowledge englishLevel={englishLevel} customBoards={customBoards} onAskPal={onAskPal} />
      </TabsContent>

      <TabsContent value="ideas" forceMount className="skin skin-ideas data-[state=inactive]:hidden">
        <MyWorkspace language={language} englishLevel={englishLevel} />
        <BuildJournal />
      </TabsContent>

      <TabsContent value="about" forceMount className="skin skin-about data-[state=inactive]:hidden">
        <HowItWorks />
        <FeatureGrid />
        <HomeFaq />
        <section className="mx-auto mt-10 max-w-3xl rounded-lg glass p-6 text-center" aria-labelledby="feedback-heading">
          <MessageSquareText className="mx-auto h-7 w-7 text-primary" aria-hidden="true" />
          <h2 id="feedback-heading" className="mt-3 text-xl font-semibold">Suggestions &amp; Complaints</h2>
          <p className="mt-2 text-sm text-muted-foreground">Send a private suggestion or complaint to the site owner. Submissions are never shown publicly.</p>
          <Button asChild variant="outline" className="mt-4"><Link to="/feedback">Send private feedback</Link></Button>
        </section>
        <p className="mt-10 max-w-2xl mx-auto text-center text-base text-muted-foreground">
          Lessons, board notes, saved plans, your own ideas and Build Journal entries remain available offline. AI scans and new plans, live weather, and community features need internet.
        </p>
      </TabsContent>
      </Tabs>

      <AddBoardDialog open={addBoardOpen} onOpenChange={setAddBoardOpen} language={language} />
    </div>
  );
};

export default WelcomePage;
