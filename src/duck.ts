import type { Scene } from "@babylonjs/core/scene";
import type { P3 } from "./clay";
import {
  blend,
  eyelid,
  flesh,
  lidOpen,
  lidShut,
  mix,
  step,
  tint,
} from "./flesh";
import { spawner } from "./mesh";
import { pondLevel } from "./land";
import { ducks, type Kind } from "./pond";

// One bird of size 1. It heads towards -z, y = 0 is the water line.
function build(kind: Kind) {
  const chick = kind === "chick",
    drake = kind === "drake";
  const f = flesh(0.0235, 0.07);
  const plumage = chick ? "ffd04f" : drake ? "ddd6ca" : "fff8ea",
    crown = chick ? "ffdb63" : drake ? "2c7d5b" : "fffaf0",
    bill = chick ? "f28a35" : drake ? "eebb3f" : "f59a35";
  const top = chick ? 0.64 : 0.86,
    big = chick ? 1.2 : 1;
  const neck: P3 = [0, chick ? 0.36 : 0.42, -0.24],
    skull: P3 = [0, top - 0.06, -0.41];
  const eye: P3 = [0.158 * big, top + 0.05, -0.565 - (big - 1) * 0.2];
  f.joint("body", undefined, [0, 0.2, 0.05]);
  f.joint("tail", "body", [0, 0.28, 0.36]);
  f.joint("neck", "body", neck);
  f.joint("skull", "neck", skull);
  f.joint("bill", "skull", [0, top - 0.07, -0.6]);
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const) {
    f.joint("wing" + n, "body", [s * 0.3, 0.38, -0.16]);
    f.joint("lid" + n, "skull", [s * eye[0], eye[1], eye[2]]);
  }

  // Chest, back and the raised tail are one long drop.
  f.use("body", plumage, 0.14);
  f.tube(
    [
      [0, 0.17, -0.2],
      [0, 0.16, 0.14],
      [0, 0.29, 0.42],
      [0, 0.45, chick ? 0.54 : 0.64],
    ],
    [0.32, 0.345, 0.18, 0.045],
    { joints: ["body", "body", "tail"] },
  );
  // S-shaped neck that swells out of the chest.
  f.tube(
    chick
      ? [
          [0, 0.26, -0.24],
          [0, 0.46, -0.34],
          [0, 0.62, -0.42],
        ]
      : f.curve(
          [
            [0, 0.26, -0.26],
            [0, 0.5, -0.37],
            [0, 0.68, -0.36],
            [0, 0.84, -0.43],
          ],
          6,
        ),
    chick ? [0.25, 0.2, 0.19] : [0.235, 0.19, 0.16, 0.142, 0.14, 0.145, 0.15],
    { joint: "neck" },
  );
  f.use("skull", crown, 0.09);
  f.blob([0, top, -0.46], [0.198 * big, 0.192 * big, 0.215 * big]);
  for (const s of [-1, 1])
    f.blob([s * 0.09, top - 0.06, -0.52], [0.105 * big, 0.1 * big, 0.12 * big]);
  // Flat bill with a soft bridge to the forehead.
  const nose = -0.7 - (big - 1) * 0.25;
  f.use("skull", bill, 0.045);
  f.tube(
    [
      [0, top + 0.015, nose + 0.07],
      [0, top - 0.035, nose - 0.02],
    ],
    [0.07, 0.05],
  );
  f.blob([0, top - 0.052, nose - 0.06], [0.112, 0.036, 0.15], { pitch: 0.12 });
  f.use("bill", bill, 0.02);
  f.blob([0, top - 0.1, nose - 0.03], [0.09, 0.024, 0.13], { pitch: 0.08 });
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const) {
    f.use("wing" + n, plumage, 0.05);
    f.blob([s * 0.315, 0.29, 0.06], [0.075, 0.17, chick ? 0.28 : 0.34], {
      pitch: -0.12,
      yaw: s * -0.08,
    });
    // Three feather tips, melted together at the root.
    for (let k = 0; k < (chick ? 1 : 3); k++)
      f.blob(
        [s * (0.3 - k * 0.03), 0.36 - k * 0.075, 0.34 + (2 - k) * 0.045],
        [0.04, 0.052, 0.17],
        { pitch: -0.36, yaw: s * -0.2, k: 0.022 },
      );
  }
  if (drake)
    // Little curl on the tail.
    f.tube(
      f.curve(
        [
          [0, 0.4, 0.5],
          [0, 0.54, 0.56],
          [0, 0.62, 0.5],
          [0, 0.57, 0.44],
        ],
        8,
      ),
      Array.from({ length: 9 }, (_, i) => 0.04 - i * 0.0015),
      { joint: "tail", k: 0.03 },
    );
  if (chick)
    for (const k of [-1, 0, 1])
      f.tube(
        [
          [0, top + 0.17, -0.44],
          [k * 0.055, top + 0.29 - Math.abs(k) * 0.03, -0.42 + 0.03 * k],
        ],
        [0.05, 0.02],
        { joint: "skull", k: 0.05 },
      );

  f.paint(([x, y, z], n, base) => {
    let c = base;
    const side = Math.abs(x);
    // The bill ends in a clean line on the plumage of the head.
    const from = (color: string) => {
      const t = tint(color);
      return Math.hypot(base[0] - t[0], base[1] - t[1], base[2] - t[2]);
    };
    const face = z < -0.47 && y > top - 0.2;
    const ofBill = face && y > top - 0.16 && from(bill) < from(crown);
    if (face) c = tint(ofBill ? bill : crown);
    if (drake && !ofBill) {
      // Green head, white ring, brown chest, dark tail.
      const throat = y + 0.25 * (z + 0.36);
      const front = 1 - step(-0.24, -0.08, z + 0.25 * (y - 0.3));
      c = blend(c, tint("8a4a30"), front * step(0.0, 0.1, y));
      c = blend(c, tint("fffaf0"), front * step(0.485, 0.515, throat));
      c = blend(
        c,
        tint(crown),
        step(0.55, 0.58, throat) * (1 - step(-0.24, -0.16, z)),
      );
      c = blend(c, tint("3a3436"), step(0.4, 0.5, z) * (side < 0.2 ? 1 : 0));
    }
    // Soft rows of feathers on the wings.
    const wing =
      step(0.27, 0.32, side) *
      step(-0.24, -0.1, z) *
      step(0.12, 0.2, y) *
      Math.abs(n[0]);
    if (wing > 0) {
      const tone = chick ? "f3b53a" : drake ? "a99f96" : "eedec4";
      const row = (z + 0.6 * (0.5 - y) + 0.03 * Math.cos(y * 60)) * 9;
      const scale = row - Math.floor(row);
      c = blend(c, tint(tone), wing * (0.35 + 0.5 * step(0.55, 0.95, scale)));
      if (drake && z > 0.2 && z < 0.36 && y < 0.34 && y > 0.18)
        c = blend(c, tint("3f74b0"), 0.9 * wing);
    }
    if (!ofBill && !drake && z < -0.4) {
      const blush = Math.hypot((y - top + 0.045) / 0.06, (z + 0.6) / 0.075);
      c = blend(c, tint("f7ab90"), 0.6 * (1 - step(0.3, 1.1, blush)));
    }
    if (ofBill && y < top - 0.08) c = blend(c, tint("c96c27"), 0.55);
    return c;
  });
  f.dress((c) => {
    for (const s of [-1, 1]) {
      const [x, y, z] = eye;
      c.ball("241d22", s * x, y, z, 0.078, 0.105, 0.092, {
        sides: 16,
        rings: 11,
        shade: 0,
      });
      c.ball(
        "ffffff",
        s * (x + 0.027),
        y + 0.026,
        z - 0.03,
        0.024,
        0.03,
        0.026,
      );
      c.ball("5b3a22", s * 0.035, top + 0.0, nose - 0.075, 0.014, 0.012, 0.03);
    }
  }, "skull");
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const)
    f.dress((c) => {
      eyelid(c, drake ? "3a8c68" : crown, 0.055, "4a3a34");
      // The lid is drawn towards +z, the bird looks towards -z.
      for (const b of c.raw())
        for (let i = 0; i < b.pos.length; i += 3) {
          b.pos[i] = s * eye[0] - b.pos[i] * 0.86;
          b.pos[i + 1] += eye[1];
          b.pos[i + 2] = eye[2] - b.pos[i + 2];
          b.normals[i] *= -1;
          b.normals[i + 2] *= -1;
        }
    }, "lid" + n);
  return spawner(f.bake());
}

