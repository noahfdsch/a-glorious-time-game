import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateLathe } from "@babylonjs/core/Meshes/Builders/latheBuilder";
import { CreateRibbon } from "@babylonjs/core/Meshes/Builders/ribbonBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { grotesk, signPainter, words, type Brush } from "./cafe";
import { dice, type Clay, type P3 } from "./clay";
import { along } from "./food";
import { dishes, kitchens, type Drink } from "./meal";

// Mooncove Coffee at the beach of Đà Nẵng: the counter, the card and the
// drinks on it. Seen from the guest: x to the right, y up, z away from her.
const top = 0.84,
  red = "a21b2e",
  dark = "4a2119",
  wood = "7a4527",
  steel = "b9bec1";
const round: [number, number][] = [
  [0, -1],
  [1, -1],
  [1, 1],
  [0, 1],
];

// ---------------------------------------------------------------- Drinks
type Recipe = {
  // Height of the glass, its radius below and above.
  h: number;
  low: number;
  wide: number;
  // Layers of the drink from the bottom to the top.
  layers: [number, string][];
  cream?: { color: string; thick: number };
  straw?: boolean;
  // The jelly cubes at the bottom of a freeze.
  jelly?: string;
  text: string;
  price: string;
};
export const recipes: Record<Drink, Recipe> = {
  icedGreen: {
    h: 0.25,
    low: 0.048,
    wide: 0.066,
    layers: [
      [0, "7fae3c"],
      [0.35, "93c04a"],
      [0.75, "a9d162"],
      [1, "c3e085"],
    ],
    jelly: "31471f",
    cream: { color: "fffaf0", thick: 0.058 },
    text: "Green tea, ice, jelly, cream cheese",
    price: "55K",
  },
  icedMulberry: {
    h: 0.25,
    low: 0.048,
    wide: 0.066,
    layers: [
      [0, "4c1036"],
      [0.3, "7d1b50"],
      [0.7, "b0376f"],
      [1, "d9709b"],
    ],
    jelly: "2c0a22",
    cream: { color: "fffaf0", thick: 0.058 },
    text: "Mulberries, ice, jelly, cream cheese",
    price: "55K",
  },
  eggCoffee: {
    h: 0.155,
    low: 0.05,
    wide: 0.062,
    layers: [
      [0, "2b140b"],
      [0.6, "3a1c0f"],
      [1, "5b3118"],
    ],
    cream: { color: "f7cf6d", thick: 0.062 },
    text: "Hot coffee, sweet egg cream, cocoa",
    price: "45K",
  },
  saltCoffee: {
    h: 0.195,
    low: 0.047,
    wide: 0.059,
    layers: [
      [0, "f3dfb9"],
      [0.24, "e9cda0"],
      [0.36, "8a5530"],
      [0.6, "5a2f18"],
      [1, "43200f"],
    ],
    cream: { color: "fffaf0", thick: 0.05 },
    text: "Coffee, milk, salted cream cheese",
    price: "39K",
  },
  phinCoffee: {
    h: 0.235,
    low: 0.046,
    wide: 0.062,
    layers: [
      [0, "d9ab74"],
      [0.3, "b97f4a"],
      [0.7, "8d5530"],
      [1, "6b3a1e"],
    ],
    straw: true,
    text: "Phin coffee, condensed milk, ice",
    price: "39K",
  },
  lotusTea: {
    h: 0.25,
    low: 0.048,
    wide: 0.066,
    layers: [
      [0, "c9781c"],
      [0.5, "dd9a30"],
      [1, "efc064"],
    ],
    cream: { color: "fff6e2", thick: 0.05 },
    text: "Oolong, lotus seeds, cream cheese",
    price: "55K",
  },
};
const radius = ({ h, low, wide }: Recipe, y: number) =>
  low + (wide - low) * Math.min(1, y / h);
