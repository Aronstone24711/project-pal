import { CloudSun, Lightbulb, Palette, Search } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import WeatherStation from "@/components/home/WeatherStation";
import CircuitBench from "@/components/home/CircuitBench";
import FaultFinder from "@/components/home/FaultFinder";
import ResistorDecoder from "@/components/home/ResistorDecoder";

const GAMES = [
  { id: "weather", label: "Weather circuit", icon: CloudSun, tone: "data-[state=active]:bg-purple-700", view: WeatherStation },
  { id: "led", label: "Light an LED", icon: Lightbulb, tone: "data-[state=active]:bg-slate-900", view: CircuitBench },
  { id: "fault", label: "Find the fault", icon: Search, tone: "data-[state=active]:bg-red-700", view: FaultFinder },
  { id: "resistor", label: "Resistor colours", icon: Palette, tone: "data-[state=active]:bg-teal-700", view: ResistorDecoder },
];

/** One place for every hands-on activity, showing one at a time. */
const Playground = () => (
  <section aria-labelledby="playground" className="mx-auto mt-10 max-w-5xl">
    <h2 id="playground" className="text-2xl font-bold">Electronics playground</h2>
    <Tabs defaultValue="weather" className="mt-4">
      <TabsList aria-label="Activities" className="grid h-auto w-full grid-cols-2 gap-2 bg-transparent p-0 md:grid-cols-4">
        {GAMES.map(({ id, label, icon: Icon, tone }) => (
          <TabsTrigger key={id} value={id} className={`min-h-14 gap-2 whitespace-normal rounded-xl border border-border bg-card text-foreground data-[state=active]:text-white ${tone}`}>
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{label}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* Kept mounted so progress survives switching activities. */}
      {GAMES.map(({ id, view: View }) => (
        <TabsContent key={id} value={id} forceMount className="data-[state=inactive]:hidden [&>section]:mt-0"><View /></TabsContent>
      ))}
    </Tabs>
  </section>
);

export default Playground;
