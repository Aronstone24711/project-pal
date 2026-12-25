/**
 * Draft two-layer PCB from a generated circuit design: every part becomes a
 * through-hole pin header, placed in three columns and routed on a grid.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const G = 1.27; // grid pitch, mm
const TRACK = 0.5, PAD = 1.6, DRILL = 1.0, VIA = 1.2, VIA_DRILL = 0.6;

export interface Pad { ref: string; pin: string; x: number; y: number; net: number }
export interface Segment { net: number; layer: 0 | 1; a: [number, number]; b: [number, number] }
export interface Board {
  cols: number; rows: number; pads: Pad[]; segments: Segment[];
  vias: { net: number; x: number; y: number }[]; nets: string[];
  parts: { ref: string; name: string; x: number; y: number }[];
  failed: string[];
}

const refOf = (end: unknown) => String(end).split(".")[0];

export function layoutBoard(design: any): Board {
  const parts: any[] = [...(design?.parts ?? [])];
  const wires: [string, string][] = (design?.nets ?? []).map((n: any) => [String(n.from), String(n.to)]);

  // Put each LED's series resistor on the board, unless the design already wires one.
  for (const led of design?.leds ?? []) {
    const wire = (design?.nets ?? []).findIndex(
      (n: any) => n.signal !== "ground" && [n.from, n.to].some((e: string) => refOf(e) === led.ref));
    if (wire < 0 || wires[wire].some((e) => /^R/i.test(refOf(e)))) continue;
    const ref = `R_${led.ref}`;
    const end = wires[wire].findIndex((e) => refOf(e) === led.ref);
    const ledEnd = wires[wire][end];
    wires[wire][end] = `${ref}.1`;
    wires.push([`${ref}.2`, ledEnd]);
    parts.push({ ref, name: `${led.resistor_ohms} ohm`, role: "resistor" });
  }

  // Wires that share a pin are one electrical net.
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x);
    const p = parent.get(x)!;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  const known = new Set(parts.map((p) => p.ref));
  for (const [a, b] of wires) if (known.has(refOf(a)) && known.has(refOf(b))) parent.set(find(a), find(b));
  const groups = new Map<string, string[]>();
  for (const pin of parent.keys()) groups.set(find(pin), [...(groups.get(find(pin)) ?? []), pin]);
  const netPins = [...groups.values()].filter((g) => g.length > 1);
  const nets = netPins.map((g, i) => g.find((p) => refOf(p) === "U1")?.split(".")[1] ?? `N${i + 1}`);
  const netOf = new Map(netPins.flatMap((g, i) => g.map((p) => [p, i] as [string, number])));

  // Placement: inputs left, controller centre, everything else right.
  const column = (p: any) => (p.ref === "U1" ? 1 : p.role === "input" ? 0 : p.role === "resistor" ? 2 : 3);
  const gap = Math.max(10, Math.ceil(netPins.length * 1.5));
  const xs = [4, 4 + gap, 4 + 2 * gap, 4 + 2 * gap + 12];
  const next = [4, 4, 4, 4];
  const pads: Pad[] = [];
  const placed: Board["parts"] = [];
  for (const part of parts) {
    const c = column(part);
    const pins = [...new Set(wires.flat().filter((e) => refOf(e) === part.ref))];
    if (!pins.length) continue;
    const y = next[c];
    pins.forEach((pin, i) => pads.push({
      ref: part.ref, pin: pin.slice(part.ref.length + 1), x: xs[c], y: y + i * 2, net: netOf.get(pin) ?? -1,
    }));
    placed.push({ ref: part.ref, name: String(part.name ?? part.ref), x: xs[c], y });
    next[c] = y + pins.length * 2 + 4;
  }
  const cols = Math.max(...pads.map((p) => p.x), 8) + 6;
  const rows = Math.max(...next, 8) + 2;

  // Two-layer breadth-first maze router.
  const size = cols * rows;
  const at = (l: number, x: number, y: number) => l * size + y * cols + x;
  const owner = new Int32Array(size * 2).fill(-1); // -1 free, -2 blocked, else net
  const keepOut = new Int32Array(size).fill(-1); // no via beside another net's pad or via
  const guard = (x: number, y: number, net: number) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = (y + dy) * cols + x + dx;
      if (i >= 0 && i < size) keepOut[i] = keepOut[i] === -1 || keepOut[i] === net ? net : -2;
    }
  };
  for (const p of pads) {
    for (const l of [0, 1]) owner[at(l, p.x, p.y)] = p.net < 0 ? -2 : p.net;
    guard(p.x, p.y, p.net < 0 ? -2 : p.net);
  }
  const segments: Segment[] = [];
  const vias: Board["vias"] = [];
  const failed: string[] = [];

  const route = (net: number, from: Pad, targets: Set<number>) => {
    const prev = new Int32Array(size * 2).fill(-1);
    const queue = [at(0, from.x, from.y), at(1, from.x, from.y)];
    for (const q of queue) prev[q] = q;
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head];
      if (targets.has(cur)) {
        const path = [cur];
        while (prev[path[0]] !== path[0]) path.unshift(prev[path[0]]);
        return path;
      }
      const l = cur >= size ? 1 : 0, x = (cur % size) % cols, y = Math.floor((cur % size) / cols);
      const steps: [number, number, number][] = [[l, x + 1, y], [l, x - 1, y], [l, x, y + 1], [l, x, y - 1]];
      const around = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
      const viaFits = (keepOut[y * cols + x] === -1 || keepOut[y * cols + x] === net) &&
        around.every(([dx, dy]) => [0, 1].every((k) => {
          const o = owner[at(k, x + dx, y + dy)];
          return o === undefined || o === -1 || o === net;
        }));
      if (viaFits) steps.push([1 - l, x, y]);
      for (const [nl, nx, ny] of steps) {
        if (nx < 1 || ny < 1 || nx >= cols - 1 || ny >= rows - 1) continue;
        const n = at(nl, nx, ny);
        if (prev[n] !== -1 || (owner[n] !== -1 && owner[n] !== net)) continue;
        prev[n] = cur;
        queue.push(n);
      }
    }
    return null;
  };

  // Short nets first leaves the long ones room to go round on the other layer.
  const span = (g: Pad[]) => Math.max(...g.map((p) => p.x + p.y)) - Math.min(...g.map((p) => p.x + p.y));
  const order = netPins.map((_, i) => pads.filter((p) => p.net === i)).sort((a, b) => span(a) - span(b));
  for (const group of order) {
    const net = group[0].net;
    const tree = new Set([at(0, group[0].x, group[0].y), at(1, group[0].x, group[0].y)]);
    for (const pad of group.slice(1)) {
      const path = route(net, pad, tree);
      if (!path) { failed.push(`${nets[net]} to ${pad.ref}.${pad.pin}`); continue; }
      path.forEach((cell, i) => {
        tree.add(cell);
        owner[cell] = net;
        if (!i) return;
        const last = path[i - 1];
        const point = (c: number): [number, number] => [(c % size) % cols, Math.floor((c % size) / cols)];
        if ((cell >= size) !== (last >= size)) {
          const [x, y] = point(cell);
          vias.push({ net, x, y });
          for (const l of [0, 1]) owner[at(l, x, y)] = net;
          guard(x, y, net);
        } else {
          segments.push({ net, layer: cell >= size ? 1 : 0, a: point(last), b: point(cell) });
        }
      });
    }
  }
  return { cols, rows, pads, segments, vias, nets, parts: placed, failed };
}

const escape = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mm = (v: number) => +(v * G).toFixed(3);

export function boardSize(b: Board) {
  return { width: mm(b.cols), height: mm(b.rows) };
}

export function boardSvg(b: Board) {
  const { width, height } = boardSize(b);
  const line = (s: Segment) =>
    `<line x1="${mm(s.a[0])}" y1="${mm(s.a[1])}" x2="${mm(s.b[0])}" y2="${mm(s.b[1])}" stroke="${s.layer ? "#5aa9ff" : "#e8a33d"}" stroke-width="${TRACK}" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="sans-serif" role="img" aria-label="Draft PCB layout">` +
    `<rect width="${width}" height="${height}" rx="1.5" fill="#0f4a35"/>` +
    [1, 0].map((l) => b.segments.filter((s) => s.layer === l).map(line).join("")).join("") +
    b.vias.map((v) => `<circle cx="${mm(v.x)}" cy="${mm(v.y)}" r="${VIA / 2}" fill="#cfd8d3"/><circle cx="${mm(v.x)}" cy="${mm(v.y)}" r="${VIA_DRILL / 2}" fill="#0f4a35"/>`).join("") +
    b.pads.map((p) => `<circle cx="${mm(p.x)}" cy="${mm(p.y)}" r="${PAD / 2}" fill="#e9c46a"/><circle cx="${mm(p.x)}" cy="${mm(p.y)}" r="${DRILL / 2}" fill="#06261b"/><text x="${mm(p.x) + 1.1}" y="${mm(p.y) - 0.7}" font-size="1.1" fill="#fff">${escape(p.pin)}</text>`).join("") +
    b.parts.map((p) => `<text x="${mm(p.x)}" y="${mm(p.y) - 2.2}" text-anchor="middle" font-size="1.5" font-weight="700" fill="#fff">${escape(p.ref)}</text>`).join("") +
    `</svg>`;
}

/** KiCad 7 board file, so the draft can be checked, edited and plotted to Gerbers there. */
export function boardKicad(b: Board) {
  const q = (v: string) => `"${v.replace(/["\\\r\n]/g, "_")}"`;
  const netName = (i: number) => (i < 0 ? "" : `/${b.nets[i]}_${i + 1}`);
  const net = (i: number) => `(net ${i + 1} ${q(netName(i))})`;
  const layer = (l: number) => (l ? "B.Cu" : "F.Cu");
  const font = "(effects (font (size 1 1) (thickness 0.15)))";
  const footprints = b.parts.map((part) => {
    const pads = b.pads.filter((p) => p.ref === part.ref);
    return `  (footprint "PCBLab:Header_${pads.length}" (layer "F.Cu") (at ${mm(part.x)} ${mm(part.y)})
    (fp_text reference ${q(part.ref)} (at 0 -2.5) (layer "F.SilkS") ${font})
    (fp_text value ${q(part.name)} (at 0 ${mm(pads.length * 2)}) (layer "F.Fab") ${font})
${pads.map((p, i) => `    (pad "${i + 1}" thru_hole circle (at ${mm(p.x - part.x)} ${mm(p.y - part.y)}) (size ${PAD} ${PAD}) (drill ${DRILL}) (layers "*.Cu" "*.Mask")${p.net < 0 ? "" : ` ${net(p.net)}`} (pinfunction ${q(p.pin)}))`).join("\n")}
  )`;
  });
  const { width, height } = boardSize(b);
  return [
    `(kicad_pcb (version 20221018) (generator pcb_lab)`,
    `  (general (thickness 1.6))`,
    `  (paper "A4")`,
    `  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (36 "B.SilkS" user) (37 "F.SilkS" user) (38 "B.Mask" user) (39 "F.Mask" user) (44 "Edge.Cuts" user) (49 "F.Fab" user))`,
    `  (net 0 "")`,
    ...b.nets.map((_, i) => `  ${net(i)}`),
    ...footprints,
    `  (gr_rect (start 0 0) (end ${width} ${height}) (stroke (width 0.1) (type default)) (fill none) (layer "Edge.Cuts"))`,
    ...b.segments.map((s) => `  (segment (start ${mm(s.a[0])} ${mm(s.a[1])}) (end ${mm(s.b[0])} ${mm(s.b[1])}) (width ${TRACK}) (layer "${layer(s.layer)}") (net ${s.net + 1}))`),
    ...b.vias.map((v) => `  (via (at ${mm(v.x)} ${mm(v.y)}) (size ${VIA}) (drill ${VIA_DRILL}) (layers "F.Cu" "B.Cu") (net ${v.net + 1}))`),
    `)`,
  ].join("\n");
}