// Where her lips touch the glass, or the straw.
export function lips(kind: Drink) {
  const r = recipes[kind];
  return r.straw
    ? { y: r.h + 0.105, near: 0.012 }
    : { y: r.h - 0.004, near: r.wide };
}
// Height of the drink and thickness of what lies on it, sip by sip.
function fill(kind: Drink, left: number) {
  const r = recipes[kind],
    share = left / dishes[kind].bites,
    cream = r.cream ? r.cream.thick * (0.4 + 0.6 * share) : 0;
  const full = r.h - 0.012 - (r.cream ? r.cream.thick * 0.55 : 0.012);
  return {
    share,
    cream,
    level: 0.012 + (full - 0.012) * (0.12 + 0.88 * share),
  };
}
const wave = (a: number) =>
  0.5 +
  0.22 * Math.sin(a * 3 + 0.6) +
  0.18 * Math.sin(a * 5 + 2) +
  0.1 * Math.sin(a * 8);

export function drink(kind: Drink) {
  const r = recipes[kind];
  return (c: Clay, left: number) => {
    const { share, cream, level } = fill(kind, left);
    const color = (y: number) => {
      const t = y / level;
      let shade = r.layers[0][1];
      for (const [from, next] of r.layers) if (t >= from) shade = next;
      return shade;
    };
    const smoothly = r.layers.length * 9;
    // The drink itself, a hair inside the glass. Slush is speckled with ice.
    c.lathe(
      r.layers[0][1],
      0,
      level / 2 + 0.006,
      0,
      2,
      level - 0.012,
      2,
      (t) => {
        if (t < 0.04) return [t * 25 * (radius(r, 0) - 0.004), -1];
        if (t > 0.96) return [(1 - t) * 25 * (radius(r, level) - 0.004), 1];
        const v = (t - 0.04) / 0.92;
        return [radius(r, v * level) - 0.004, v * 2 - 1];
      },
      {
        sides: 30,
        rings: Math.max(26, smoothly),
        shade: 0,
        paint: (v, a) => {
          const y = ((v + 1) / 2) * level;
          if (r.jelly) {
            // Cubes of jelly at the bottom.
            const cell = Math.sin(a * 7 + Math.floor(y / 0.014) * 1.9);
            if (y < 0.046 && cell > -0.25) return [r.jelly, 1];
            const ice = Math.sin(a * 13 + y * 190) * Math.sin(a * 6 - y * 260);
            return [color(y + 0.01 * Math.sin(a * 4)), ice > 0.55 ? 1.2 : 1.02];
          }
          return [color(y + 0.006 * Math.sin(a * 3 + 1)), 1.04];
        },
      },
    );
    if (cream) {
      // A thick cap. It runs down the inside of the glass in soft noses and
      // stands out over the rim as long as nobody has drunk from it.
      const base = level - 0.004,
        dome = 0.02 * share + 0.004,
        rows = 14,
        sides = 40;
      const wall = Array.from({ length: rows + 1 }, (_, j) =>
        Array.from({ length: sides + 1 }, (_, i): P3 => {
          const a = ((i % sides) / sides) * Math.PI * 2,
            low = base - 0.004 - 0.024 * wave(a) * (0.5 + 0.5 * share),
            y = low + (base + cream - low) * (j / rows),
            q = radius(r, y) - 0.0022;
          return [Math.cos(a) * q, y, Math.sin(a) * q];
        }),
      );
      const paint = r.cream!.color;
      c.sheet(
        wall,
        () => [paint, 1.06],
        (p) => [p[0], 0, p[2]],
      );
      const lid = Array.from({ length: 13 }, (_, j) =>
        Array.from({ length: sides + 1 }, (_, i): P3 => {
          const a = ((i % sides) / sides) * Math.PI * 2,
            k = 1 - j / 12,
            q = (radius(r, base + cream) - 0.0022) * k;
          const swirl =
            0.0035 * share * Math.sin(a * 2 + k * 11) * Math.sin(Math.PI * k);
          return [
            Math.cos(a) * q,
            base + cream + dome * Math.sqrt(1 - k * k) + swirl,
            Math.sin(a) * q,
          ];
        }),
      );
      c.sheet(
        lid,
        () => [paint, 1.08],
        () => [0, 1, 0],
      );
      toppings(c, kind, base + cream, dome, radius(r, base + cream), share);
    } else {
      // Ice cubes look out of the coffee.
      for (let i = 0; i < 5; i++) {
        const a = i * 2.2 + 0.4,
          q = i ? 0.026 : 0;
        c.box(
          "f6ead9",
          Math.cos(a) * q,
          level + 0.004 - (i % 2) * 0.006,
          Math.sin(a) * q,
          0.03,
          0.03,
          0.03,
          {
            yaw: a,
            pitch: 0.35 * Math.sin(i * 3),
            roll: 0.3,
            soft: 0.005,
          },
        );
      }
    }
    if (r.straw)
      c.sweep(
        (t) => [0, 0.02 + t * (r.h + 0.09), 0.02 - 0.034 * t],
        () => [0.0065, 0.0065],
        (t, b) => [Math.sin(t * 60 + b) > 0.2 ? "d8263a" : "fff6e6", 1.08],
        { rings: 40, sides: 10 },
      );
    // The red band with the lettering is printed on the glass, see glasses().
    c.lathe(
      "f7efe2",
      0,
      0.004,
      0,
      r.low * 2 + 0.004,
      0.008,
      r.low * 2 + 0.004,
      along(round),
      {
        sides: 30,
        rings: 6,
      },
    );
  };
}
// Tea powder, cocoa and coffee, sprinkled over the cream.
const dust: Partial<Record<Drink, string[]>> = {
  icedGreen: ["7fae3c", "93c04a", "6b9a2e"],
  eggCoffee: ["7a431d", "93562a", "5f3216"],
  saltCoffee: ["b98a5a", "a37245", "c9a06c"],
};
function toppings(
  c: Clay,
  kind: Drink,
  edge: number,
  dome: number,
  wide: number,
  share: number,
) {
  const y = edge + dome,
    colors = dust[kind];
  if (colors) {
    const roll = dice(kind.length, 3);
    for (let i = 0; i < 80; i++) {
      const k = 0.8 * Math.sqrt(roll()),
        a = roll() * Math.PI * 2,
        size = 0.003 + 0.0045 * roll();
      c.ball(
        colors[i % 3],
        Math.cos(a) * k * wide,
        edge + dome * Math.sqrt(1 - k * k) + 0.0006,
        Math.sin(a) * k * wide,
        size,
        0.0022,
        size,
        { sides: 6, rings: 4 },
      );
    }
  }
  if (kind === "icedMulberry" && share > 0.4)
    for (const [x, z, a] of [
      [-0.016, -0.012, 0.4],
      [0.019, -0.002, 2.1],
      [-0.002, 0.021, 3.9],
    ].slice(0, share > 0.7 ? 3 : 1)) {
      for (let i = 0; i < 16; i++) {
        const t = (i + 0.5) / 16,
          q = 0.0095 * Math.sin(Math.PI * t) ** 0.6,
          b = i * 2.4,
          s = (t - 0.5) * 0.034;
        c.ball(
          i % 3 ? "3c0c33" : "6b1748",
          x + s * Math.cos(a) - Math.cos(b) * q * Math.sin(a),
          y + 0.004 + Math.sin(b) * q,
          z + s * Math.sin(a) + Math.cos(b) * q * Math.cos(a),
          0.0115,
          0.0115,
          0.0115,
          { sides: 8, rings: 6 },
        );
      }
      c.beam(
        "6f9a3a",
        [x + 0.016 * Math.cos(a), y + 0.005, z + 0.016 * Math.sin(a)],
        [x + 0.028 * Math.cos(a), y + 0.014, z + 0.028 * Math.sin(a)],
        0.003,
      );
    }
  if (kind === "eggCoffee" && share > 0.4)
    for (const [x, z, a] of [
      [-0.008, -0.004, 0.5],
      [0.012, 0.006, 1.7],
    ]) {
      c.ball("3a1c0f", x, y + 0.002, z, 0.024, 0.01, 0.015, {
        yaw: a,
        sides: 12,
        rings: 8,
      });
      c.ball("6b3a1e", x, y + 0.0068, z, 0.022, 0.0018, 0.0022, {
        yaw: a,
        sides: 8,
        rings: 5,
      });
    }
  if (kind === "saltCoffee")
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        q = 0.034 * Math.sqrt(i / 14);
      c.box(
        "ffffff",
        Math.cos(a) * q,
        y - 0.004 * (i / 14) + 0.001,
        Math.sin(a) * q,
        0.004,
        0.004,
        0.004,
        { yaw: a, soft: 0 },
      );
    }
  if (kind === "lotusTea" && share > 0.4)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.3;
      c.ball(
        "f3dca0",
        Math.cos(a) * 0.02,
        y + 0.002,
        Math.sin(a) * 0.02,
        0.016,
        0.013,
        0.013,
        { yaw: a, sides: 10, rings: 7 },
      );
      c.ball(
        "8fae4e",
        Math.cos(a) * 0.027,
        y + 0.004,
        Math.sin(a) * 0.027,
        0.004,
        0.004,
        0.004,
      );
    }
}
// Clear glass around the drinks, the same for the counter and for her hand.
export function glasses(scene: Scene) {
  const clear = new StandardMaterial("Becher", scene);
  clear.diffuseColor = new Color3(0.95, 0.98, 1);
  clear.emissiveColor = new Color3(0.3, 0.31, 0.32);
  clear.specularColor = new Color3(0.8, 0.8, 0.8);
  clear.specularPower = 90;
  clear.alpha = 0.2;
  clear.backFaceCulling = false;
  const { paint } = signPainter(scene);
  const print = paint("Mooncove Becher", 0.5, 0.5, seal, 0.55);
  (print.diffuseTexture as { hasAlpha: boolean }).hasAlpha = true;
  return (kind: Drink, parent: TransformNode) => {
    const r = recipes[kind];
    const shape = [
      new Vector3(r.low, 0, 0),
      new Vector3(r.wide, r.h, 0),
      new Vector3(r.wide + 0.0035, r.h + 0.001, 0),
      new Vector3(r.wide + 0.0035, r.h - 0.006, 0),
      new Vector3(r.wide - 0.0005, r.h - 0.007, 0),
    ];
    const glass = CreateLathe("Becher", { shape, tessellation: 40 }, scene);
    glass.material = clear;
    glass.parent = parent;
    glass.isPickable = false;
    glass.addLODLevel(30, null);
    // The guest sees the front of the glass, the camera at her side the back.
    for (const s of [-1, 1]) {
      const w = r.low * 1.05,
        y = r.h * 0.42,
        plate = seals(
          scene,
          w,
          (dx) => {
            const q = radius(r, y) + 0.0012;
            return Math.sqrt(Math.max(0, q * q - dx * dx));
          },
          (r.wide - r.low) / r.h,
        );
      plate.material = print;
      plate.position.y = y;
      plate.rotation.y = s > 0 ? Math.PI : 0;
      plate.parent = parent;
      plate.isPickable = false;
      plate.addLODLevel(20, null);
    }
  };
}
// A small square bent around the glass, facing the guest.
function seals(
  scene: Scene,
  w: number,
  out: (dx: number) => number,
  slope: number,
) {
  const n = 12;
  const path = (y: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const dx = (i / n - 0.5) * w;
      return new Vector3(dx, y, -out(dx) - slope * y);
    });
  return CreateRibbon(
    "Siegel",
    { pathArray: [path(-w / 2), path(w / 2)], sideOrientation: 2 },
    scene,
  );
}
function seal(g: Brush, w: number, h: number) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#a21b2e";
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#fff4dc";
  g.lineWidth = w * 0.025;
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
  g.stroke();
  // A crescent over the waves, above the name.
  g.fillStyle = "#fff4dc";
  g.beginPath();
  g.arc(w * 0.5, h * 0.28, w * 0.12, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#a21b2e";
  g.beginPath();
  g.arc(w * 0.55, h * 0.25, w * 0.1, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.24, h * 0.45);
  for (const i of [0, 1, 2])
    g.quadraticCurveTo(
      w * (0.24 + i * 0.173 + 0.087),
      h * (i % 2 ? 0.51 : 0.39),
      w * (0.24 + (i + 1) * 0.173),
      h * 0.45,
    );
  g.strokeStyle = g.fillStyle = "#fff4dc";
  g.stroke();
  words(g, "MOONCOVE", w / 2, h * 0.58, w * 0.7, h * 0.14, `800 * ${grotesk}`);
  words(g, "COFFEE", w / 2, h * 0.71, w * 0.42, h * 0.1, `700 * ${grotesk}`);
}