type Move = {
  time: number;
  pitch: number;
  yaw: number;
  // 0 … 1 while the bill is under water, after a mouthful and in m/s.
  dip: number;
  wiggle: number;
  speed: number;
};
const kinds = new Map<Kind, ReturnType<typeof build>>();
export function duckFamily(scene: Scene) {
  return ducks.map(([x, z, r, yaw, kind]) => {
    if (!kinds.has(kind)) kinds.set(kind, build(kind));
    const { root, joints } = kinds.get(kind)!(scene, "Ente " + kind);
    root.scaling.setAll(r);
    root.position.set(x, pondLevel, z);
    function pose({ time, pitch, yaw, dip, wiggle, speed }: Move) {
      // The bend runs along the whole neck.
      joints.neck.rotation.set(
        pitch * 0.62 + 0.03 * Math.sin(time * 1.7),
        yaw * 0.5,
        0,
      );
      joints.skull.rotation.set(
        pitch * 0.38 - 0.03 * Math.sin(time * 1.7),
        yaw * 0.9,
        0.25 * yaw,
      );
      joints.bill.rotation.x =
        -0.32 * Math.max(0, Math.sin(time * 19)) * Math.max(dip, wiggle);
      joints.tail.rotation.set(
        0.05 * Math.sin(time * 2.1),
        0.55 * wiggle * Math.sin(time * 30) +
          0.1 * Math.min(1, speed) * Math.sin(time * 9),
        0,
      );
      const flutter = wiggle * Math.abs(Math.sin(time * 15));
      for (const [n, s] of [
        ["R", 1],
        ["L", -1],
      ] as const) {
        joints["wing" + n].rotation.set(
          0,
          s * -0.25 * flutter,
          s * (0.5 * flutter + 0.02 * Math.sin(time * 2)),
        );
        const shut = time % 3.7 < 0.14 ? 1 : 0;
        // Turned the other way, because the bird looks towards -z.
        joints["lid" + n].rotation.x = -mix(lidOpen - 0.4, lidShut, shut);
      }
      const breath = Math.sin(time * 2.4);
      joints.body.scaling.set(1 + 0.012 * breath, 1 + 0.01 * breath, 1);
    }
    return { root, pose, x, z, r, yaw, kind };
  });
}
