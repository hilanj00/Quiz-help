// Lights & Shapes game: learn which lights and day shapes belong to which vessel, then play quick rounds.
// Light patterns follow Navigation Rules 23-30 (International, with Inland differences marked).
// Pictures are drawn as inline SVG: night scenes show only the lights a viewer would see from that angle.

(function () {
  "use strict";

  // ---------- Vessels ----------
  // Light fields:
  //   mh: number of white masthead lights stacked on the fore mast (2 = towing, 3 = tow over 200 m)
  //   mhAft: second masthead light aft and higher (50 m or more)
  //   sides / stern: sidelights / sternlight
  //   tow: 1 = yellow towing light above the sternlight, 2 = two yellow towing lights instead of a sternlight (Inland pushing)
  //   stack: all-round signal lights, top to bottom
  //   mastTop: all-round lights at the top of a sailing mast (red over green)
  //   anchor: 1 = one all-round white, 2 = forward plus lower aft
  //   allWhite: one all-round white light (small power-driven vessel)
  //   flash: all-round flashing yellow (air cushion vessel)
  //   special: Inland special flashing yellow light at the bow
  //   pairs: two reds on the obstructed side, two greens on the side to pass (port side obstructed in the drawings)
  //   mine: three all-round green lights
  // day: list of shapes, top to bottom: ball, diamond, coneUp, coneDown, cylinder, hourglass, flagA,
  //   or a special layout: "mine", "dredge", "anchor".
  const VESSELS = [
    {
      id: "power-small", name: "Power-driven, under 50 m, underway", group: "power", hull: "ship",
      lights: { mh: 1, sides: true, stern: true },
      say: "One white over red and green: a powerboat coming your way.",
      about: "One masthead light, sidelights and a sternlight.",
    },
    {
      id: "power-large", name: "Power-driven, 50 m or more, underway", group: "power", hull: "ship",
      lights: { mh: 1, mhAft: true, sides: true, stern: true },
      say: "Fifty meters = two masthead lights. The aft one is higher.",
      about: "Forward masthead light, a second higher masthead light aft, sidelights and a sternlight. The two masthead lights show which way she's heading.",
    },
    {
      id: "power-tiny", name: "Power-driven, under 12 m", group: "power", hull: "small",
      lights: { allWhite: true, sides: true },
      say: "Tiny boat: one all-round white does the job of masthead and sternlight.",
      about: "May show one all-round white light plus sidelights instead of a masthead light and sternlight.",
    },
    {
      id: "hovercraft", name: "Air cushion vessel (hovercraft)", group: "power", hull: "ship",
      lights: { mh: 1, sides: true, stern: true, flash: true },
      say: "Flashing yellow, hovering fellow.",
      about: "Normal power-driven lights plus an all-round flashing yellow light when operating in nondisplacement mode.",
    },
    {
      id: "sail", name: "Sailing vessel underway", group: "sail", hull: "sail",
      lights: { sides: true, stern: true },
      say: "Sidelights and a sternlight only. No masthead light, because no engine.",
      about: "Sidelights and a sternlight. Under 20 m she may combine them in one lantern at the masthead.",
    },
    {
      id: "sail-rg", name: "Sailing vessel with red over green", group: "sail", hull: "sail",
      lights: { sides: true, stern: true, mastTop: ["red", "green"] },
      say: "Red over green, sailing machine.",
      about: "Optional all-round red over green at the masthead, in addition to sidelights and sternlight (not allowed with the combined lantern).",
    },
    {
      id: "motorsail", name: "Sailing vessel using her engine", group: "sail", hull: "sail",
      lights: { mh: 1, sides: true, stern: true },
      day: ["coneDown"],
      say: "Engine on = power-driven. By day, a cone pointing DOWN.",
      about: "At night she shows power-driven lights (masthead light added). By day she shows a cone, point down, forward.",
    },
    {
      id: "tow-short", name: "Towing astern, tow 200 m or less", group: "tow", hull: "ship",
      lights: { mh: 2, sides: true, stern: true, tow: 1 },
      say: "Two whites stacked = towing. Yellow over white at the stern.",
      about: "Two masthead lights in a vertical line, sidelights, sternlight and a yellow towing light above the sternlight.",
    },
    {
      id: "tow-long", name: "Towing astern, tow over 200 m", group: "tow", hull: "ship",
      lights: { mh: 3, sides: true, stern: true, tow: 1 },
      day: ["diamond"],
      say: "Three whites stacked = a long tow. By day, a diamond.",
      about: "Three masthead lights in a vertical line, sidelights, sternlight and a towing light. By day, a diamond shape where best seen (the tow shows one too).",
    },
    {
      id: "push-intl", name: "Pushing ahead or towing alongside", group: "tow", hull: "ship",
      lights: { mh: 2, sides: true, stern: true },
      say: "Two whites stacked but NO yellow at the stern: pushing, not towing astern.",
      about: "International: two masthead lights in a vertical line, sidelights and a sternlight.",
    },
    {
      id: "push-inland", name: "Pushing ahead (Inland)", group: "tow", hull: "ship", inland: true,
      lights: { mh: 2, sides: true, tow: 2 },
      say: "Two yellows at the stern = Inland pusher.",
      about: "Inland: two masthead lights, sidelights, and two yellow towing lights in a vertical line instead of a sternlight. (Western Rivers above the Huey P. Long Bridge: no masthead lights.)",
    },
    {
      id: "towed", name: "Vessel being towed", group: "tow", hull: "barge",
      lights: { sides: true, stern: true },
      day: ["diamond"],
      dayNote: "Diamond only when the tow is over 200 m.",
      say: "No masthead light: she has no power of her own.",
      about: "Sidelights and a sternlight only. By day, a diamond if the tow is over 200 m.",
    },
    {
      id: "barge-pushed", name: "Barge pushed ahead (Inland)", group: "tow", hull: "barge", inland: true,
      lights: { sides: true, special: true },
      say: "Yellow flashing at the bow = barge being pushed.",
      about: "Inland: sidelights and a special flashing yellow light at the bow.",
    },
    {
      id: "trawl", name: "Trawling", group: "fish", hull: "ship",
      lights: { stack: ["green", "white"], sides: true, stern: true },
      day: ["hourglass"],
      say: "Green over white, trawling tonight.",
      stackSays: "Green over white all-round: she's trawling.",
      about: "All-round green over white. Sidelights and sternlight when making way. At 50 m or more, also a masthead light aft and higher. By day, two cones points together.",
    },
    {
      id: "fish", name: "Fishing (not trawling)", group: "fish", hull: "ship",
      lights: { stack: ["red", "white"], sides: true, stern: true },
      day: ["hourglass"],
      say: "Red over white, fishing at night.",
      stackSays: "Red over white all-round: she's fishing with nets or lines (not trawling).",
      about: "All-round red over white. Sidelights and sternlight when making way. Gear out over 150 m: a white light toward the gear (a cone point up by day). By day, two cones points together.",
    },
    {
      id: "fish-stopped", name: "Fishing, not making way", group: "fish", hull: "ship",
      lights: { stack: ["red", "white"] },
      day: ["hourglass"],
      say: "Fishing and stopped: sidelights OFF.",
      stackSays: "Red over white all-round: she's fishing.",
      about: "Red over white only. Sidelights and sternlight go off when she isn't making way.",
    },
    {
      id: "nuc-way", name: "Not under command, making way", group: "nuc", hull: "ship",
      lights: { stack: ["red", "red"], sides: true, stern: true },
      day: ["ball", "ball"],
      say: "Red over red, the captain is dead.",
      stackSays: "Red over red all-round: not under command. Something broke and she can't get out of your way.",
      about: "Two all-round red lights plus sidelights and sternlight when making way. No masthead light. By day, two balls.",
    },
    {
      id: "nuc-stopped", name: "Not under command, not making way", group: "nuc", hull: "ship",
      lights: { stack: ["red", "red"] },
      day: ["ball", "ball"],
      say: "Red over red and nothing else: broken down and dead in the water.",
      stackSays: "Red over red all-round: not under command.",
      about: "Two all-round red lights only. By day, two balls.",
    },
    {
      id: "ram-way", name: "Restricted in ability to maneuver, making way", group: "ram", hull: "ship",
      lights: { stack: ["red", "white", "red"], mh: 1, sides: true, stern: true },
      day: ["ball", "diamond", "ball"],
      say: "Red-white-red, restricted ahead.",
      stackSays: "Red-white-red all-round: restricted in her ability to maneuver because of her work.",
      about: "Red-white-red all-round, plus masthead light, sidelights and sternlight when making way. By day, ball-diamond-ball.",
    },
    {
      id: "ram-anchor", name: "Restricted in ability to maneuver, at anchor", group: "ram", hull: "ship",
      lights: { stack: ["red", "white", "red"], anchor: 1 },
      day: ["ball", "diamond", "ball"],
      say: "Red-white-red plus an anchor light: working while anchored.",
      stackSays: "Red-white-red all-round: restricted in her ability to maneuver.",
      about: "Red-white-red all-round plus anchor lights. By day, ball-diamond-ball.",
    },
    {
      id: "dredge", name: "Dredging with an obstruction", group: "ram", hull: "ship",
      lights: { stack: ["red", "white", "red"], pairs: true },
      day: "dredge",
      say: "Two GREENS = go side. Two REDS = blocked side.",
      stackSays: "Red-white-red all-round: restricted in her ability to maneuver.",
      about: "Red-white-red, plus two red lights on the side with the obstruction and two green lights on the side you may pass. By day: ball-diamond-ball, two balls on the blocked side and two diamonds on the passing side.",
    },
    {
      id: "diving", name: "Small vessel with divers down", group: "ram", hull: "small",
      lights: { stack: ["red", "white", "red"], allWhite: false },
      day: ["flagA"],
      say: "Divers down = flag A (white and blue).",
      stackSays: "Red-white-red all-round: restricted in her ability to maneuver (diving operations).",
      about: "Red-white-red at night. By day, if she can't show ball-diamond-ball, a rigid replica of International Code flag A at least 1 m high.",
    },
    {
      id: "mine", name: "Mineclearance", group: "ram", hull: "ship",
      lights: { mine: true, mh: 1, sides: true, stern: true },
      day: "mine",
      say: "Three greens, keep away 1000 m.",
      about: "Three all-round green lights (one at the foremast head, one at each end of the fore yard) plus power-driven lights. By day, three balls in the same places. Don't come within 1000 m.",
    },
    {
      id: "cbd", name: "Constrained by draft (International)", group: "cbd", hull: "ship",
      lights: { stack: ["red", "red", "red"], mh: 1, mhAft: true, sides: true, stern: true },
      day: ["cylinder"],
      say: "Three reds stacked: deep in the water. CBD = Cylinder By Day.",
      stackSays: "Three all-round reds: constrained by her draft (International only).",
      about: "International only: three all-round red lights plus normal power-driven lights. By day, a cylinder.",
    },
    {
      id: "pilot", name: "Pilot vessel on duty, underway", group: "pilot", hull: "ship",
      lights: { stack: ["white", "red"], sides: true, stern: true },
      say: "White over red, pilot ahead.",
      stackSays: "White over red all-round: a pilot vessel on duty.",
      about: "All-round white over red at or near the masthead, plus sidelights and sternlight when underway.",
    },
    {
      id: "pilot-anchor", name: "Pilot vessel on duty, at anchor", group: "pilot", hull: "ship",
      lights: { stack: ["white", "red"], anchor: 1 },
      say: "White over red plus an anchor light: pilot waiting at anchor.",
      stackSays: "White over red all-round: a pilot vessel on duty.",
      about: "White over red plus anchor lights.",
    },
    {
      id: "anchor-small", name: "At anchor, under 50 m", group: "anchor", hull: "ship",
      lights: { anchor: 1 },
      day: "anchor",
      say: "One white, still in sight: anchored for the night.",
      about: "One all-round white light where best seen. By day, one ball forward.",
    },
    {
      id: "anchor-large", name: "At anchor, 50 m or more", group: "anchor", hull: "ship",
      lights: { anchor: 2 },
      day: "anchor",
      say: "Two anchor lights: the forward one is HIGHER.",
      about: "All-round white forward and a second, lower one aft. 100 m or more also lights up her decks. By day, one ball forward.",
    },
    {
      id: "aground", name: "Aground", group: "anchor", hull: "ship",
      lights: { anchor: 2, stack: ["red", "red"] },
      day: ["ball", "ball", "ball"],
      say: "Anchor lights plus red over red: stuck on the bottom. Three balls by day.",
      stackSays: "Red over red all-round with anchor lights: she's aground.",
      about: "Anchor lights plus two all-round red lights in a vertical line. By day, three balls.",
    },
  ];
  const byId = new Map(VESSELS.map((v) => [v.id, v]));

  const VIEWS = {
    ahead: "From ahead",
    stbd: "Starboard side",
    port: "Port side",
    astern: "From astern",
    day: "Day shapes",
  };

  // ---------- Light colors and meanings ----------
  const COLOR = { white: "#f5f8ff", red: "#ff4136", green: "#3ce67f", yellow: "#ffcc33" };

  const LIGHT_KEY = [
    ["white", "Masthead light", "White, shines forward over 225°. Means: a power-driven vessel underway. Two or three stacked on one mast = towing."],
    ["red", "Port sidelight", "Red, 112.5° on the left side. You're looking at her port side."],
    ["green", "Starboard sidelight", "Green, 112.5° on the right side. You're looking at her starboard side. Red and green together = she's heading at you."],
    ["white", "Sternlight", "White, 135° over the stern. Seeing only this = you're behind her (overtaking)."],
    ["yellow", "Towing light", "Yellow, same arc as the sternlight, placed above it. Means: towing astern."],
    ["white", "All-round light", "Shines 360°. Anchor lights and the signal lights (red over red, red-white-red, green over white…) are all-round."],
    ["yellow", "Flashing yellow", "All-round flashing yellow = hovercraft. Inland: a special flashing yellow at the bow = barge pushed ahead."],
  ];

  // ---------- Drawing ----------
  const W = 320, H = 200;
  const mirror = (x) => W - x;

  function hullPath(hull, view) {
    const side = view === "stbd" || view === "port";
    let d;
    if (hull === "barge") {
      d = side ? "M60 132 H262 V156 H66 Z" : "M112 132 H208 V156 H112 Z";
    } else if (hull === "small") {
      d = side ? "M110 140 H226 L214 156 H118 Z M140 128 H180 V140 H140 Z" : "M140 140 H180 L174 156 H146 Z M146 128 H174 V140 H146 Z";
    } else if (hull === "sail") {
      d = side ? "M70 140 H262 L240 158 H86 Z M159 140 V36 H162 V140 Z" : "M136 140 H184 L172 158 H148 Z M159 140 V36 H162 V140 Z";
    } else {
      d = side
        ? "M38 136 H284 L268 158 H52 Z M78 112 H146 V136 H78 Z M209 136 V60 H212 V136 Z M119 112 V40 H122 V112 Z"
        : "M118 136 H202 L188 158 H132 Z M126 112 H194 V136 H126 Z";
    }
    if (side && view === "port") d = mirrorPath(d);
    return d;
  }
  function mirrorPath(d) {
    // Mirror the x coordinates of a path made of M/H/V/L/Z commands.
    return d.replace(/([MHL])\s*([\d.]+)/g, (_, c, x) => `${c}${mirror(Number(x))}`);
  }

  // Work out which lights show from a view, with coordinates and what each one means.
  function lightsFor(v, view) {
    const L = v.lights;
    const out = [];
    const add = (x, y, c, role, opts = {}) => out.push(Object.assign({ x, y, c, role }, opts));
    const side = view === "stbd" || view === "port";
    const sx = (x) => (view === "port" ? mirror(x) : x);

    if (view === "ahead" || side) {
      if (L.mh) {
        const x = side ? sx(210) : 160;
        const base = L.mine ? 96 : 92;
        for (let i = 0; i < L.mh; i++) add(x, base - i * 14, "white", L.mh > 1 ? "mhStack" : "mh");
      }
      if (L.mhAft) add(side ? sx(120) : 160, 46, "white", "mhAft");
      if (L.sides) {
        if (view === "ahead") { const narrow = v.hull === "sail" || v.hull === "small"; add(narrow ? 140 : 128, narrow ? 142 : 124, "green", "side"); add(narrow ? 180 : 192, narrow ? 142 : 124, "red", "side"); }
        else add(sx(228), 124, view === "stbd" ? "green" : "red", "side");
      }
      if (L.special) add(side ? sx(258) : 160, 126, "yellow", "special", { flashing: true });
    }
    if (view === "astern") {
      if (L.tow === 2) { add(160, 134, "yellow", "tow2"); add(160, 120, "yellow", "tow2"); }
      else {
        if (L.stern) add(160, 134, "white", "stern");
        if (L.tow === 1) add(160, 120, "yellow", "tow1");
      }
    }
    // All-round lights show from every direction.
    if (L.stack) {
      const x = side ? sx(166) : view === "ahead" ? 140 : 180;
      const n = L.stack.length;
      L.stack.forEach((c, i) => add(x, 100 - (n - 1 - i) * 16, c, "stack"));
    }
    if (L.mastTop) L.mastTop.forEach((c, i) => add(160.5, 30 + i * 15, c, "mastTop"));
    if (L.anchor) {
      add(side ? sx(268) : 160, 92, "white", "anchor");
      if (L.anchor === 2) add(side ? sx(46) : 160, 116, "white", "anchor");
    }
    if (L.allWhite) add(side ? sx(160) : 160, 104, "white", "allWhite");
    if (L.flash) add(side ? sx(120) : 184, 66, "yellow", "flash", { flashing: true });
    if (L.mine) {
      const x = side ? sx(210) : 160;
      add(x, 52, "green", "mine");
      if (side) add(x, 68, "green", "mine");
      else { add(x - 20, 68, "green", "mine"); add(x + 20, 68, "green", "mine"); }
    }
    if (L.pairs) {
      // Port side is the obstructed side in these drawings.
      const portX = view === "ahead" ? 206 : view === "astern" ? 114 : null;
      const stbdX = view === "ahead" ? 114 : view === "astern" ? 206 : null;
      if (side) {
        const c = view === "stbd" ? "green" : "red";
        add(sx(192), 96, c, "pair"); add(sx(192), 112, c, "pair");
      } else {
        add(portX, 96, "red", "pair"); add(portX, 112, "red", "pair");
        add(stbdX, 96, "green", "pair"); add(stbdX, 112, "green", "pair");
      }
    }
    return out;
  }

  function nightSVG(v, view, opts = {}) {
    const lights = lightsFor(v, view);
    const uid = "g" + Math.random().toString(36).slice(2, 8);
    const hull = opts.hideHull ? "" : `<path d="${hullPath(v.hull, view)}" fill="#162838" stroke="#22394d" stroke-width="1"/>`;
    const dots = lights.map((l) => `
      <g class="${l.flashing ? "flashing" : ""}">
        <circle cx="${l.x}" cy="${l.y}" r="11" fill="${COLOR[l.c]}" opacity="0.28" filter="url(#${uid})"/>
        <circle cx="${l.x}" cy="${l.y}" r="4.6" fill="${COLOR[l.c]}"/>
        <circle cx="${l.x - 1.2}" cy="${l.y - 1.2}" r="1.6" fill="#fff" opacity="0.7"/>
      </g>`).join("");
    const label = opts.label ? `<text x="10" y="20" class="svg-label">${opts.label}</text>` : "";
    return `<svg viewBox="0 0 ${W} ${H}" class="scene night" role="img" aria-label="${opts.aria || "Night view"}">
      <defs><filter id="${uid}" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="4"/></filter></defs>
      <rect width="${W}" height="${H}" fill="#07121c"/>
      <rect y="150" width="${W}" height="50" fill="#0a1824"/>
      <line x1="0" y1="150" x2="${W}" y2="150" stroke="#12283a" stroke-width="1"/>
      ${hull}${dots}${label}
    </svg>`;
  }

  // Day shapes are drawn on the side view.
  function shape(kind, x, y) {
    const s = "#111";
    switch (kind) {
      case "ball": return `<circle cx="${x}" cy="${y}" r="8" fill="${s}"/>`;
      case "diamond": return `<polygon points="${x},${y - 11} ${x + 8},${y} ${x},${y + 11} ${x - 8},${y}" fill="${s}"/>`;
      case "coneUp": return `<polygon points="${x},${y - 9} ${x + 9},${y + 8} ${x - 9},${y + 8}" fill="${s}"/>`;
      case "coneDown": return `<polygon points="${x - 9},${y - 8} ${x + 9},${y - 8} ${x},${y + 9}" fill="${s}"/>`;
      case "cylinder": return `<rect x="${x - 7}" y="${y - 11}" width="14" height="22" rx="2" fill="${s}"/>`;
      case "hourglass": return `<polygon points="${x - 9},${y - 18} ${x + 9},${y - 18} ${x},${y}" fill="${s}"/><polygon points="${x},${y} ${x + 9},${y + 18} ${x - 9},${y + 18}" fill="${s}"/>`;
      case "flagA": return `<g><rect x="${x - 1}" y="${y - 14}" width="2" height="34" fill="#333"/>
        <polygon points="${x + 1},${y - 14} ${x + 17},${y - 14} ${x + 17},${y + 10} ${x + 1},${y + 10}" fill="#fff" stroke="#333" stroke-width="0.8"/>
        <polygon points="${x + 17},${y - 14} ${x + 36},${y - 14} ${x + 28},${y - 2} ${x + 36},${y + 10} ${x + 17},${y + 10}" fill="#1f4fb5" stroke="#333" stroke-width="0.8"/></g>`;
    }
    return "";
  }
  function daySVG(v, opts = {}) {
    const view = "stbd";
    const hullD = hullPath(v.hull, view);
    let shapes = "";
    let rigging = "";
    if (v.day === "anchor") {
      shapes = shape("ball", 262, 100);
      rigging = `<line x1="211" y1="62" x2="282" y2="136" stroke="#4d5964" stroke-width="1"/>`;
    } else if (v.day === "mine") {
      rigging = `<line x1="190" y1="70" x2="230" y2="70" stroke="#4d5964" stroke-width="2"/>`;
      shapes = shape("ball", 210, 50) + shape("ball", 190, 80) + shape("ball", 230, 80);
    } else if (v.day === "dredge") {
      rigging = `<line x1="166" y1="136" x2="166" y2="34" stroke="#4d5964" stroke-width="2"/><line x1="132" y1="74" x2="200" y2="74" stroke="#4d5964" stroke-width="2"/>`;
      shapes = shape("ball", 166, 44) + shape("diamond", 166, 66) + shape("ball", 166, 88)
        + shape("ball", 136, 86) + shape("ball", 136, 106)
        + shape("diamond", 196, 88) + shape("diamond", 196, 112)
        + `<text x="112" y="24" class="svg-tag">blocked side</text><text x="186" y="24" class="svg-tag">pass side</text>`;
    } else if (Array.isArray(v.day)) {
      const x = v.hull === "sail" ? 200 : v.hull === "barge" ? 160 : 166;
      if (v.hull !== "sail") rigging = `<line x1="${x}" y1="${v.hull === "barge" ? 132 : 136}" x2="${x}" y2="34" stroke="#4d5964" stroke-width="2"/>`;
      else rigging = `<line x1="161" y1="40" x2="250" y2="138" stroke="#4d5964" stroke-width="1"/>`;
      let y = v.hull === "sail" ? 92 : 46;
      v.day.forEach((k) => {
        const h = k === "hourglass" ? 40 : k === "flagA" ? 30 : 24;
        shapes += shape(k, x, y + h / 2 - 12);
        y += h;
      });
    }
    const sail = v.hull === "sail" ? `<polygon points="163,40 163,134 236,134" fill="#eef1f4" stroke="#b9c3cc"/>` : "";
    return `<svg viewBox="0 0 ${W} ${H}" class="scene day" role="img" aria-label="${opts.aria || "Day shapes"}">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d0ec"/><stop offset="1" stop-color="#e4f1fa"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <rect y="150" width="${W}" height="50" fill="#4f7d9c"/>
      ${sail}
      <path d="${hullD}" fill="#5c6873" stroke="#46515b" stroke-width="1"/>
      ${rigging}${shapes}
    </svg>`;
  }

  function picture(v, view, opts) {
    return view === "day" ? daySVG(v, opts) : nightSVG(v, view, opts);
  }

  // What each visible light means, for the explanation under a picture.
  function meanings(v, view) {
    if (view === "day") {
      const names = { ball: "ball", diamond: "diamond", coneUp: "cone point up", coneDown: "cone point down", cylinder: "cylinder", hourglass: "two cones, points together", flagA: "flag A" };
      const what = v.day === "anchor" ? "One ball forward"
        : v.day === "mine" ? "Three balls (masthead and both yardarms)"
        : v.day === "dredge" ? "Ball-diamond-ball, two balls on the blocked side, two diamonds on the passing side"
        : v.day.map((k) => names[k]).join(" over ");
      return [[null, what + (v.dayNote ? `. ${v.dayNote}` : "")]];
    }
    const lights = lightsFor(v, view);
    const roles = new Set(lights.map((l) => l.role));
    const rows = [];
    const L = v.lights;
    if (roles.has("mhStack")) rows.push(["white", `${L.mh} white masthead lights in a vertical line: ${L.tow === 2 || !L.tow ? "pushing ahead or towing alongside" : L.mh === 3 ? "towing, tow over 200 m" : "towing, tow 200 m or less"}.`]);
    if (roles.has("mh")) rows.push(["white", "White masthead light: power-driven and underway."]);
    if (roles.has("mhAft")) rows.push(["white", "Second, higher masthead light aft: 50 m or longer. The pair shows her heading."]);
    if (roles.has("side")) {
      if (view === "ahead") rows.push(["green", "Red and green sidelights together: she's heading straight at you."]);
      else rows.push([view === "stbd" ? "green" : "red", view === "stbd" ? "Green sidelight: you see her starboard side." : "Red sidelight: you see her port side."]);
    }
    if (roles.has("stern")) rows.push(["white", "White sternlight: you're behind her."]);
    if (roles.has("tow1")) rows.push(["yellow", "Yellow towing light above the sternlight: towing astern."]);
    if (roles.has("tow2")) rows.push(["yellow", "Two yellow towing lights (Inland): pushing ahead or towing alongside."]);
    if (roles.has("stack")) rows.push([L.stack[0], v.stackSays]);
    if (roles.has("mastTop")) rows.push(["red", "Red over green at the masthead: a sailing vessel."]);
    if (roles.has("anchor")) rows.push(["white", L.anchor === 2 ? "Two all-round whites, forward one higher: anchored (or aground), 50 m or more." : "One all-round white: anchored."]);
    if (roles.has("allWhite")) rows.push(["white", "One all-round white: small power-driven vessel under 12 m."]);
    if (roles.has("flash")) rows.push(["yellow", "Flashing yellow all-round: air cushion vessel (hovercraft)."]);
    if (roles.has("special")) rows.push(["yellow", "Special flashing yellow at the bow (Inland): barge being pushed ahead."]);
    if (roles.has("mine")) rows.push(["green", "Three all-round greens: mineclearance. Keep 1000 m away."]);
    if (roles.has("pair")) rows.push(["green", view === "stbd" ? "Two greens on this side: safe to pass here." : view === "port" ? "Two reds on this side: obstruction. Don't pass here." : "Two reds = obstruction on that side. Two greens = pass on that side."]);
    if (!lights.length) rows.push([null, "No lights show from this angle."]);
    return rows;
  }

  // Two pictures that look the same to a viewer shouldn't be offered as different answers.
  function signature(v, view) {
    if (view === "day") return "day:" + JSON.stringify(v.day);
    const lights = lightsFor(v, view);
    const colors = lights.map((l) => l.c + (l.flashing ? "*" : "")).sort().join(",");
    const cols = new Map();
    for (const l of lights) {
      const key = Math.round(l.x / 8);
      if (!cols.has(key)) cols.set(key, []);
      cols.get(key).push(l);
    }
    const stacks = [...cols.values()].filter((c) => c.length > 1)
      .map((c) => c.sort((a, b) => a.y - b.y).map((l) => l.c).join("-")).sort().join("|");
    return colors + "#" + stacks;
  }
  function viewsFor(v) {
    const vs = ["ahead", "stbd", "port", "astern"].filter((w) => lightsFor(v, w).length);
    if (v.day) vs.push("day");
    return vs;
  }

  // ---------- Screens ----------
  let root = null, onExit = null, state = null;
  const STORE = "rotr-game-v1";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function loadBest() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function saveBest(d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { /* storage unavailable */ } }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- Mnemonics (shared with the quizzes, from data/mnemonics.js) ----------
  // Which device goes with each vessel: night lights, day shapes, and (where different) the view from astern.
  const VESSEL_MN = {
    "power-small": { night: "powerlights" }, "power-large": { night: "powerlights" }, "power-tiny": { night: "sizes" },
    hovercraft: { night: "hover" }, sail: { night: "sailbasic" }, "sail-rg": { night: "sailrg" },
    motorsail: { night: "motorsail", day: "motorsail" },
    "tow-short": { night: "towcount", astern: "towstern" }, "tow-long": { night: "towcount", astern: "towstern", day: "towcount" },
    "push-intl": { night: "push" }, "push-inland": { night: "push" }, towed: { night: "towed", day: "towcount" },
    "barge-pushed": { night: "specialflash" },
    trawl: { night: "trawl", day: "hourglass" }, fish: { night: "trawl", day: "hourglass" }, "fish-stopped": { night: "fishway", day: "hourglass" },
    "nuc-way": { night: "nuc", day: "balls" }, "nuc-stopped": { night: "nuc", day: "balls" },
    "ram-way": { night: "ramlights", day: "ramlights" }, "ram-anchor": { night: "ramlights", day: "ramlights" },
    dredge: { night: "dredge", day: "dredge" }, diving: { night: "ramlights", day: "flagA" }, mine: { night: "mine", day: "mine" },
    cbd: { night: "cbd", day: "cbd" }, pilot: { night: "pilot" }, "pilot-anchor": { night: "pilot" },
    "anchor-small": { night: "anchorlights", day: "balls" }, "anchor-large": { night: "anchorlights", day: "balls" },
    aground: { night: "aground", day: "balls" },
  };
  const SHAPE_MN = { ball: "balls", diamond: "towcount", hourglass: "hourglass", coneUp: "gear", coneDown: "motorsail", cylinder: "cbd", flagA: "flagA" };
  function mnemonic(key) {
    const m = key && (window.MNEMONICS || {})[key];
    return m ? `<div class="mnemonic"><span class="label">Mnemonic · ${esc(m[0])}</span>
      <p class="device">${esc(m[1])}</p><p class="meaning">${esc(m[2])}</p></div>` : "";
  }
  function vesselKey(v, view) {
    const m = VESSEL_MN[v.id] || {};
    return view === "day" ? (m.day || m.night) : view === "astern" ? (m.astern || m.night) : m.night;
  }
  function vesselMnemonic(v, view) { return mnemonic(vesselKey(v, view)); }
  function vesselWhy(v, view, tag = "p") {
    const why = (window.MNEMONIC_WHY || {})[vesselKey(v, view)];
    return why ? `<${tag} class="why"><span class="label">Why this rule exists</span> ${esc(why)}</${tag}>` : "";
  }

  function dotRow(rows) {
    return `<ul class="light-list">${rows.map(([c, t]) =>
      `<li>${c ? `<span class="lamp" style="--lamp:${COLOR[c]}"></span>` : `<span class="lamp none"></span>`}<span>${esc(t)}</span></li>`).join("")}</ul>`;
  }

  function home() {
    state = null; flash = null; sq = null; stopSound();
    const best = loadBest();
    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-back">Back to tests</button></div>
      <section class="card game-hero">
        <div class="game-hero-pic">${nightSVG(byId.get("trawl"), "ahead", { aria: "A trawler seen from ahead at night" })}</div>
        <div class="game-hero-text">
          <h2>Lights &amp; Shapes game</h2>
          <p>Learn which lights and day shapes belong to which vessel, then test yourself in quick 10-round games.</p>
          ${best.score != null ? `<p class="hint">Best game: ${best.score} of 10${best.streak ? ` · longest streak ${best.streak}` : ""}</p>` : ""}
          <div class="actions">
            <button class="btn primary" id="g-play">Play 10 rounds</button>
            <button class="btn" id="g-flash">Flash cards</button>
            <button class="btn" id="g-learn">Learn the lights</button>
            <button class="btn" id="g-shapes">Learn the shapes</button>
            <button class="btn" id="g-sounds">Learn the sounds</button>
          </div>
        </div>
      </section>
      <section class="card">
        <h2>What each light means</h2>
        ${dotRow(LIGHT_KEY.map(([c, n, t]) => [c, `${n}: ${t}`]))}
        ${mnemonic("sidelook")}${mnemonic("arcs")}${mnemonic("lightswhen")}
      </section>`;
    root.querySelector("#g-back").addEventListener("click", exit);
    root.querySelector("#g-play").addEventListener("click", startGame);
    root.querySelector("#g-learn").addEventListener("click", () => learn());
    root.querySelector("#g-shapes").addEventListener("click", learnShapes);
    root.querySelector("#g-sounds").addEventListener("click", learnSounds);
    root.querySelector("#g-flash").addEventListener("click", () => flashSetup());
    window.scrollTo(0, 0);
  }

  const GROUPS = [
    ["power", "Power-driven"], ["sail", "Sailing"], ["tow", "Towing and pushing"], ["fish", "Fishing"],
    ["nuc", "Not under command"], ["ram", "Restricted in ability to maneuver"], ["cbd", "Constrained by draft"],
    ["pilot", "Pilot vessels"], ["anchor", "Anchored and aground"],
  ];

  function learn(openId) {
    state = null; flash = null;
    if (openId) return card(openId, "ahead");
    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-home">Back to game</button><button class="btn primary" id="g-flash">Flash cards</button><button class="btn" id="g-play">Play 10 rounds</button><button class="btn" id="g-shapes">Learn the shapes</button></div>
      <section class="card"><h2>Learn the lights</h2><p class="hint">Tap a vessel to see its lights from every side and what each one means.</p></section>
      ${GROUPS.map(([g, title]) => `
        <section class="card">
          <h2>${esc(title)}</h2>
          <div class="vessel-grid">${VESSELS.filter((v) => v.group === g).map((v) => `
            <button type="button" class="vessel-tile" data-open="${v.id}">
              ${nightSVG(v, "ahead", { aria: v.name + " seen from ahead" })}
              <span class="vessel-name">${esc(v.name)}${v.inland ? ` <span class="tag">Inland</span>` : ""}</span>
              <span class="vessel-say">${esc(v.say)}</span>
            </button>`).join("")}</div>
        </section>`).join("")}`;
    root.querySelector("#g-home").addEventListener("click", home);
    root.querySelector("#g-play").addEventListener("click", startGame);
    root.querySelector("#g-flash").addEventListener("click", () => flashSetup());
    root.querySelector("#g-shapes").addEventListener("click", learnShapes);
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => card(el.dataset.open, "ahead")));
    window.scrollTo(0, 0);
  }

  function card(id, view, from = "lights") {
    const v = byId.get(id);
    const views = viewsFor(v);
    if (!views.includes(view)) view = views[0];
    const deck = from === "shapes" ? VESSELS.filter((x) => x.day) : VESSELS;
    const i = Math.max(0, deck.indexOf(v));
    const prev = deck[(i - 1 + deck.length) % deck.length], next = deck[(i + 1) % deck.length];
    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-list">${from === "shapes" ? "All shapes" : "All vessels"}</button></div>
      <section class="card">
        <div class="tags"><span class="tag rule">${esc(GROUPS.find((g) => g[0] === v.group)[1])}</span>${v.inland ? `<span class="tag warn">Inland</span>` : ""}</div>
        <h2>${esc(v.name)}</h2>
        <div class="seg view-seg" role="group" aria-label="View">${views.map((w) =>
          `<button type="button" data-view="${w}" aria-pressed="${w === view}">${VIEWS[w]}</button>`).join("")}</div>
        <div class="scene-wrap">${picture(v, view, { aria: `${v.name}, ${VIEWS[view].toLowerCase()}` })}</div>
        ${dotRow(meanings(v, view))}
        <p class="trick"><span class="label">Remember</span> ${esc(v.say)}</p>
        ${vesselWhy(v, view)}
        ${vesselMnemonic(v, view)}
        <p class="hint">${esc(v.about)}</p>
        <div class="nav">
          <button class="btn" id="g-prev">← ${esc(prev.name)}</button>
          <button class="btn" id="g-next">${esc(next.name)} →</button>
        </div>
      </section>`;
    root.querySelector("#g-list").addEventListener("click", () => (from === "shapes" ? learnShapes() : learn()));
    root.querySelectorAll("[data-view]").forEach((el) => el.addEventListener("click", () => card(id, el.dataset.view, from)));
    root.querySelector("#g-prev").addEventListener("click", () => card(prev.id, view, from));
    root.querySelector("#g-next").addEventListener("click", () => card(next.id, view, from));
    window.scrollTo(0, 0);
  }

  // ---------- Learn the shapes ----------
  const SHAPE_KEY = [
    ["ball", "Ball", "1 ball = anchored. 2 balls = not under command. 3 balls = aground. Top and bottom of ball-diamond-ball = restricted. 3 balls on the mast and yardarms = mineclearance.", "More balls, more trouble: 1 anchored, 2 broken, 3 stuck."],
    ["diamond", "Diamond", "Tow over 200 m (on the tug and on the tow). Middle of ball-diamond-ball = restricted in ability to maneuver. Two diamonds = the side of a dredge you may pass.", "Diamond = a long tow, like a long string of diamonds."],
    ["hourglass", "Two cones, points together", "Fishing: trawling or any other fishing.", "The hourglass says it's time to fish."],
    ["coneUp", "Cone, point up", "Fishing gear stretching more than 150 m from the boat, shown toward the gear.", "Point up, the gear is out."],
    ["coneDown", "Cone, point down", "A sailing vessel that is also using her engine.", "Engine on = cone points down, like the motor pushing down."],
    ["cylinder", "Cylinder", "Constrained by her draft (International only).", "CBD = Cylinder By Day."],
    ["flagA", "Code flag A", "A small vessel with divers down, when she can't show ball-diamond-ball.", "Flag A: Alpha, divers Below."],
  ];
  const SHAPE_COMBOS = [
    ["One ball", "Anchored"], ["Two balls", "Not under command"], ["Three balls in a line", "Aground"],
    ["Ball-diamond-ball", "Restricted in ability to maneuver"], ["Three balls in a triangle (mast + yardarms)", "Mineclearance, keep 1000 m away"],
    ["Ball-diamond-ball + 2 balls one side, 2 diamonds the other", "Dredging: pass on the diamond side"],
    ["Diamond", "Towing, tow over 200 m"], ["Two cones, points together", "Fishing"],
    ["Cone, point down", "Sailing and motoring"], ["Cylinder", "Constrained by draft"], ["Flag A", "Divers down"],
  ];
  function shapeIcon(kind) {
    const vb = kind === "flagA" ? "-6 -18 48 40" : kind === "hourglass" ? "-14 -22 28 44" : "-14 -14 28 28";
    return `<svg viewBox="${vb}" class="shape-icon" aria-hidden="true">${shape(kind, 0, 0)}</svg>`;
  }
  function learnShapes() {
    state = null; flash = null;
    const dayVessels = VESSELS.filter((v) => v.day);
    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-home">Back to game</button><button class="btn primary" id="g-flash">Flash cards: day shapes</button><button class="btn" id="g-learn">Learn the lights</button></div>
      <section class="card">
        <h2>Learn the shapes</h2>
        <p class="hint">Day shapes are black and hung where they can best be seen. They do the job of the signal lights in daylight.</p>
        <ul class="shape-key">${SHAPE_KEY.map(([k, name, means, trick]) => `
          <li class="shape-row">
            <span class="shape-pic">${shapeIcon(k)}</span>
            <span class="shape-text">
              <strong>${esc(name)}</strong>
              <span>${esc(means)}</span>
              <span class="trick"><span class="label">Remember</span> ${esc(trick)}</span>
              ${mnemonic(SHAPE_MN[k]).replace(/<(\/?)(div|p)\b/g, "<$1span")}
            </span>
          </li>`).join("")}</ul>
      </section>
      <section class="card">
        <h2>Quick reference</h2>
        <div class="combo-table" role="table" aria-label="Day shapes and what they mean">
          ${SHAPE_COMBOS.map(([a, b]) => `<div class="combo-row" role="row"><span role="cell">${esc(a)}</span><span role="cell">${esc(b)}</span></div>`).join("")}
        </div>
      </section>
      <section class="card">
        <h2>Vessels and their shapes</h2>
        <div class="vessel-grid">${dayVessels.map((v) => `
          <button type="button" class="vessel-tile" data-open="${v.id}">
            ${daySVG(v, { aria: v.name + " day shapes" })}
            <span class="vessel-name">${esc(v.name)}</span>
            <span class="vessel-say">${esc(v.say)}</span>
          </button>`).join("")}</div>
      </section>`;
    root.querySelector("#g-home").addEventListener("click", home);
    root.querySelector("#g-learn").addEventListener("click", () => learn());
    root.querySelector("#g-flash").addEventListener("click", () => {
      try { localStorage.setItem(STORE + "-flash", "day"); } catch (e) { /* storage unavailable */ }
      flashStart("day");
    });
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => card(el.dataset.open, "day", "shapes")));
    window.scrollTo(0, 0);
  }

  // ---------- Flash cards ----------
  // Every vessel in the Learn deck becomes a card. The front shows its lights (or day shapes);
  // tapping flips it to the name, what each light means and the saying.
  let flash = null;
  const FLASH_MODES = [
    ["ahead", "Night, from ahead"],
    ["mixed", "Night, any angle"],
    ["day", "Day shapes"],
  ];
  function flashSetup() {
    state = null; flash = null;
    let mode = "ahead";
    try { mode = localStorage.getItem(STORE + "-flash") || "ahead"; } catch (e) { /* storage unavailable */ }
    const count = (m) => VESSELS.filter((v) => (m === "day" ? !!v.day : true)).length;
    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-home">Game menu</button></div>
      <section class="card">
        <h2>Flash cards</h2>
        <p>Look at the lights, say what it is, then tap the card to check. Mark each card <b>Got it</b> or <b>Study again</b>; the ones to study again come back until you know them all.</p>
        <div class="field">
          <span class="label">Show me</span>
          <div class="seg">${FLASH_MODES.map(([m, t]) => `<button type="button" data-fm="${m}" aria-pressed="${m === mode}">${t}</button>`).join("")}</div>
          <p class="hint" id="fm-hint">${count(mode)} cards</p>
        </div>
        <div class="actions"><button class="btn primary" id="f-start">Start flash cards</button></div>
      </section>`;
    root.querySelector("#g-home").addEventListener("click", home);
    root.querySelectorAll("[data-fm]").forEach((el) => el.addEventListener("click", () => {
      mode = el.dataset.fm;
      try { localStorage.setItem(STORE + "-flash", mode); } catch (e) { /* storage unavailable */ }
      root.querySelectorAll("[data-fm]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fm === mode)));
      root.querySelector("#fm-hint").textContent = count(mode) + " cards";
    }));
    root.querySelector("#f-start").addEventListener("click", () => flashStart(mode));
    window.scrollTo(0, 0);
  }
  function flashView(v, mode) {
    if (mode === "day") return "day";
    if (mode === "ahead") return lightsFor(v, "ahead").length ? "ahead" : "stbd";
    return pick(viewsFor(v).filter((w) => w !== "day"));
  }
  function flashStart(mode) {
    const deck = shuffle(VESSELS.filter((v) => (mode === "day" ? !!v.day : true)))
      .map((v) => ({ v, view: flashView(v, mode) }));
    flash = { mode, queue: deck, total: deck.length, known: 0, again: 0, flipped: false, firstTry: new Set(), seen: new Set() };
    flashCard();
  }
  function flashCard() {
    const f = flash;
    if (!f.queue.length) return flashDone();
    const { v, view } = f.queue[0];
    const angle = view === "day" ? "By day" : `At night, ${VIEWS[view].toLowerCase()}`;
    root.innerHTML = `
      <div class="progress">
        <div class="progress-row">
          <span class="label">${f.known} of ${f.total} known</span>
          <span class="label">${f.queue.length} left${f.again ? ` · ${f.again} to study again` : ""}</span>
        </div>
        <div class="bar"><div style="width:${(f.known / f.total) * 100}%"></div></div>
      </div>
      <button type="button" class="flashcard ${f.flipped ? "flipped" : ""}" id="f-card" aria-expanded="${f.flipped}"
        aria-label="${f.flipped ? esc(v.name) : "Flash card. Tap to reveal the answer"}">
        <span class="label">${esc(angle)}</span>
        <span class="scene-wrap">${picture(v, view, { aria: f.flipped ? v.name : "Mystery vessel" })}</span>
        ${f.flipped ? `
          <span class="flash-answer">
            <span class="flash-name">${esc(v.name)}${v.inland ? ` <span class="tag warn">Inland</span>` : ""}</span>
            ${dotRow(meanings(v, view))}
            <span class="trick"><span class="label">Remember</span> ${esc(v.say)}</span>
            ${vesselWhy(v, view, "span")}
            ${vesselMnemonic(v, view).replace(/<(\/?)(div|p)\b/g, "<$1span")}
          </span>` : `<span class="flash-prompt">What is it? Tap to reveal</span>`}
      </button>
      <div class="nav">
        <button class="btn ghost" id="f-quit">Stop</button>
        ${f.flipped ? `<div class="actions">
          <button class="btn" id="f-again">Study again</button>
          <button class="btn primary" id="f-got">Got it</button>
        </div>` : `<button class="btn primary" id="f-flip">Reveal answer</button>`}
      </div>
      <p class="kbd-hint">Keyboard: Space to flip, 1 = study again, 2 = got it.</p>`;
    root.querySelector("#f-card").addEventListener("click", flashFlip);
    root.querySelector("#f-quit").addEventListener("click", flashSetup);
    const fl = root.querySelector("#f-flip"); if (fl) fl.addEventListener("click", flashFlip);
    const ag = root.querySelector("#f-again"); if (ag) ag.addEventListener("click", () => flashMark(false));
    const go = root.querySelector("#f-got"); if (go) go.addEventListener("click", () => flashMark(true));
  }
  function flashFlip() { if (!flash) return; flash.flipped = !flash.flipped; flashCard(); }
  function flashMark(ok) {
    const f = flash;
    if (!f || !f.flipped) return;
    const c = f.queue.shift();
    if (ok) { f.known++; if (!f.seen.has(c.v.id)) f.firstTry.add(c.v.id); }
    else {
      if (!f.seen.has(c.v.id)) f.again++;
      // Bring it back a few cards later, from a fresh angle in "any angle" mode.
      const at = Math.min(f.queue.length, 3);
      f.queue.splice(at, 0, { v: c.v, view: f.mode === "mixed" ? flashView(c.v, "mixed") : c.view });
    }
    f.seen.add(c.v.id);
    f.flipped = false;
    flashCard();
    window.scrollTo(0, 0);
  }
  function flashDone() {
    const f = flash;
    const first = f.firstTry.size;
    root.innerHTML = `
      <section class="card">
        <h2>Deck done</h2>
        <div class="score">
          <div class="big ${first === f.total ? "pass" : "fail"}">${first}/${f.total}</div>
          <div class="meta">
            <span>Known on the first try.</span>
            <span class="hint">${f.again ? `${f.again} card${f.again === 1 ? "" : "s"} needed another look.` : "You knew every card the first time."}</span>
          </div>
        </div>
        <div class="actions">
          <button class="btn primary" id="f-restart">Shuffle and go again</button>
          <button class="btn" id="f-setup">Change cards</button>
          <button class="btn" id="g-play">Play 10 rounds</button>
        </div>
      </section>`;
    const mode = f.mode;
    flash = null;
    root.querySelector("#f-restart").addEventListener("click", () => flashStart(mode));
    root.querySelector("#f-setup").addEventListener("click", flashSetup);
    root.querySelector("#g-play").addEventListener("click", startGame);
    window.scrollTo(0, 0);
  }

  // ---------- Game ----------
  function makeRound() {
    for (let tries = 0; tries < 50; tries++) {
      const type = Math.random() < 0.65 ? "name" : "picture";
      const useDay = Math.random() < 0.3;
      const pool = VESSELS.filter((v) => (useDay ? !!v.day : true));
      const v = pick(pool);
      const views = viewsFor(v).filter((w) => (useDay ? w === "day" : w !== "day"));
      if (!views.length) continue;
      // From ahead and from the side tell you the most, so they come up most often.
      const weighted = views.flatMap((w) => (w === "astern" ? [w] : [w, w]));
      const view = pick(weighted);
      const sig = signature(v, view);
      const others = shuffle(VESSELS.filter((o) => o !== v && (view === "day" ? !!o.day : true)));
      const chosen = [];
      const seen = new Set([sig]);
      // Prefer look-alikes from the same group, so the choice actually teaches something.
      for (const o of [...others.filter((o) => o.group === v.group), ...others]) {
        if (chosen.length === 3) break;
        if (chosen.includes(o)) continue;
        if (view !== "day" && !lightsFor(o, view).length) continue;
        const s = signature(o, view);
        if (seen.has(s)) continue;
        seen.add(s);
        chosen.push(o);
      }
      if (chosen.length < 3) continue;
      const options = shuffle([v, ...chosen]);
      return { type, v, view, options, answer: options.indexOf(v) };
    }
    return null;
  }

  function startGame() {
    flash = null;
    const rounds = [];
    let lastId = null;
    while (rounds.length < 10) {
      const r = makeRound();
      if (r && r.v.id !== lastId) { rounds.push(r); lastId = r.v.id; }
    }
    state = { rounds, i: 0, picks: [], score: 0, streak: 0, bestStreak: 0, started: Date.now() };
    round();
  }

  function round() {
    const r = state.rounds[state.i];
    const picked = state.picks[state.i];
    const done = picked != null;
    const viewText = r.view === "day" ? "by day" : VIEWS[r.view].toLowerCase();
    let body;
    if (r.type === "name") {
      body = `
        <p class="question">You see this ${r.view === "day" ? "by day" : `at night, ${viewText}`}. What is it?</p>
        <div class="scene-wrap">${picture(r.v, r.view, { aria: "Mystery vessel" })}</div>
        <div class="choices">${r.options.map((o, i) => {
          let cls = "choice";
          if (done) { if (i === r.answer) cls += " right"; else if (i === picked) cls += " wrong"; }
          return `<button class="${cls}" data-g="${i}" ${done ? "disabled" : ""}><span class="key">${"ABCD"[i]}</span><span class="txt">${esc(o.name)}</span></button>`;
        }).join("")}${notSureBtn(done, picked)}</div>`;
    } else {
      body = `
        <p class="question">Which picture shows <b>${esc(r.v.name.toLowerCase())}</b>${r.view === "day" ? " by day" : `, ${viewText}`}?</p>
        <div class="pic-choices">${r.options.map((o, i) => {
          let cls = "pic-choice";
          if (done) { if (i === r.answer) cls += " right"; else if (i === picked) cls += " wrong"; }
          return `<button class="${cls}" data-g="${i}" ${done ? "disabled" : ""} aria-label="Picture ${"ABCD"[i]}">
            <span class="key">${"ABCD"[i]}</span>${picture(o, r.view, { aria: "Picture " + "ABCD"[i] })}
            ${done ? `<span class="pic-name">${esc(o.name)}</span>` : ""}</button>`;
        }).join("")}</div>
        <div class="choices">${notSureBtn(done, picked)}</div>`;
    }
    let feedback = "";
    if (done) {
      const ok = picked === r.answer;
      feedback = `<div class="feedback ${ok ? "right" : "wrong"}" role="status">
        <strong>${ok ? (state.streak >= 3 ? `Correct · ${state.streak} in a row` : "Correct") : picked === 9 ? "Not sure · marked incorrect" : "Not quite"}</strong>
        ${ok ? "" : `<p>That was <b>${esc(r.v.name)}</b>.</p>`}
        ${dotRow(meanings(r.v, r.view))}
        <p class="trick"><span class="label">Remember</span> ${esc(r.v.say)}</p>
        ${vesselWhy(r.v, r.view)}
        ${vesselMnemonic(r.v, r.view)}
      </div>`;
    }
    root.innerHTML = `
      <div class="progress">
        <div class="progress-row">
          <span class="label">Round ${state.i + 1} of 10</span>
          <span class="label">Score ${state.score}${state.streak >= 2 ? ` · streak ${state.streak}` : ""}</span>
        </div>
        <div class="bar"><div style="width:${((state.i + (done ? 1 : 0)) / 10) * 100}%"></div></div>
      </div>
      <section class="card game-card" aria-live="polite">
        ${body}
        ${feedback}
        <div class="nav">
          <button class="btn ghost" id="g-quit">Quit game</button>
          ${done ? `<button class="btn primary" id="g-next">${state.i === 9 ? "See score" : "Next round"}</button>` : ""}
        </div>
        <p class="kbd-hint">Keyboard: A–D or 1–4 to answer, N if not sure, Enter for the next round.</p>
      </section>`;
    root.querySelectorAll("[data-g]").forEach((el) => el.addEventListener("click", () => answer(Number(el.dataset.g))));
    root.querySelector("#g-quit").addEventListener("click", home);
    const nx = root.querySelector("#g-next");
    if (nx) { nx.addEventListener("click", nextRound); nx.focus({ preventScroll: true }); }
  }

  function notSureBtn(done, picked) {
    return `<button class="choice not-sure ${done && picked === 9 ? "wrong" : ""}" data-g="9" ${done ? "disabled" : ""}><span class="key">?</span><span class="txt">Not sure</span></button>`;
  }
  function answer(i) {
    if (!state || state.picks[state.i] != null) return;
    const r = state.rounds[state.i];
    state.picks[state.i] = i;
    if (i === r.answer) { state.score++; state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak); }
    else state.streak = 0;
    round();
  }
  function nextRound() {
    if (!state || state.picks[state.i] == null) return;
    if (state.i === 9) return results();
    state.i++;
    round();
    window.scrollTo(0, 0);
  }

  function results() {
    const secs = Math.round((Date.now() - state.started) / 1000);
    const best = loadBest();
    const newBest = best.score == null || state.score > best.score;
    saveBest({ score: Math.max(state.score, best.score ?? 0), streak: Math.max(state.bestStreak, best.streak || 0) });
    const missed = state.rounds.filter((r, i) => state.picks[i] !== r.answer);
    const msg = state.score === 10 ? "Perfect game. You know your lights." : state.score >= 8 ? "Strong. Review the misses below." : state.score >= 5 ? "Getting there. Study the misses, then play again." : "Keep going. The Learn cards will help.";
    root.innerHTML = `
      <section class="card">
        <h2>Game over</h2>
        <div class="score">
          <div class="big ${state.score >= 9 ? "pass" : "fail"}">${state.score}/10</div>
          <div class="meta">
            <span>${esc(msg)}</span>
            <span class="hint">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")} · longest streak ${state.bestStreak}${newBest && state.score > 0 ? " · new best!" : ""}</span>
          </div>
        </div>
        <div class="actions">
          <button class="btn primary" id="g-again">Play again</button>
          <button class="btn" id="g-learn">Learn the lights</button>
          <button class="btn" id="g-shapes">Learn the shapes</button>
          <button class="btn ghost" id="g-home">Game menu</button>
        </div>
      </section>
      ${missed.length ? `<section class="card"><h2>Study these</h2>
        <div class="vessel-grid">${missed.map((r) => `
          <button type="button" class="vessel-tile" data-open="${r.v.id}" data-view="${r.view}">
            ${picture(r.v, r.view, { aria: r.v.name })}
            <span class="vessel-name">${esc(r.v.name)}</span>
            <span class="vessel-say">${esc(r.v.say)}</span>
          </button>`).join("")}</div></section>` : ""}`;
    root.querySelector("#g-again").addEventListener("click", startGame);
    root.querySelector("#g-learn").addEventListener("click", () => learn());
    root.querySelector("#g-shapes").addEventListener("click", learnShapes);
    root.querySelector("#g-home").addEventListener("click", home);
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => card(el.dataset.open, el.dataset.view)));
    state = null;
    window.scrollTo(0, 0);
  }

  // ---------- Learn the sounds ----------
  // Patterns: s = short blast (~1 s), L = prolonged blast (4–6 s), d = one distinct bell stroke,
  // r = rapid bell ringing (5 s), g = gong (5 s), c = continuous sounding.
  // Played back sped up so a prolonged blast takes 2 seconds instead of 4–6.
  const SOUNDS = [
    { g: "intl", p: "s", ctx: "International, vessels in sight", m: "\"I am altering my course to starboard.\"", say: "ONE to the right." },
    { g: "intl", p: "ss", ctx: "International, vessels in sight", m: "\"I am altering my course to port.\"", say: "TWO to the left." },
    { g: "intl", p: "sss", ctx: "International, vessels in sight", m: "\"I am operating astern propulsion\" (backing).", say: "THREE in reverse." },
    { g: "intl", p: "LLs", ctx: "International, narrow channel", m: "\"I intend to overtake you on your starboard side.\"", say: "Two longs to ask, one short = your right side." },
    { g: "intl", p: "LLss", ctx: "International, narrow channel", m: "\"I intend to overtake you on your port side.\"", say: "Two longs to ask, two shorts = your left side." },
    { g: "intl", p: "LsLs", ctx: "International, narrow channel", m: "Vessel being overtaken agrees to be passed.", say: "Morse C = \"Certainly.\"" },
    { g: "inland", p: "s", ctx: "Inland, meeting or crossing within ½ mile", m: "\"I intend to leave you on my PORT side\" (pass port to port).", say: "Inland is about INTENT: ONE = port to port." },
    { g: "inland", p: "ss", ctx: "Inland, meeting or crossing within ½ mile", m: "\"I intend to leave you on my STARBOARD side\" (pass starboard to starboard).", say: "TWO = starboard to starboard." },
    { g: "inland", p: "sss", ctx: "Inland, vessels in sight", m: "\"I am operating astern propulsion\" (backing).", say: "THREE in reverse, same as International." },
    { g: "inland", p: "L", ctx: "Inland, leaving a dock or berth", m: "Power-driven vessel leaving a dock or berth.", say: "One long \"bye-bye.\" Backing out? Add three short." },
    { g: "both", p: "sssss", ctx: "Any waters, vessels in sight", m: "DANGER / doubt: \"I don't understand what you're doing.\"", say: "FIVE = \"Hey! Hey! Hey! Hey! Hey!\"" },
    { g: "both", p: "L", ctx: "Any waters, approaching a blind bend", m: "Nearing a bend or obstruction where other vessels may be hidden. Answer it with one prolonged.", say: "One long \"Hello?\" answered by one long \"Hello!\"" },
    { g: "fog", p: "L", ctx: "Fog, every 2 minutes", m: "Power-driven vessel underway and MAKING WAY.", say: "One long, moving along." },
    { g: "fog", p: "LL", ctx: "Fog, every 2 minutes", m: "Power-driven vessel underway but STOPPED (not making way).", say: "Two long, stopped and going nowhere." },
    { g: "fog", p: "Lss", ctx: "Fog, every 2 minutes", m: "NUC, RAM, CBD, sailing, fishing, or towing/pushing (RAM and fishing even at anchor).", say: "No Real Captain Sails Fishing Tugs." },
    { g: "fog", p: "Lsss", ctx: "Fog, every 2 minutes", m: "Last manned vessel of a tow, right after the tug's signal.", say: "One more short for the tow behind." },
    { g: "fog", p: "ssss", ctx: "Fog, added to the normal signal", m: "Pilot vessel on duty (identity signal).", say: "FOUR beeps = the pilot's on watch." },
    { g: "anchor", p: "r", ctx: "Fog, every 1 minute", m: "Vessel AT ANCHOR (under 100 m): rapid bell for 5 seconds.", say: "Anchored = RING every minute." },
    { g: "anchor", p: "rg", ctx: "Fog, every 1 minute", m: "Vessel at anchor, 100 m or MORE: bell forward, then gong aft.", say: "Big ship = RING then BONG." },
    { g: "anchor", p: "sLs", ctx: "Fog, vessel at anchor", m: "Anchored vessel warning an approaching vessel: \"I'm right here!\"", say: "Short-LONG-short = Morse R, \"I'm Right here.\"" },
    { g: "anchor", p: "dddrddd", ctx: "Fog, every 1 minute", m: "Vessel AGROUND: 3 distinct strokes, rapid ringing, 3 distinct strokes.", say: "Ding-ding-ding, ring-a-ling, ding-ding-ding." },
    { g: "both", p: "c", ctx: "Any waters", m: "DISTRESS: continuous sounding of a fog-signal apparatus.", say: "NONSTOP noise = distress." },
  ];
  // Sounds are taught in "families": the kind of sound tells you the kind of message.
  // Each family lists which SOUNDS belong to it (by pattern and context), in teaching order.
  const TOKEN = { s: ["short", "short blast"], L: ["long", "prolonged blast"], d: ["ding", "bell stroke"], r: ["roll", "rapid bell"], g: ["gong", "gong"], c: ["cont", "continuous"] };
  function patternHTML(p, big) {
    return `<span class="sound-pattern${big ? " big" : ""}" aria-label="${p.split("").map((t) => TOKEN[t][1]).join(", ")}">${p.split("").map((t) => `<span class="snd snd-${TOKEN[t][0]}"></span>`).join("")}</span>`;
  }
  function patternWords(p) {
    const out = []; let i = 0;
    while (i < p.length) { let j = i; while (j < p.length && p[j] === p[i]) j++; const n = j - i; const w = TOKEN[p[i]][1]; out.push(n > 1 ? `${n} ${w}s` : `1 ${w}`); i = j; }
    return out.join(", ");
  }

  let audio = null, playing = null;
  function ctx() {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; audio = new A(); }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  function horn(ac, t, dur, out) {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.04);
    g.gain.setValueAtTime(0.25, t + dur - 0.06); g.gain.linearRampToValueAtTime(0, t + dur);
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
    [180, 181.5].forEach((hz) => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + dur); out.push(o); });
    f.connect(g); g.connect(ac.destination);
  }
  function strike(ac, t, base, decay, vol, out) {
    [1, 2.4, 3.9].forEach((mult, i) => {
      const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = base * mult;
      const g = ac.createGain(); g.gain.setValueAtTime(vol / (i + 1), t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + decay); out.push(o);
    });
  }
  function playPattern(p, btn) {
    const ac = ctx(); if (!ac) return;
    stopSound();
    const out = []; let t = ac.currentTime + 0.05;
    for (const k of p) {
      if (k === "s") { horn(ac, t, 0.5, out); t += 0.5 + 0.35; }
      else if (k === "L") { horn(ac, t, 2.0, out); t += 2.0 + 0.4; }
      else if (k === "c") { horn(ac, t, 4.5, out); t += 4.7; }
      else if (k === "d") { strike(ac, t, 880, 0.6, 0.35, out); t += 0.55; }
      else if (k === "r") { for (let i = 0; i < 14; i++) strike(ac, t + i * 0.13, 880, 0.3, 0.25, out); t += 2.0; }
      else if (k === "g") { for (let i = 0; i < 6; i++) strike(ac, t + i * 0.35, 210, 0.9, 0.35, out); t += 2.3; }
    }
    playing = { out, btn };
    if (btn) { btn.classList.add("playing"); btn.textContent = "■ Stop"; }
    playing.timer = setTimeout(stopSound, (t - ac.currentTime) * 1000 + 100);
  }
  function stopSound() {
    if (!playing) return;
    clearTimeout(playing.timer);
    playing.out.forEach((o) => { try { o.stop(); } catch (e) { /* already stopped */ } });
    if (playing.btn && playing.btn.isConnected) { playing.btn.classList.remove("playing"); playing.btn.textContent = "▶ Play"; }
    playing = null;
  }
  function bindPlay(scope) {
    scope.querySelectorAll("[data-play]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (playing && playing.btn === b) { stopSound(); return; }
      playPattern(b.dataset.play, b);
    }));
  }

  // ----- One big sound chart, grouped into families -----
  // Family: [title, rule, sound maker, when]. Row: [pattern, when, International, Inland, both, remember]
  // A row uses "both" when International and Inland mean the same thing.
  const CHART = [
    { n: 1, title: "SHORT blasts = steering talk", maker: "Whistle", when: "In sight of each other",
      rule: "Count the shorts: ONE to the right, TWO to the left, THREE in reverse, FIVE = \"Hey! What are you doing?\"",
      rows: [
        ["s", "Meeting, crossing or overtaking", "I AM turning to STARBOARD.", "I INTEND to leave you on my PORT side (pass port to port). She answers with 1 short.", "", "ONE = right / port-to-port"],
        ["ss", "Meeting, crossing or overtaking", "I AM turning to PORT.", "I INTEND to leave you on my STARBOARD side (pass starboard to starboard). She answers with 2 short.", "", "TWO = left / starboard-to-starboard"],
        ["sss", "Any time you back down", "", "", "I am operating ASTERN propulsion (backing).", "THREE in reverse"],
        ["sssss", "You don't understand the other vessel", "", "", "DANGER / DOUBT. Either vessel. International: MAY sound it. Inland: MUST in doubt in a narrow channel.", "FIVE = \"Hey! Hey! Hey! Hey! Hey!\""],
      ] },
    { n: 2, title: "ONE LONG blast = \"Here I come\"", maker: "Whistle", when: "Others can't see you yet",
      rule: "A single prolonged blast announces you around a bend or out of a dock. In fog it means a vessel moving (family 3).",
      rows: [
        ["L", "Nearing a blind bend", "", "", "Nearing a bend or obstruction where vessels may be hidden. Anyone who hears it answers with 1 prolonged.", "One long \"Hello?\" answered by one long \"Hello!\""],
        ["L", "Leaving a dock or berth", "Not a required signal.", "Power-driven vessel leaving a dock. Backing out? Add 3 short.", "", "One long \"bye-bye\""],
      ] },
    { n: 3, title: "FOG LADDER = start with LONG, add SHORTS", maker: "Whistle", when: "Fog, UNDERWAY · every 2 minutes",
      rule: "One long, moving along. Two long, going nowhere. Long-short-short, special case. One more short for the tow behind.",
      rows: [
        ["L", "Fog, underway", "", "", "Power-driven vessel MAKING WAY (moving through the water).", "1 long, moving along"],
        ["LL", "Fog, underway", "", "", "Power-driven vessel underway but STOPPED (dead in the water).", "2 long, going nowhere"],
        ["Lss", "Fog, underway (or at anchor for RAM and fishing)", "", "", "Special vessels: NUC, RAM, CBD (Intl only), SAILING, FISHING, TOWING or PUSHING. RAM and fishing keep this whistle even at ANCHOR.", "No Real Captain Sails Fishing Tugs"],
        ["Lsss", "Fog, being towed", "", "", "LAST manned vessel of a tow, sounded right after the tug's signal.", "One more short for the tow behind"],
        ["ssss", "Fog, pilot on duty", "", "", "PILOT vessel: 4 short added after her normal fog signal.", "Four beeps = pilot on watch"],
      ] },
    { n: 4, title: "TWO LONGS = \"May I pass?\"", maker: "Whistle", when: "Overtaking in a narrow channel, in sight",
      rule: "Two longs to ASK, then count the shorts for the side: 1 = your right, 2 = your left. Agree with Morse C: \"Certainly.\"",
      rows: [
        ["LLs", "Overtaking in a narrow channel", "\"I want to pass on your STARBOARD side.\"", "Not used. Inland uses 1 short instead.", "", "Two longs ask, 1 short = your right"],
        ["LLss", "Overtaking in a narrow channel", "\"I want to pass on your PORT side.\"", "Not used. Inland uses 2 short instead.", "", "Two longs ask, 2 shorts = your left"],
        ["LsLs", "Being overtaken, you agree", "\"I AGREE, go ahead.\" (Disagree? 5 short.)", "Not used. Inland agrees by sounding the SAME signal back.", "", "Morse C = \"Certainly\""],
      ] },
    { n: 5, title: "BELLS and GONGS = parked", maker: "Bell (+ gong 100 m+)", when: "Fog, ANCHORED or AGROUND · every 1 minute",
      rule: "Whistles = moving, BELLS = parked. Anchored = RING. Big ship = RING then BONG. Aground = ding-ding-ding, ring, ding-ding-ding.",
      rows: [
        ["r", "Fog, at anchor", "", "", "ANCHORED, under 100 m: ring the bell rapidly for 5 seconds.", "Anchored = RING"],
        ["rg", "Fog, at anchor", "", "", "ANCHORED, 100 m or more: bell FORWARD 5 s, then gong AFT 5 s.", "Big ship = RING then BONG"],
        ["dddrddd", "Fog, aground", "", "", "AGROUND: 3 separate strokes, rapid bell, 3 separate strokes (add the gong at 100 m+).", "Ding-ding-ding, ring, ding-ding-ding"],
        ["sLs", "Fog, at anchor, someone getting close", "", "", "Optional WHISTLE warning from an anchored vessel.", "Short-LONG-short = \"I'm Right here\""],
      ] },
    { n: 6, title: "NONSTOP = HELP", maker: "Any fog signal", when: "Distress, any time",
      rule: "A horn that never stops means distress.",
      rows: [["c", "Distress", "", "", "Continuous sounding of any fog-signal apparatus = DISTRESS.", "Nonstop noise = HELP"]] },
  ];

  function chartPattern(p) {
    return `<div class="chart-sig">${patternHTML(p, true)}<span class="chart-words">${esc(patternWords(p))}</span><button type="button" class="link-btn" data-play="${p}">▶ Play</button></div>`;
  }

  function learnSounds() {
    state = null; flash = null; sq = null; stopSound();
    const row = ([p, when, intl, inland, both, say]) => `
      <div class="chart-row">
        ${chartPattern(p)}
        <div class="chart-when">${esc(when)}</div>
        ${both
          ? `<div class="chart-cells"><div class="chart-cell both"><span class="cell-tag">Intl + Inland</span>${esc(both)}</div></div>`
          : `<div class="chart-cells two"><div class="chart-cell intl"><span class="cell-tag">International</span>${esc(intl)}</div><div class="chart-cell inland"><span class="cell-tag">Inland</span>${esc(inland)}</div></div>`}
        <div class="chart-say"><span class="label">Remember</span> ${esc(say)}</div>
      </div>`;
    const family = (f) => `
      <div class="fam-band" id="fam-${f.n}">
        <div class="fam-head"><span class="fam-num">${f.n}</span><h3>${esc(f.title)}</h3></div>
        <div class="fam-meta"><span class="cell-tag ${f.maker.startsWith("Bell") ? "bell" : ""}">${esc(f.maker)}</span><span>${esc(f.when)}</span></div>
        <p class="fam-rule">${esc(f.rule)}</p>
      </div>
      <div class="chart-rows">${f.rows.map(row).join("")}</div>`;

    root.innerHTML = `
      <div class="actions"><button class="btn" id="g-home">Back to game</button><button class="btn primary" id="s-quiz">Sound quiz</button></div>
      <section class="card chart big-chart">
        <h2>Sound signals chart</h2>
        <div class="quick">
          <div><b>Whistle</b><span>You're MOVING, or talking to a vessel you can see</span></div>
          <div><b>Bell / gong</b><span>You're PARKED (anchored or aground) in fog</span></div>
          <div><b>Every 2 min</b><span>Fog, underway</span></div>
          <div><b>Every 1 min</b><span>Fog, anchored or aground</span></div>
        </div>
        <div class="compare">
          <div class="compare-col intl"><span class="cell-tag">International</span><b>Says what you ARE DOING.</b><span>Only when you maneuver. Not answered. White light.</span></div>
          <div class="compare-col inland"><span class="cell-tag">Inland</span><b>Says what you INTEND.</b><span>Within ½ mile; the other vessel ANSWERS (same signal = agree, 5 short = no). Radio can replace it. White or yellow light.</span></div>
        </div>
        <p class="hint">Only families 1, 2 and 4 differ between International and Inland. Fog signals (3, 5) are the same everywhere.</p>
        <ol class="fam-index">${CHART.map((f) => `<li><a href="#fam-${f.n}" data-jump="fam-${f.n}">${patternHTML(f.rows[0][0])} <span>${esc(f.title)}</span></a></li>`).join("")}</ol>
        <div class="sound-key">
          <span>${patternHTML("s")} short ≈ 1 s</span><span>${patternHTML("L")} prolonged 4–6 s</span>
          <span>${patternHTML("d")} bell stroke</span><span>${patternHTML("r")} rapid bell 5 s</span><span>${patternHTML("g")} gong 5 s</span>
        </div>
        <p class="hint">▶ Play is sped up: a prolonged blast plays for 2 seconds.</p>
        ${CHART.map(family).join("")}
        <div class="fam-band">
          <div class="fam-head"><span class="fam-num">+</span><h3>Who carries what</h3></div>
          <div class="equip"><div><b>12 m+</b><span>Whistle</span></div><div><b>20 m+</b><span>+ Bell</span></div><div><b>100 m+</b><span>+ Gong</span></div></div>
          <p class="fam-rule">"Whistle at TWELVE, bell at TWENTY, gong at a HUNDRED."</p>
          <p class="hint">Under 12 m: any efficient sound every 2 minutes. Inland, under 20 m in a special anchorage: no fog signal needed.</p>
        </div>
      </section>`;
    root.querySelector("#g-home").addEventListener("click", () => { stopSound(); home(); });
    root.querySelector("#s-quiz").addEventListener("click", startSoundQuiz);
    root.querySelectorAll("[data-jump]").forEach((el) => el.addEventListener("click", (e) => {
      e.preventDefault();
      const t = root.querySelector("#" + el.dataset.jump);
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    bindPlay(root);
    window.scrollTo(0, 0);
  }

  // Sound quiz: hear (and see) a signal, pick what it means; or read a meaning, pick the signal.
  let sq = null;
  function soundRound() {
    for (let tries = 0; tries < 50; tries++) {
      const x = pick(SOUNDS);
      const others = shuffle(SOUNDS.filter((o) => o !== x && o.p !== x.p));
      const opts = [];
      const type = Math.random() < 0.6 ? "meaning" : "pattern";
      for (const o of others) {
        if (opts.length === 3) break;
        if (type === "meaning" && opts.some((y) => y.m === o.m)) continue;
        if (type === "pattern" && opts.some((y) => y.p === o.p)) continue;
        opts.push(o);
      }
      if (opts.length < 3) continue;
      const options = shuffle([x, ...opts]);
      return { x, type, options, answer: options.indexOf(x) };
    }
    return null;
  }
  function startSoundQuiz() {
    stopSound();
    const rounds = []; let last = null;
    while (rounds.length < 10) { const r = soundRound(); if (r && r.x !== last) { rounds.push(r); last = r.x; } }
    sq = { rounds, i: 0, picks: [], score: 0 };
    soundQuizRound();
  }
  function soundQuizRound() {
    const r = sq.rounds[sq.i], picked = sq.picks[sq.i], done = picked != null;
    const cls = (i) => "choice" + (done ? (i === r.answer ? " right" : i === picked ? " wrong" : "") : "");
    const body = r.type === "meaning"
      ? `<p class="question"><b>${esc(r.x.ctx)}.</b> You hear this signal. What does it mean?</p>
         <div class="sound-top center">${patternHTML(r.x.p, true)}<button type="button" class="btn" data-play="${r.x.p}">▶ Play</button></div>
         <div class="choices">${r.options.map((o, i) => `<button class="${cls(i)}" data-s="${i}" ${done ? "disabled" : ""}><span class="key">${"ABCD"[i]}</span><span class="txt">${esc(o.m)}</span></button>`).join("")}${notSureBtn(done, picked).replace('data-g="9"', 'data-s="9"')}</div>`
      : `<p class="question">Which signal means: <b>${esc(r.x.m)}</b> <span class="hint">(${esc(r.x.ctx)})</span></p>
         <div class="choices">${r.options.map((o, i) => `<button class="${cls(i)}" data-s="${i}" ${done ? "disabled" : ""}><span class="key">${"ABCD"[i]}</span><span class="txt">${patternHTML(o.p, true)} <span class="hint">${esc(patternWords(o.p))}</span></span></button>`).join("")}${notSureBtn(done, picked).replace('data-g="9"', 'data-s="9"')}</div>
`;
    const fb = done ? `<div class="feedback ${picked === r.answer ? "right" : "wrong"}" role="status">
        <strong>${picked === r.answer ? "Correct" : picked === 9 ? "Not sure · marked incorrect" : "Not quite"}</strong>
        <p>${patternHTML(r.x.p)} <b>${esc(patternWords(r.x.p))}</b> = ${esc(r.x.m)}</p>
        <p class="trick"><span class="label">Remember</span> ${esc(r.x.say)}</p>
      </div>` : "";
    root.innerHTML = `
      <div class="progress"><div class="progress-row"><span class="label">Sound ${sq.i + 1} of 10</span><span class="label">Score ${sq.score}</span></div>
        <div class="bar"><div style="width:${((sq.i + (done ? 1 : 0)) / 10) * 100}%"></div></div></div>
      <section class="card game-card">
        ${body}${fb}
        <div class="nav"><button class="btn ghost" id="s-quit">Quit</button>
          ${done ? `<button class="btn primary" id="s-next">${sq.i === 9 ? "See score" : "Next sound"}</button>` : ""}</div>
      </section>`;
    bindPlay(root);
    root.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => soundAnswer(Number(b.dataset.s))));
    root.querySelector("#s-quit").addEventListener("click", learnSounds);
    const nx = root.querySelector("#s-next"); if (nx) nx.addEventListener("click", soundNext);
    if (!done && r.type === "meaning") { const pb = root.querySelector("[data-play]"); if (pb) playPattern(r.x.p, pb); }
  }
  function soundAnswer(i) {
    if (!sq || sq.picks[sq.i] != null) return;
    stopSound();
    sq.picks[sq.i] = i;
    if (i === sq.rounds[sq.i].answer) sq.score++;
    soundQuizRound();
  }
  function soundNext() {
    if (!sq || sq.picks[sq.i] == null) return;
    stopSound();
    if (sq.i === 9) {
      const s = sq.score;
      root.innerHTML = `<section class="card"><h2>Sound quiz done</h2>
        <div class="score"><div class="big ${s >= 9 ? "pass" : "fail"}">${s}/10</div>
        <div class="meta"><span>${s === 10 ? "Perfect. You know your whistles." : s >= 7 ? "Good ear. Review the ones you missed." : "Keep listening. The Learn the sounds page helps."}</span></div></div>
        <div class="actions"><button class="btn primary" id="s-again">Play again</button><button class="btn" id="s-learn">Learn the sounds</button><button class="btn ghost" id="g-home">Game menu</button></div></section>`;
      sq = null;
      root.querySelector("#s-again").addEventListener("click", startSoundQuiz);
      root.querySelector("#s-learn").addEventListener("click", learnSounds);
      root.querySelector("#g-home").addEventListener("click", home);
      return;
    }
    sq.i++;
    soundQuizRound();
    window.scrollTo(0, 0);
  }

  function exit() { state = null; flash = null; sq = null; stopSound(); root = null; if (onExit) onExit(); }

  document.addEventListener("keydown", (e) => {
    if (sq && root && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const k = e.key.toUpperCase(), li = "ABCD".indexOf(k);
      if (li >= 0) { soundAnswer(li); e.preventDefault(); }
      else if (/^[1-4]$/.test(k)) { soundAnswer(Number(k) - 1); e.preventDefault(); }
      else if (k === "N") { soundAnswer(9); e.preventDefault(); }
      else if (e.key === "Enter") { soundNext(); e.preventDefault(); }
      else if (k === "P") { const b = root.querySelector("[data-play]"); if (b) b.click(); }
      return;
    }
    if (flash && root && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === " " || e.key === "Enter") {
        if (!flash.flipped) { flashFlip(); e.preventDefault(); }
        else if (e.key === "Enter") { flashMark(true); e.preventDefault(); }
        return;
      }
      if (e.key === "1") { flashMark(false); e.preventDefault(); return; }
      if (e.key === "2") { flashMark(true); e.preventDefault(); return; }
      return;
    }
    if (!state || !root || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    const li = "ABCD".indexOf(k);
    if (li >= 0) { answer(li); e.preventDefault(); return; }
    if (k === "N" || k === "5") { answer(9); e.preventDefault(); return; }
    if (/^[1-4]$/.test(k)) { answer(Number(k) - 1); e.preventDefault(); return; }
    if (e.key === "Enter" && state.picks[state.i] != null) { nextRound(); e.preventDefault(); }
  });

  window.LightsGame = {
    open(container, back) { root = container; onExit = back; home(); },
    preview(id, view) { const v = byId.get(id); return v ? picture(v, view || "ahead", { aria: v.name }) : ""; },
    // Exposed for checks.
    _sounds: SOUNDS, _soundRound: () => soundRound(),
    _vessels: VESSELS, _lightsFor: lightsFor, _signature: signature, _makeRound: makeRound,
  };
})();
