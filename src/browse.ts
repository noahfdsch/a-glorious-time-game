import { clamp, type Point } from "./motion.ts";
import { shelf } from "./shelf.ts";
import { stalls } from "./sites.ts";

// Looking closer at a market stand: step up to the table, choose a piece,
// take it, put it back. This file only holds the course of events. Drawing
// happens in market.ts.
//
// Places on the table as seen by the visitor: x to the right, z away from her.
export type Good = { name: string; x: number; z: number; yaw?: number };
export type Booth = {
  title: "Comics" | "Schmuck";
  goods: Good[];
  take: string;
};
const row = (names: string[], z: number, turn: number, gap = 0.4): Good[] =>
  names.map((name, i) => ({
    name,
    x: (i - (names.length - 1) / 2) * gap,
    z: z + (i % 2 ? 0.025 : 0),
    yaw: turn * Math.sin(i * 2.3 + 0.6),
  }));
export const booths: Booth[] = [
  {
    title: "Comics",
    take: "in die Hand nehmen",
    goods: row(
      shelf.map((comic) => comic.title),
      -0.24,
      0.07,
      0.315,
    ),
  },
  {
    title: "Schmuck",
    take: "in die Hand nehmen",
    goods: row(
      [
        "Blütenohrringe",
        "Gliederkette",
        "Ring mit Pfote",
        "Gedrehter Armreif",
        "Dicke Creolen",
        "Kette mit grüner Blüte",
      ],
      -0.26,
      0,
    ),
  },
];
export type Stand = (typeof stalls)[number];
export const boothOf = (stand: Stand) =>
  booths.find((b) => b.title === stand.title);
// Just outside of what the table blocks.
const gap = 1.35 / 2 + 0.32 + 0.02;
const smooth = (t: number) => t * t * (3 - 2 * t);
const toward = (from: number, to: number, step: number) =>
  from + clamp(to - from, -step, step);

export function browse(stand: Stand) {
  const booth = boothOf(stand)!,
    comics = booth.title === "Comics";
  let index = Math.min(2, booth.goods.length - 1),
    here = false,
    waited = 0,
    leaving = false,
    held = false,
    // Next piece while the current one goes back to the table.
    next = -1,
    near = 0,
    lift = 0,
    spin = 0;
  return {
    booth,
    stand,
    heading: -stand.side * (Math.PI / 2),
    // She shifts along the table so that every piece is within reach.
    spot(): Point {
      return {
        x: stand.x + stand.side * gap,
        z: stand.z + stand.side * booth.goods[index].x * 0.62,
      };
    },
    // Seconds on the way. Obstacles must never trap her in front of a stand.
    late: () => waited > 2.5,
    choose(dir: number) {
      if (!here || leaving) return;
      const to = clamp(
        (next < 0 ? index : next) + dir,
        0,
        booth.goods.length - 1,
      );
      if (held || lift > 0) {
        if (to === index) return;
        next = to;
        held = false;
      } else index = to;
    },
    // Picks a piece directly, for the mouse.
    pick(i: number) {
      if (!here || leaving || held || lift > 0) return;
      index = i;
      held = true;
    },
    act() {
      if (!here || leaving) return;
      next = -1;
      held = !held;
    },
    leave() {
      leaving = true;
      next = -1;
      held = false;
    },
    drag(dx: number) {
      if (held) spin += dx * 0.012;
    },
    update(dt: number, arrived: boolean) {
      if (!here) waited += dt;
      here ||= arrived;
      near = toward(
        near,
        here && !leaving ? 1 : 0,
        dt / (leaving ? 0.8 : 1.25),
      );
      lift = toward(lift, held && near > 0.75 ? 1 : 0, dt / 0.55);
      spin = lift === 0 ? 0 : spin + (comics ? 0 : dt * 0.7 * lift);
      if (next >= 0 && lift === 0) {
        index = next;
        next = -1;
        held = true;
      }
    },
    view() {
      return {
        index,
        here,
        leaving,
        held,
        spin,
        near: smooth(near),
        lift: smooth(lift),
        done: leaving && near === 0 && lift === 0,
      };
    },
    label() {
      return {
        name: booth.goods[next < 0 ? index : next].name,
        act: held ? "zurücklegen" : booth.take,
      };
    },
    text() {
      const { name, act } = this.label();
      return name + " · E " + act;
    },
  };
}
export type Visit = ReturnType<typeof browse>;
