import {
  bank,
  region,
  home,
  type HomeLayer,
  paddy,
  bridgeRise,
  lookout,
  cave,
  loungers,
  tower,
  riverRock,
  mooncove,
  skyGlobe,
  umbrellas,
} from "./land.ts";
import type { Block } from "./motion.ts";
import type { House } from "./facades.ts";

// Two straight rows of three stalls with an open lane in between.
export const standRows = { west: -6.3, east: 3.4, rows: [95, 99, 103] };
export const stalls = [
  {
    x: -3.2,
    z: 12,
    side: 1,
    title: "Obst",
    action: "Äpfel ansehen",
    reply: "Die Äpfel duften süß und frisch.",
    color: "bb5340",
  },
  {
    x: -5.8,
    z: 71,
    side: 1,
    title: "Coffee",
    action: "Latte macchiato holen",
    reply: "Ein warmer Latte macchiato für den Spaziergang.",
    color: "267363",
  },
  {
    x: standRows.west,
    z: standRows.rows[0],
    side: 1,
    title: "Comics",
    action: "Comics genauer ansehen",
    reply: "Sheriff George und die Mopsgeschichten.",
    color: "4374a0",
  },
  {
    x: standRows.east,
    z: standRows.rows[1],
    side: -1,
    title: "Kleidung",
    action: "Weste ansehen",
    reply: "Eine weiche Weste mit großen Taschen.",
    color: "9d5778",
  },
  {
    x: standRows.east,
    z: standRows.rows[0],
    side: -1,
    title: "Shawarma",
    action: "Shawarma aussuchen",
    reply: "Chicken oder Steak, frisch vom Spieß. Auch als XXL.",
    color: "e5ab1c",
  },
  {
    x: standRows.west,
    z: standRows.rows[2],
    side: 1,
    title: "Schmuck",
    action: "Schmuck genauer ansehen",
    reply: "Ringe, Ketten und Armreife aus Silber.",
    color: "2f6f73",
  },
  {
    x: 176.8,
    z: 125,
    side: 1,
    title: "Bún chả",
    action: "Eine Schüssel Bún chả essen",
    reply: "Gegrilltes Schweinefleisch, Reisnudeln und frische Kräuter.",
    color: "bb5340",
  },
  {
    ...mooncove,
    side: 1,
    title: "Mooncove Coffee",
    action: "Eiskaffee kaufen",
    reply: "Dein vietnamesischer Eiskaffee ist fertig!",
    color: "a92032",
  },
  {
    x: -5.6,
    z: 132,
    side: 1,
    title: "Crêpes & Panini",
    action: "Crêpe oder Panini aussuchen",
    reply: "Crêpes mit Condensed Milk und Panini frisch vom Grill.",
    color: "3f6296",
  },
];
// The draft draws these stands with everything on them in src/kitchen.ts.
export const cooking = [
  "Shawarma",
  "Bún chả",
  "Mooncove Coffee",
  "Crêpes & Panini",
];
// Entrance of the flea market, left of Nokomi so that its front does not hide
// it. The right post leaves the straight way at x = 0 free.
export const gate = { x: -2.7, z: 91.85, half: 3.5 };
// The flea market stalls carry no signs, their goods speak for themselves.
export const shopSigns: [string, number, number, number, string, number][] = [
  ["COFFEE", -3.8, 71.98, 3.04, "242333", 4.1],
  ["MOONCOVE COFFEE", mooncove.x + 0.46, mooncove.z, 3.32, "a21b2e", 6.6],
  ["NOKOMI", 3.78, 82.04, 3.23, "24548b", 3.05],
  ["FLOHMARKT", gate.x, gate.z, 3.3, "593951", 6.6],
  ["Hügel →", 8.6, 78.91, 1.9, "245945", 2.15],
  ["Aussicht →", 62.8, 78, 2, "245945", 3],
  ["Hội An ↖", 61, 84.5, 2, "245945", 2.7],
  ["BÚN CHẢ", 177.26, 125, 2.98, "a34926", 2.5],
];
// Nokomi in the draft: the corner towards the café is cut off for the entrance.
export const corner = {
  west: 2,
  east: 10,
  south: 83,
  north: 91,
  cut: 2.6,
  door: 1.9,
  // High tables for two around an open entrance. On the left the row at the
  // windows, then a narrow aisle and a wall that runs through to the back.
  // chairs are offsets from the middle, along z or along x.
  top: 1,
  small: [
    { x: 2.72, z: 87.2, w: 0.7, d: 0.84, chairs: [-0.7, 0.7], alongX: false },
    { x: 2.72, z: 89.62, w: 0.7, d: 0.7, chairs: [-0.68, 0.66], alongX: false },
    { x: 4.77, z: 86.4, w: 0.7, d: 0.8, chairs: [-0.7, 0.7], alongX: false },
    { x: 4.77, z: 88.5, w: 0.7, d: 0.8, chairs: [-0.7, 0.7], alongX: false },
    { x: 5.73, z: 87, w: 0.9, d: 0.8, chairs: [-0.7, 0.7], alongX: false },
    { x: 7.7, z: 83.56, w: 0.84, d: 0.66, chairs: [-0.7, 0.7], alongX: true },
    { x: 9.1, z: 85.7, w: 1.1, d: 0.74, chairs: [-0.68, 0.68], alongX: false },
    { x: 9.1, z: 88, w: 1.1, d: 0.74, chairs: [-0.68, 0.68], alongX: false },
  ],
  divider: { x: 5.2, z: 88.19, w: 0.16, d: 5.4, h: 3.3 },
  // Her chair at the big window, which is on her right.
  seat: { x: 2.72, z: 87.9 },
  counter: { x: 6.95, z: 89.85, w: 3.3, d: 0.6, h: 1.02 },
  // Beer tables outside. benches are offsets across the table.
  tables: [
    { x: 6.05, z: 81.75, long: 1.5, alongX: true, benches: [-0.52, 0.52] },
    { x: 7.85, z: 81.75, long: 1.5, alongX: true, benches: [-0.52, 0.52] },
    { x: 1.35, z: 88.1, long: 1.7, alongX: false, benches: [-0.48] },
  ],
};
// Obstacles of the corner building. The slanted wall is made of small steps.
function cornerBlocks(): Block[] {
  const { west, east, south, north, cut, door } = corner;
  const wall = (
    x: number,
    z: number,
    w: number,
    d: number,
    h = 3.3,
    base = 0,
  ) => ({
    x,
    z,
    w,
    d,
    h,
    base,
  });
  const mx = (west + east) / 2,
    mz = (south + north) / 2;
  const slope = Math.SQRT1_2,
    half = cut * slope;
  const along = (u: number, size: number, h?: number, base?: number) =>
    wall(
      west + cut / 2 + u * slope,
      south + cut / 2 - u * slope,
      size,
      size,
      h,
      base,
    );
  return [
    wall((west + cut + east) / 2, south, east - west - cut, 0.24),
    wall(west, (south + cut + north) / 2, 0.24, north - south - cut),
    wall(mx, north, east - west, 0.24),
    wall(east, mz, 0.24, north - south),
    ...[-1, 1].flatMap((s) =>
      [0, 1, 2, 3].map((i) =>
        along(s * (door / 2 + 0.13 + (i / 3) * (half - door / 2 - 0.13)), 0.26),
      ),
    ),
    ...[-0.6, 0, 0.6].map((u) => along(u, 0.44, 0.7, 2.6)),
    // Upper floors, only for the camera.
    wall(mx, mz, 8.6, 8.6, 5.6, 3.3),
    wall(
      corner.divider.x,
      corner.divider.z,
      corner.divider.w,
      corner.divider.d,
      corner.divider.h,
    ),
    // Chairs block as wide as their table, so that she slides past them.
    ...corner.small.flatMap(({ x, z, w, d, chairs, alongX }) => [
      wall(x, z, w, d, corner.top + 0.02),
      ...chairs.map((o) =>
        wall(
          x + (alongX ? o : 0),
          z + (alongX ? 0 : o),
          alongX ? 0.42 : w,
          alongX ? d : 0.42,
          1.06,
        ),
      ),
    ]),
    wall(
      corner.counter.x,
      corner.counter.z,
      corner.counter.w,
      corner.counter.d,
      corner.counter.h,
    ),
    ...corner.tables.map(({ x, z, long, alongX, benches }) => {
      const low = Math.min(-0.25, ...benches.map((b) => b - 0.13)),
        high = Math.max(0.25, ...benches.map((b) => b + 0.13)),
        o = (low + high) / 2;
      return alongX
        ? wall(x, z + o, long, high - low, 0.76)
        : wall(x + o, z, high - low, long, 0.76);
    }),
  ];
}
// What hangs above her head in the draft without a piece of its own. It stops
// only the camera.
const overhead: Block[] = [
  ...stalls
    // Mooncove Coffee stands under the roof of its pavilion.
    .filter((s) => cooking.includes(s.title) && s.title !== "Mooncove Coffee")
    .map(({ x, z }) => ({ x, z, w: 1.7, d: 3, h: 0.5, base: 2.2 })),
  // Kitchen behind the shawarma counter.
  { x: 4.1, z: standRows.rows[0], w: 1.7, d: 4.3, h: 2, base: 0.8 },
  // Goods that hang or stand above the tables of the flea market.
  ...stalls
    .filter((s) => ["Comics", "Schmuck", "Kleidung"].includes(s.title))
    .map(({ x, z, side, title }) => ({
      x: x + side * (title === "Kleidung" ? 0.25 : -0.45),
      z,
      w: title === "Kleidung" ? 0.3 : 0.62,
      d: 2.6,
      h: 1.4,
      base: 0.9,
    })),
  { x: gate.x, z: gate.z, w: gate.half * 2 + 0.4, d: 0.5, h: 0.9, base: 2.9 },
  { x: 1.35, z: 88.1, w: 2, d: 2, h: 0.6, base: 2.3 },
];
// Post with the bicycle in front of the café.
export const bicyclePost = { x: -9.15, z: 69.22 };
export const homeDoor = { x: 4, z: 10.9 };
// Render replacements consume the same +Z-local anchors, independently of collision.
export const slots = {
  "home.front": {
    area: "Zuhause",
    x: 4,
    z: 10,
    yaw: Math.PI,
    w: 1.5,
    d: 0.24,
    ANCHOR_UI_PROMPT: [0, 2.1, 0.2],
  },
  "market.comics": {
    area: "Düsseldorf",
    x: standRows.west,
    z: standRows.rows[0],
    yaw: Math.PI / 2,
    w: 1.35,
    d: 2.7,
    ANCHOR_UI_PROMPT: [0, 1.3, 0.8],
  },
} as const;
type Slot = keyof typeof slots;
export type Piece = Block & {
  layer?: HomeLayer;
  slot?: Slot | "park" | "feed" | "cafe";
  color: string;
  kind: string;
  tilt: number;
  turn: number;
  yaw: number;
};
export const gardenHuts = [
  [-15, 12],
  [17, 16],
  [18, 26],
  [-16, 22],
] as const;
export type GardenTree = { x: number; z: number; size: number; fruit: boolean };
export type GroveTree = GardenTree & { blossom: boolean; group: string };
// The draft look swaps plain bodies for descriptions of houses and trees.
// Collisions are identical in both looks, except for Nokomi on its corner.
export function sites(replaced: readonly Slot[] = [], draft = false) {
  const houses: House[] = [];
  const lush: GroveTree[] = [];
  let slot: Piece["slot"];
  let layer: HomeLayer | undefined;
  const gardenTrees: GardenTree[] = [];
  const shell = new Set<Block>();
  const pieces: Piece[] = [],
    blocks: Block[] = [],
    // Only there together with the small park in Paris.
    parkBlocks: Block[] = [];
  const ink = "503e44",
    ivory = "fff0c8",
    gold = "f8bd46",
    brick = "bb5340",
    rose = "be6280",
    teal = "247c81";
  function form(
    color: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base = 0,
    kind = "box",
    tilt = 0,
    turn = 0,
    yaw = 0,
  ) {
    if (slot && replaced.some((id) => id === slot)) return;
    pieces.push({
      layer,
      slot,
      x,
      z,
      w,
      d,
      h,
      base: bank(x, z) + base,
      color,
      kind,
      tilt,
      turn,
      yaw,
    });
  }
  function solid(
    color: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base = 0,
  ) {
    blocks.push({ x, z, w, d, h, base });
    form(color, x, z, w, d, h, base);
  }
  function hut(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: string,
    bare = "",
    shop = false,
  ) {
    if (draft) {
      blocks.push({ x, z, w, d, h, base: 0 });
      houses.push({ x, z, w, d, h, color, bare, shop });
      return;
    }
    solid(color, x, z, w, d, h);
    form(ink, x, z, w + 0.45, d + 0.45, 0.32, h);
    form(ivory, x, z - d / 2, w * 0.67, 0.12, 0.8, 1.3);
  }
  function room(
    cx: number,
    cz: number,
    w: number,
    d: number,
    entry: number,
    c: string,
  ) {
    for (const z of [cz - d / 2, cz + d / 2]) {
      if (z > cz) {
        solid(c, cx, z, w, 0.24, 3.3);
        continue;
      }
      for (const s of [-1, 1]) {
        const len = w / 2 + s * (cx - entry) - 0.75;
        const px = entry + s * (0.75 + len / 2);
        solid(c, px, z, len, 0.24, 3.3);
        form(ink, entry + s * 0.78, z, 0.12, 0.32, 2.18);
        if (len > 2) {
          form(ink, px, z, 1.64, 0.29, 1.5, 1.02);
          form(gold, px, z, 1.42, 0.32, 1.28, 1.13);
          form(ivory, px, z, 0.1, 0.34, 1.28, 1.13);
        }
      }
      solid(c, entry, z, 1.5, 0.24, 1.2, 2.1);
      form(ink, entry, z, 1.8, 0.34, 0.14, 2.1);
    }
    for (const s of [-1, 1]) solid(c, cx + (s * w) / 2, cz, 0.24, d, 3.3);
    solid(ink, cx, cz, w + 0.6, d + 0.6, 0.2, 3.3);
    form("cb8860", cx, cz, w, 0.01 + d, 0.05);
    form(brick, cx, cz - d / 2 - 0.35, w + 1, 1, 0.43, 2.62);
    for (const s of [-1, 1]) solid(ink, cx + s * 2.45, cz, 1, 3, 0.75);
  }
  // Home only: the continuous collision shell is independent of window cutouts.
  function house() {
    const { west, east, south, north, door, divider } = home;
    const wood = "693f2c",
      plaster = "d2a069",
      cream = "eed5ac";
    const wallHeight = 3.65;
    function barrier(
      x: number,
      z: number,
      w: number,
      d: number,
      h = wallHeight,
      base = 0,
    ) {
      const block = { x, z, w, d, h, base };
      shell.add(block);
      blocks.push(block);
    }
    function windowWall(x: number, z: number, length: number, side = false) {
      const strip = (
        color: string,
        offset: number,
        width: number,
        depth: number,
        y: number,
        h: number,
      ) => {
        form(
          color,
          side ? x : x + offset,
          side ? z + offset : z,
          side ? depth : width,
          side ? width : depth,
          h,
          y,
        );
      };
      barrier(x, z, side ? 0.24 : length, side ? length : 0.24);
      const pane = Math.min(3.55, length - 0.64);
      strip(plaster, 0, length, 0.24, 0, 0.72);
      strip(plaster, 0, length, 0.24, 2.88, wallHeight - 2.88);
      strip(wood, 0, length, 0.29, 0.04, 0.16);
      strip(wood, 0, length, 0.3, 3.35, 0.15);
      for (const sign of [-1, 1]) {
        strip(
          plaster,
          (sign * (length + pane)) / 4,
          (length - pane) / 2,
          0.24,
          0.72,
          2.16,
        );
        strip(wood, (sign * pane) / 2, 0.12, 0.32, 0.7, 2.28);
        strip(cream, sign * (pane / 2 - 0.16), 0.22, 0.34, 0.8, 2.1);
      }
      strip(wood, 0, pane + 0.3, 0.5, 0.68, 0.13);
      strip(wood, 0, pane + 0.25, 0.32, 2.83, 0.14);
      strip(wood, 0, pane, 0.15, 2.34, 0.07);
      strip(wood, 0, 0.08, 0.15, 0.78, 2.1);
    }
    for (const z of [south, north]) {
      layer = z === south ? "south" : "north";
      for (const x of [6.8125, 10.9375]) windowWall(x, z, 4.125);
      // The only way out leads to the jeepney. A window closes the back.
      if (z === north) {
        windowWall((west + door + 0.75) / 2, z, door + 0.75 - west);
        continue;
      }
      windowWall((west + door - 0.75) / 2, z, door - 0.75 - west);
      barrier(door, z, 1.5, 0.24, wallHeight - 2.1, 2.1);
      form(plaster, door, z, 1.5, 0.24, wallHeight - 2.1, 2.1);
      slot = "home.front";
      for (const sign of [-1, 1])
        form(wood, door + sign * 0.8, z, 0.12, 0.36, 2.1);
      form(wood, door, z, 1.85, 0.38, 0.16, 2.1);
      slot = undefined;
    }
    layer = "east";
    for (const z of [12, 16]) windowWall(east, z, 4, true);
    layer = "west";
    barrier(west, 14, 0.24, 8);
    form(plaster, west, 14, 0.24, 8, wallHeight);
    for (const y of [0.05, 3.35]) form(wood, west, 14, 0.32, 8, 0.16, y);
    layer = "divider";
    for (const z of [11.4, 16.6]) {
      barrier(divider, z, 0.23, 2.8);
      form(wood, divider, z, 0.23, 2.8, wallHeight);
    }
    form(wood, divider, 14, 0.23, 2.4, wallHeight - 2.57, 2.57);
    layer = "roof";
    form(wood, 7, 14, 12.6, 8.6, 0.21, wallHeight);
    layer = undefined;
    // Furniture footprints leave both the through route and the central aisle clear.
    for (const [x, z, w, d, h] of [
      [5.65, 16.48, 1.98, 2.72, 1.08],
      [7.89, 16.5, 0.87, 2.65, 1.45],
      [7.92, 11.52, 0.8, 2.68, 2.9],
      [6.9, 10.48, 1.8, 0.72, 2.5],
      [4.99, 11.27, 0.79, 2, 1.16],
      [5.14, 12.77, 0.57, 0.53, 0.9],
      [2.23, 16.6, 0.64, 0.62, 1.2],
      [11.96, 15.95, 1.25, 2.64, 0.96],
      [10.81, 10.79, 2.6, 0.86, 0.9],
    ])
      barrier(x, z, w, d, h);
  }
  house();
  if (draft) blocks.push(...cornerBlocks());
  else room(6, 87, 8, 8, 5, "efcfaa");
  // Harness by the inner arch, opposite the reading corner.
  layer = "divider";
  form("e9b875", 7.42, 15.63, 0.11, 0.73, 0.11, 1.68);
  for (const z of [15.45, 15.81]) form(teal, 7.375, z, 0.09, 0.08, 0.72, 0.92);
  form(gold, 7.36, 15.63, 0.1, 0.45, 0.1, 0.91);
  form(ink, 7.34, 15.94, 0.06, 0.05, 1.12, 0.51);
  layer = undefined;
  form("b9663c", 10, 12.5, 1.35, 1, 0.42, 0, "round");
  form(ivory, 10, 12.5, 1.12, 0.8, 0.25, 0.23, "round");
  form(rose, 15, 12, 4, 3, 0.04);
  for (let i = 0; i < 8; i++)
    form(ivory, 13.3 + i * 0.46, 12, 0.09, 3, 0.025, 0.04);
  for (const x of [18, 19.5])
    for (const z of [10, 12]) form(ink, x, z, 0.27, 0.68, 0.68, 0, "round");
  solid(teal, 18.75, 11, 1.7, 2, 0.75, 0.32);
  form(gold, 18.75, 11, 2, 2.2, 0.16, 1.84);
  for (const x of [18, 19.5]) form(ink, x, 11, 0.09, 0.1, 1, 0.95);

  // Two overlapping crowns and three radial fruits from the world-v2 tree study.
  function tree(
    x: number,
    z: number,
    r: number,
    blossom = false,
    fruit = false,
  ) {
    const y = r * 0.76;
    const trunk = { x, z, w: 0.55, d: 0.55, base: 0, h: y + 0.45 };
    if (!slot) blocks.push(trunk);
    if (slot === "park") parkBlocks.push(trunk);
    if (region(x, z) === "Zuhause") {
      gardenTrees.push({ x, z, size: r, fruit });
      return;
    }
    if (draft) {
      lush.push({ x, z, size: r, fruit, blossom, group: slot ?? "" });
      return;
    }
    form("795234", x, z, 0.56, 0.56, y + 0.45);
    form(
      blossom ? "ec879f" : "347b4a",
      x,
      z,
      r * 1.12,
      r * 1.12,
      r * 0.86,
      y,
      "round",
    );
    form(
      blossom ? "ffbcbc" : "65a948",
      x + r * 0.16,
      z + r * 0.1,
      r * 0.86,
      r * 0.86,
      r * 0.72,
      y + r * 0.34,
      "round",
    );
    if (fruit)
      for (let m = 0; m < 3; m++) {
        const a = m * 2.1 + x * 0.3;
        form(
          gold,
          x + Math.cos(a) * r * 0.44,
          z + Math.sin(a) * r * 0.44,
          0.32,
          0.32,
          0.42,
          y + 0.08 + (m % 2) * 0.22,
          "round",
        );
      }
  }
  for (let i = 0; i < 11; i++) {
    if (i === 1) continue;
    const z = 5 + i * 5,
      x = -7 - 5 * Math.max(0, Math.min(1, (z - 28) / 15));
    for (const side of [-1, 1])
      tree(
        x + side * (4.4 + 0.6 * Math.sin(i)),
        z,
        3.8 + (i % 3) * 0.65,
        false,
        true,
      );
  }
  // Café on the inside of the bend. The counter faces the side street.
  // The draft draws its own front from src/cafe.ts.
  slot = "cafe";
  hut(-4.4, 75, 7, 4.4, 5.7, "e6ad76", "south west", true);
  for (const x of [-6.6, -4.65, -2.35]) {
    form("294354", x, 72.73, 1.85, 0.14, 2.26, 0.28);
    form("ffcc72", x, 72.63, 1.58, 0.08, 1.94, 0.45);
    for (const d of [-0.6, 0, 0.6])
      form(ivory, x + d, 72.56, 0.055, 0.07, 2, 0.42);
    form(ivory, x, 72.55, 0.74, 0.08, 0.54, 1.25, "round");
    form(ink, x, 72.54, 0.8, 0.08, 0.07, 1.51);
    if (!draft) form(ink, x, 72.7, 1.45, 0.14, 1.2, 3.91);
  }
  form("242333", -4.4, 72.4, 7.3, 1.54, 0.22, 2.54, "box", 0, -0.18);
  // A board on the wall serves as bench.
  solid("985132", -5.2, 72.45, 4.6, 0.7, 0.48);
  form("382833", -2.35, 72.51, 1.58, 0.22, 2.52);
  form("986043", -2.35, 72.35, 1.26, 0.15, 2.32);
  form("fbd184", -2.35, 72.24, 0.96, 0.08, 1.14, 1);
  form(gold, -1.89, 72.14, 0.11, 0.08, 0.22, 0.79);
  // Blackboard and bicycle at the corner.
  solid("382833", -8.15, 71.55, 0.62, 0.42, 1);
  solid("382833", bicyclePost.x, bicyclePost.z + 0.11, 1.8, 0.4, 0.85);
  hut(0.92, 73.4, 3.74, 3.2, 5.7, "e6ad76", "south", true);
  for (const x of [0, 1.7]) {
    if (!draft) form(ink, x, 71.72, 1.42, 0.09, 1.35, 3.86);
    form("294354", x, 71.71, 1.42, 0.13, 1.84, 0.64);
    form("ffcc72", x, 71.61, 1.18, 0.08, 1.58, 0.78);
    form(ivory, x, 71.52, 0.07, 0.08, 1.58, 0.78);
  }
  form("242333", 0.94, 71.57, 3.85, 0.88, 0.19, 2.55, "box", 0, -0.18);
  for (const z of [73.45, 74.43, 75.41]) {
    form("294354", -7.99, z, 0.12, 0.87, 1.5, 1.12);
    form("ffcc72", -8.07, z, 0.07, 0.69, 1.33, 1.22);
    form(ink, -8.62, z, 0.38, 0.38, 0.72);
    form("975336", -8.62, z, 0.46, 0.46, 0.1, 0.72);
  }
  form("975336", -8.17, 74.4, 0.48, 3, 0.13, 1);
  // A low planter screens the return wall and leads to the open corner.
  solid("a66943", 1.3, 71.4, 2.1, 0.42, 0.49);
  for (let i = 0; i < 6; i++)
    form(
      i % 2 ? rose : "4f904d",
      0.45 + i * 0.35,
      71.4,
      0.49,
      0.5,
      0.5,
      0.38,
      "round",
    );
  slot = undefined;
  if (!draft) {
    for (const x of [3.1, 6.9]) {
      form("285683", x, 82.8, 1.85, 0.08, 0.72, 0.05);
      for (let i = 0; i < 5; i++)
        form(ivory, x - 0.75 + i * 0.38, 82.72, 0.17, 0.07, 0.63, 0.1);
      form("ffb448", x, 84.8, 0.4, 0.4, 0.55, 2.4, "round");
    }
    for (let i = -5; i <= 5; i++)
      form(
        "dbc59d",
        5 + i * 0.18,
        82.73,
        0.26,
        0.23,
        0.22,
        2.09 + Math.sqrt(1 - (i / 5) ** 2) * 0.48,
      );
    form("224589", 2.3, 82.46, 1, 0.5, 1, 2.58, "box", 0, 0, 0.78);
    form("224589", 2.3, 82.46, 1, 0.5, 1, 2.58, "box", 0.785);
    form("b55236", 5.86, 90.82, 1.2, 0.1, 1.76, 0.98);
  }
  // The draft furnishes the room in src/nokomi.ts.
  if (!draft) {
    solid("905734", 7.5, 84.37, 1.65, 0.83, 0.76);
    for (const x of [7, 8]) solid(ink, x, 85.28, 0.58, 0.52, 0.45);
    form(ivory, 7.2, 84.4, 0.51, 0.51, 0.28, 0.76, "round");
    form(gold, 7.2, 84.4, 0.42, 0.42, 0.08, 0.97, "round");
  }
  for (const side of [-1, 1])
    for (let z = 93; z < 105; z += 3) form(ivory, side * 3, z, 3.4, 0.08, 0.04);
  for (const { x, z, side, title, color } of stalls) {
    slot = title === "Comics" ? "market.comics" : undefined;
    if (title === "Coffee") continue;
    if (draft && cooking.includes(title)) {
      blocks.push({ x, z, w: 1.35, d: 2.7, h: 0.84, base: 0 });
      // The van behind the counter, or fridge and crates next to the stand.
      if (title === "Shawarma")
        blocks.push({ x: x + 0.41, z, w: 2.17, d: 4.4, h: 0.84, base: 0 });
      continue;
    }
    if (title === "Bún chả") {
      for (const dz of [-1, 0, 1]) {
        form(rose, x + 1, z + dz, 0.42, 0.42, 0.42);
        form(ivory, x, z + dz, 0.4, 0.42, 0.22, 0.85, "round");
      }
    }
    solid("975336", x, z, 1.35, 2.7, 0.84);
    for (const s of [-1, 1])
      form(ink, x - side * 0.45, z + s * 1.25, 0.1, 0.1, 1.6, 0.84);
    for (let i = -2; i <= 2; i++) {
      form(i % 2 ? ivory : color, x, z + i * 0.6, 2, 0.6, 0.18, 2.36);
      const px = x + side * 0.25,
        pz = z + i * 0.47;
      if (title === "Obst")
        form(i < 0 ? "9eb940" : "e15532", px, pz, 0.4, 0.4, 0.4, 0.85, "round");
      if (title === "Crêpes & Panini")
        form(i < 0 ? gold : "b9713a", px, pz, 0.42, 0.36, 0.1, 0.84, "round");
      if (title === "Shawarma")
        form(i % 2 ? "d99a4e" : "8a4a28", px, pz, 0.3, 0.3, 0.5, 0.84, "round");
      if (title === "Mooncove Coffee") {
        form(ivory, px, pz, 0.23, 0.23, 0.28, 0.84);
        form(ink, px, pz, 0.19, 0.19, 0.02, 1.12);
      }
      // The draft has its own goods for these two in market.ts.
      if (title === "Comics" && !draft)
        for (let j = 0; j < 3; j++)
          form(
            [gold, brick, "528d96"][(j + i + 3) % 3],
            px,
            pz,
            0.6,
            0.38,
            0.08,
            0.84 + j * 0.09,
          );
      if (title === "Kleidung")
        form(i % 2 ? gold : "4c8799", px, pz, 0.23, 0.38, 0.85, 1.21);
      if (title === "Schmuck" && !draft) {
        form("2b3350", px, pz, 0.6, 0.38, 0.06, 0.84);
        for (let j = -1; j <= 1; j++)
          form("d5dade", px + j * 0.17, pz, 0.13, 0.13, 0.13, 0.9, "round");
      }
    }
  }
  slot = undefined;
  // Opposing facades frame one promenade. Side streets remain open at both ends.
  for (const [x, z, w, d, h, c] of [
    [-16, 75, 5, 6, 5, "77a894"],
    [14, 71, 7, 8, 5, "db9661"],
    [-13, 85, 7, 5, 6, "eeae7f"],
    [-12, 94, 5, 6, 5, "da8255"],
    [15, 97, 5, 6, 5, "ecac73"],
    [-11, 102, 5, 5.8, 4, "e69c6d"],
    [11, 102, 5, 6, 5, "b56852"],
  ] as const) {
    hut(x, z, w, d, h, c);
    if (draft) continue;
    const edge = x - Math.sign(x) * (w / 2 + 0.03);
    for (const y of [1.5, 3.5])
      for (const dz of [-1.6, 0, 1.6])
        form(y < 2 ? gold : ink, edge, z + dz, 0.09, 0.96, 1.15, y - 0.55);
  }
  for (const [x, z] of [
    [standRows.west, standRows.rows[1]],
    [standRows.east, standRows.rows[2]],
  ]) {
    solid("975336", x, z, 1.35, 2.7, 0.84);
    for (const dz of [-1.16, 1.16])
      form(ink, x, z + dz, 0.12, 0.12, 1.65, 0.84);
    for (let j = -2; j <= 2; j++) {
      form(j % 2 ? ivory : teal, x, z + j * 0.57, 2, 0.56, 0.2, 2.36);
      form(j % 2 ? gold : brick, x, z + j * 0.4, 0.66, 0.3, 0.28, 0.84);
    }
  }
  for (const s of [-1, 1]) {
    const x = gate.x + s * gate.half;
    // Post and flower tub. The draft draws them itself, see src/gate.ts.
    for (const [w, h] of [
      [0.2, 3.3],
      [0.66, 0.5],
    ]) {
      blocks.push({ x, z: gate.z, w, d: w, h, base: 0 });
      if (!draft) form(w > 0.5 ? "975336" : ink, x, gate.z, w, w, h);
    }
  }

  if (!draft) {
    form(ink, 2.45, 82.18, 0.12, 0.12, 0.55, 2.61);
    for (const x of [3.1, 6.9])
      form("ff8c35", x, 82.25, 0.61, 0.61, 0.95, 1.42, "round");
  }
  for (const [text, x, z, h] of shopSigns)
    if (/[↑→↖]/.test(text)) solid("765234", x, z, 0.14, 0.14, h - 0.31);
  // A low pavilion on the walkable ridge, with an unblocked view towards Paris.
  for (const dx of [-1, 1])
    for (const dz of [-1, 1])
      solid("8a522d", lookout.x + dx * 3, lookout.z + dz * 3, 0.32, 0.32, 4);
  solid("c08237", lookout.x, lookout.z, 7, 7, 0.28, 4);
  if (!draft)
    form("e3ac48", lookout.x, lookout.z, 10, 10, 2.6, 4.25, "pyramid");
  {
    const { x, z } = skyGlobe;
    solid("22566b", x, z, 0.64, 0.64, 1);
    for (const y of [0.04, 0.93]) form(gold, x, z, 0.83, 0.83, 0.12, y);
    form("388dbe", x, z, 0.93, 0.93, 0.93, 1.1, "round");
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      form(
        "ffb448",
        x + 0.62 * Math.cos(a),
        z + 0.23 * Math.sin(a),
        0.18,
        0.1,
        0.08,
        1.53 + 0.56 * Math.sin(a),
        "box",
        a + Math.PI / 2,
      );
    }
    form("ffb448", x, z, 0.22, 0.22, 0.22, 1.45, "round");
    form("ffb448", x + 0.62, z, 0.29, 0.29, 0.29, 1.42, "round");
  }
  for (const [cx, cz] of [
    [47, 88],
    [66, 91],
    [71, 57],
    [95, 53],
    [97, 85],
    [57, 66],
    [36, 50],
    [118, 85],
    [105, 32],
    [77, 110],
    [61, 40],
    [129, 65],
    [139, 89],
    [85, 26],
  ]) {
    for (let i = 0; i < 4; i++) {
      const x = cx + Math.cos(i * 2.4) * 3,
        z = cz + Math.sin(i * 2.4) * 3,
        h = 3 + i * 0.72;
      if (draft) {
        blocks.push({ x, z, w: 0.52, d: 0.52, h: h * 0.56, base: 0 });
        lush.push({ x, z, size: h, fruit: false, blossom: false, group: "" });
        continue;
      }
      solid("81523f", x, z, 0.52, 0.52, h * 0.56);
      form(i % 2 ? "44774c" : "699554", x, z, 4, 4, h, h * 0.35, "round");
    }
  }
  for (const [x, z] of gardenHuts) hut(x, z, 6, 6, 3.6, "e4a948");
  // Reference lane along +Z, posts at ten metre intervals.
  for (let i = 0; i <= 4; i++)
    for (const s of [-1, 1])
      form(i === 4 ? brick : ivory, s * 1.85, 22 + 10 * i, 0.15, 0.15, 1);
  for (const s of [-1, 1]) {
    const x = s * 2.45;
    solid(ink, x, 42, 0.22, 8, 0.75);
    form(gold, x, 42, 0.26, 8, 0.12, 0.75);
  }
  const cliff = { x: 7, z: 112, w: 54, d: 4, h: 12, base: 0 };
  blocks.push(cliff);
  // Full-depth cap joins the face at 109.78 to the plateau at 114.
  const summit = bank(0, 114),
    base = bank(0, 110);
  for (let i = -4; i <= 4; i++) {
    const x = i * 3;
    form(
      i % 2 ? "a46352" : "9d5949",
      x,
      111.97,
      3.01,
      4.38,
      summit - base,
      base - bank(x, 111.97),
    );
    if (i === 0 || draft) continue;
    for (let j = 0; j < 6; j++)
      form(
        [gold, ivory, teal, rose][(i + j + 8) % 4],
        x + Math.sin(j * 3 + i),
        109.7,
        0.58,
        0.4,
        0.4,
        j * 2 + 0.6,
        "round",
      );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * (13.9 + i * 1.52);
      form(
        "936054",
        x,
        111.6,
        4.6,
        4,
        13 - i * 0.85,
        base - bank(x, 111.6) - 0.3,
        "round",
      );
    }
  // The draft has its own bouldering wall with mats.
  for (let i = 0; i < 11 && !draft; i++) {
    const x = i % 2 ? 0.42 : -0.42;
    form(
      [gold, teal, rose, ivory][i % 4],
      x,
      109.68,
      0.52,
      0.38,
      0.34,
      0.95 + i * 1.02,
      "round",
    );
  }
  if (!draft) form(teal, 0, 108.85, 4.4, 1.35, 0.1, -0.04);
  // Bright landing strip masks the seam between the rock and paving.
  form("db9eb3", 0, 112.02, 26.96, 4.24, 0.08, summit - bank(0, 112.02) - 0.07);
  // Paris silhouettes.
  const { x: tx, z: tz } = tower;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      solid(ink, tx + sx * 4, tz + sz * 4, 2, 2, 2);
      if (draft) continue;
      form(
        "713f5d",
        tx + sx * 2.7,
        tz + sz * 2.7,
        1.5,
        1.5,
        13,
        1,
        "box",
        sx * 0.24,
        -sz * 0.24,
      );
    }
  for (const [y, w] of [
    [8, 10],
    [14, 6],
    [24, 3],
  ])
    form(ink, tx, tz, w, w, 0.75, y);
  if (!draft) form("713f5d", tx, tz, 5, 5, 19, 13, "cone");
  form(ink, tx, tz, 0.5, 0.5, 6, 28);
  // Montmartre: two narrow streets open onto the tower terrace.
  for (let i = 0; i < 12; i++) {
    const z = 116.25 + i * 0.5;
    form("ebba9e", 0, z, 5.6, 0.5, 0.21, -0.12);
    for (const side of [-1, 1])
      form("bd7860", side * 2.7, z, 0.3, 0.5, 0.62, -0.09);
  }
  for (const [x, z] of [
    [-10, 123],
    [10, 121],
    [-13, 132],
    [8, 131],
    [-6, 142],
    [-8, 160],
    [20, 128],
    [20, 141],
    [32, 142],
    [33, 176],
    [17, 175],
    [3, 171],
  ]) {
    const h = 5 + (Math.abs(x + z) % 4);
    hut(x, z, 6, 6, h, z % 2 ? rose : "edb28f");
    if (draft) continue;
    form("59445a", x, z, 8, 8, 2.2, h + 0.2, "pyramid");
    for (const side of [-1, 1])
      for (const d of [-1.6, 0, 1.6])
        for (const y of [1, 3.55]) {
          form("69435a", x + side * 3.04, z + d, 0.13, 0.95, 1.24, y);
          form("ffcc81", x + side * 3.12, z + d, 0.07, 0.71, 1, y + 0.12);
          form(ink, x + side * 3.18, z + d, 0.34, 1.08, 0.12, y);
        }
  }
  for (const [x, z] of [
    [-4, 128],
    [4, 133],
    [-2, 140],
    [3, 149],
    [14, 158],
    [28, 155],
  ]) {
    form(ink, x, z, 0.12, 0.12, 2.65);
    form("ffb448", x, z, 0.56, 0.56, 0.7, 2.58, "round");
    form(ink, x, z, 0.74, 0.74, 0.43, 3.24, "pyramid");
  }
  for (const [x, z] of [
    [-5, 120],
    [5, 127],
    [-4, 137],
    [7, 141],
    [15, 139],
    [22, 152],
    [28, 162],
    [-3.8, 159],
  ])
    tree(x, z, 4.7, true);
  for (const z of [141, 160])
    for (const x of [-23, -15]) {
      hut(x, z, 5.9, 6, 6.6, "e59c84");
      if (draft) continue;
      form("59445a", x, z, 8, 8, 2, 6.7, "pyramid");
      for (const dx of [-1.6, 0, 1.6])
        for (const y of [1, 3.8])
          form(ink, x + dx, z === 141 ? 144.05 : 156.95, 1, 0.1, 1.55, y);
    }
  for (const z of [146, 155])
    for (const x of [-16, -7]) {
      form(ink, x, z, 0.15, 0.15, 2.52);
      form("ffb448", x, z, 0.56, 0.56, 0.68, 2.46, "round");
    }
  slot = "park";
  for (const side of [-1, 1]) {
    const z = 150.5 + side * 4;
    form("6eb961", -12, z, 19, 5, 0.16, -0.08, "pond");
    for (let i = 0; i < 4; i++) {
      const x = -19 + i * 4.6;
      tree(x, z + side * 0.64, 3.7, true);
      const hedge = { x: x + 0.36, z: z - side * 1.05, w: 3.3, d: 1.1 };
      parkBlocks.push({ ...hedge, h: 0.6, base: 0 });
      for (let j = 0; j < 7; j++) {
        form("498646", x - 0.9 + j * 0.42, z - side, 1, 1, 0.61, 0.03, "round");
        form(
          j % 2 ? rose : ivory,
          x - 0.9 + j * 0.42,
          z - side * 1.25,
          0.4,
          0.4,
          0.4,
          0.43,
          "round",
        );
      }
    }
  }
  slot = undefined;
  // Level pond before the launch, with a boardwalk facing the duck family.
  // The right tree stands by the hut, clear of the view while feeding.
  tree(35, 154, 3.5);
  tree(47.4, 156, 3.5);
  for (let i = 0; i < 6; i++)
    form("a46a42", 39, 153.3 + i * 0.55, 2.3, 0.51, 0.22, 0.02);
  for (const x of [37.9, 40.1])
    for (const z of [153, 155.8]) form(ink, x, z, 0.16, 0.16, 0.66);
  if (!draft) form("43b9ce", 39, 161, 13.3, 12.3, 0.1, -0.76, "pond");
  for (let i = 0; i < 13; i++) {
    const x = 39 + i - 6,
      d = 12 * Math.sqrt(1 - ((x - 39) / 6.6) ** 2);
    const inset = Math.abs(x - 39) <= 1 ? 1.4 : 0;
    blocks.push({ x, z: 161 + inset / 2, w: 1, d: d - inset, h: 0, base: 0 });
  }
  for (let i = 0; i < 44 && !draft; i++) {
    const a = (2 * Math.PI * i) / 44,
      x = 39 + 6.6 * Math.cos(a),
      z = 161 + 6.1 * Math.sin(a);
    if (Math.abs(x - 39) < 1.6 && z < 161) continue;
    form(
      i % 2 ? "94bf44" : "74a848",
      x,
      z,
      1.6,
      1.6,
      0.49 + 0.24 * Math.cos(i),
      -0.08,
      "round",
    );
    for (let j = 0; j < 3; j++)
      form(
        "87b94a",
        x + j * 0.1,
        z,
        0.1,
        0.12,
        0.48 + j * 0.13,
        0.09,
        "round",
        (j - 1) * 0.25,
      );
  }
  for (const [x, z] of [
    [36, 159],
    [37, 162],
    [42, 161],
    [43, 159],
    [40, 164],
  ]) {
    if (draft) break;
    form("468853", x, z, 1, 0.97, 0.12, -0.68, "round");
    form(rose, x, z, 0.49, 0.5, 0.38, -0.59, "round");
  }
  for (const [x, z, r] of [
    [37.66, 157.9, 1.25],
    [36.99, 158.7, 0.67],
    [40.33, 158.1, 0.74],
    [41.18, 159, 0.68],
    [40.13, 159.4, 0.61],
  ]) {
    if (draft) break;
    const y = bank(39, 161) - bank(x, z) - 0.66,
      c = r > 1 ? ivory : gold;
    form(c, x, z, r * 0.82, r * 1.24, r * 0.78, y, "round");
    form(
      c,
      x,
      z - r * 0.4,
      r * 0.67,
      r * 0.67,
      r * 0.69,
      y + r * 0.48,
      "round",
    );
    form("ff872e", x, z - r * 0.76, r * 0.42, r * 0.42, r * 0.17, y + r * 0.64);
    for (const d of [-1, 1])
      form(
        ink,
        x + d * 0.19 * r,
        z - 0.66 * r,
        r * 0.105,
        r * 0.105,
        r * 0.105,
        y + r * 0.84,
        "round",
      );
  }
  slot = "feed";
  for (let i = 0; i < 16 && !draft; i++)
    form(
      gold,
      39 + Math.cos(i) * 1.3,
      156.3 + i * 0.09,
      0.13,
      0.13,
      0.12,
      -0.6,
      "round",
    );
  slot = undefined;
  hut(47.8, 162, 5, 4, 2.1, "b48340");
  if (!draft) form("dfad46", 47.8, 162, 8, 7, 2.8, 2.1, "pyramid");
  // Tufts follow the terraces; two dirt paths cross the fields.
  for (let z = 109; z < 139 && !draft; z += 1.35)
    for (let j = 15; j < 27; j++) {
      const x = (j + 0.55) * 5.8 + 0.64 * (z - 123) - 2.6 * Math.sin(0.21 * z);
      const bed = paddy(x, z);
      if (
        !bed ||
        bed.weight < 0.2 ||
        Math.abs(x + z * 0.75 - 218) < 3 ||
        Math.abs(x - z + 18) < 3
      )
        continue;
      for (const sign of [-1, 1]) {
        form(
          j % 2 ? "9fb83d" : "aacf3c",
          x + sign * 0.16,
          z,
          0.31,
          0.32,
          0.82,
          -0.07,
          "cone",
          sign * 0.32,
        );
        form(
          "e5c748",
          x + sign * 0.24,
          z,
          0.18,
          0.18,
          0.46,
          0.41,
          "round",
          sign * 0.46,
        );
      }
    }
  for (const [x, z] of [
    [97, 129],
    [103, 134],
    [128, 135],
    [138, 125],
    [103, 112],
  ])
    tree(x, z, 3.8);
  hut(133, 127, 3, 3, 1.7, "a46a42");
  if (!draft) form("dfad46", 133, 127, 5, 5, 2, 1.7, "pyramid");
  for (const [x, z] of [
    [36, 178],
    [46, 182],
    [57, 174],
    [64, 184],
    [83, 189],
  ]) {
    form("397d66", x, z, 14, 13, 24, -3, "round");
    form("649747", x + 1, z, 10, 9, 10, 13, "round");
    blocks.push({ x, z, w: 10, d: 10, h: 20, base: 0 });
  }
  // Water is traversed by boat only. The gap at x=92 carries the bridge.
  for (const [x, w] of [
    [70, 40],
    [146, 104],
  ])
    blocks.push({ x, z: 150, w, d: 12, h: 0, base: 0 });
  for (const x of [90, 94]) solid("934d34", x, 150, 0.22, 12, 1);
  for (const [x, z, r] of [
    [riverRock.x, riverRock.z, 1.27],
    [58, 153.4, 0.95],
    [65, 146.6, 1.1],
    [84, 153.4, 1.15],
    [98, 146.8, 1.1],
  ]) {
    form("495569", x, z, 2 * r, 2 * r, 2.4 * r, -4 - r, "round");
    for (let i = 0; i < 6 && !draft; i++)
      form(
        "d7fffb",
        x + 0.5 + i * 0.63,
        z + (z > 150 ? -1 : 1) * r * (i % 2 ? 0.94 : 0.48),
        0.98,
        0.31,
        0.16,
        -3.96,
        "round",
      );
  }
  form("934d34", 92, 150, 4, 12, 0.26, -0.26);
  for (let x = cave.entry + 4; x < cave.exit; x += 8) {
    for (const z of [144, 156]) {
      solid("385764", x, z, 8, 2, 13, -4);
      form("497364", x, z, 11, 4, 19, -5, "round");
      form("428445", x, z, 12, 6, 6, 8, "round");
      for (let j = 0; j < 4 && !draft; j++)
        form(
          "68817c",
          x - 3 + j * 2,
          z === 144 ? 146.6 : 153.4,
          1.2,
          1.4,
          2 + (j % 3),
          1,
          "cone",
          0,
          Math.PI,
        );
    }
    form("426b58", x, 150, 12, 17, 8, 5, "round");
    solid("385764", x, 150, 8, 14, 5, 4);
  }
  for (const [x, z] of [
    [73, 166],
    [81, 174],
    [103, 177],
    [116, 163],
    [131, 174],
    [145, 162],
    [55, 161],
    [155, 110],
  ]) {
    form("407c70", x, z, 11, 11, 12 + (x % 9), -1, "cone");
    blocks.push({ x, z, w: 7, d: 7, h: 11, base: 0 });
  }
  for (let i = 0; i < 14; i++) {
    const x = 54 + i * 3.8,
      z = i % 2 ? 156.6 : 144.2;
    form("537571", x, z, 5, 3.5, 6 + (i % 4), -5, "round");
    form("4a9755", x, z, 4, 3, 2, i % 4, "round");
  }
  // Recessed canal, two arched pedestrian decks and a navigable towpath.
  form("246788", 187, 124.5, 7.8, 28.8, 0.12, -1.44);
  for (const [z, d] of [
    [114, 8],
    [125, 6],
    [135.5, 7],
  ]) {
    blocks.push({ x: 187, z, w: 8, d, h: 0, base: 0 });
    for (const x of [183, 191]) {
      form("775247", x, z, 0.44, d, 1.6, -1.48);
      form("d89664", x, z, 0.53, d, 0.14, 0.12);
    }
    const x = z === 125 ? 185.2 : 188.8;
    form("854a36", x, z, 1.55, 4, 0.67, -1.46, "round");
    for (const side of [-1, 1]) {
      form("9b643e", x + side * 0.52, z, 0.17, 3.3, 0.28, -1.06);
      form(ink, x + side * 0.52, z, 0.075, 0.08, 0.91, -0.9);
    }
    form("be5830", x, z, 1.5, 1.53, 0.39, -0.07, "round");
    form(ink, x, z, 1.25, 3.3, 0.14, -1, "round");
    for (const dz of [-1, 1])
      form("ff2719", x, z + dz, 0.47, 0.49, 0.62, -0.91, "round");
  }
  // Masonry quay, staggered lantern poles and broken highlights below the deck.
  for (const side of [-1, 1])
    for (const z of [112, 116, 124, 127, 134, 138]) {
      const x = 187 + side * 3.96;
      form(ink, x, z, 0.26, 0.23, 2.4, 0.15);
      form(ink, x - side * 0.55, z, 1.3, 0.17, 0.13, 2.4);
      form("ff2719", x - side * 1.03, z, 0.65, 0.65, 0.92, 1.47, "round");
      form("ffb448", x - side * 1.03, z, 0.28, 0.28, 0.11, 1.44);
      for (let i = 0; i < 5; i++) {
        form(
          i % 2 ? "a03e2a" : "bf6231",
          x - side * (1.3 + i * 0.24),
          z + 0.12 * Math.sin(i + z),
          0.16,
          0.68 - 0.09 * i,
          0.023,
          -1.31,
        );
      }
    }
  for (const z of [120, 130]) {
    for (let i = 0; i < 16; i++) {
      const x = 183.25 + i * 0.5,
        rise = bridgeRise(x);
      form("ad643e", x, z, 0.51, 4, 0.3, rise - 0.26);
      for (const side of [-1, 1]) {
        form("b63827", x, z + side * 1.86, 0.52, 0.13, 0.14, rise + 0.75);
        if (i % 3 === 0) form(ink, x, z + side * 1.86, 0.12, 0.12, 1, rise);
      }
    }
    for (const side of [-1, 1]) {
      blocks.push({
        x: 187,
        z: z + side * 1.86,
        w: 8,
        d: 0.16,
        h: 1.2,
        base: 0,
      });
      for (const x of [183.2, 190.8])
        form("ffb448", x, z + side * 1.86, 0.36, 0.36, 0.49, 1, "round");
    }
  }
  for (const z of [113, 125]) {
    hut(194, z, 4.2, 5, 4.8, teal, "west");
    for (const dz of [-1.6, 0, 1.6]) {
      form("905534", 191.83, z + dz, 0.14, 1.28, 1.8, 0.67);
      form("ffcf76", 191.72, z + dz, 0.1, 1, 1.46, 0.83);
      form(ink, 191.64, z + dz, 0.11, 0.08, 1.52, 0.79);
    }
    form("613f47", 191.6, z, 0.96, 5.55, 0.18, 2.78, "box", 0.22);
    form("ff2719", 191.36, z, 0.69, 0.69, 0.93, 2, "round");
  }
  for (const x of [155, 162, 169, 176, 183, 190]) {
    hut(x, 159, 6, 4, 4 + (x % 3), "df9b44");
    for (const dx of [-2, 0, 2])
      form("ff2719", x + dx, 156.67, 0.88, 0.88, 1.13, 2.1, "round");
  }
  // Restore WORLD-01's teal waterfront and warm lantern street.
  for (const x of [162, 173, 200, 208])
    for (const z of [113, 126, 137]) {
      if (z === 137 && x === 200) continue;
      hut(x, z, 5, 4, 4 + (x % 4), teal);
      form("ff2719", x, z - 2.25, 1, 0.5, 1, 2, "round");
      for (const side of [-1, 1]) {
        form("ff2719", x + side * 2.7, z, 0.68, 0.68, 0.87, 2.2, "round");
        if (!draft) form("ffcf76", x + side * 2.53, z, 0.1, 1.4, 1.5, 0.4);
      }
    }
  // Jetty at the mouth of the canal. The garland above it frames the view.
  for (let i = 0; i < 6; i++)
    form(
      i % 2 ? "c08a58" : "b07a4b",
      187,
      142.95 + i * 0.5,
      4.6,
      0.46,
      0.14,
      -0.09,
    );
  for (const side of [-1, 1]) {
    const x = 187 + side * 2.2;
    for (const z of [143.1, 145.3]) form(ink, x, z, 0.18, 0.18, 1.5, -0.7);
    form("d9b98a", x, 144.2, 0.06, 2.2, 0.06, 0.62);
    form("ffb448", x, 145.3, 0.3, 0.3, 0.36, 0.84, "round");
    form(ink, x, 145.3, 0.36, 0.36, 0.14, 1.16, "pyramid");
  }
  for (const x of [162, 173, 180, 187]) {
    for (let i = -3; i <= 3; i++) {
      const y = 3.5 + 0.09 * i * i;
      form("ff2719", x + i, 141.9, 0.54, 0.56, 0.77, y, "round");
      form(ink, x + i, 141.9, 1.06, 0.08, 0.08, y + 0.78);
    }
    for (const side of [-1, 1])
      form(ink, x + side * 3.47, 141.9, 0.11, 0.11, 5.2);
  }
  for (const x of [180, 195, 202]) {
    for (const sx of [-1, 1]) solid(ink, x + sx * 2, 132, 0.3, 0.3, 4.5);
    solid(brick, x, 132, 4.5, 0.4, 0.45, 4.2);
    for (const sx of [-1, 1])
      form("ff2719", x + sx, 132, 0.7, 0.7, 0.9, 3.3, "round");
  }
  for (const z of [118, 123, 128, 135, 140]) {
    for (let i = -4; i <= 4; i++) {
      const y = 3.65 + 0.045 * i * i;
      form("ff2719", 180 + i * 1.35, z, 0.6, 0.6, 0.78, y, "round");
      form("ffb448", 180 + i * 1.35, z, 0.32, 0.32, 0.1, y);
      form(ink, 180 + i * 1.35, z, 1.42, 0.045, 0.045, y + 0.78);
    }
  }
  // A parked scooter. In the draft the Flitzo driver waits here, see src/flitzo.ts.
  blocks.push({ x: 177.4, z: 115, w: 0.7, d: 1.9, h: 1.1, base: 0 });
  if (!draft) {
    for (const dz of [-0.61, 0.61])
      form(ink, 177.4, 115 + dz, 0.26, 0.56, 0.55, 0, "round");
    form(teal, 177.4, 115, 0.56, 1.42, 0.62, 0.31, "round");
    form(ink, 177.4, 115.5, 0.77, 0.13, 0.1, 1);
  }
  // Inland edges frame the coves without blocking the coast path.
  for (let i = 0; i < 12; i++) {
    const x = 24 + i * 5.5,
      z = -7 + 2.6 * Math.sin(i * 0.65);
    form("9d7966", x, z, 4 + (i % 4), 5, 2 + (i % 3), -1, "round");
    for (let j = 0; j < 4; j++) {
      form(
        "73a348",
        x + j,
        z + 3,
        0.46,
        0.52,
        0.7 + j * 0.12,
        0,
        "round",
        j * 0.14,
      );
      form(
        "ffb448",
        x + j,
        z + 4,
        0.12,
        0.12,
        0.12,
        1 + Math.sin(j * x) * 0.68,
        "round",
      );
    }
    if (i > 0 && i % 3 === 0) tree(x, 10 + Math.sin(i) * 2, 4.6, false, i < 4);
  }
  for (const z of [90, 99]) hut(201, z, 7, 6, 6, teal);
  {
    const { x, z } = mooncove;
    solid("a34631", x - 3, z, 4.2, 8, 3.8);
    form("522d29", x - 2, z, 5.6, 8.5, 0.28, 3.86);
    form("a21b2e", x - 0.23, z, 1.3, 8.2, 1.18, 2.73);
    for (const side of [-1, 1]) {
      form("295660", x - 0.82, z + side * 2.6, 0.24, 2.4, 2.28, 0.32);
      for (const dz of [1.46, 2.62, 3.8])
        form("ffd899", x - 0.65, z + side * dz, 0.17, 0.13, 2.74);
      solid("a21b2e", x, z + side * 3.86, 0.42, 0.42, 2.9);
    }
  }
  for (const { x, z } of umbrellas) {
    solid("9a5732", x + 0.48, z, 0.11, 0.11, 4.12);
    form(z === 24.5 ? teal : brick, x + 0.48, z, 5.1, 5.1, 0.91, 3.31, "cone");
    form(ivory, x + 0.48, z, 3.8, 3.8, 0.72, 3.57, "cone");
    form(gold, x + 0.48, z, 0.23, 0.23, 0.23, 4.2, "round");
  }
  for (const { x, z, angle } of loungers) {
    blocks.push({ x, z, w: 2.55, d: 1.04, h: 0.78, base: 0 });
    for (const dx of [-0.88, 0.88])
      for (const dz of [-0.4, 0.4])
        form("915333", x + dx, z + dz, 0.11, 0.11, 0.4);
    form("bd793e", x, z, 2.58, 1.12, 0.12, 0.34);
    for (const [len, a, sign] of [
      [1.13, 0, 1],
      [1.35, angle, -1],
    ]) {
      const cx = x + 0.11 + sign * len * 0.5 * Math.cos(a),
        cy = 0.52 + len * 0.5 * Math.sin(a);
      form(ivory, cx, z, len, 1.03, 0.12, cy - 0.06, "box", -a);
      for (let i = -2; i <= 2; i++)
        form(
          z % 2 ? teal : brick,
          cx + 0.066 * Math.sin(a),
          z + i * 0.21,
          len,
          0.098,
          0.017,
          cy + 0.066 * Math.cos(a) - 0.0085,
          "box",
          -a,
        );
    }
    form(
      "fff1cb",
      x + 0.11 - 0.93 * Math.cos(angle) + 0.14 * Math.sin(angle),
      z,
      0.58,
      0.87,
      0.17,
      0.52 + 0.93 * Math.sin(angle) + 0.14 * Math.cos(angle) - 0.085,
      "round",
      -angle,
    );
  }
  for (const [x, z, h] of [
    [110, 13, 6],
    [116, 11, 7],
    [120, 25, 6],
    [108, 30, 7],
    [125, 33, 6],
    [114, 39, 7],
    [135, 47, 8],
    [148, 51, 6],
    [163, 61, 7],
    [174, 69, 6],
  ]) {
    solid("95613d", x, z, 0.44, 0.44, h);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + z;
      const leaf = (r: number, y: number, len: number, angle: number) =>
        form(
          i % 2 ? "28735a" : "52a157",
          x + r * Math.sin(a),
          z + r * Math.cos(a),
          0.92,
          len,
          0.28,
          y,
          "round",
          0,
          angle,
          a,
        );
      const rise = (i % 3) * 0.38;
      leaf(0.85, h + rise * 0.5, 2, -rise * 0.55);
      leaf(2.28, h + rise - 0.48, 1.95, 0.59);
      if (i < 3)
        form(
          "754629",
          x + 0.34 * Math.sin(a),
          z + 0.34 * Math.cos(a),
          0.42,
          0.42,
          0.49,
          h - 0.56,
          "round",
        );
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = -29 + Math.sin(i * 1.6) * 4,
      z = 3 + i * 9;
    tree(x, z, 5 + (i % 4), z > 112, z < 65);
    form("428445", x - 5, z, 12, 13, 7 + (i % 5), -2, "round");
  }
  for (const [x, z] of [
    [-10, 65],
    [-12, 71],
    [8, 65],
    [8, 74],
    [-7, 87],
    [13, 80],
    [21, 83],
  ])
    tree(x, z, 3.7, true);
  // Landmarks also delimit the outer edges of the terrain.
  for (const [x, z] of [
    [-15, 3],
    [-16, 35],
    [10, 36],
    [23, 40],
    [24, 65],
    [-16, 67],
    [61, 54],
    [69, 42],
    [91, 61],
    [118, 71],
    [113, 44],
    [60, 12],
    [90, 15],
    [32, 8],
    [54, 112],
    [78, 120],
    [114, 114],
    [-20, 126],
  ]) {
    const h = 5 + (Math.abs(x) % 6);
    form("427b60", x, z, 6, 6, h, -0.5, "round");
    blocks.push({ x, z, w: 3.6, d: 3.6, h, base: 0 });
  }
  if (draft)
    for (const [x, z, w, d, y] of [[mooncove.x - 2, mooncove.z, 5, 8, 4.14]])
      houses.push({ x, z, w, d, h: 5, color: "", bare: "", roofOnly: y });
  return {
    houses,
    lush,
    gardenTrees,
    pieces,
    blocks,
    parkBlocks,
    overhead: draft ? overhead : [],
    cameraBlocks: [...blocks, ...parkBlocks]
      .filter((b) => b.h > 0 && !shell.has(b))
      .map((b) =>
        b === cliff
          ? // The walking barrier spans the rise. The holds protrude 0.5 m
            // beyond its lower edge, where the rock face actually starts.
            {
              ...b,
              z: b.z - 0.25,
              d: b.d + 0.5,
              base: bank(b.x, b.z - b.d / 2),
            }
          : { ...b, base: b.base + bank(b.x, b.z) },
      ),
  };
}
