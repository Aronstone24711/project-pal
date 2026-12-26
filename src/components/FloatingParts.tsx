import { useTheme } from "@/contexts/ThemeContext";

const shapes = [
  // LED
  <g key="led"><path d="M10 18a10 10 0 0 1 20 0v10H10z" fill="currentColor" /><path d="M16 28v12M24 28v8" stroke="currentColor" strokeWidth="3" /></g>,
  // resistor
  <g key="res" stroke="currentColor" strokeWidth="3" fill="none"><path d="M0 20h8M32 20h8" /><rect x="8" y="13" width="24" height="14" rx="6" /><path d="M16 13v14M23 13v14" /></g>,
  // chip
  <g key="chip" stroke="currentColor" strokeWidth="3" fill="none"><rect x="10" y="8" width="20" height="24" rx="3" /><path d="M2 14h8M2 20h8M2 26h8M30 14h8M30 20h8M30 26h8" /></g>,
  // capacitor
  <g key="cap" stroke="currentColor" strokeWidth="3" fill="none"><path d="M4 20h12M24 20h12M16 9v22M24 9v22" /></g>,
];
const colours = ["#dc2626", "#d97706", "#059669", "#2563eb", "#7c3aed"];

/** Electronic parts drifting behind the page; they fall when it rains or turns cold. */
const FloatingParts = () => {
  const { weatherData } = useTheme();
  const falling = /rain|drizzle|thunder|snow/.test(weatherData?.main ?? "");
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 6 }, (_, i) => (
        <svg key={i} viewBox="0 0 40 40" className="absolute opacity-[0.12]"
          style={{
            left: `${(i * 37) % 97}%`, width: 30 + (i % 3) * 12, color: colours[i % colours.length],
            top: falling ? "-8%" : `${(i * 53) % 90}%`,
            animation: falling
              ? `part-fall ${9 + (i % 5) * 2}s linear ${-i * 1.7}s infinite`
              : `part-float ${8 + (i % 4) * 3}s ease-in-out ${-i}s infinite alternate`,
          }}>
          {shapes[i % shapes.length]}
        </svg>
      ))}
    </div>
  );
};

export default FloatingParts;