// ---------------------------------------------------------------- Counter
export const card = { w: 1.56, h: 0.6, y: 1.36, z: 0.46, tilt: 0.1 };
export function counter(c: Clay) {
  c.box(dark, 0, 0.4, 0, 2.62, 0.8, 1.24, { soft: 0.03 });
  c.box("d9c3a2", 0, top - 0.025, 0, 2.7, 0.05, 1.35, { soft: 0.015 });
  c.box(red, 0, top - 0.085, -0.63, 2.62, 0.07, 0.03, { soft: 0.01 });
  // Wooden slats at the front, free in the middle for the round sign.
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.096;
    if (Math.abs(x) > 0.3)
      c.box(i % 3 ? wood : "8a5231", x, 0.38, -0.632, 0.062, 0.68, 0.03, {
        soft: 0.008,
      });
  }
  c.lathe("fff4dc", 0, 0.4, -0.63, 0.56, 0.04, 0.56, along(round), {
    pitch: Math.PI / 2,
    sides: 40,
    rings: 6,
  });

  // The card stands on two feet behind the drinks.
  for (const x of [-0.6, 0.6]) {
    c.beam(
      wood,
      [x, top, card.z + 0.05],
      [x, card.y - card.h / 2 + 0.04, card.z + 0.02],
      0.045,
    );
    c.box(wood, x, top + 0.012, card.z + 0.04, 0.09, 0.024, 0.2, {
      soft: 0.006,
    });
  }
  c.box(wood, 0, card.y, card.z + 0.022, card.w + 0.07, card.h + 0.07, 0.03, {
    pitch: card.tilt,
    soft: 0.01,
  });

  // Espresso machine on the left.
  const mx = -1.04,
    mz = 0.2;
  c.box(red, mx, top + 0.21, mz + 0.05, 0.44, 0.3, 0.36, { soft: 0.035 });
  c.box(steel, mx, top + 0.03, mz - 0.02, 0.46, 0.06, 0.48, { soft: 0.015 });
  c.box(steel, mx, top + 0.375, mz + 0.03, 0.46, 0.03, 0.42, { soft: 0.01 });
  c.box("2a2524", mx, top + 0.067, mz - 0.14, 0.38, 0.012, 0.18, { soft: 0 });
  for (const s of [-1, 1]) {
    c.lathe(
      steel,
      mx + s * 0.1,
      top + 0.22,
      mz - 0.17,
      0.08,
      0.05,
      0.08,
      along(round),
      { sides: 18, rings: 6 },
    );
    c.beam(
      "2a2524",
      [mx + s * 0.1, top + 0.2, mz - 0.2],
      [mx + s * 0.1, top + 0.18, mz - 0.33],
      0.022,
    );
    c.lathe(
      "fff7ea",
      mx + s * 0.1,
      top + 0.1,
      mz - 0.16,
      0.07,
      0.06,
      0.07,
      along(round),
      { sides: 18, rings: 6 },
    );
  }
  for (let i = 0; i < 6; i++)
    c.lathe(
      "fff7ea",
      mx - 0.14 + (i % 3) * 0.14,
      top + 0.42,
      mz - 0.02 + Math.floor(i / 3) * 0.13,
      0.085,
      0.06,
      0.085,
      along(round),
      { sides: 18, rings: 6 },
    );

  // Phin filters drip into glasses, the way coffee is made here.
  for (const [x, z] of [
    [1.0, 0.34],
    [1.18, 0.22],
  ]) {
    c.lathe("5a2f18", x, top + 0.04, z, 0.075, 0.06, 0.075, along(round), {
      sides: 20,
      rings: 6,
    });
    c.lathe("eedcc0", x, top + 0.018, z, 0.079, 0.026, 0.079, along(round), {
      sides: 20,
      rings: 6,
    });
    c.beam("5a2f18", [x, top + 0.07, z], [x, top + 0.13, z], 0.004);
    c.lathe(steel, x, top + 0.132, z, 0.13, 0.01, 0.13, along(round), {
      sides: 24,
      rings: 6,
    });
    c.lathe(steel, x, top + 0.18, z, 0.085, 0.09, 0.085, along(round), {
      sides: 24,
      rings: 6,
    });
    c.lathe("8f979b", x, top + 0.232, z, 0.092, 0.014, 0.092, along(round), {
      sides: 24,
      rings: 6,
    });
    c.ball("8f979b", x, top + 0.247, z, 0.02, 0.02, 0.02, {
      sides: 10,
      rings: 7,
    });
  }
  // A big bowl of cream cheese with a spoon in it.
  const bx = 1.06,
    bz = -0.22;
  c.lathe(
    red,
    bx,
    top + 0.065,
    bz,
    0.27,
    0.13,
    0.27,
    along([
      [0.45, -1],
      [0.62, -0.92],
      [0.92, -0.2],
      [1, 1],
      [0.93, 1],
      [0.9, 0.6],
      [0, 0.6],
    ]),
    { sides: 32, rings: 26 },
  );
  for (const [x, y, z, w, h] of [
    [0, 0.112, 0, 0.24, 0.05],
    [0.02, 0.138, 0.01, 0.17, 0.055],
    [0.008, 0.166, 0.004, 0.1, 0.05],
    [0.0, 0.19, 0.0, 0.04, 0.036],
  ])
    c.ball("fffaf0", bx + x, top + y, bz + z, w, h, w, {
      sides: 24,
      rings: 12,
      lump: 0.08,
    });
  c.beam(
    steel,
    [bx + 0.06, top + 0.12, bz - 0.02],
    [bx + 0.18, top + 0.27, bz + 0.03],
    0.014,
  );
  // Mulberries and tea powder show what is in the freezes.
  c.lathe(
    "fbf7ee",
    -1.06,
    top + 0.03,
    -0.33,
    0.22,
    0.06,
    0.22,
    along([
      [0.55, -1],
      [0.8, -0.6],
      [1, 1],
      [0.94, 1],
      [0.7, -0.3],
      [0, -0.3],
    ]),
    { sides: 26, rings: 20 },
  );
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      q = 0.078 * Math.sqrt((i % 18) / 18);
    c.ball(
      i % 4 ? "3c0c33" : "6b1748",
      -1.06 + Math.cos(a) * q,
      top + 0.05 + (i > 17 ? 0.018 : 0),
      -0.33 + Math.sin(a) * q,
      0.036,
      0.026,
      0.026,
      {
        yaw: a,
        lump: 0.3,
        sides: 9,
        rings: 6,
      },
    );
  }
  // Coasters for the six drinks.
  for (const x of rows)
    c.lathe("8a5231", x, top + 0.004, shelf, 0.17, 0.008, 0.17, along(round), {
      sides: 28,
      rings: 6,
    });
  // Lamps above the counter.
  for (const x of [-0.75, 0, 0.75]) {
    c.beam("2a2524", [x, 2.75, -0.1], [x, 2.36, -0.1], 0.012);
    c.lathe(
      red,
      x,
      2.3,
      -0.1,
      0.26,
      0.16,
      0.26,
      along([
        [0.16, 1],
        [0.3, 0.8],
        [0.85, -0.3],
        [1, -1],
        [0.93, -1],
        [0.75, -0.2],
        [0, 0.5],
      ]),
      { sides: 28, rings: 24 },
    );
    c.ball("ffb448", x, 2.25, -0.1, 0.1, 0.1, 0.1, { sides: 14, rings: 9 });
  }
}
// Drinks in a row on the counter, each below its own column of the card.
export const pitch = 0.235,
  shelf = 0.08;
