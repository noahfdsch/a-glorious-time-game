import { dice, type Clay, type P3 } from "./clay";
import { bank, region, roads } from "./land";

export type Side = "south" | "north" | "west" | "east";
export type House = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  // Sides with their own shopfront keep only the upper windows from here.
  bare: string;
  roofOnly?: number;
  // Pale plaster and stone ledges instead of timber.
  shop?: boolean;
};
const oak = "a65d36",
  walnut = "6e3925",
  dark = "492c23",
  cream = "fff0c1",
  gold = "ffbc47";
const petals = ["ff704b", "fff2ba", "f79d44", "f95544", "ffd552"];
const leaves = ["36754b", "509147", "73ad47", "86b742", "285c41"];
const clayTiles = ["b94532", "db5e38", "c54b32", "e77647", "cb5431", "b54832"];
const looks = {
  home: {
    walls: ["f2cb86", "efc07a"],
    tiles: clayTiles,
    accent: "237773",
    trim: "58aba0",
    stone: ["b47a56", "d39a6c", "dca877", "cc8f5e"],
    pane: "4f8f97",
    pitch: 0.4,
  },
  duesseldorf: {
    walls: ["f3cf9b", "f0b98a", "e9d0a8", "eeb27c"],
    tiles: clayTiles,
    accent: "2f7f86",
    trim: "7cc0b4",
    stone: ["b47a56", "d39a6c", "dca877", "cc8f5e"],
    pane: "4d93a5",
    pitch: 0.72,
  },
  paris: {
    walls: ["f3dcc3", "f0c9b4", "f6e2c6", "eab9a6"],
    tiles: ["6d6489", "7c719a", "5d5779", "8b7ca3", "746a90"],
    accent: "5d7fa3",
    trim: "f7d9c8",
    stone: ["cfae98", "dfc3aa", "c5a290", "e6cdb4"],
    pane: "ffcf76",
    pitch: 0.95,
  },
  hoian: {
    // Turquoise fronts from WORLD-01 with weathered lighter bays.
    walls: ["2f9a96", "3aa79b", "278a8c"],
    tiles: ["a8492f", "c45f38", "93402d", "d27443", "b4532f"],
    accent: "8a4a28",
    trim: "f0b45c",
    stone: ["8d7a68", "a6917b", "7c6a5c", "b7a188"],
    pane: "ffcf76",
    pitch: 0.55,
  },
  straw: {
    walls: ["d3a263", "c8955a"],
    tiles: ["dfad46", "e9c062", "cf9a3a", "f0cd78", "c98f35"],
    accent: "7d5a33",
    trim: "e8c98a",
    stone: ["a48a68", "bda27c"],
    pane: "5d6f5a",
    pitch: 0.85,
  },
};
function lookFor(house: House) {
  if (house.h < 3) return looks.straw;
  if (house.x > 145) return looks.hoian;
  const name = region(house.x, house.z);
  if (name === "Paris") return looks.paris;
  return house.z < 40 ? looks.home : looks.duesseldorf;
}
function roadGap(x: number, z: number) {
  let gap = Infinity;
  for (const { points, width } of roads)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        dx = points[i][0] - a,
        dz = points[i][1] - b;
      const t = Math.min(
        1,
        Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
      );
      gap = Math.min(
        gap,
        Math.hypot(x - a - dx * t, z - b - dz * t) - width / 2,
      );
    }
  return gap;
}

