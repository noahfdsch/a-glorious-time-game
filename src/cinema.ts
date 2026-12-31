import type { Block, Point } from "./motion.ts";

// The last evening at home. Once she has seen all three journeys, a projector
// stands on the lawn. She sits down with George in the middle and the photos
// run on the screen. This file holds places and the course of events, drawing
// happens in projector.ts.
export const lawn = { x: 9.3, z: 4.3 };
export const screen = { w: 3.84, h: 2.16, low: 1.3, ahead: 4.6 };
export const filmSeat = {
  x: lawn.x - 0.8,
  z: lawn.z + 0.2,
  yaw: 0,
  dog: { x: lawn.x, z: lawn.z + 0.04 },
  label: "Filmabend starten",
};
// Where both stand after getting up.
export const filmExit: { her: Point; dog: Point } = {
  her: { x: lawn.x - 1, z: lawn.z + 1 },
  dog: { x: lawn.x + 0.9, z: lawn.z + 1.05 },
};
// The woven mat, no grass pokes through it.
export const mat = { x: lawn.x, z: lawn.z + 0.35, w: 3.9, d: 2.5 };
// Sofa, crate with the projector, screen and the posts of the string lights.
export const posts = [
  [-3, -1.05, 2.9],
  [3, -1.05, 2.9],
  [-2.95, 4.35, 4.15],
  [2.95, 4.35, 4.15],
] as const;
export const filmBlocks: Block[] = [
  { x: lawn.x, z: lawn.z - 0.03, w: 2.7, d: 0.95, h: 0.8, base: 0 },
  { x: lawn.x, z: lawn.z + 1.85, w: 0.72, d: 0.5, h: 0.6, base: 0 },
  { x: lawn.x, z: lawn.z + screen.ahead, w: 4.4, d: 0.3, h: 3.4, base: 0 },
  ...posts.map(([x, z, h]) => ({
    x: lawn.x + x,
    z: lawn.z + z,
    w: 0.12,
    d: 0.12,
    h,
    base: 0,
  })),
];
export const nearFilm = (p: Point) =>
  Math.abs(p.x - lawn.x) < 2.3 && Math.abs(p.z - lawn.z) < 2.3;

const chapters = [["Düsseldorf"], ["Paris"], ["Hội An", "Đà Nẵng"]];
export function journey(before: number[] = []) {
  const seen = new Set(before.filter((i) => i in chapters));
  return {
    // True when this place opens a new chapter.
    visit(place: string) {
      const i = chapters.findIndex((names) => names.includes(place));
      if (i < 0 || seen.has(i)) return false;
      seen.add(i);
      return true;
    },
    seen: () => [...seen],
    complete: () => seen.size === chapters.length,
  };
}

const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
// Night falls, the lamp comes on, then one picture after the other. The first
// slide is the title, the last one the message, which stays.
export const pace = { dark: 1.6, lamp: 0.9, title: 4, photo: 6, fade: 1.1 };
export function show(slides: number) {
  let time = 0,
    index = 0,
    // Seconds the current slide has been on.
    shown = 0,
    before: { index: number; shown: number } | undefined;
  const last = slides - 1;
  function turn(to: number) {
    if (to === index || to < 0 || to > last) return;
    before = { index, shown };
    index = to;
    shown = 0;
  }
  return {
    // A and D leaf through the pictures by hand.
    skip(dir: number) {
      if (time > pace.dark + pace.lamp) turn(index + dir);
    },
    update(dt: number) {
      time += dt;
      if (time < pace.dark) return;
      shown += dt;
      if (before) before.shown += dt;
      if (shown >= pace.fade) before = undefined;
      if (index < last && shown > (index ? pace.photo : pace.title))
        turn(index + 1);
    },
    view: () => ({
      time,
      // Brightness of the lamp.
      light: smooth((time - pace.dark) / pace.lamp),
      index,
      shown,
      before,
      // How far the current slide covers the one before.
      blend: before ? smooth(shown / pace.fade) : 1,
      done: index === last && shown > 3,
    }),
    text: () =>
      time < 5.5
        ? "Filmabend · E zum Aufstehen"
        : index === last && shown > 5
          ? "E zum Aufstehen"
          : "",
  };
}
export type Show = ReturnType<typeof show>;
