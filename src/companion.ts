import { clamp, type Block, type Point } from "./motion.ts";

import { within as inside } from "./land.ts";
import { homeDoor, stalls } from "./sites.ts";
export const stall = stalls[0];
const scents = stalls.map((s) => ({ x: s.x + s.side * 1.5, z: s.z }));
// Short, optional cues in the direction of travel. A detour always wins.
const forks = [
  { x: 0, z: 65, tx: -0.7, tz: 69 },
  { x: 0, z: 69, tx: 4.8, tz: 71 },
  { x: 3.7, z: 79, tx: 2, tz: 81 },
  { x: 0, z: 89, tx: 0, tz: 93 },
  { x: 0, z: 105, tx: 0, tz: 108.5 },
  { x: 58, z: 80, tx: 60.5, tz: 76.5 },
  { x: 16, z: 0, tx: 18, tz: 3.3 },
  { x: 36, z: 150, tx: 39, tz: 153 },
  { x: 42, z: 148, tx: 46, tz: 150 },
  { x: 180, z: 120, tx: 182, tz: 116 },
];
export function nearestStand(p: Point) {
  return stalls.reduce((a, b) => (gap(p, b) < gap(p, a) ? b : a));
}
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

// Obstacles are footprints on the connected walking surface, including river banks.
export function paths(blocks: Block[]) {
  const boxes = blocks
    .filter((b) => b.base < 1)
    .map((b) => ({ x: b.x, z: b.z, w: b.w / 2 + 0.32, d: b.d / 2 + 0.32 }));
  type Box = (typeof boxes)[number];
  const cells = new Map<number, Box[]>();
  const cell = (n: number) => Math.floor(n / 12);
  const key = (x: number, z: number) => x * 1024 + z;
  for (const r of boxes) {
    for (let x = cell(r.x - r.w); x <= cell(r.x + r.w); x++)
      for (let z = cell(r.z - r.d); z <= cell(r.z + r.d); z++) {
        const id = key(x, z);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id)!.push(r);
      }
  }
  function clear(a: Point, b: Point) {
    if (!inside(b)) return false;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2;
    const right = cell(Math.max(a.x, b.x)),
      top = cell(Math.max(a.z, b.z));
    for (let x = cell(Math.min(a.x, b.x)); x <= right; x++)
      for (let z = cell(Math.min(a.z, b.z)); z <= top; z++) {
        const local = cells.get(key(x, z));
        if (!local) continue;
        for (const r of local) {
          if (
            Math.abs(mx - r.x) < r.w + Math.abs(dx) / 2 &&
            Math.abs(mz - r.z) < r.d + Math.abs(dz) / 2 &&
            Math.abs((a.x - r.x) * dz - (a.z - r.z) * dx) <=
              r.w * Math.abs(dz) + r.d * Math.abs(dx)
          )
            return false;
        }
      }
    return true;
  }
  const bends = new Map<Box, Point[]>();
  for (const r of boxes) {
    const corners: Point[] = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const p = { x: r.x + sx * (r.w + 0.04), z: r.z + sz * (r.d + 0.04) };
        if (clear(p, p)) corners.push(p);
      }
    bends.set(r, corners);
  }
  // Local visibility graph. Include both ends of a long wall even when
  // only its middle crosses the search window. Check edges against all cells.
  function search(a: Point, b: Point, pad: number) {
    const nearby = new Set<Box>();
    const right = cell(Math.max(a.x, b.x) + pad),
      top = cell(Math.max(a.z, b.z) + pad);
    for (let x = cell(Math.min(a.x, b.x) - pad); x <= right; x++)
      for (let z = cell(Math.min(a.z, b.z) - pad); z <= top; z++)
        for (const r of cells.get(key(x, z)) ?? []) nearby.add(r);
    const nodes = Array.from(nearby).flatMap((r) => bends.get(r)!);
    // A* from the goal. The first visible bend popped gives the next step.
    const costs = nodes.map((p) => (clear(p, b) ? gap(p, b) : Infinity));
    const estimate = nodes.map((p) => gap(a, p));
    while (true) {
      let current = -1,
        best = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const score = costs[i] + estimate[i];
        if (score < best) {
          best = score;
          current = i;
        }
      }
      if (current < 0) return;
      const p = nodes[current];
      if (clear(a, p)) return p;
      estimate[current] = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        if (estimate[i] === Infinity || costs[i] <= costs[current]) continue;
        const candidate = costs[current] + gap(p, nodes[i]);
        if (candidate < costs[i] && clear(p, nodes[i])) costs[i] = candidate;
      }
    }
  }
  let cached: { start: Point; goal: Point; via: Point } | undefined;
  function next(a: Point, b: Point) {
    if (clear(a, b)) return b;
    if (!clear(b, b)) return a;
    if (
      cached &&
      gap(a, cached.start) < 0.5 &&
      gap(b, cached.goal) < 0.3 &&
      gap(a, cached.via) > 0.05 &&
      clear(a, cached.via)
    )
      return cached.via;
    const via = search(a, b, 3) ?? search(a, b, 30) ?? search(a, b, 256) ?? a;
    cached = { start: { ...a }, goal: { ...b }, via };
    return via;
  }
  return { clear, next };
}