// Tiled gable or hipped roof over a footprint. y is the top of the wall.
export function roof(
  c: Clay,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  {
    pitch = 0.6,
    hip = false,
    alongX = w >= d,
    over = 0.42,
    tiles = clayTiles,
    wall = "f7cd8b",
    straw = false,
  } = {},
) {
  const run = (alongX ? d : w) / 2,
    half = (alongX ? w : d) / 2;
  const rise = run * pitch,
    drop = over * pitch;
  const at = (u: number, v: number, h: number): P3 =>
    alongX ? [x + u, y + h, z + v] : [x + v, y + h, z + u];
  const end = half + over,
    out = run + over,
    ridge = hip ? Math.max(0.05, end - out) : end;
  const size = straw ? { length: 0.62, width: 0.42, lift: 0.17 } : {};
  for (const s of [-1, 1]) {
    c.tiles(
      tiles,
      at(-end, s * out, -drop),
      at(end, s * out, -drop),
      at(-ridge, 0, rise),
      at(ridge, 0, rise),
      size,
    );
    c.beam(
      oak,
      at(-end, s * out, -drop - 0.03),
      at(end, s * out, -drop - 0.03),
      0.14,
      0.16,
    );
    if (hip) {
      c.tiles(
        tiles,
        at(s * end, -out, -drop),
        at(s * end, out, -drop),
        at(s * ridge, 0, rise),
        at(s * ridge, 0, rise),
        size,
      );
      c.beam(
        oak,
        at(s * end, -out, -drop - 0.03),
        at(s * end, out, -drop - 0.03),
        0.14,
        0.16,
      );
      for (const t of [-1, 1])
        c.beam(
          tiles[1],
          at(s * end, t * out, -drop + 0.1),
          at(s * ridge, 0, rise + 0.1),
          0.22,
          0.15,
        );
    } else {
      // Planked gable with a truss, like the front of the cottage.
      const normal: P3 = alongX ? [s, 0, 0] : [0, 0, s];
      c.face(
        wall,
        [at(s * half, -run, 0), at(s * half, run, 0), at(s * half, 0, rise)],
        normal,
      );
      const v = s * (half + 0.05);
      for (const t of [-1, 1]) {
        c.beam(
          walnut,
          at(s * end, t * out, -drop + 0.02),
          at(s * end, 0, rise + 0.02),
          0.11,
          0.27,
        );
        c.beam(
          "ffc578",
          at(s * (end + 0.05), t * out, -drop + 0.1),
          at(s * (end + 0.05), 0, rise + 0.1),
          0.05,
          0.06,
        );
        c.beam(oak, at(v, t * run * 0.52, 0), at(v, 0, rise * 0.62), 0.13);
      }
      c.beam(oak, at(v, 0, 0), at(v, 0, rise * 0.95), 0.15);
    }
  }
  // Ridge caps.
  const n = Math.max(1, Math.round((ridge * 2) / 0.55));
  for (let i = 0; i < n; i++) {
    const u = -ridge + ((i + 0.5) * ridge * 2) / n;
    const p = at(u, 0, rise + 0.1);
    c.box(
      tiles[i % tiles.length],
      p[0],
      p[1],
      p[2],
      alongX ? (ridge * 2) / n : 0.36,
      0.24,
      alongX ? 0.36 : (ridge * 2) / n,
      { soft: 0.09 },
    );
  }
  return rise;
}

export function flowers(
  c: Clay,
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  length: number,
  rand: () => number,
) {
  const n = Math.max(3, Math.round(length / 0.24));
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * length;
    const px = x + dx * t,
      pz = z + dz * t;
    const s = 0.27 + rand() * 0.1;
    c.ball(
      leaves[Math.floor(rand() * 5)],
      px,
      y + rand() * 0.05,
      pz,
      s,
      s * 0.95,
      s,
    );
    if (i % 3 !== 1)
      c.ball(
        petals[Math.floor(rand() * 5)],
        px + (rand() - 0.5) * 0.12,
        y + 0.13 + rand() * 0.07,
        pz + (rand() - 0.5) * 0.12,
        0.16,
        0.14,
        0.16,
      );
  }
}

