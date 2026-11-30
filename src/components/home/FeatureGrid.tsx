import { WifiOff, Languages, Baby, MessageSquareCode, ShieldCheck, CloudSun } from "lucide-react";

const features = [
  {
    icon: WifiOff,
    title: "Offline where it counts",
    body: "Lessons, board notes, saved plans, workspace ideas and your personal Build Journal stay available offline. AI, live weather and community features need internet.",
  },
  {
    icon: MessageSquareCode,
    title: "Ask Pal during a build",
    body: "Use the online assistant for wiring and code questions in the main build flow. AI answers can be wrong, so verify them before wiring.",
  },
  {
    icon: Languages,
    title: "120 language options",
    body: "Choose a language for AI-generated explanations. Most interface labels, technical pin names and code remain in English.",
  },
  {
    icon: Baby,
    title: "Adjust the wording",
    body: "Choose easy, medium or hard wording. The app simplifies guidance for children under 12.",
  },
  {
    icon: ShieldCheck,
    title: "Safety checks built in",
    body: "Requests pass server-side safety checks; some unsafe ideas are refused with a safer alternative. Always check voltage, current and wiring before use.",
  },
  {
    icon: CloudSun,
    title: "Weather-aware background",
    body: "When weather data is available, the animated background reflects local conditions and time of day. Buttons and interface surfaces keep their normal colors.",
  },
];

const FeatureGrid = () => (
  <section id="features-overview" className="max-w-5xl mx-auto pt-20 scroll-mt-24" aria-labelledby="features">
    <div className="border-b border-border/60 pb-4">
      <p className="terminal-label">What you get</p>
      <h2 id="features" className="mt-2 text-2xl md:text-3xl font-bold">
        Built for real workshops, not perfect ones
      </h2>
    </div>

    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {features.map((feature) => (
        <li key={feature.title} className="rounded-lg glass p-5">
          <feature.icon className="w-5 h-5 text-primary" />
          <h3 className="mt-3 font-display font-semibold">{feature.title}</h3>
          <p className="mt-2 text-base text-muted-foreground">{feature.body}</p>
        </li>
      ))}
    </ul>
  </section>
);

export default FeatureGrid;