// Commands from the player. George walks over, looks up and then performs.
export type Trick = "paw" | "down" | "out" | "pet";
const lasting: Record<Trick, number> = {
  paw: 4.6,
  down: 9,
  out: 7.6,
  pet: 6,
};
export const tricks: Record<Trick, string> = {
  paw: "Pfötchen",
  down: "Hinlegen",
  out: "Freude",
  pet: "Kuscheln",
};
const barks = [0.55, 0.95, 2.9, 3.3, 5.6, 5.95],
  sneezes = [1.6, 2.2, 3.68, 4.2, 4.72, 6.62, 7.1];
// Joy over a walk: he hops with his front paws, barks and sneezes a lot.
export function joy(t: number) {
  const pulse = (starts: number[], length: number) => {
    const at = starts.find((s) => t >= s && t < s + length);
    return at === undefined ? 0 : Math.sin(((t - at) / length) * Math.PI);
  };
  const sneezeAt = sneezes.find((s) => t >= s && t < s + 0.5);
  return {
    bark: pulse(barks, 0.32),
    // Excited jumps in between carry no sound.
    hop: Math.max(
      pulse(barks, 0.38),
      0.8 * pulse([0.12, 1.28, 2.6, 5.3, 6.3], 0.32),
    ),
    // Same scale as the sneeze of the greeting, which runs from 0.66 to 0.
    sneeze: sneezeAt === undefined ? 0 : 0.66 * (1 - (t - sneezeAt) / 0.5),
  };
}

type Walk = {
  position: Point;
  yaw: number;
  phase: number;
  speed: number;
  sneeze: number;
  state: string;
  lift?: number;
  trick?: { kind: Trick; t: number };
};