export function cottage(c: Clay, house: House) {
  const { x, z, w, d, h, bare } = house;
  const look = lookFor(house);
  const rand = dice(x, z);
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)];
  const floor = bank(x, z);
  const straw = look === looks.straw;
  const paris = look === looks.paris;
  const sides: Side[] = ["south", "north", "west", "east"];
  const gaps = sides.map((side) =>
    roadGap(
      x + (side === "west" ? -w : side === "east" ? w : 0) / 2,
      z + (side === "south" ? -d : side === "north" ? d : 0) / 2,
    ),
  );
  const front = sides[gaps.indexOf(Math.min(...gaps))];
  const { shop } = house;
  const wall = shop ? "fff4de" : pick(look.walls);
  const timber = shop ? "ecd9bd" : walnut,
    accent = shop ? "3d4a50" : look.accent,
    trim = shop ? "5d6c72" : look.trim,
    wood = shop ? "f3e2c6" : oak;
  if (house.roofOnly === undefined) {
    // Foundations reach down to the lowest corner on slopes.
    const low =
      Math.min(
        ...[-1, 1].flatMap((s) =>
          [-1, 1].map((t) => bank(x + (s * w) / 2, z + (t * d) / 2)),
        ),
      ) - 0.3;
    const foot = Math.min(low, floor - 0.1);
    c.box(wall, x, (foot + floor + h) / 2, z, w, floor + h - foot, d, {
      soil: floor,
      soft: 0.03,
    });
    for (const side of sides) {
      const along = side === "south" || side === "north";
      const sign = side === "south" || side === "west" ? -1 : 1;
      const len = along ? w : d,
        off = (along ? d : w) / 2;
      const px = (u: number, v: number) =>
        along ? x + u : x + sign * (off + v);
      const pz = (u: number, v: number) =>
        along ? z + sign * (off + v) : z + u;
      const part = (
        color: string,
        u: number,
        v: number,
        y: number,
        width: number,
        depth: number,
        height: number,
        soft = 0.05,
      ) =>
        c.box(
          color,
          px(u, v),
          floor + y,
          pz(u, v),
          along ? width : depth,
          height,
          along ? depth : width,
          { soil: floor, soft },
        );
      const line = (
        color: string,
        u: number,
        y: number,
        u2: number,
        y2: number,
        t = 0.13,
      ) =>
        c.beam(
          color,
          [px(u, 0.03), floor + y, pz(u, 0.03)],
          [px(u2, 0.03), floor + y2, pz(u2, 0.03)],
          along ? t : 0.12,
          along ? t : t,
        );
      if (!straw && !(shop && bare.includes(side))) {
        const n = Math.max(3, Math.round(len / 0.78));
        c.near(() => {
          for (let i = 0; i < n; i++)
            part(
              pick(look.stone),
              ((i + 0.5) / n - 0.5) * len,
              0.03,
              0.02,
              len / n - 0.03,
              0.16,
              0.86,
              0.06,
            );
        });
      }
      part(timber, 0, 0.05, h - 0.12, len + 0.2, 0.16, 0.2);
      for (const s of [-1, 1])
        part(
          timber,
          (s * len) / 2 - s * 0.04,
          0.04,
          h / 2 + 0.2,
          0.2,
          0.17,
          h - 0.4,
        );
      const floors = straw ? 1 : Math.max(1, Math.floor((h - 0.2) / 2.3));
      const storey = h / floors;
      for (let f = 1; f < floors; f++) {
        part(wood, 0, 0.05, f * storey, len, 0.13, 0.17);
        part(cream, 0, 0.08, f * storey + 0.11, len, 0.07, 0.05);
      }
      const isFront = side === front;
      const bays = Math.max(1, Math.floor(len / 1.95));
      for (let f = bare.includes(side) ? 1 : 0; f < floors; f++)
        for (let b = 0; b < bays; b++) {
          const u = ((b + 0.5) / bays - 0.5) * (len - 0.3);
          const door = isFront && f === 0 && b === Math.floor(bays / 2);
          const y0 = f * storey;
          if (door) {
            const high = Math.min(2.1, h - 0.35);
            part(dark, u, 0.05, high / 2, 1.18, 0.14, high);
            for (let i = 0; i < 4; i++)
              part(
                accent,
                u - 0.36 + i * 0.24,
                0.12,
                high / 2 - 0.03,
                0.22,
                0.09,
                high - 0.16,
                0.03,
              );
            for (const s of [-1, 1])
              part(wood, u + s * 0.62, 0.13, high / 2, 0.15, 0.2, high);
            part(wood, u, 0.14, high + 0.05, 1.5, 0.24, 0.17);
            part(gold, u + 0.3, 0.2, high * 0.46, 0.09, 0.07, 0.09, 0);
            part(look.stone[0], u, 0.3, 0.05, 1.4, 0.55, 0.16);
            if (!straw) {
              part("ffb448", u + 0.86, 0.24, 1.86, 0.17, 0.17, 0.25, 0.04);
              part(dark, u + 0.86, 0.24, 2.02, 0.24, 0.24, 0.08, 0);
            }
            continue;
          }
          const ww = Math.min(1, (len / bays) * 0.5),
            hh = Math.min(1.35, storey - 1.05);
          const y = y0 + (straw ? 1.15 : f ? 0.52 : 0.98) + hh / 2;
          part(look.pane, u, 0.03, y, ww, 0.1, hh, 0);
          for (const s of [-1, 1]) {
            part(cream, u + (s * ww) / 2, 0.08, y, 0.09, 0.1, hh + 0.08, 0);
            part(cream, u, 0.08, y + (s * hh) / 2, ww + 0.09, 0.1, 0.09, 0);
            if (!straw && len / bays > 1.7) {
              part(
                accent,
                u + s * (ww / 2 + 0.24),
                0.07,
                y,
                0.36,
                0.09,
                hh + 0.06,
                0.03,
              );
              c.near(() => {
                for (const t of [-0.28, 0, 0.28])
                  part(
                    trim,
                    u + s * (ww / 2 + 0.24),
                    0.12,
                    y + t * hh,
                    0.26,
                    0.03,
                    0.05,
                    0,
                  );
              });
            }
          }
          part(cream, u, 0.09, y, 0.055, 0.07, hh, 0);
          part(cream, u, 0.09, y + hh * 0.14, ww, 0.07, 0.055, 0);
          part(wood, u, 0.15, y - hh / 2 - 0.08, ww + 0.34, 0.26, 0.09);
          part(wood, u, 0.1, y + hh / 2 + 0.11, ww + 0.26, 0.17, 0.11);
          if (
            !straw &&
            (f === 0 || isFront) &&
            gaps[sides.indexOf(side)] < 14
          ) {
            part(timber, u, 0.24, y - hh / 2 - 0.23, ww + 0.2, 0.28, 0.24);
            c.near(() =>
              flowers(
                c,
                px(u, 0.26),
                floor + y - hh / 2 - 0.03,
                pz(u, 0.26),
                along ? 1 : 0,
                along ? 0 : 1,
                ww + 0.12,
                rand,
              ),
            );
          }
        }
      // Timber braces on the top storey, or under the eaves of a single floor.
      if (!straw && !paris && !shop)
        for (const s of [-1, 1])
          line(
            wood,
            (s * len) / 2 - s * 0.1,
            h - storey * 0.5,
            (s * len) / 2 - s * 0.62,
            h - 0.2,
          );
      // Ivy climbs one corner of the front.
      if (isFront && !straw && !bare.includes(side)) {
        const s = rand() < 0.5 ? -1 : 1;
        c.near(() => {
          for (let i = 0; i < 15; i++) {
            const u = s * (len / 2 - 0.1 - rand() * 0.42);
            const y = h - 0.15 - i * 0.14 * (h / 4.4);
            const size = 0.2 + rand() * 0.2;
            c.ball(
              pick(leaves),
              px(u, 0.13),
              floor + y,
              pz(u, 0.13),
              size,
              size,
              size,
            );
            if (i % 4 === 1)
              c.ball(
                pick(petals),
                px(u, 0.27),
                floor + y,
                pz(u, 0.27),
                0.12,
                0.12,
                0.12,
              );
          }
        });
      }
    }
  }
  const y = floor + (house.roofOnly ?? h);
  const frontX = front === "west" || front === "east";
  const rise = roof(c, x, z, w, d, y, {
    pitch: look.pitch,
    hip: paris || straw || house.roofOnly !== undefined,
    alongX: Math.abs(w - d) > 1.4 ? w > d : !frontX,
    over: straw ? 0.85 : 0.42,
    tiles:
      house.roofOnly !== undefined && house.z > 60
        ? ["2f5d86", "3a6d96", "285075", "467aa3"]
        : look.tiles,
    wall,
    straw,
  });
  if (straw || house.roofOnly !== undefined || look === looks.hoian) return;
  // A small capped chimney.
  const cx = x + w * 0.24,
    cz = z + d * 0.2,
    top = y + rise * 0.55;
  c.box(paris ? "d9a48c" : "b9583a", cx, top + 0.45, cz, 0.62, 1.7, 0.62);
  c.box(walnut, cx, top + 1.34, cz, 0.8, 0.13, 0.8);
  for (const s of [-1, 1])
    c.box("de7646", cx + s * 0.15, top + 1.52, cz, 0.21, 0.3, 0.24);
}
