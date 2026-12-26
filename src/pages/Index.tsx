import FloatingParts from "@/components/FloatingParts";
import { Suspense, lazy, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import OnlineNow from "@/components/OnlineNow";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import WelcomePage from "@/components/WelcomePage";
import AgeSelector from "@/components/AgeSelector";
import EnglishLevelSelector, { EnglishLevel } from "@/components/EnglishLevelSelector";
import HeaderMenu from "@/components/HeaderMenu";
import LocationSelector from "@/components/LocationSelector";
import WeatherDisplay from "@/components/WeatherDisplay";
import SettingsDialog from "@/components/SettingsDialog";
import AssistantChat from "@/components/AssistantChat";
import { useTheme } from "@/contexts/ThemeContext";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import searchAllLogo from "@/assets/searchall-logo.webp";
import { Component, Project } from "@/types/arduino";
import { toProjectFlow, type StarterProject } from "@/data/starterProjects";
import { Loader2, Users } from "lucide-react";

// Heavy, step-specific screens load only when the user reaches them.
const LanguageSelector = lazy(() => import("@/components/LanguageSelector"));
const CameraScanner = lazy(() => import("@/components/CameraScanner"));
const ComponentsList = lazy(() => import("@/components/ComponentsList"));
const ProjectSuggestions = lazy(() => import("@/components/ProjectSuggestions"));
const ProjectInstructions = lazy(() => import("@/components/ProjectInstructions"));
const DebugProject = lazy(() => import("@/components/DebugProject"));

const ScreenFallback = () => (
  <div className="flex items-center justify-center py-24 text-muted-foreground">
    <Loader2 className="w-6 h-6 animate-spin" />
  </div>
);

interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

// Screen readers need one main heading per page. The welcome page has its own visible one.
const screenTitles: Record<string, string> = {
  location: "Set your location",
  language: "Choose your language",
  age: "Choose your age group",
  englishLevel: "Choose your wording level",
  scan: "Scan your parts",
  components: "Your parts",
  projects: "Project ideas",
  instructions: "Project instructions",
  debug: "Troubleshoot a project",
};

type AppState = "welcome" | "location" | "language" | "age" | "englishLevel" | "scan" | "components" | "projects" | "instructions" | "debug";

const Index = () => {
  const navigate = useNavigate();
  const [state, setState] = useState<AppState>("welcome");
  const [isGuest, setIsGuest] = useState(false);
  const [language, setLanguage] = useState<Language | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [isChild, setIsChild] = useState(false);
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>("easy");
  const [components, setComponents] = useState<Component[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [startedFromStarter, setStartedFromStarter] = useState(false);
  const { weatherData } = useTheme();
  const { profile } = useSkillLevel();
  // Wording follows the chosen level, also when a project is started straight from a lesson.
  // Children always keep the easiest wording.
  useEffect(() => {
    if (profile && !isChild) setEnglishLevel(profile.wording);
  }, [profile, isChild]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantLaunchRequest, setAssistantLaunchRequest] = useState<{ id: number; prompt: string; context: string } | null>(null);

  useDocumentHead(
    "Search All | Learn electronics and build with the parts you have",
    "Learn electronics with short lessons, or photograph the parts you already have and get project ideas, wiring and code. Works offline."
  );

  // Experts skip the location and language questions; intermediate builders skip only location.
  const handleWelcomeContinue = () => {
    if (profile?.skipLocation && profile.skipLanguage) setState("age");
    else if (profile?.skipLocation) setState("language");
    else setState("location");
  };

  const handleDebugClick = () => {
    setState("debug");
  };

  // Pal, the assistant, can take people to any part of the app.
  const location = useLocation();
  useEffect(() => {
    const go = (target: string) => {
      if (target === "scan") handleWelcomeContinue();
      else if (target === "debug") handleDebugClick();
      else {
        setState("welcome");
        setTimeout(() => window.dispatchEvent(new CustomEvent("searchall:goto", { detail: target })), 50);
      }
    };
    const onGo = (e: Event) => go((e as CustomEvent<string>).detail);
    window.addEventListener("searchall:go", onGo);
    const arriving = (location.state as { go?: string } | null)?.go;
    if (arriving) { go(arriving); window.history.replaceState({}, ""); }
    return () => window.removeEventListener("searchall:go", onGo);
    // Handlers only read the current profile, so re-subscribing with it is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const handleAskPal = (prompt: string, context: string) => {
    setAssistantLaunchRequest({ id: Date.now(), prompt, context });
  };

  const handleLocationSet = () => {
    setState("language");
  };

  const handleLanguageSelect = (selectedLanguage: Language) => {
    setLanguage(selectedLanguage);
    // If user is changing language mid-flow, return to where they were
    if (age !== null) {
      if (components.length > 0) {
        setState("components");
      } else {
        setState("scan");
      }
    } else {
      setState("age");
    }
  };

  const handleAgeSelect = (selectedAge: number, childStatus: boolean) => {
    setAge(selectedAge);
    setIsChild(childStatus);
    if (childStatus) {
      // Children get easy English automatically
      setEnglishLevel("easy");
      setState("scan");
    } else if (profile) {
      // Adults who picked an experience level get matching wording without another question
      setEnglishLevel(profile.wording);
      setState("scan");
    } else {
      // Adults choose their English level
      setState("englishLevel");
    }
  };

  const handleEnglishLevelSelect = (level: EnglishLevel) => {
    setEnglishLevel(level);
    setState("scan");
  };

  const handleComponentsIdentified = (identifiedComponents: Component[]) => {
    setComponents(identifiedComponents);
    setState("components");
  };

  const handleProceedToProjects = () => {
    setState("projects");
  };

  const handleProjectSelect = (project: Project) => {
    setStartedFromStarter(false);
    setSelectedProject(project);
    setState("instructions");
  };

  // Start a ready-made project (from a lesson or the project library) on a chosen board,
  // skipping the scan and suggestion steps.
  const handleStartProject = (starter: StarterProject, board: string) => {
    const flow = toProjectFlow(starter, board);
    setComponents(flow.components);
    setSelectedProject(flow.project);
    setStartedFromStarter(true);
    setState("instructions");
    window.scrollTo({ top: 0 });
  };

  const handleLearnClick = () => {
    const open = () => {
      window.dispatchEvent(new CustomEvent("searchall:goto", { detail: "learn" }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    if (state === "welcome") {
      open();
    } else {
      setState("welcome");
      setTimeout(open, 150);
    }
  };

  const handleBack = () => {
    if (state === "instructions" && startedFromStarter) {
      setStartedFromStarter(false);
      setSelectedProject(null);
      setComponents([]);
      setState("welcome");
    } else if (state === "instructions") {
      setState("projects");
    } else if (state === "projects") {
      setState("components");
    } else if (state === "components") {
      setState("scan");
    } else if (state === "scan") {
      if (isChild || profile) {
        setState("age");
      } else {
        setState("englishLevel");
      }
    } else if (state === "englishLevel") {
      setState("age");
    } else if (state === "age") {
      setState(profile?.skipLanguage ? "welcome" : "language");
    } else if (state === "language") {
      setState(profile?.skipLocation ? "welcome" : "location");
    } else if (state === "location") {
      setState("welcome");
    }
  };

  const handleReset = () => {
    setComponents([]);
    setProjects([]);
    setSelectedProject(null);
    setStartedFromStarter(false);
    setIsGuest(false);
    setAge(null);
    setIsChild(false);
    setEnglishLevel("easy");
    setState("welcome");
  };

  const handleLoginClick = () => {
    navigate("/auth");
  };

  const handleSignupClick = () => {
    navigate("/signup");
  };

  const handleSettingsClick = () => {
    setSettingsOpen(true);
  };

  const handleChangeLanguage = () => {
    setState("language");
  };

  return (
    <>
      <FloatingParts />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <div className="min-h-screen bg-transparent flex flex-col">
        <header className="border-b border-border/40 glass sticky top-0 z-40 rounded-none">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center overflow-hidden sunny-glow">
                <img src={searchAllLogo} alt="Search All Logo" className="w-full h-full object-contain mix-blend-screen" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground font-display">Search All</p>
                <p className="text-sm text-foreground/75">Place Where Ideas Meet Innovation</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 sm:gap-4">
              <OnlineNow />
              <Link
                to="/community"
                className="hidden sm:inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
              >
                <Users className="h-4 w-4" aria-hidden="true" /> Community
              </Link>
              {weatherData && <WeatherDisplay />}
              {state !== "welcome" && state !== "location" && state !== "language" && language && (
                <button
                  onClick={handleChangeLanguage}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:inline"
                  title="Change language"
                >
                  {language.flag} {language.name}
                </button>
              )}
              {state !== "welcome" && (
                <button
                  onClick={handleReset}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:inline"
                >
                  Start Over
                </button>
              )}
              <HeaderMenu
                onLoginClick={handleLoginClick}
                onSignupClick={handleSignupClick}
                onSettingsClick={handleSettingsClick}
                onLearnClick={handleLearnClick}
              />
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="container mx-auto px-4 py-6 flex-1 outline-none">
          {state !== "welcome" && <h1 className="sr-only">{screenTitles[state]}</h1>}
          <Suspense fallback={<ScreenFallback />}>
          {state === "welcome" && (
            <WelcomePage
              onContinue={handleWelcomeContinue}
              onDebug={handleDebugClick}
              language={language?.code || "en"}
              englishLevel={englishLevel}
              onAskPal={handleAskPal}
              onStartProject={handleStartProject}
            />
          )}

          {state === "debug" && (
            <DebugProject language={language?.code || "en"} onBack={() => setState("welcome")} />
          )}

          {state === "location" && (
            <LocationSelector onLocationSet={handleLocationSet} />
          )}
          
          {state === "language" && (
            <LanguageSelector onLanguageSelect={handleLanguageSelect} />
          )}

          {state === "age" && (
            <AgeSelector onAgeSelect={handleAgeSelect} />
          )}

          {state === "englishLevel" && (
            <EnglishLevelSelector onLevelSelect={handleEnglishLevelSelect} />
          )}
          
          {state === "scan" && (
            <CameraScanner onComponentsIdentified={handleComponentsIdentified} language={language?.code || "en"} />
          )}
          
          {state === "components" && (
            <ComponentsList
              components={components}
              onProceed={handleProceedToProjects}
              onBack={handleBack}
            />
          )}
          
          {state === "projects" && (
            <ProjectSuggestions
              components={components}
              projects={projects}
              setProjects={setProjects}
              onProjectSelect={handleProjectSelect}
              onBack={handleBack}
              language={language?.code || "en"}
              englishLevel={englishLevel}
            />
          )}
          
          {state === "instructions" && selectedProject && (
            <ProjectInstructions
              project={selectedProject}
              components={components}
              onBack={handleBack}
              language={language?.code || "en"}
              englishLevel={englishLevel}
            />
          )}
          </Suspense>
        </main>

        <footer className="mt-10 py-6 text-center text-sm text-muted-foreground border-t border-border/40">
          Created by Leeroy Bansal
        </footer>

        <AssistantChat
          language={language?.code || "en"}
          englishLevel={englishLevel}
          launchRequest={assistantLaunchRequest}
          context={
            selectedProject
              ? `Project: ${selectedProject.name} — ${selectedProject.description}. Parts available: ${components
                  .map((c) => c.name)
                  .join(", ")}`
              : components.length > 0
                ? `Parts the user has: ${components.map((c) => c.name).join(", ")}`
                : undefined
          }
        />

        <SettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onReset={handleReset}
          onChangeLanguage={handleChangeLanguage}
        />
      </div>
    </>
  );
};

export default Index;