export function companion(blocks: Block[]) {
  const map = paths(blocks);
  const position = { ...homeDoor };
  let scent = scents[0];
  let sniffSpot = scent;
  let cue: Point | undefined,
    cueTime = 0;
  const shown = new Set<(typeof forks)[number]>();
  let yaw = Math.PI,
    side = 1,
    greeting = true,
    armed = true,
    curious = false;
  let sniff = 0,
    sneeze = 0,
    speed = 0,
    phase = 0,
    resting = false;
  let trick:
    | { kind: Trick; spot: Point; t: number; waited: number }
    | undefined;
  // He takes a place next to the player, so that both are in view.
  function command(kind: Trick, player: Point, view: number) {
    if (greeting || descent) return false;
    const right = { x: Math.cos(view), z: -Math.sin(view) };
    const near =
      (position.x - player.x) * right.x + (position.z - player.z) * right.z < 0
        ? -1
        : 1;
    const reach = kind === "paw" ? 1.02 : kind === "pet" ? 0.86 : 1.2;
    let spot = { ...position };
    for (const turn of [1.45, -1.45, 0.8, -0.8, 2.3, -2.3]) {
      const a = view + turn * near;
      const p = {
        x: player.x + Math.sin(a) * reach,
        z: player.z + Math.cos(a) * reach,
      };
      if (map.clear(player, p)) {
        spot = p;
        break;
      }
    }
    trick = { kind, spot, t: 0, waited: 0 };
    curious = false;
    cue = undefined;
    return true;
  }
  function perform(player: Point, dt: number) {
    const now = trick!;
    now.waited += dt;
    const waypoint = map.next(position, now.spot);
    const remaining = gap(position, waypoint);
    const there =
      now.t > 0 || gap(position, now.spot) < 0.05 || now.waited > 3.5;
    const step = there ? 0 : Math.min(remaining, 3.4 * dt);
    if (step > 0) {
      position.x += ((waypoint.x - position.x) * step) / remaining;
      position.z += ((waypoint.z - position.z) * step) / remaining;
      phase += step * 6;
    }
    const look = there ? player : waypoint;
    const angle = Math.atan2(look.x - position.x, look.z - position.z) - yaw;
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    // Once around himself for sheer joy.
    const spinning = now.kind === "out" && now.t > 4.95 && now.t < 5.6;
    yaw += spinning ? (dt * Math.PI * 2) / 0.65 : clamp(turn, -dt * 9, dt * 9);
    if (now.t > 0 || (there && Math.abs(turn) < 0.25)) now.t += dt;
    speed = 0;
    resting = true;
    const { kind, t } = now;
    if (t > lasting[kind]) trick = undefined;
    return {
      position,
      yaw,
      phase,
      speed: step / Math.max(dt, 0.001),
      sneeze: kind === "out" ? joy(t).sneeze : 0,
      state: tricks[kind],
      trick: { kind, t },
    };
  }
  function reset(at?: Point, greet = !at) {
    trick = undefined;
    descent = undefined;
    shown.clear();
    cue = undefined;
    cueTime = 0;
    Object.assign(position, at ?? homeDoor);
    yaw = Math.PI;
    side = 1;
    greeting = greet;
    armed = true;
    curious = false;
    sniffSpot = scent;
    sniff = sneeze = speed = phase = 0;
    resting = false;
  }
  let descent: { from: Point; to: Point; t: number } | undefined;
  function update(
    player: Point,
    facing: number,
    moving: boolean,
    dt: number,
    watching?: Point,
  ): Walk {
    if (descent) {
      const { from, to } = descent;
      const t = (descent.t = Math.min(1, descent.t + dt / 0.36));
      position.x = from.x + (to.x - from.x) * t;
      position.z = from.z + (to.z - from.z) * t;
      if (t === 1) descent = undefined;
      return {
        position,
        yaw,
        phase,
        speed: 0,
        sneeze: 0,
        state: "Absteigen",
        lift: 0.558 * (1 - t) + 1.4 * t * (1 - t),
      };
    }
    const distance = gap(position, player);
    // Walking on ends every command.
    if (trick && (moving || distance > 7)) trick = undefined;
    if (trick) return perform(player, dt);
    if (!curious) {
      const closest = scents[stalls.indexOf(nearestStand(player))];
      if (closest !== scent) armed = true;
      scent = closest;
    }
    const fromStand = gap(player, scent);
    if (fromStand > 6) armed = true;
    if (greeting && distance < 1.6 && map.clear(position, player)) {
      greeting = false;
      sneeze = 0.66;
    }
    sneeze = Math.max(0, sneeze - dt);
    if (
      !greeting &&
      armed &&
      fromStand < 5.2 &&
      map.clear(player, scent) &&
      distance < 2.6
    ) {
      curious = true;
      sniffSpot = scent;
      armed = false;
      sniff = 0;
    }
    // Make room once at the counter without restarting the sniff timer.
    if (curious && sniffSpot === scent && fromStand < 1.05) {
      const direction = player.z > scent.z ? -1 : 1;
      const beside = { x: scent.x, z: scent.z + direction * 1.1 };
      if (map.clear(scent, beside)) sniffSpot = beside;
    }
    // Let George finish a noticeable sniff even when the player walks past.
    const leaving = fromStand > 4 || distance > 4.5;
    if (
      curious &&
      (gap(player, sniffSpot) < 0.7 ||
        (!sniff && fromStand > 5.6) ||
        distance > 8 ||
        !map.clear(player, scent))
    )
      curious = false;
    const sniffing = curious && gap(position, sniffSpot) < 0.12;
    if (sniffing) {
      sniff += dt;
      if (sniff >= (leaving ? 1.65 : 2.2)) curious = false;
    }
    const dx = Math.sin(facing),
      dz = Math.cos(facing);
    for (const fork of forks) {
      const range = gap(fork, player);
      if (range > 10) shown.delete(fork);
      if (
        range > 1.8 ||
        !moving ||
        greeting ||
        curious ||
        cue ||
        shown.has(fork)
      )
        continue;
      const target = { x: fork.tx, z: fork.tz };
      const approach = (fork.tx - fork.x) * dx + (fork.tz - fork.z) * dz;
      if (approach > 0.5 && map.clear(player, target) && distance < 3) {
        shown.add(fork);
        cue = target;
        cueTime = 2.8;
      }
    }
    if (cue) {
      cueTime -= dt;
      const away =
        moving && (cue.x - player.x) * dx + (cue.z - player.z) * dz < -0.25;
      if (
        cueTime <= 0 ||
        curious ||
        away ||
        gap(cue, player) < 1.25 ||
        gap(cue, player) > 6.3 ||
        !map.clear(player, cue)
      )
        cue = undefined;
    }
    const offset = (lateral: number, forward: number) => ({
      x: player.x + lateral * dz + forward * dx,
      z: player.z - lateral * dx + forward * dz,
    });
    const lead = moving ? 0.42 : 0.24;
    const left = offset(-side * 1.12, lead),
      right = offset(side * 1.12, lead);
    let goal = right;
    if (
      !map.clear(player, right) ||
      gap(position, left) + 0.8 < gap(position, right)
    ) {
      if (map.clear(player, left)) {
        side *= -1;
        goal = left;
      }
    }
    if (!map.clear(player, goal)) {
      // A saved spot can lie a hair inside a wall, then he waits.
      goal = [
        offset(0, -1),
        offset(0, 1),
        offset(side * 0.65, 0),
        offset(-side * 0.65, 0),
        player,
      ].find((p) => map.clear(player, p)) ?? { ...position };
    }
    if (cue) goal = cue;
    if (curious) goal = sniffSpot;
    const waypoint = map.next(position, goal);
    const remaining = gap(position, waypoint);
    const arrived = waypoint === goal && remaining < (resting ? 0.18 : 0.045);
    resting = arrived;
    const targetSpeed =
      arrived || (sneeze > 0 && !moving)
        ? 0
        : Math.min(
            greeting ? 5.8 : gap(position, goal) > 0.8 ? 6.6 : 4.7,
            waypoint === goal ? remaining * 9 : 7,
          );
    speed += clamp(targetSpeed - speed, -dt * 24, dt * 22);
    const step = arrived ? 0 : Math.min(remaining, speed * dt);
    const look =
      step > 0
        ? waypoint
        : curious
          ? stalls[scents.indexOf(scent)]
          : (watching ?? player);
    if (step > 0 || !moving || curious || cue) {
      const angle = Math.atan2(look.x - position.x, look.z - position.z) - yaw;
      yaw += clamp(
        Math.atan2(Math.sin(angle), Math.cos(angle)),
        -dt * 9,
        dt * 9,
      );
    }
    if (step > 0) {
      position.x += ((waypoint.x - position.x) * step) / remaining;
      position.z += ((waypoint.z - position.z) * step) / remaining;
      phase += step * 6;
    }
    return {
      position,
      yaw,
      phase,
      speed: step / Math.max(dt, 0.001),
      sneeze,
      state: greeting
        ? "Begrüßung"
        : sneeze > 0
          ? "Niesen"
          : curious
            ? sniffing
              ? "Schnüffeln"
              : "Entdecken"
            : cue
              ? arrived
                ? "Zurückblicken"
                : "Vorauslaufen"
              : arrived
                ? "Warten"
                : "Begleiten",
    };
  }
  function leaveChair(chair: Point & { otherZ: number }) {
    // Step off the foot of the neighboring lounger, clear of the parasol.
    const landing = { x: chair.x + 1.68, z: chair.otherZ };
    stepDown({ x: chair.x + 0.55, z: chair.otherZ }, landing);
  }
  function stepDown(from: Point, landing: Point) {
    if (map.clear(landing, landing)) {
      descent = {
        from,
        to: landing,
        t: 0,
      };
      yaw = Math.atan2(landing.x - from.x, landing.z - from.z);
      speed = 0;
      resting = curious = false;
      cue = undefined;
    }
  }
  return { reset, update, leaveChair, stepDown, command };
}
