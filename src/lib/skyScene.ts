import type { WeatherTheme } from "@/contexts/ThemeContext";

/** Scene rules for the weather background. Plain data and pure functions, so they are easy to test. */
export type SkyKind = "clear" | "clouds" | "rain" | "storm" | "snow" | "fog";
export type SkyTime = "morning" | "day" | "evening" | "night";

export interface Scene {
  kind: SkyKind;
  time: SkyTime;
  /** 0 to 1: how heavy the rain or snow is, or how thick the cloud is. */
  intensity: number;
  /** -1 (freezing) to 1 (hot). */
  warmth: number;
  /** 0 to 1 */
  humidity: number;
}

export const TIMES: SkyTime[] = ["morning", "day", "evening", "night"];
export const KINDS: SkyKind[] = ["clear", "clouds", "rain", "storm", "snow", "fog"];

const timeFromTheme = (theme: WeatherTheme): SkyTime => {
  if (theme === "night") return "night";
  if (theme === "evening") return "evening";
  if (theme === "morning") return "morning";
  return "day";
};

/** Turns the weather the app already has into a scene. Pure, so it is easy to test. */
export const sceneFor = (
  theme: WeatherTheme,
  weather: { main: string; description: string; temp: number; humidity: number } | null,
): Scene => {
  const main = (weather?.main ?? "").toLowerCase();
  const text = `${main} ${(weather?.description ?? "").toLowerCase()}`;
  let kind: SkyKind = "clear";
  if (/thunder/.test(text)) kind = "storm";
  else if (/snow|sleet/.test(text)) kind = "snow";
  else if (/rain|drizzle|shower/.test(text)) kind = "rain";
  else if (/mist|fog|haze|smoke|dust|sand|ash/.test(text)) kind = "fog";
  else if (/cloud/.test(text)) kind = "clouds";
  else if (!weather && theme === "rainy") kind = "rain";
  else if (!weather && theme === "cloudy") kind = "clouds";
  else if (!weather && theme === "cold") kind = "clouds";

  let intensity = 0.5;
  if (/heavy|extreme|violent|torrential/.test(text)) intensity = 1;
  else if (/light|drizzle|few|scattered/.test(text)) intensity = 0.3;
  else if (/overcast|broken/.test(text)) intensity = 0.8;

  const temp = weather?.temp ?? 20;
  const warmth = Math.max(-1, Math.min(1, (temp - 20) / 15));
  const humidity = Math.max(0, Math.min(1, (weather?.humidity ?? 50) / 100));
  return { kind, time: timeFromTheme(theme), intensity, warmth, humidity };
};

/** Sky colours: top, middle, bottom. Always dark, always warm or green, never blue or violet. */
export const SKY: Record<SkyTime, [string, string, string]> = {
  night: ["#040706", "#07100c", "#0b1812"],
  morning: ["#0a110e", "#181a10", "#35291a"],
  day: ["#09130f", "#0d1c15", "#15271d"],
  evening: ["#0b0806", "#21100a", "#43200f"],
};
export const KIND_TINT: Record<SkyKind, [string, string, string] | null> = {
  clear: null,
  clouds: ["#0b100e", "#131916", "#1b211e"],
  rain: ["#050d0b", "#0a1815", "#10241f"],
  storm: ["#030706", "#07110f", "#0c1a16"],
  snow: ["#0b1310", "#13201a", "#1f3128"],
  fog: ["#0d1210", "#161d1a", "#222b26"],
};

/** Where the sun or moon sits (0..1 across, 0..1 down) for the current hour. */
export const bodyPosition = (time: SkyTime, hour: number): { x: number; y: number; moon: boolean } => {
  if (time === "night") {
    const p = ((hour >= 18 ? hour - 18 : hour + 6) + 0.5) / 12;
    return { x: 0.12 + 0.76 * p, y: 0.7 - 0.55 * Math.sin(Math.PI * Math.min(1, p)), moon: true };
  }
  const p = Math.min(1, Math.max(0, (hour - 6) / 12));
  return { x: 0.1 + 0.8 * p, y: 0.78 - 0.62 * Math.sin(Math.PI * p), moon: false };
};


/** Blends two three-colour skies. */
export function mixSky(a: [string, string, string], b: [string, string, string], amount: number): [string, string, string] {
  const mix = (x: string, y: string) => {
    const px = parseInt(x.slice(1), 16);
    const py = parseInt(y.slice(1), 16);
    const ch = (s: number) => Math.round(((px >> s) & 255) * (1 - amount) + ((py >> s) & 255) * amount);
    return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
  };
  return [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])];
}


const RANGES: Record<SkyTime, [number, number]> = { morning: [6, 9], day: [9, 18], evening: [18, 20], night: [20, 30] };

/** The hour to use for the sun or moon. Uses the real clock when it fits the scene, so the sky never disagrees with the weather data. */
export function hourFor(time: SkyTime, now: Date): number {
  const h = now.getHours() + now.getMinutes() / 60;
  const [from, to] = RANGES[time];
  const x = time === "night" && h < 6 ? h + 24 : h;
  return x >= from && x < to ? h : ((from + to) / 2) % 24;
}
