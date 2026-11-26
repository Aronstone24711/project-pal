import { useEffect, useMemo, useRef } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { KIND_TINT, KINDS, SKY, TIMES, bodyPosition, hourFor, mixSky, sceneFor, type Scene, type SkyKind, type SkyTime } from "@/lib/skyScene";

/**
 * A living background that shows the real weather outside.
 * It only paints behind the app. Colours, buttons and settings are not touched.
 *
 *  - Sky colour follows the time of day (morning, day, evening, night).
 *  - The sun or moon sits where it would be in the sky at this hour.
 *  - Rain, snow, fog, clouds and storms are drawn from the live weather.
 *  - Heat adds a warm shimmer. Cold adds a frosty edge. Humidity thickens clouds and fog.
 *  - A soft glow follows the pointer.
 *
 * Preview any weather by adding ?wx=rain|storm|snow|fog|clouds|clear and ?time=morning|day|evening|night to the address.
 * No blue or violet is used. The sky stays dark so text always reads clearly.
 */

interface Particle {
  x: number;
  y: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

const WeatherBackdrop = () => {
  const { theme, weatherData } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scene = useMemo<Scene>(() => {
    const base = sceneFor(theme, weatherData);
    if (typeof window === "undefined") return base;
    const params = new URLSearchParams(window.location.search);
    const kind = params.get("wx") as SkyKind | null;
    const time = params.get("time") as SkyTime | null;
    return {
      ...base,
      kind: kind && KINDS.includes(kind) ? kind : base.kind,
      time: time && TIMES.includes(time) ? time : base.time,
    };
  }, [theme, weatherData]);

  const sky = useMemo(() => {
    const [t, m, b] = KIND_TINT[scene.kind] && scene.kind !== "clear"
      ? mixSky(SKY[scene.time], KIND_TINT[scene.kind]!, scene.time === "night" ? 0.55 : 0.75)
      : SKY[scene.time];
    return `linear-gradient(180deg, ${t} 0%, ${m} 55%, ${b} 100%)`;
  }, [scene.kind, scene.time]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let particles: Particle[] = [];
    let clouds: Particle[] = [];
    const hour = hourFor(scene.time, new Date());
    const body = bodyPosition(scene.time, hour);
    const pointer = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35 };
    let flash = 0;
    let nextFlash = 3 + Math.random() * 5;
    let clock = 0;
    let bolt: Array<[number, number]> = [];

    const rnd = Math.random;

    const seed = () => {
      const area = (W * H) / 1e5;
      particles = [];
      clouds = [];
      let n = 0;
      if (scene.kind === "rain" || scene.kind === "storm") {
        n = Math.min(260, Math.round(area * (8 + 14 * scene.intensity) * (scene.kind === "storm" ? 1.3 : 1)));
        for (let i = 0; i < n; i++) particles.push({ x: rnd() * W, y: rnd() * H, a: 10 + rnd() * 16, b: 650 + rnd() * 500, c: 0.12 + rnd() * 0.26, d: 0 });
      } else if (scene.kind === "snow") {
        n = Math.min(200, Math.round(area * (7 + 9 * scene.intensity)));
        for (let i = 0; i < n; i++) particles.push({ x: rnd() * W, y: rnd() * H, a: 1 + rnd() * 2.6, b: 26 + rnd() * 46, c: 0.45 + rnd() * 0.5, d: rnd() * 6.28 });
      } else if (scene.time === "night" && scene.kind === "clear") {
        n = Math.min(200, Math.round(area * 14));
        for (let i = 0; i < n; i++) particles.push({ x: rnd() * W, y: rnd() * H * 0.85, a: 0.4 + rnd() * 1.2, b: 0.6 + rnd() * 1.6, c: 0, d: rnd() * 6.28 });
      } else if (scene.time !== "night" && scene.kind === "clear") {
        // Floating motes of light, like dust in sunshine
        n = Math.min(60, Math.round(area * 4));
        for (let i = 0; i < n; i++) particles.push({ x: rnd() * W, y: rnd() * H, a: 0.8 + rnd() * 1.8, b: 4 + rnd() * 10, c: 0.15 + rnd() * 0.3, d: rnd() * 6.28 });
      }
      const cloudy = scene.kind !== "clear";
      const count = cloudy ? Math.round((4 + 6 * scene.intensity + 3 * scene.humidity) * (scene.kind === "fog" ? 0.5 : 1)) : 2;
      for (let i = 0; i < count; i++) {
        const fog = scene.kind === "fog";
        clouds.push({
          x: rnd() * W,
          y: fog ? H * (0.45 + rnd() * 0.55) : rnd() * H * 0.55,
          a: fog ? 220 + rnd() * 260 : 130 + rnd() * 200,
          b: 5 + rnd() * 11,
          c: ((cloudy ? 0.1 : 0.04) + 0.08 * scene.humidity + (fog ? 0.06 : 0)) * 0.26,
          d: 0,
        });
      }
    };

    const glow = (x: number, y: number, r: number, rgb: string, alpha: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${alpha})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const makeBolt = () => {
      let x = W * (0.2 + rnd() * 0.6);
      let y = 0;
      bolt = [[x, y]];
      while (y < H * (0.4 + rnd() * 0.25)) {
        x += (rnd() - 0.5) * 70;
        y += 24 + rnd() * 36;
        bolt.push([x, y]);
      }
    };

    const draw = (dt: number) => {
      clock += dt;
      ctx.clearRect(0, 0, W, H);

      // Sun or moon. Dimmed and hidden behind thick weather.
      const covered = scene.kind === "rain" || scene.kind === "storm" || scene.kind === "fog" || scene.kind === "snow";
      const bx = body.x * W;
      const by = body.y * H;
      const strength = covered ? 0.35 : scene.kind === "clouds" ? 0.6 : 1;
      if (body.moon) {
        glow(bx, by, Math.min(W, H) * 0.3, "220,235,205", 0.07 * strength);
        ctx.fillStyle = `rgba(244,242,224,${0.85 * strength})`;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(10, Math.min(W, H) * 0.028), 0, 6.283);
        ctx.fill();
      } else {
        const warm = scene.time === "day" ? "255,205,120" : scene.time === "morning" ? "255,196,110" : "255,140,70";
        glow(bx, by, Math.min(W, H) * (scene.time === "evening" ? 0.65 : 0.5), warm, (scene.time === "day" ? 0.11 : 0.18) * strength);
        glow(bx, by, Math.min(W, H) * 0.12, "255,236,180", 0.55 * strength);
      }

      // Heat shimmer or frost
      if (scene.warmth > 0.45) {
        const pulse = 0.5 + 0.5 * Math.sin(clock * 0.8);
        glow(W * 0.5, H * 1.05, W * 0.7, "255,150,60", (0.05 + 0.05 * pulse) * scene.warmth);
      } else if (scene.warmth < -0.4) {
        glow(0, 0, Math.max(W, H) * 0.6, "200,255,230", 0.05 * -scene.warmth);
        glow(W, H, Math.max(W, H) * 0.6, "200,255,230", 0.04 * -scene.warmth);
      }

      // Clouds, haze and fog
      for (const c of clouds) {
        c.x += c.b * dt;
        if (c.x - c.a > W) c.x = -c.a;
        glow(c.x, c.y, c.a, scene.kind === "storm" ? "120,140,128" : "205,222,210", c.c);
      }

      // Particles
      if (scene.kind === "rain" || scene.kind === "storm") {
        ctx.lineWidth = 1.1;
        ctx.lineCap = "round";
        for (const p of particles) {
          p.y += p.b * dt;
          p.x -= p.b * dt * 0.18;
          if (p.y > H + 20) {
            p.y = -20;
            p.x = rnd() * (W + 140);
          }
          ctx.strokeStyle = `rgba(176,232,206,${p.c})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.a * 0.18, p.y - p.a);
          ctx.stroke();
        }
      } else if (scene.kind === "snow") {
        ctx.fillStyle = "#f3fff7";
        for (const p of particles) {
          p.y += p.b * dt;
          p.d += dt * 0.8;
          p.x += Math.sin(p.d) * 18 * dt;
          if (p.y > H + 6) {
            p.y = -6;
            p.x = rnd() * W;
          }
          ctx.globalAlpha = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.a, 0, 6.283);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (scene.time === "night" && scene.kind === "clear") {
        for (const p of particles) {
          const tw = 0.55 + 0.45 * Math.sin(clock * p.b + p.d);
          ctx.fillStyle = `rgba(255,244,222,${0.2 + 0.65 * tw})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.a, 0, 6.283);
          ctx.fill();
        }
      } else if (scene.kind === "clear") {
        for (const p of particles) {
          p.y -= p.b * dt;
          p.x += Math.sin(clock * 0.5 + p.d) * 6 * dt;
          if (p.y < -4) {
            p.y = H + 4;
            p.x = rnd() * W;
          }
          ctx.fillStyle = `rgba(255,226,160,${p.c})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.a, 0, 6.283);
          ctx.fill();
        }
      }

      // Storm: a soft flash and a short bolt, at most once every few seconds
      if (scene.kind === "storm" && !reduce) {
        nextFlash -= dt;
        if (nextFlash <= 0) {
          flash = 1;
          makeBolt();
          nextFlash = 4 + rnd() * 6;
        }
        if (flash > 0) {
          ctx.fillStyle = `rgba(255,250,225,${0.14 * flash})`;
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = `rgba(255,248,210,${0.85 * flash})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          bolt.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
          flash = Math.max(0, flash - dt * 3.2);
        }
      }

      // Soft glow that follows the pointer
      if (finePointer && !reduce) {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);
        glow(pointer.x * W, pointer.y * H, 260, "52,211,153", 0.07);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      draw(0);
    };

    const loop = (ts: number) => {
      const dt = Math.min((ts - last) / 1000 || 0, 0.05);
      last = ts;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!reduce && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const onMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / window.innerWidth;
      pointer.ty = e.clientY / window.innerHeight;
    };
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };

    resize();
    run();
    document.addEventListener("visibilitychange", run);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [scene]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true" data-sky={`${scene.kind}-${scene.time}`}>
      <div className="absolute inset-0 bg-background" />
      <div key={`${scene.kind}-${scene.time}`} className="absolute inset-0 sky-fade" style={{ background: sky }} />
      <div className="absolute inset-0 weather-aurora opacity-[0.16]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* A light dark veil keeps grey helper text readable over every sky */}
      <div className="absolute inset-0 bg-black/20" />
      <div className="absolute inset-0 grid-backdrop opacity-50" />
    </div>
  );
};

export default WeatherBackdrop;
