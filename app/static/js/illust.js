/* iDrive illust.js - inline SVG illustrations for lesson sections.
   Each illustration is a small, clean diagram keyed by lesson:section slug.
   Called by course.js sec() renderer when a section has a matching illustration. */
(() => {
"use strict";

const BG = "#1e293b", ROAD = "#334155", MARK = "#f8fafc", YOU = "#3b82f6",
      OTHER = "#94a3b8", WARN = "#f59e0b", GOOD = "#22c55e", BAD = "#ef4444",
      KERB = "#64748b", LANE = "#fde68a", ARROW = "#38bdf8";

/* helpers */
const car = (x, y, w, h, color, rot = 0) => {
  const rx = Math.min(w, h) * 0.25;
  return `<g transform="translate(${x},${y})${rot ? ` rotate(${rot})` : ""}">
    <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${rx}" fill="${color}" opacity="0.9"/>
    <rect x="${-w/2+1}" y="${-h/2+2}" width="${w-2}" height="${h*0.3}" rx="2" fill="${color}" opacity="0.6"/>
  </g>`;
};

const person = (x, y, color = WARN) =>
  `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/><line x1="${x}" y1="${y+4}" x2="${x}" y2="${y+12}" stroke="${color}" stroke-width="2"/>`;

const arrow = (x1, y1, x2, y2, color = ARROW) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len, uy = dy / len, ax = -uy, ay = ux;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" marker-end="url(#ah)"/>`;
};

const arrowHead = `<defs><marker id="ah" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="${ARROW}"/></marker></defs>`;

const roadH = (x, y, w, h, lanes = 2) => {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${ROAD}"/>`;
  if (lanes >= 2) {
    const cy = y + h / 2;
    for (let i = 0; i < w; i += 14) s += `<rect x="${x + i + 2}" y="${cy - 1}" width="8" height="2" rx="1" fill="${MARK}" opacity="0.5"/>`;
  }
  return s;
};

const roadV = (x, y, w, h, lanes = 2) => {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${ROAD}"/>`;
  if (lanes >= 2) {
    const cx = x + w / 2;
    for (let i = 0; i < h; i += 14) s += `<rect x="${cx - 1}" y="${y + i + 2}" width="2" height="8" rx="1" fill="${MARK}" opacity="0.5"/>`;
  }
  return s;
};

/* ---- illustrations by lesson-id:section-index ---- */
const I = {};

/* -- Practical driving -- */

// Parallel parking - bird's eye
I["parking-manoeuvres:1"] = () => `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  ${roadV(20, 0, 60, 180)}
  <rect x="82" y="0" width="8" height="180" rx="1" fill="${KERB}"/>
  ${car(72, 30, 16, 36, OTHER)}
  ${car(72, 110, 16, 36, OTHER)}
  <text x="72" y="155" text-anchor="middle" fill="${MARK}" font-size="9" opacity="0.7">1.5x length</text>
  ${car(42, 30, 16, 36, YOU, 0)}
  <text x="42" y="8" text-anchor="middle" fill="${ARROW}" font-size="8">1</text>
  ${car(135, 48, 16, 36, YOU, -20)}
  <text x="135" y="20" text-anchor="middle" fill="${ARROW}" font-size="8">2</text>
  ${car(185, 68, 16, 36, YOU, -45)}
  <text x="185" y="40" text-anchor="middle" fill="${ARROW}" font-size="8">3</text>
  ${car(235, 80, 16, 36, YOU, -20)}
  <text x="235" y="52" text-anchor="middle" fill="${ARROW}" font-size="8">4</text>
  ${car(280, 70, 16, 36, YOU, 0)}
  <text x="280" y="42" text-anchor="middle" fill="${ARROW}" font-size="8">5</text>
  <path d="M42,48 C42,60 60,65 72,65 C85,65 100,55 110,50" stroke="${ARROW}" stroke-width="1.5" fill="none" stroke-dasharray="4,3" opacity="0.7"/>
  <text x="160" y="170" text-anchor="middle" fill="${MARK}" font-size="10" opacity="0.6">Steps shown left to right</text>
</svg>`;

// Bay parking
I["parking-manoeuvres:2"] = () => `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="160" rx="4" fill="${BG}"/>
  ${roadH(0, 90, 320, 60)}
  <line x1="60" y1="0" x2="60" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="100" y1="0" x2="100" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="140" y1="0" x2="140" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="180" y1="0" x2="180" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="220" y1="0" x2="220" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="260" y1="0" x2="260" y2="90" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <rect x="60" y="0" width="80" height="4" fill="${MARK}" opacity="0.3"/>
  ${car(80, 45, 30, 16, OTHER, 90)}
  ${car(200, 45, 30, 16, OTHER, 90)}
  ${car(240, 45, 30, 16, OTHER, 90)}
  ${car(160, 120, 30, 16, YOU, 0)}
  <path d="M160,112 Q160,70 120,50" stroke="${ARROW}" stroke-width="1.5" fill="none" stroke-dasharray="4,3"/>
  ${car(120, 45, 30, 16, YOU, 90)}
  <text x="120" y="80" text-anchor="middle" fill="${GOOD}" font-size="9">Target bay</text>
</svg>`;

// Three-point turn
I["parking-manoeuvres:3"] = () => `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="140" rx="4" fill="${BG}"/>
  ${roadH(0, 40, 320, 60)}
  <rect x="0" y="38" width="320" height="4" rx="1" fill="${KERB}"/>
  <rect x="0" y="98" width="320" height="4" rx="1" fill="${KERB}"/>
  ${car(80, 80, 16, 36, YOU, 0)}
  <text x="80" y="120" text-anchor="middle" fill="${ARROW}" font-size="9">1. Start</text>
  ${arrow(88, 70, 160, 50, ARROW)}
  ${car(170, 55, 16, 36, YOU, 90)}
  <text x="170" y="120" text-anchor="middle" fill="${ARROW}" font-size="9">2. Forward</text>
  ${arrow(178, 65, 230, 80, WARN)}
  ${car(240, 80, 16, 36, YOU, 180)}
  <text x="240" y="120" text-anchor="middle" fill="${ARROW}" font-size="9">3. Reverse</text>
  <text x="160" y="135" text-anchor="middle" fill="${MARK}" font-size="9" opacity="0.5">Check all around at every stage</text>
</svg>`;

// Cockpit drill
I["moving-off-stopping:0"] = () => `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="160" rx="4" fill="${BG}"/>
  <ellipse cx="160" cy="50" rx="30" ry="30" fill="none" stroke="${OTHER}" stroke-width="2"/>
  <ellipse cx="160" cy="50" rx="30" ry="30" fill="none" stroke="${YOU}" stroke-width="3" stroke-dasharray="16,78.5" stroke-dashoffset="-10"/>
  <text x="160" y="54" text-anchor="middle" fill="${MARK}" font-size="10">Wheel</text>
  <rect x="130" y="90" width="60" height="30" rx="4" fill="${OTHER}" opacity="0.3"/>
  <text x="160" y="110" text-anchor="middle" fill="${MARK}" font-size="9">Seat</text>
  <g transform="translate(40,30)">
    <rect x="0" y="0" width="50" height="22" rx="4" fill="${OTHER}" opacity="0.3"/>
    <text x="25" y="15" text-anchor="middle" fill="${MARK}" font-size="8">Mirror L</text>
  </g>
  <g transform="translate(230,30)">
    <rect x="0" y="0" width="50" height="22" rx="4" fill="${OTHER}" opacity="0.3"/>
    <text x="25" y="15" text-anchor="middle" fill="${MARK}" font-size="8">Mirror R</text>
  </g>
  <g transform="translate(135,8)">
    <rect x="0" y="0" width="50" height="18" rx="3" fill="${OTHER}" opacity="0.3"/>
    <text x="25" y="12" text-anchor="middle" fill="${MARK}" font-size="7">Rear mirror</text>
  </g>
  <line x1="100" y1="95" x2="100" y2="130" stroke="${WARN}" stroke-width="2" stroke-dasharray="3,3"/>
  <text x="100" y="142" text-anchor="middle" fill="${WARN}" font-size="8">Belt</text>
  <text x="160" y="152" text-anchor="middle" fill="${MARK}" font-size="9" opacity="0.6">D-S-S-B-M-P</text>
</svg>`;

// Moving off - MSM sequence
I["moving-off-stopping:1"] = () => `<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="120" rx="4" fill="${BG}"/>
  ${roadV(50, 0, 50, 120)}
  ${car(68, 90, 14, 30, YOU)}
  ${arrow(68, 74, 68, 30, GOOD)}
  <circle cx="145" cy="30" r="18" fill="none" stroke="${WARN}" stroke-width="2"/>
  <text x="145" y="34" text-anchor="middle" fill="${MARK}" font-size="10">M</text>
  <text x="145" y="58" text-anchor="middle" fill="${MARK}" font-size="8">Mirrors</text>
  <circle cx="210" cy="30" r="18" fill="none" stroke="${WARN}" stroke-width="2"/>
  <text x="210" y="34" text-anchor="middle" fill="${MARK}" font-size="10">S</text>
  <text x="210" y="58" text-anchor="middle" fill="${MARK}" font-size="8">Signal</text>
  <circle cx="275" cy="30" r="18" fill="none" stroke="${WARN}" stroke-width="2"/>
  <text x="275" y="34" text-anchor="middle" fill="${MARK}" font-size="10">M</text>
  <text x="275" y="58" text-anchor="middle" fill="${MARK}" font-size="8">Manoeuvre</text>
  ${arrow(163, 30, 190, 30, ARROW)}
  ${arrow(228, 30, 255, 30, ARROW)}
  <text x="210" y="85" text-anchor="middle" fill="${OTHER}" font-size="9">+ blind spot check</text>
  <text x="210" y="100" text-anchor="middle" fill="${OTHER}" font-size="8" opacity="0.6">before moving</text>
</svg>`;

// Stopping
I["moving-off-stopping:2"] = () => `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="110" rx="4" fill="${BG}"/>
  ${roadV(30, 25, 55, 60)}
  ${car(50, 72, 14, 30, YOU)}
  ${arrow(50, 60, 50, 38, GOOD)}
  <rect x="110" y="20" width="190" height="75" rx="6" fill="${ROAD}" opacity="0.5"/>
  <text x="205" y="38" text-anchor="middle" fill="${MARK}" font-size="9">Progressive braking</text>
  <rect x="120" y="48" width="30" height="12" rx="2" fill="${GOOD}" opacity="0.4"/>
  <rect x="155" y="48" width="50" height="12" rx="2" fill="${WARN}" opacity="0.5"/>
  <rect x="210" y="48" width="30" height="12" rx="2" fill="${GOOD}" opacity="0.4"/>
  <text x="135" y="57" text-anchor="middle" fill="${MARK}" font-size="7">Light</text>
  <text x="180" y="57" text-anchor="middle" fill="${MARK}" font-size="7">Firm</text>
  <text x="225" y="57" text-anchor="middle" fill="${MARK}" font-size="7">Ease</text>
  <text x="205" y="82" text-anchor="middle" fill="${OTHER}" font-size="8">Clutch down just before stopping</text>
</svg>`;

// Biting point
I["clutch-hill-start:0"] = () => `<svg viewBox="0 0 320 130" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="130" rx="4" fill="${BG}"/>
  <text x="85" y="18" text-anchor="middle" fill="${MARK}" font-size="9">Clutch</text>
  <rect x="60" y="25" width="50" height="80" rx="4" fill="${ROAD}"/>
  <rect x="65" y="28" width="40" height="20" rx="3" fill="${GOOD}" opacity="0.4"/>
  <text x="85" y="42" text-anchor="middle" fill="${MARK}" font-size="7">Up</text>
  <rect x="65" y="52" width="40" height="16" rx="3" fill="${WARN}" opacity="0.6"/>
  <text x="85" y="63" text-anchor="middle" fill="${MARK}" font-size="7">Bite</text>
  <rect x="65" y="72" width="40" height="30" rx="3" fill="${BAD}" opacity="0.3"/>
  <text x="85" y="90" text-anchor="middle" fill="${MARK}" font-size="7">Down</text>
  <text x="210" y="18" text-anchor="middle" fill="${MARK}" font-size="9">What happens</text>
  <rect x="130" y="25" width="170" height="80" rx="4" fill="${ROAD}"/>
  <text x="215" y="42" text-anchor="middle" fill="${GOOD}" font-size="8">Engine drives wheels</text>
  <text x="215" y="62" text-anchor="middle" fill="${WARN}" font-size="9" font-weight="bold">Friction point - hold here</text>
  <text x="215" y="82" text-anchor="middle" fill="${OTHER}" font-size="8">Engine disconnected</text>
  <text x="160" y="122" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.5">Rev counter rises slightly at the biting point</text>
</svg>`;

// Hill start
I["clutch-hill-start:2"] = () => `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="140" rx="4" fill="${BG}"/>
  <line x1="20" y1="120" x2="300" y2="40" stroke="${KERB}" stroke-width="3"/>
  <line x1="20" y1="90" x2="300" y2="10" stroke="${KERB}" stroke-width="3"/>
  <rect x="18" y="30" width="284" height="85" fill="${ROAD}" opacity="0.3" transform="rotate(-16.5,160,70)"/>
  ${car(100, 78, 14, 30, YOU, -16)}
  ${arrow(100, 62, 170, 42, GOOD)}
  <text x="200" y="50" fill="${MARK}" font-size="9">1. Handbrake on</text>
  <text x="200" y="65" fill="${MARK}" font-size="9">2. Find biting point</text>
  <text x="200" y="80" fill="${MARK}" font-size="9">3. Release handbrake</text>
  <text x="200" y="95" fill="${MARK}" font-size="9">4. Add power smoothly</text>
  <text x="200" y="115" fill="${BAD}" font-size="8">No rollback!</text>
</svg>`;

// Changing lanes
I["lane-change-overtake:0"] = () => `<svg viewBox="0 0 320 130" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="130" rx="4" fill="${BG}"/>
  ${roadV(30, 0, 80, 130, 2)}
  ${car(55, 100, 14, 30, YOU)}
  <path d="M55,84 C55,60 85,50 85,30" stroke="${ARROW}" stroke-width="1.5" fill="none" stroke-dasharray="4,3"/>
  ${car(85, 25, 14, 30, YOU, 0)}
  <text x="160" y="25" fill="${MARK}" font-size="9">MSM routine:</text>
  <text x="160" y="42" fill="${MARK}" font-size="8">1. Mirror (centre + right)</text>
  <text x="160" y="56" fill="${MARK}" font-size="8">2. Signal right</text>
  <text x="160" y="70" fill="${MARK}" font-size="8">3. Blind-spot glance</text>
  <text x="160" y="84" fill="${MARK}" font-size="8">4. Move gradually</text>
  <text x="160" y="98" fill="${MARK}" font-size="8">5. Cancel signal</text>
  <circle cx="55" cy="55" r="15" fill="none" stroke="${WARN}" stroke-width="1" stroke-dasharray="3,3" opacity="0.6"/>
  <text x="55" y="59" text-anchor="middle" fill="${WARN}" font-size="7">Blind</text>
  <text x="55" y="67" text-anchor="middle" fill="${WARN}" font-size="7">spot</text>
</svg>`;

// Overtaking
I["lane-change-overtake:1"] = () => `<svg viewBox="0 0 320 130" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="130" rx="4" fill="${BG}"/>
  ${roadH(0, 30, 320, 70)}
  ${car(60, 80, 30, 14, YOU)}
  ${car(140, 80, 30, 14, OTHER)}
  <path d="M76,80 C110,80 110,50 140,50 C170,50 200,50 230,50 C260,50 260,80 280,80" stroke="${ARROW}" stroke-width="1.5" fill="none" stroke-dasharray="4,3"/>
  ${car(280, 80, 30, 14, YOU, 0)}
  <text x="160" y="25" text-anchor="middle" fill="${MARK}" font-size="9">Can you see far enough ahead?</text>
  ${car(290, 50, 30, 14, BAD)}
  <text x="295" y="40" text-anchor="middle" fill="${BAD}" font-size="7">Oncoming?</text>
  <text x="160" y="120" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.5">Never overtake at bends, junctions or crossings</text>
</svg>`;

// Junction approach
I["junctions-roundabouts:0"] = () => `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="160" rx="4" fill="${BG}"/>
  ${roadV(130, 0, 60, 160)}
  ${roadH(0, 60, 320, 40)}
  <rect x="128" y="58" width="64" height="44" fill="${ROAD}"/>
  ${car(148, 140, 14, 30, YOU)}
  ${arrow(148, 124, 148, 90, GOOD)}
  <text x="50" y="55" text-anchor="middle" fill="${MARK}" font-size="9">Look left</text>
  <text x="270" y="55" text-anchor="middle" fill="${MARK}" font-size="9">Look right</text>
  <text x="50" y="85" text-anchor="middle" fill="${MARK}" font-size="9">Look left again</text>
  <text x="160" y="152" text-anchor="middle" fill="${WARN}" font-size="8">Slow - Look - Decide - Act</text>
</svg>`;

// Roundabouts
I["junctions-roundabouts:2"] = () => `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="180" rx="4" fill="${BG}"/>
  <circle cx="160" cy="90" r="35" fill="${ROAD}"/>
  <circle cx="160" cy="90" r="18" fill="${BG}" stroke="${MARK}" stroke-width="1" opacity="0.5"/>
  ${roadV(145, 130, 30, 50)}
  ${roadV(145, 0, 30, 50)}
  ${roadH(200, 75, 120, 30)}
  ${roadH(0, 75, 50, 30)}
  <path d="M160,125 A35,35 0 0,0 125,90" stroke="${ARROW}" stroke-width="2" fill="none" marker-end="url(#ah)"/>
  <text x="100" y="120" fill="${ARROW}" font-size="8">1st exit: left lane</text>
  <path d="M160,125 A35,35 0 0,1 195,90 A35,35 0 0,1 160,55" stroke="${GOOD}" stroke-width="2" fill="none"/>
  <text x="220" y="55" fill="${GOOD}" font-size="8">2nd+: right lane</text>
  ${car(155, 145, 12, 24, YOU)}
  <text x="160" y="175" text-anchor="middle" fill="${WARN}" font-size="8">Give way to traffic already on the roundabout</text>
</svg>`;

// Following distance - 2 second rule
I["following-distance:0"] = () => `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="110" rx="4" fill="${BG}"/>
  ${roadH(0, 30, 320, 50)}
  ${car(240, 55, 30, 14, OTHER)}
  ${car(80, 55, 30, 14, YOU)}
  <line x1="96" y1="38" x2="224" y2="38" stroke="${GOOD}" stroke-width="2" stroke-dasharray="4,3"/>
  <text x="160" y="34" text-anchor="middle" fill="${GOOD}" font-size="10" font-weight="bold">2 seconds</text>
  <text x="160" y="98" text-anchor="middle" fill="${MARK}" font-size="9">Pick a fixed point. Count "one thousand one, one thousand two".</text>
</svg>`;

// Scanning
I["hazard-perception-basics:0"] = () => `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="140" rx="4" fill="${BG}"/>
  ${roadV(130, 20, 60, 120)}
  ${car(152, 120, 14, 28, YOU)}
  <path d="M152,105 L100,30 L204,30 Z" fill="${WARN}" opacity="0.1"/>
  <line x1="152" y1="105" x2="100" y2="30" stroke="${WARN}" stroke-width="1" opacity="0.4"/>
  <line x1="152" y1="105" x2="204" y2="30" stroke="${WARN}" stroke-width="1" opacity="0.4"/>
  <text x="152" y="18" text-anchor="middle" fill="${WARN}" font-size="9">Scan zone - far, middle, near</text>
  <line x1="90" y1="45" x2="210" y2="45" stroke="${MARK}" stroke-width="0.5" opacity="0.3" stroke-dasharray="3,3"/>
  <text x="250" y="49" fill="${MARK}" font-size="7" opacity="0.5">Far</text>
  <line x1="110" y1="70" x2="195" y2="70" stroke="${MARK}" stroke-width="0.5" opacity="0.3" stroke-dasharray="3,3"/>
  <text x="250" y="74" fill="${MARK}" font-size="7" opacity="0.5">Mid</text>
  <line x1="125" y1="95" x2="180" y2="95" stroke="${MARK}" stroke-width="0.5" opacity="0.3" stroke-dasharray="3,3"/>
  <text x="250" y="99" fill="${MARK}" font-size="7" opacity="0.5">Near</text>
  <text x="55" y="60" text-anchor="middle" fill="${MARK}" font-size="8">Mirrors</text>
  <text x="55" y="74" text-anchor="middle" fill="${MARK}" font-size="8">every 5-8s</text>
</svg>`;

// Stopping distance: two distances
I["stopping-distance-physics:0"] = () => `<svg viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="100" rx="4" fill="${BG}"/>
  ${roadH(10, 35, 300, 30)}
  ${car(30, 50, 30, 14, YOU)}
  <rect x="62" y="40" width="80" height="10" rx="2" fill="${WARN}" opacity="0.5"/>
  <text x="102" y="48" text-anchor="middle" fill="${MARK}" font-size="7">Thinking</text>
  <rect x="142" y="40" width="130" height="10" rx="2" fill="${BAD}" opacity="0.5"/>
  <text x="207" y="48" text-anchor="middle" fill="${MARK}" font-size="7">Braking</text>
  <line x1="62" y1="72" x2="272" y2="72" stroke="${MARK}" stroke-width="1"/>
  <text x="167" y="85" text-anchor="middle" fill="${MARK}" font-size="9">Total stopping distance</text>
  <line x1="62" y1="69" x2="62" y2="75" stroke="${MARK}" stroke-width="1"/>
  <line x1="272" y1="69" x2="272" y2="75" stroke="${MARK}" stroke-width="1"/>
</svg>`;

// Square law
I["stopping-distance-physics:1"] = () => `<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="120" rx="4" fill="${BG}"/>
  <line x1="50" y1="100" x2="300" y2="100" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <line x1="50" y1="100" x2="50" y2="10" stroke="${MARK}" stroke-width="1" opacity="0.4"/>
  <text x="175" y="115" text-anchor="middle" fill="${MARK}" font-size="8">Speed</text>
  <text x="38" y="55" text-anchor="middle" fill="${MARK}" font-size="8" transform="rotate(-90,38,55)">Distance</text>
  <path d="M50,98 Q120,96 170,80 Q220,55 280,15" stroke="${BAD}" stroke-width="2.5" fill="none"/>
  <circle cx="90" cy="96" r="3" fill="${GOOD}"/>
  <text x="90" y="92" text-anchor="middle" fill="${GOOD}" font-size="7">30</text>
  <circle cx="150" cy="85" r="3" fill="${WARN}"/>
  <text x="150" y="81" text-anchor="middle" fill="${WARN}" font-size="7">50</text>
  <circle cx="220" cy="55" r="3" fill="${BAD}"/>
  <text x="220" y="48" text-anchor="middle" fill="${BAD}" font-size="7">80</text>
  <text x="260" y="20" fill="${BAD}" font-size="8">Double the speed</text>
  <text x="260" y="32" fill="${BAD}" font-size="8">= 4x braking distance</text>
</svg>`;

// Friction circle
I["grip-weight-transfer:3"] = () => `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="160" rx="4" fill="${BG}"/>
  <circle cx="160" cy="80" r="55" fill="none" stroke="${MARK}" stroke-width="1.5" opacity="0.4"/>
  <line x1="160" y1="20" x2="160" y2="140" stroke="${MARK}" stroke-width="0.5" opacity="0.3"/>
  <line x1="100" y1="80" x2="220" y2="80" stroke="${MARK}" stroke-width="0.5" opacity="0.3"/>
  <text x="160" y="17" text-anchor="middle" fill="${GOOD}" font-size="8">Accelerate</text>
  <text x="160" y="150" text-anchor="middle" fill="${BAD}" font-size="8">Brake</text>
  <text x="90" y="84" text-anchor="middle" fill="${ARROW}" font-size="8">Left</text>
  <text x="230" y="84" text-anchor="middle" fill="${ARROW}" font-size="8">Right</text>
  <circle cx="160" cy="80" r="55" fill="${GOOD}" opacity="0.06"/>
  <line x1="160" y1="80" x2="195" y2="50" stroke="${WARN}" stroke-width="2.5"/>
  <circle cx="195" cy="50" r="3" fill="${WARN}"/>
  <text x="210" y="44" fill="${WARN}" font-size="8">Combined</text>
  <text x="160" y="98" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.6">Stay inside the circle</text>
</svg>`;

// ABS
I["safety-systems:0"] = () => `<svg viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="100" rx="4" fill="${BG}"/>
  <text x="80" y="18" text-anchor="middle" fill="${MARK}" font-size="9">Without ABS</text>
  <text x="240" y="18" text-anchor="middle" fill="${MARK}" font-size="9">With ABS</text>
  <rect x="20" y="25" width="120" height="12" rx="2" fill="${BAD}" opacity="0.5"/>
  <text x="80" y="34" text-anchor="middle" fill="${MARK}" font-size="7">Locked wheels - no steering</text>
  <rect x="20" y="42" width="120" height="4" rx="1" fill="${OTHER}"/>
  <text x="80" y="58" text-anchor="middle" fill="${BAD}" font-size="7">Slides straight</text>
  <rect x="180" y="25" width="120" height="12" rx="2" fill="${GOOD}" opacity="0.5"/>
  <text x="240" y="34" text-anchor="middle" fill="${MARK}" font-size="7">Pulsing brakes - can steer</text>
  <path d="M180,45 L185,42 L190,45 L195,42 L200,45 L205,42 L210,45" stroke="${GOOD}" stroke-width="1.5" fill="none"/>
  <text x="240" y="58" text-anchor="middle" fill="${GOOD}" font-size="7">Steers around obstacle</text>
  <text x="160" y="85" text-anchor="middle" fill="${WARN}" font-size="8">ABS = press and steer, do not pump</text>
</svg>`;

// Night driving
I["adverse-conditions:0"] = () => `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="110" rx="4" fill="#0f172a"/>
  ${roadH(0, 45, 320, 40)}
  ${car(60, 65, 30, 14, YOU)}
  <path d="M76,62 L200,45 L200,80 Z" fill="${LANE}" opacity="0.06"/>
  <circle cx="76" cy="62" r="3" fill="${LANE}"/>
  <circle cx="76" cy="68" r="3" fill="${LANE}"/>
  <text x="140" y="40" text-anchor="middle" fill="${LANE}" font-size="9">Headlight reach</text>
  <line x1="78" y1="58" x2="200" y2="50" stroke="${LANE}" stroke-width="0.5" opacity="0.4"/>
  <line x1="78" y1="72" x2="200" y2="78" stroke="${LANE}" stroke-width="0.5" opacity="0.4"/>
  <text x="160" y="100" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.6">Never drive faster than you can stop within what you can see</text>
</svg>`;

// Brake failure
I["emergency-failures:0"] = () => `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="110" rx="4" fill="${BG}"/>
  <text x="20" y="22" fill="${BAD}" font-size="10" font-weight="bold">Brake failure steps:</text>
  <text x="30" y="42" fill="${MARK}" font-size="9">1. Pump the pedal rapidly</text>
  <text x="30" y="58" fill="${MARK}" font-size="9">2. Downshift through gears</text>
  <text x="30" y="74" fill="${MARK}" font-size="9">3. Apply parking brake gradually</text>
  <text x="30" y="90" fill="${MARK}" font-size="9">4. Use escape route or scrub speed on verge</text>
  <text x="280" y="100" text-anchor="middle" fill="${BAD}" font-size="8">Stay calm</text>
  <circle cx="280" cy="50" r="25" fill="none" stroke="${BAD}" stroke-width="2"/>
  <text x="280" y="46" text-anchor="middle" fill="${BAD}" font-size="20">!</text>
  <text x="280" y="62" text-anchor="middle" fill="${BAD}" font-size="7">BRAKE</text>
</svg>`;

// Tyre blowout
I["emergency-failures:1"] = () => `<svg viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="100" rx="4" fill="${BG}"/>
  ${roadH(0, 25, 320, 50)}
  ${car(100, 50, 30, 14, YOU)}
  <text x="100" y="22" text-anchor="middle" fill="${BAD}" font-size="8">BANG!</text>
  <text x="210" y="22" text-anchor="middle" fill="${GOOD}" font-size="9">Hold the wheel firmly</text>
  <text x="210" y="42" text-anchor="middle" fill="${MARK}" font-size="8">Do NOT brake hard</text>
  <text x="210" y="56" text-anchor="middle" fill="${MARK}" font-size="8">Ease off the accelerator</text>
  <text x="210" y="70" text-anchor="middle" fill="${MARK}" font-size="8">Steer gently to the side</text>
  <text x="210" y="88" text-anchor="middle" fill="${MARK}" font-size="8">Stop when safe, hazard lights on</text>
</svg>`;

// Four-stroke cycle
I["engine-basics:0"] = () => `<svg viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="100" rx="4" fill="${BG}"/>
  ${[["Intake", ARROW, "Fuel + air in"], ["Compress", WARN, "Squeeze"], ["Power", BAD, "Ignite!"], ["Exhaust", OTHER, "Gases out"]].map(([name, col, sub], i) => `
    <rect x="${15 + i * 78}" y="15" width="68" height="55" rx="6" fill="${ROAD}"/>
    <rect x="${15 + i * 78}" y="15" width="68" height="4" rx="2" fill="${col}"/>
    <text x="${49 + i * 78}" y="40" text-anchor="middle" fill="${MARK}" font-size="9">${name}</text>
    <text x="${49 + i * 78}" y="56" text-anchor="middle" fill="${col}" font-size="7">${sub}</text>
    <text x="${49 + i * 78}" y="85" text-anchor="middle" fill="${MARK}" font-size="10" opacity="0.4">${i + 1}</text>
  `).join("")}
</svg>`;

// Drivetrain layouts
I["drivetrain-layouts:1"] = () => `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="320" height="140" rx="4" fill="${BG}"/>
  ${[["FWD", 10, ARROW], ["RWD", 85, WARN], ["AWD", 160, GOOD], ["4WD", 235, OTHER]].map(([name, x, col]) => `
    <rect x="${x}" y="10" width="72" height="55" rx="6" fill="${ROAD}"/>
    <text x="${x+36}" y="30" text-anchor="middle" fill="${col}" font-size="10" font-weight="bold">${name}</text>
    <rect x="${x+16}" y="38" width="40" height="20" rx="3" fill="${BG}" opacity="0.5"/>
    <circle cx="${x+24}" cy="${name === 'RWD' || name === '4WD' ? 54 : 42}" r="3" fill="${col}"/>
    <circle cx="${x+48}" cy="${name === 'RWD' || name === '4WD' ? 54 : 42}" r="3" fill="${col}"/>
    ${name === 'AWD' || name === '4WD' || name === 'FWD' ? `<circle cx="${x+24}" cy="42" r="3" fill="${col}"/><circle cx="${x+48}" cy="42" r="3" fill="${col}"/>` : ""}
    ${name === 'AWD' || name === '4WD' || name === 'RWD' ? `<circle cx="${x+24}" cy="54" r="3" fill="${col}"/><circle cx="${x+48}" cy="54" r="3" fill="${col}"/>` : ""}
  `).join("")}
  <text x="46" y="85" text-anchor="middle" fill="${MARK}" font-size="7">Most cars</text>
  <text x="121" y="85" text-anchor="middle" fill="${MARK}" font-size="7">Sports</text>
  <text x="196" y="85" text-anchor="middle" fill="${MARK}" font-size="7">Auto split</text>
  <text x="271" y="85" text-anchor="middle" fill="${MARK}" font-size="7">Locked axles</text>
  <text x="160" y="110" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.5">Filled circles = driven wheels</text>
</svg>`;

// EV - regen braking
I["electric-hybrid:1"] = () => `<svg viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
  ${arrowHead}
  <rect x="0" y="0" width="320" height="100" rx="4" fill="${BG}"/>
  <rect x="30" y="25" width="60" height="35" rx="4" fill="${GOOD}" opacity="0.2" stroke="${GOOD}" stroke-width="1"/>
  <text x="60" y="38" text-anchor="middle" fill="${GOOD}" font-size="7">Battery</text>
  <text x="60" y="52" text-anchor="middle" fill="${GOOD}" font-size="10">⚡</text>
  ${arrow(92, 42, 128, 42, ARROW)}
  <text x="110" y="38" text-anchor="middle" fill="${ARROW}" font-size="6">Power</text>
  <rect x="130" y="25" width="60" height="35" rx="4" fill="${ARROW}" opacity="0.2" stroke="${ARROW}" stroke-width="1"/>
  <text x="160" y="38" text-anchor="middle" fill="${ARROW}" font-size="7">Motor</text>
  <text x="160" y="52" text-anchor="middle" fill="${ARROW}" font-size="10">⚙</text>
  ${arrow(128, 62, 92, 62, GOOD)}
  <text x="110" y="74" text-anchor="middle" fill="${GOOD}" font-size="6">Regen</text>
  <text x="250" y="38" fill="${MARK}" font-size="8">Accelerate: battery to motor</text>
  <text x="250" y="55" fill="${GOOD}" font-size="8">Coast/brake: motor charges</text>
  <text x="250" y="72" fill="${GOOD}" font-size="8">battery back</text>
  <text x="160" y="92" text-anchor="middle" fill="${MARK}" font-size="8" opacity="0.5">Energy is recovered, not wasted as heat</text>
</svg>`;

/* Export lookup */
window.LessonIllust = {
  get(lessonId, sectionIndex) {
    const key = lessonId + ":" + sectionIndex;
    const fn = I[key];
    return fn ? fn() : null;
  },
  has(lessonId, sectionIndex) {
    return !!(I[lessonId + ":" + sectionIndex]);
  },
  count() { return Object.keys(I).length; }
};
})();
