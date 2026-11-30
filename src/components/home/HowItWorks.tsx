import { ScanLine, Lightbulb, CircuitBoard, Wrench } from "lucide-react";

const steps = [
  {
    icon: ScanLine,
    title: "Show or list your parts",
    body: "Use the camera, upload up to 10 photos, or type parts yourself. Photo recognition needs internet and can miss items, so check the results.",
  },
  {
    icon: Lightbulb,
    title: "Choose a project",
    body: "Browse starter builds or request AI suggestions based on your listed parts and board. Suggestions may need adjustment before you build.",
  },
  {
    icon: CircuitBoard,
    title: "Follow the build guide",
    body: "Use connection steps, code, and the optional breadboard view. Confirm the official pinout and ratings, then test the code before powering the circuit.",
  },
  {
    icon: Wrench,
    title: "Debug with help",
    body: "When online, describe a symptom or paste an error for AI troubleshooting suggestions. Check each change against your board and wiring.",
  },
];

const HowItWorks = () => (
  <section id="how" className="max-w-5xl mx-auto pt-20 scroll-mt-24" aria-labelledby="how-it-works">
    <div className="border-b border-border/60 pb-4">
      <p className="terminal-label">How it works</p>
      <h2 id="how-it-works" className="mt-2 text-2xl md:text-3xl font-bold">
        From a pile of parts to a working build
      </h2>
    </div>

    <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li key={step.title} className="rounded-lg glass p-5">
          <div className="flex items-center justify-between">
            <step.icon className="w-5 h-5 text-primary" />
            <span className="font-mono text-xs text-muted-foreground">0{index + 1}</span>
          </div>
          <h3 className="mt-3 font-display font-semibold">{step.title}</h3>
          <p className="mt-2 text-base text-muted-foreground">{step.body}</p>
        </li>
      ))}
    </ol>
  </section>
);

export default HowItWorks;