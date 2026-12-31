import type { Scene } from "@babylonjs/core/scene";
import type { Material } from "@babylonjs/core/Materials/material";
import type { Plane } from "@babylonjs/core/Maths/math.plane";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { mix, type Baked } from "./flesh";
import { spawner, type Spawn } from "./mesh";
import {
  at,
  names,
  parts,
  sauce,
  sew,
  sides,
  type Part,
  type Smear,
} from "./traveler";
import { standard, type Look } from "./wardrobe";

// Finished parts for all figures. The previews in the editor prepare them, so
// that a click only has to put them on.
const stock = new Map<string, Spawn>();
const keyOf = (part: Part, look: Look) =>
  part + "/" + parts[part][1].map((k) => look[k]).join("/");
export const missing = (look: Look) =>
  names
    .map((part) => ({ part, key: keyOf(part, look) }))
    .filter(({ key }) => !stock.has(key));
export function store(key: string, baked: Baked) {
  const spawn = spawner(baked);
  stock.set(key, spawn);
  // Keep recent choices ready without collecting every combination.
  if (stock.size > 150) stock.delete(stock.keys().next().value!);
  return spawn;
}

export type Pose = {
  // Speed on foot in m/s and the position within the step.
  walk?: number;
  phase?: number;
  // Hip angle on seats and how far the knees bend.
  sit?: number;
  knee?: number;
  // Legs apart on a saddle.
  astride?: number;
  climb?: { cycle: number; blend: number };
  toss?: { arm: number; blend: number };
  cup?: boolean;
  // Squats down and holds out the right hand.
  offer?: number;
  // The same squat with the hand on his head.
  stroke?: boolean;
  // Free arms, for example at the wardrobe: forward, outward and elbow.
  arms?: { right: Reach; left: Reach; blend: number };
};
export type Reach = [number, number, number];
export function traveler(scene: Scene, first: Look = standard) {
  const root = new TransformNode("Spielfigur", scene);
  const worn = new Map<Part, { key: string; piece: ReturnType<Spawn> }>();
  function wear(look: Look) {
    for (const part of names) {
      const key = keyOf(part, look);
      const before = worn.get(part);
      if (before?.key === key) continue;
      const spawn = stock.get(key) ?? store(key, sew(part, look));
      // Used again, so it stays longer.
      stock.delete(key);
      stock.set(key, spawn);
      const piece = spawn(scene, "Figur " + part, worn.get("face")?.piece);
      worn.set(part, { key, piece });
      if (before) {
        before.piece.mesh.skeleton?.dispose();
        before.piece.mesh.dispose();
      }
    }
  }
  wear(first);
  const { root: figure, joints: j } = worn.get("face")!.piece;
  figure.parent = root;
  // The game turns its figures by half a circle.
  figure.rotation.y = Math.PI;
  const rest = j.cheek.position.clone();
  let cropped: Material | undefined, whole: Material | undefined;
  let gait = 0,
    holding = 0;
  // Opens the mouth, 1 is a hearty bite. grind moves the jaw sideways, cheek
  // shows that something is in there.
  function mouth(open: number, grind = 0, cheek = 0) {
    j.jaw.rotation.set(0.23 * open, 0.05 * grind, 0);
    j.maw.scaling.y = 0.02 + 0.98 * open;
    j.cheek.position.set(rest.x - 0.03 * cheek, rest.y, rest.z + 0.022 * cheek);
  }
  // Garlic sauce around the mouth or cream above it, more of it with each bite.
  // It is only sewn when she has something that drips.
  const smears: Partial<Record<Smear, ReturnType<Spawn>["mesh"][]>> = {};
  function smear(bites: number, kind: Smear = "garlic") {
    const now = Math.min(3, bites);
    if (now)
      smears[kind] ??= (
        kind === "garlic" ? [0.4, 0.72, 1] : [0.9, 1.25, 1.5]
      ).map(
        (much) =>
          spawner(sauce(much, kind))(
            scene,
            "Soße " + kind,
            worn.get("face")!.piece,
          ).mesh,
      );
    for (const [other, list] of Object.entries(smears))
      list.forEach((mesh, i) =>
        mesh.setEnabled(other === kind && i === now - 1),
      );
  }
  function draw(pose: Pose, dt: number, time: number) {
    mouth(0);
    const { phase = 0, sit = 0, knee = 0.2, climb, toss } = pose;
    const ease = 1 - Math.exp(-11 * dt);
    gait += ((pose.walk ? Math.min(1, pose.walk / 3) : 0) - gait) * ease;
    holding += ((pose.cup ? 1 : 0) - holding) * ease;
    const seated = sit > 0 ? 1 : 0,
      up = climb?.blend ?? 0,
      g = gait * (1 - seated) * (1 - up);
    const low = (pose.offer ?? 0) * (1 - seated) * (1 - up);
    // The bag would stick in seats, saddles and boats.
    worn.get("bag")!.piece.mesh.isVisible = !seated && up < 0.5;
    const breath = Math.sin(time * 2.1);
    const sway = Math.sin(phase);
    j.pelvis.position.set(
      0.012 * g * sway,
      at.pelvis[1] -
        0.012 * g +
        0.028 * g * Math.cos(phase * 2 + Math.PI) -
        0.2 * low,
      -0.16 * low,
    );
    j.pelvis.rotation.set(
      0.05 * g + 0.28 * low,
      0.12 * g * sway,
      0.03 * g * sway,
    );
    j.chest.rotation.set(
      0.05 * g + 0.012 * breath + 0.16 * low,
      -0.24 * g * sway - 0.12 * low,
      -0.05 * g * sway,
    );
    j.chest.scaling.set(1 + 0.008 * breath, 1, 1 + 0.012 * breath);
    j.head.rotation.set(
      -0.08 * g +
        0.02 * Math.sin(time * 1.1) +
        0.03 * g * Math.cos(phase * 2) -
        0.12 * low,
      0.12 * g * sway + 0.07 * Math.sin(time * 0.53) * (1 - g),
      0.02 * g * sway + 0.025 * Math.sin(time * 0.71) * (1 - g) - 0.09 * low,
    );
    j.eyes.scaling.y = time % 4.1 < 0.12 ? 0.08 : 1;
    // Loose hair follows a little later.
    j.tail.rotation.set(
      0.1 * g + 0.2 * g * Math.sin(phase * 2 - 0.9) + 0.03 * breath,
      0,
      -0.24 * g * Math.sin(phase - 0.7),
    );
    sides.forEach(([n, s], i) => {
      const cycle = phase + (i ? Math.PI : 0);
      j["plait" + n].rotation.set(
        0.22 * g * Math.sin(phase * 2 - 0.8) - 0.3 * low,
        0,
        0.14 * g * Math.sin(phase - 0.6) + 0.02 * breath * s,
      );
      let hip = 0.52 * g * Math.sin(cycle),
        bend = 0.04 + g * (0.16 + 0.78 * Math.max(0, -Math.cos(cycle)) ** 1.3);
      hip -= 0.1 * g + 0.02;
      let foot = -(hip + bend) * (1 - 0.45 * g * Math.max(0, Math.sin(cycle)));
      if (low) {
        // Both feet stay where they are while the hips go down and back.
        hip = mix(hip, -1.62, low);
        bend = mix(bend, 2.02, low);
        foot = mix(foot, -0.68, low);
      }
      if (seated) {
        hip = -sit;
        bend = knee;
        foot = Math.min(0.1, sit - knee) * 0.5;
      }
      if (climb) {
        const rise = (i ? -1 : 1) * Math.sin(climb.cycle);
        hip = mix(hip, -0.86 + 0.5 * rise, up);
        bend = mix(bend, 1.05 - 0.55 * rise, up);
        foot = mix(foot, -0.1, up);
      }
      j["hip" + n].rotation.set(
        hip,
        0,
        s * (0.02 * (1 - g) + (pose.astride ?? 0)) + 0.1 * s * up,
      );
      j["knee" + n].rotation.x = bend;
      j["foot" + n].rotation.x = foot;

      let lift = -0.5 * g * Math.sin(cycle) + 0.03 * breath * (1 - g),
        elbow = -0.16 - g * (0.42 + 0.22 * Math.sin(cycle));
      let out = 0.02 * breath;
      if (low) {
        lift = mix(lift, i ? -0.75 : -1.3, low);
        elbow = mix(elbow, i ? -0.8 : -0.22, low);
        out = mix(out, i ? 0 : -0.16, low);
        if (pose.stroke && !i) {
          lift -= (0.78 + 0.13 * Math.sin(time * 3.8)) * low;
          elbow += (0.12 + 0.12 * Math.sin(time * 3.8 + 0.7)) * low;
        }
      }
      if (seated) {
        lift = -0.42;
        elbow = -0.85;
      }
      if (toss && toss.blend > 0) {
        // The right arm throws, the left one holds the bag.
        lift = mix(lift, i ? -0.42 : toss.arm + 0.12, toss.blend);
        elbow = mix(elbow, i ? -1.0 : -0.3, toss.blend);
        out = mix(out, 0, toss.blend);
      }
      if (!i && holding > 0.01) {
        lift = mix(lift, 0.28, holding);
        elbow = mix(elbow, -1.85, holding);
      }
      if (pose.arms) {
        const { right, left, blend } = pose.arms;
        const [forward, outward, bent] = i ? left : right;
        lift = mix(lift, forward, blend);
        out = mix(out, outward, blend);
        elbow = mix(elbow, bent, blend);
      }
      if (climb) {
        const rise = (i ? -1 : 1) * Math.sin(climb.cycle);
        lift = mix(lift, -2.15 - 0.5 * rise, up);
        elbow = mix(elbow, -0.5 + 0.35 * rise, up);
      }
      j["shoulder" + n].rotation.set(lift, 0, s * out);
      j["elbow" + n].rotation.x = elbow;
      j["hand" + n].rotation.x = -0.1 * g;
    });
  }
  return {
    root,
    draw,
    wear,
    head: j.head,
    mouth,
    sauce: smear,
    // The hair above this plane disappears, for example under a helmet.
    crop(plane: Plane | null) {
      const mesh = worn.get("hair")!.piece.mesh;
      if (plane && mesh.material!.name !== "cropped") {
        cropped ??= mesh.material!.clone("cropped")!;
        whole = mesh.material!;
        mesh.material = cropped;
      } else if (!plane && whole && mesh.material === cropped)
        mesh.material = whole;
      if (plane) cropped!.clipPlane = plane;
    },
    hand: j.handR,
    // Turns a thing in the left hand upright again.
    left: j.handL,
    level: () =>
      -(j.shoulderL.rotation.x + j.elbowL.rotation.x + j.handL.rotation.x),
  };
}
