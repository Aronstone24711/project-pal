export interface Idea { title: string; idea: string; tip: string }

/** Picks a project and a bench tip that suit the weather outside. */
export function weatherIdea(w: { main: string; temp: number; humidity: number }, night: boolean): Idea {
  const tip = w.humidity >= 70 ? "Humid today: keep boards and sensors in a sealed bag with silica gel."
    : w.humidity <= 30 ? "Dry air: touch grounded metal before handling chips, static builds up easily."
    : w.temp >= 32 ? "Hot today: keep batteries out of direct sun."
    : "Good bench weather.";
  const pick = (title: string, idea: string) => ({ title, idea, tip });
  if (/rain|drizzle|thunder/.test(w.main)) return pick("Rain alarm", "Beep and light an LED when a rain sensor gets wet");
  if (w.temp >= 30) return pick("Automatic desk fan", "Turn on a small 5 V fan through a driver when the temperature passes 30 C");
  if (w.temp <= 15) return pick("Cold room alert", "Show the temperature on an OLED and beep when the room gets cold");
  if (night) return pick("Night lamp", "Switch on an LED automatically when an LDR detects darkness");
  if (/cloud|mist|haze|fog|smoke/.test(w.main)) return pick("Light meter", "Measure brightness with an LDR and show it on an OLED");
  return pick("Plant watering reminder", "Warn me with a light and a beep when my plant's soil is dry");
}
