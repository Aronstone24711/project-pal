import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { weatherIdea } from "@/lib/weatherIdea";

const KEY = "searchall:city";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** Banner card: live weather turned into something to build today. */
const WeatherMaker = () => {
  const { weatherData, theme, setCity, setLocationFromCoords, isLoading, error } = useTheme();
  const [value, setValue] = useState("");

  useEffect(() => {
    const saved = read();
    if (saved && !weatherData) setCity(saved);
    // Only restore once, when the banner first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const city = value.trim();
    if (!city) return;
    try { localStorage.setItem(KEY, city); } catch { /* private browsing */ }
    setCity(city);
  };
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => setLocationFromCoords(p.coords.latitude, p.coords.longitude));
  const box = "relative mt-6 max-w-xl rounded-xl border border-white/25 bg-black/30 p-4";

  if (!weatherData) {
    return (
      <form onSubmit={submit} className={box}>
        <p className="font-semibold">What should you build today? Ask the weather.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={value} onChange={(e) => setValue(e.target.value)} aria-label="Your city" placeholder="Your city"
            className="min-h-11 flex-1 rounded-md bg-white px-3 text-slate-900" />
          <button type="submit" disabled={isLoading} className="min-h-11 rounded-md bg-amber-300 px-4 font-semibold text-slate-900">
            {isLoading ? "Checking…" : "Show idea"}
          </button>
          <button type="button" onClick={locate} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/40 px-3">
            <MapPin className="h-4 w-4" aria-hidden="true" /> Use my location
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-amber-200">Weather is unavailable right now. Check the city name and try again.</p>}
      </form>
    );
  }

  const idea = weatherIdea(weatherData, theme === "night");
  return (
    <div className={box} aria-live="polite">
      <p className="text-sm text-white/80">{Math.round(weatherData.temp)}°C, {weatherData.description} in {weatherData.city}</p>
      <p className="mt-1 text-xl font-semibold">Suggested project for today: {idea.title}</p>
      <p className="mt-1 text-sm text-white/85">{idea.tip}</p>
      <Link to={`/pcb-lab?idea=${encodeURIComponent(idea.idea)}`} className="mt-3 inline-flex min-h-11 items-center rounded-md bg-amber-300 px-4 font-semibold text-slate-900">
        Design it in PCB Lab
      </Link>
    </div>
  );
};

export default WeatherMaker;
