/** Sun, moon or rain in the banner, matching the live weather. */
const SkyDecor = ({ mood }: { mood: string }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    {(mood === "sunny" || mood === "default") && <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-yellow-300 shadow-[0_0_80px_30px_rgba(253,224,71,0.55)]" />}
    {mood === "night" && <>
      <span className="absolute right-6 top-6 h-20 w-20 rounded-full shadow-[inset_-18px_10px_0_0_#fef9c3]" />
      {Array.from({ length: 24 }, (_, i) => <span key={i} className="absolute h-1 w-1 animate-pulse rounded-full bg-white motion-reduce:animate-none" style={{ left: `${(i * 41) % 98}%`, top: `${(i * 29) % 90}%` }} />)}
    </>}
    {mood === "rainy" && Array.from({ length: 30 }, (_, i) => <span key={i} className="absolute h-5 w-0.5 rounded bg-sky-200/70 motion-reduce:hidden" style={{ left: `${(i * 37) % 99}%`, top: -20, animation: `rain ${0.9 + (i % 5) * 0.15}s linear ${-i * 0.13}s infinite` }} />)}
    {mood === "cloudy" && [0, 1, 2].map((i) => <span key={i} className="absolute h-14 w-40 rounded-full bg-white/20 blur-sm" style={{ right: i * 130 - 20, top: 16 + (i % 2) * 40 }} />)}
  </div>
);

export default SkyDecor;
