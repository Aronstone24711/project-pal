import { useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, Droplets, Fan, Lightbulb } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { runStation, stationSketch, type Sky } from "@/lib/weatherStation";

const SAMPLE: Sky = { temp: 27, humidity: 60, rain: false, night: false };

/** A virtual sensor board driven by the visitor's real weather, with "what if" controls. */
const WeatherStation = () => {
  const { weatherData, theme } = useTheme();
  const live: Sky = weatherData
    ? { temp: Math.round(weatherData.temp), humidity: weatherData.humidity, rain: /rain|drizzle|thunder/.test(weatherData.main), night: theme === "night" }
    : SAMPLE;
  const [what, setWhat] = useState<Partial<Sky>>({});
  const [limits, setLimits] = useState({ fanAt: 30, dryAt: 70 });
  const sky = { ...live, ...what };
  const on = runStation(sky, limits);
  const changed = Object.keys(what).length > 0;

  const outputs = [
    { name: "Fan", why: `above ${limits.fanAt}°C`, active: on.fan, icon: Fan, glow: "bg-cyan-300", spin: true },
    { name: "Rain alarm", why: "when it rains", active: on.rainAlarm, icon: BellRing, glow: "bg-rose-300", spin: false },
    { name: "Night lamp", why: "when it is dark", active: on.lamp, icon: Lightbulb, glow: "bg-amber-300", spin: false },
    { name: "Dryer", why: `above ${limits.dryAt}% humidity`, active: on.dryer, icon: Droplets, glow: "bg-emerald-300", spin: false },
  ];
  const slider = (label: string, value: number, min: number, max: number, unit: string, set: (v: number) => void, colour: string) => (
    <label className="block text-sm font-medium">{label}: <strong>{value}{unit}</strong>
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className={`mt-1 block h-11 w-full ${colour}`} />
    </label>
  );
  const toggle = (label: string, value: boolean, set: () => void) => (
    <button type="button" aria-pressed={value} onClick={set} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${value ? "border-white bg-white text-indigo-900" : "border-white/50"}`}>{label}</button>
  );

  return (
    <section aria-labelledby="station" className="mx-auto mt-10 max-w-5xl rounded-2xl bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-800 p-5 text-white md:p-8">
      <h2 id="station" className="text-2xl font-bold">Live weather-controlled circuit</h2>
      <p className="mt-1 text-white/90">
        {changed ? "What-if mode." : weatherData ? `Live from ${weatherData.city}.` : "Sample weather. Enter your city in the banner to go live."} Move a control and watch the board react.
      </p>

      <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {outputs.map(({ name, why, active, icon: Icon, glow, spin }) => (
          <li key={name} className={`rounded-xl p-4 text-center transition-colors ${active ? `${glow} text-slate-900` : "bg-black/25"}`}>
            <Icon className={`mx-auto h-10 w-10 ${active && spin ? "animate-spin motion-reduce:animate-none" : ""} ${active && !spin ? "animate-pulse motion-reduce:animate-none" : ""}`} aria-hidden="true" />
            <p className="mt-2 font-bold">{name}: {active ? "ON" : "off"}</p>
            <p className="text-sm opacity-80">{why}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          {slider("Temperature", sky.temp, -5, 50, "°C", (temp) => setWhat({ ...what, temp }), "accent-amber-300")}
          {slider("Humidity", sky.humidity, 0, 100, "%", (humidity) => setWhat({ ...what, humidity }), "accent-cyan-300")}
          <div className="flex flex-wrap gap-2">
            {toggle("Raining", sky.rain, () => setWhat({ ...what, rain: !sky.rain }))}
            {toggle("Night", sky.night, () => setWhat({ ...what, night: !sky.night }))}
            {changed && <button type="button" onClick={() => setWhat({})} className="min-h-11 px-2 text-sm underline">Back to {weatherData ? "live" : "sample"}</button>}
          </div>
          {slider("Fan turns on above", limits.fanAt, 15, 45, "°C", (fanAt) => setLimits({ ...limits, fanAt }), "accent-pink-300")}
          {slider("Dryer turns on above", limits.dryAt, 30, 95, "%", (dryAt) => setLimits({ ...limits, dryAt }), "accent-emerald-300")}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium">The code changes with your rules (main loop only)</p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-emerald-200">{stationSketch(limits)}</pre>
          <Link to={`/pcb-lab?idea=${encodeURIComponent(`Weather station with a DHT22, rain sensor and LDR: fan above ${limits.fanAt} C, buzzer in rain, lamp in the dark, dryer relay module above ${limits.dryAt}% humidity. Low voltage loads only.`)}`}
            className="mt-3 inline-flex min-h-11 items-center rounded-md bg-amber-300 px-4 font-semibold text-slate-900">
            Turn this into a PCB
          </Link>
        </div>
      </div>
    </section>
  );
};

export default WeatherStation;