const rows = Array.from({ length: 6 }, (_, i) => (i - 2.5) * pitch);

// ------------------------------------------------------------------- Card
const english = (kind: Drink) =>
  kitchens.flatMap((k) => k.offers).find((o) => o.dish === kind)!.english!;
const column = (i: number) => ({ x: 0.022 + i * 0.1595, w: 0.1585 });
function menu(kinds: Drink[]) {
  return (g: Brush, w: number, h: number) => {
    g.fillStyle = "#7d1424";
    g.fillRect(0, 0, w, h);
    const glow = g.createLinearGradient(0, 0, 0, h);
    glow.addColorStop(0, "#b3203599");
    glow.addColorStop(1, "#4d0b1699");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff4dc";
    words(
      g,
      "MOONCOVE COFFEE",
      w * 0.5,
      h * 0.11,
      w * 0.5,
      h * 0.12,
      `800 * ${grotesk}`,
    );
    g.textAlign = "left";
    words(
      g,
      "THỰC ĐƠN",
      w * 0.13,
      h * 0.11,
      w * 0.18,
      h * 0.07,
      `700 * ${grotesk}`,
    );
    words(
      g,
      "MENU",
      w * 0.87,
      h * 0.11,
      w * 0.18,
      h * 0.07,
      `700 * ${grotesk}`,
    );
    kinds.forEach((kind, i) => {
      const r = recipes[kind],
        x = column(i).x * w,
        cw = column(i).w * w,
        mid = x + cw / 2;
      g.fillStyle = "#fff8ea";
      g.beginPath();
      g.roundRect(x + cw * 0.03, h * 0.215, cw * 0.94, h * 0.745, h * 0.03);
      g.fill();
      picture(g, kind, mid, h * 0.48, h * 0.24);
      g.fillStyle = "#a21b2e";
      words(
        g,
        dishes[kind].name.toUpperCase(),
        mid,
        h * 0.545,
        cw * 0.82,
        h * 0.064,
        `800 * ${grotesk}`,
      );
      g.fillStyle = "#4a2119";
      words(
        g,
        english(kind),
        mid,
        h * 0.61,
        cw * 0.82,
        h * 0.05,
        `800 * ${grotesk}`,
      );
      g.fillStyle = "#4a2119";
      const lines = [""];
      g.font = `500 ${h * 0.043}px ${grotesk}`;
      for (const word of r.text.split(" ")) {
        const longer = (lines[lines.length - 1] + " " + word).trim();
        if (g.measureText(longer).width > cw * 0.86) lines.push(word);
        else lines[lines.length - 1] = longer;
      }
      lines.forEach((line, k) => {
        g.textAlign = "center";
        g.font = `500 ${h * 0.043}px ${grotesk}`;
        g.fillText(line, mid, h * (0.68 + k * 0.05));
      });
      g.fillStyle = "#a21b2e";
      words(
        g,
        r.price,
        mid,
        h * 0.905,
        cw * 0.6,
        h * 0.085,
        `800 * ${grotesk}`,
      );
    });
  };
}
// The same recipe once more as a small picture.
function picture(g: Brush, kind: Drink, x: number, y: number, size: number) {
  const r = recipes[kind],
    k = size / 0.27,
    at = (v: number) => y - v * k,
    { cream, level } = fill(kind, dishes[kind].bites);
  const band = (from: number, to: number, color: string) => {
    const a = radius(r, from) * k,
      b = radius(r, to) * k;
    g.fillStyle = "#" + color;
    g.beginPath();
    g.moveTo(x - a, at(from));
    g.lineTo(x - b, at(to));
    g.lineTo(x + b, at(to));
    g.lineTo(x + a, at(from));
    g.fill();
  };
  g.fillStyle = "#4a211922";
  g.beginPath();
  g.ellipse(x, y, r.wide * k * 1.25, k * 0.012, 0, 0, Math.PI * 2);
  g.fill();
  r.layers.forEach(([from, color], i) =>
    band(from * level, (r.layers[i + 1]?.[0] ?? 1) * level, color),
  );
  if (r.jelly)
    for (let i = 0; i < 12; i++) {
      g.fillStyle = "#" + r.jelly;
      g.fillRect(
        x + ((i % 4) - 2) * 0.022 * k,
        at(0.018 + Math.floor(i / 4) * 0.015),
        0.014 * k,
        0.012 * k,
      );
    }
  if (cream) {
    band(level - 0.006, level + cream, r.cream!.color);
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const q = radius(r, level) * k;
      g.ellipse(
        x + (i - 2) * q * 0.4,
        at(level - 0.004),
        q * 0.2,
        k * (0.01 + 0.008 * (i % 2)),
        0,
        0,
        Math.PI * 2,
      );
    }
    g.fill();
    const q = radius(r, level + cream) * k;
    g.beginPath();
    g.ellipse(x, at(level + cream), q, k * 0.022, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#0001";
    g.stroke();
    const dots: Partial<Record<Drink, string>> = {
      icedGreen: "#7fae3c",
      icedMulberry: "#4c1036",
      eggCoffee: "#7a431d",
      saltCoffee: "#c9a06c",
      lotusTea: "#dcb968",
    };
    g.fillStyle = dots[kind]!;
    const berries = kind === "icedMulberry" || kind === "lotusTea";
    for (let i = 0; i < (berries ? 5 : 22); i++) {
      const a = i * 2.4,
        e = Math.sqrt(i / (berries ? 6 : 24)) * 0.8;
      g.beginPath();
      g.arc(
        x + Math.cos(a) * q * e,
        at(level + cream + 0.004) + Math.sin(a) * k * 0.014 * e,
        k * (berries ? 0.008 : 0.0028),
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  }
  if (r.straw) {
    g.strokeStyle = "#d8263a";
    g.lineWidth = k * 0.013;
    g.beginPath();
    g.moveTo(x + 0.004 * k, at(level));
    g.lineTo(x + 0.024 * k, at(r.h + 0.05));
    g.stroke();
  }
  g.strokeStyle = "#8a6a5a66";
  g.lineWidth = k * 0.0035;
  g.beginPath();
  g.moveTo(x - r.wide * k, at(r.h));
  g.lineTo(x - r.low * k, at(0));
  g.lineTo(x + r.low * k, at(0));
  g.lineTo(x + r.wide * k, at(r.h));
  g.stroke();
}
export function signs(scene: Scene, root: TransformNode, kinds: Drink[]) {
  const { paint, panel } = signPainter(scene);
  const place = (mesh: Mesh) => {
    mesh.unfreezeWorldMatrix();
    mesh.parent = root;
    return mesh;
  };
  place(
    panel(
      "Karte Mooncove",
      [0, card.y, card.z + 0.004],
      card.w,
      card.h,
      paint("Karte Mooncove", card.w * 3.4, card.h * 3.4, menu(kinds), 0.62),
      [card.tilt, 0, 0],
    ),
  );
  const front = place(
    panel("Siegel Theke", [0, 0.4, -0.654], 0.54, 0.54, seal, [0, 0, 0], 0.5),
  );
  (front.material as StandardMaterial).diffuseTexture!.hasAlpha = true;
  const label = place(
    panel(
      "Schild Cream Cheese",
      [1.06, top + 0.05, -0.375],
      0.24,
      0.085,
      (g, w, h) => {
        g.fillStyle = "#fff8ea";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#a21b2e";
        g.lineWidth = h * 0.07;
        g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
        g.fillStyle = "#a21b2e";
        words(
          g,
          "Cream Cheese ♥",
          w / 2,
          h * 0.53,
          w * 0.86,
          h * 0.5,
          "italic 900 * Georgia,serif",
        );
      },
      [0.35, 0, 0],
      0.55,
    ),
  );
  label.addLODLevel(20, null);
  // Frame around the chosen column.
  const { w } = column(0),
    mark = place(
      panel(
        "Auswahl Mooncove",
        [0, 0, 0],
        w * card.w,
        card.h * 0.775,
        (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.strokeStyle = "#f5b52e";
          g.lineWidth = w * 0.06;
          g.lineJoin = "round";
          g.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
        },
        [card.tilt, 0, 0],
        0.8,
      ),
    );
  (mark.material as StandardMaterial).diffuseTexture!.hasAlpha = true;
  return (i: number | undefined) => {
    mark.setEnabled(i !== undefined);
    if (i === undefined) return;
    const { x, w } = column(i),
      down = -0.0875 * card.h;
    mark.position.set(
      (x + w / 2 - 0.5) * card.w,
      card.y + down * Math.cos(card.tilt),
      card.z - 0.002 + down * Math.sin(card.tilt),
    );
  };
}
