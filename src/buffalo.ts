import type { Scene } from "@babylonjs/core/scene";
import { assemble } from "./assemble";
import type { P3 } from "./clay";
import {
  blend,
  eyelid,
  flesh,
  lidOpen,
  lidShut,
  limb,
  mix,
  step,
  tint,
} from "./flesh";
import { spawner } from "./mesh";
import { surface } from "./land";

const skin = "7e737b",
  back = "675c65",
  belly = "9c8f94",
  sock = "c4b6ad",
  hoof = "3f363b",
  muzzle = "bda7a5",
  horn = "e6d6b8",
  rope = "d4573c";
// x, z, heading and a phase that keeps the two out of step.
export const herd = [
  [121.5, 108.5, 0.7, 0],
  [148, 131, 2.2, 2.6],
];
// Joints at rest. The animal looks towards +z, its right side is +x.
const at = {
  hips: [0, 1.02, -0.5],
  chest: [0, 1.05, 0.22],
  neck: [0, 1.14, 0.62],
  head: [0, 1.24, 1.04],
  jaw: [0, 1.05, 1.18],
  shoulder: [0.25, 0.92, 0.48],
  elbow: [0.29, 0.55, 0.44],
  wrist: [0.29, 0.19, 0.5],
  thigh: [0.23, 0.95, -0.6],
  knee: [0.29, 0.63, -0.46],
  hock: [0.29, 0.34, -0.7],
  foot: [0.29, 0.12, -0.64],
} satisfies Record<string, P3>;
const mirror = ([x, y, z]: P3, s: number): P3 => [x * s, y, z];
const eye: P3 = [0.185, 1.262, 1.215];
const sides = [
  ["R", 1],
  ["L", -1],
] as const;

function build() {
  const f = flesh(0.029, 0.09);
  f.joint("hips", undefined, at.hips);
  f.joint("chest", "hips", at.chest);
  f.joint("neck", "chest", at.neck);
  f.joint("head", "neck", at.head);
  f.joint("jaw", "head", at.jaw);
  f.joint("tail", "hips", [0, 1.24, -0.94]);
  f.joint("tail2", "tail", [0, 0.96, -1.02]);
  f.joint("tuft", "tail2", [0, 0.68, -1.03]);
  for (const [n, s] of sides) {
    f.joint("ear" + n, "head", [s * 0.2, 1.34, 1.02]);
    f.joint("lid" + n, "head", mirror(eye, s));
    f.joint("shoulder" + n, "chest", mirror(at.shoulder, s));
    f.joint("elbow" + n, "shoulder" + n, mirror(at.elbow, s));
    f.joint("wrist" + n, "elbow" + n, mirror(at.wrist, s));
    f.joint("thigh" + n, "hips", mirror(at.thigh, s));
    f.joint("knee" + n, "thigh" + n, mirror(at.knee, s));
    f.joint("hock" + n, "knee" + n, mirror(at.hock, s));
    f.joint("foot" + n, "hock" + n, mirror(at.foot, s));
  }
  // Heavy trunk with a hump over the shoulders.
  f.use("hips", skin, 0.2);
  f.tube(
    [
      [0, 1.02, -0.56],
      [0, 0.96, -0.12],
      [0, 1.03, 0.34],
    ],
    [0.4, 0.455, 0.41],
    { joints: ["hips", "chest"] },
  );
  f.blob([0, 1.34, 0.36], [0.17, 0.16, 0.38], { joint: "chest" });
  for (const s of [-1, 1])
    f.blob([s * 0.17, 1.29, -0.68], [0.13, 0.1, 0.16], { joint: "hips" });
  f.tube(
    [
      [0, 1.1, 0.4],
      [0, 1.18, 0.74],
      [0, 1.27, 1.04],
    ],
    [0.34, 0.27, 0.22],
    { joints: ["chest", "neck"] },
  );
  // Loose skin under the throat.
  f.tube(
    [
      [0, 0.72, 0.52],
      [0, 0.86, 0.78],
      [0, 1.0, 1.02],
    ],
    [0.1, 0.075, 0.07],
    { joints: ["chest", "neck"], k: 0.16 },
  );
  for (const [n, s] of sides) {
    f.use("shoulder" + n, skin, 0.16);
    f.tube(
      [
        [s * 0.22, 1.0, 0.46],
        mirror(at.elbow, s),
        mirror(at.wrist, s),
        [s * 0.29, 0.11, 0.51],
      ],
      [0.2, 0.135, 0.088, 0.09],
      { joints: ["shoulder" + n, "elbow" + n, "wrist" + n] },
    );
    f.use("thigh" + n, skin, 0.18);
    f.blob([s * 0.21, 0.92, -0.6], [0.19, 0.3, 0.27]);
    f.tube(
      [
        mirror(at.thigh, s),
        mirror(at.knee, s),
        mirror(at.hock, s),
        mirror(at.foot, s),
      ],
      [0.2, 0.155, 0.088, 0.086],
      { joints: ["thigh" + n, "knee" + n, "hock" + n], k: 0.13 },
    );
    // Split hooves.
    for (const [name, z] of [
      ["wrist", 0.55],
      ["foot", -0.6],
    ] as const)
      for (const k of [-1, 1]) {
        f.use(name + n, hoof, 0.03);
        f.blob([s * 0.29 + k * 0.052, 0.045, z], [0.062, 0.085, 0.115], {
          above: 0,
        });
      }
  }
  // Long, friendly head that ends in a broad muzzle.
  f.use("head", skin, 0.12);
  f.tube(
    [
      [0, 1.29, 1.05],
      [0, 1.17, 1.28],
      [0, 1.03, 1.47],
    ],
    [0.235, 0.185, 0.155],
  );
  for (const s of [-1, 1])
    f.blob([s * 0.1, 1.14, 1.16], [0.12, 0.15, 0.16], { k: 0.1 });
  f.use("head", muzzle, 0.08);
  f.blob([0, 1.015, 1.525], [0.19, 0.125, 0.12]);
  f.use("jaw", muzzle, 0.05);
  f.tube(
    [
      [0, 1.02, 1.2],
      [0, 0.915, 1.47],
    ],
    [0.12, 0.085],
  );
  for (const [n, s] of sides) {
    f.use("head", back, 0.07);
    f.blob([s * 0.14, 1.44, 1.02], [0.11, 0.09, 0.09]);
    f.tube(
      f.curve(
        [
          [s * 0.25, 1.325, 1.19],
          [s * 0.2, 1.36, 1.24],
          [s * 0.13, 1.35, 1.28],
        ],
        5,
      ),
      [0.012, 0.022, 0.028, 0.028, 0.022, 0.012],
      { k: 0.04 },
    );
    f.use("ear" + n, skin, 0.06);
    f.blob([s * 0.38, 1.3, 1.03], [0.2, 0.092, 0.036], {
      roll: s * -0.22,
      pitch: -0.25,
      yaw: s * 0.2,
    });
  }
  // Tousled forelock, strands that melt at the root.
  for (let i = 0; i < 9; i++) {
    const a = -1.25 + i * 0.31;
    f.use("head", i % 2 ? "4c414a" : "57494f", 0.03);
    const x = Math.sin(a) * 0.1;
    f.tube(
      f.curve(
        [
          [x * 0.6, 1.49, 1.0],
          [x, 1.51, 1.1],
          [x * 1.25, 1.42 + 0.02 * Math.cos(i * 2.4), 1.235],
        ],
        4,
      ),
      [0.05, 0.05, 0.042, 0.032, 0.015],
    );
  }
  f.use("tail", skin, 0.06);
  f.tube(
    [
      [0, 1.24, -0.92],
      [0, 0.96, -1.02],
      [0, 0.68, -1.03],
    ],
    [0.06, 0.036, 0.034],
    { joints: ["tail", "tail2"] },
  );
  f.use("tuft", "4c414a", 0.05);
  f.tube(
    [
      [0, 0.7, -1.03],
      [0, 0.55, -1.03],
      [0, 0.4, -1.0],
    ],
    [0.036, 0.075, 0.02],
  );

  f.paint((p, n, base) => {
    let c = base;
    const [x, y, z] = p,
      side = Math.abs(x);
    const trunk = z < 0.95 && z > -0.98;
    if (trunk) {
      c = blend(c, tint(back), 0.8 * step(0.35, 0.95, n[1]) * step(1, 1.3, y));
      c = blend(
        c,
        tint(belly),
        0.7 * step(0.2, 0.9, -n[1]) * step(0.4, 0.6, y),
      );
      // Pale stockings above dark hooves.
      if (y < 0.5) {
        c = blend(
          c,
          tint(sock),
          1 - step(0.3, 0.42, y + 0.02 * Math.sin(x * 60)),
        );
        c = blend(c, tint(hoof), 1 - step(0.095, 0.125, y));
      }
    }
    if (z > 0.95) {
      if (side > 0.24 && y > 1.2) {
        // Ears are pink inside.
        if (n[2] > 0.35)
          c = blend(c, tint("d9a7a2"), 0.85 * step(0.26, 0.32, side));
      } else {
        const ring = Math.hypot((y - eye[1]) / 0.115, (z - eye[2]) / 0.12);
        if (side > 0.1)
          c = blend(c, tint("5d5159"), 0.6 * (1 - step(0.6, 1.05, ring)));
        c = blend(
          c,
          tint(muzzle),
          step(1.36, 1.46, z - 0.2 * (y - 1.05)) * 0.9,
        );
      }
      // Corner of the mouth.
      const smile = 0.955 + 0.35 * Math.max(0, 1.53 - z) ** 1.4;
      if (z > 1.36 && y < 1.1)
        c = blend(
          c,
          tint("54424a"),
          1 - step(0.003, 0.021, Math.abs(y - smile)),
        );
    }
    return c;
  });

  // Woven collar and a bell.
  f.dress(
    (c) => {
      f.strap(
        c,
        (t) => {
          const a = t * Math.PI * 2;
          return [
            [0, 1.17, 0.74],
            [Math.sin(a), -Math.cos(a), Math.cos(a) * 0.5],
          ];
        },
        [0, 0.45, 0.89],
        0.034,
        0.03,
        (t) => (Math.floor(t * 28) % 2 ? "f0c35a" : rope),
        84,
        0.62,
      );
    },
    ["neck", "chest"],
  );
  const under = f.cast([0, 1.17, 0.74], [0, -1, 0.5], 0.02, 0.62);
  f.dress((c) => {
    c.lathe(
      "e2b04a",
      0,
      under[1] - 0.1,
      under[2] + 0.02,
      0.17,
      0.19,
      0.17,
      (t) => [1 - 0.5 * t ** 1.5, t * 2 - 1],
      { sides: 18, rings: 8 },
    );
    c.ball("8a6428", 0, under[1] - 0.2, under[2] + 0.02, 0.05, 0.05, 0.05);
  }, "neck");
  // Rope halter over the bridge of the nose.
  f.dress(
    (c) =>
      f.strap(
        c,
        (t) => {
          const a = t * Math.PI * 2;
          return [
            [0, 1.1, 1.36],
            [Math.sin(a), -Math.cos(a) * 0.8, -Math.cos(a) * 0.6],
          ];
        },
        [0, -0.6, 0.8],
        0.017,
        0.02,
        () => rope,
        44,
        0.32,
      ),
    "head",
  );
  f.dress((c) => {
    for (const s of [-1, 1]) {
      // Crescent horns, swept out and back, with soft growth rings.
      c.sweep(
        (t) => {
          const a = Math.max(0, t) * 1.95;
          return [
            s * (0.15 + 0.56 * Math.sin(a) ** 0.9),
            1.445 + 0.342 * (1 - Math.cos(a)),
            1.01 - 0.34 * t,
          ];
        },
        (t) => {
          const ridge = t < 0.65 ? 0.0035 * Math.sin(t * 70) : 0;
          const w = 0.084 * (1 - t) ** 0.62 + ridge + 0.003;
          return [w, w * 0.8];
        },
        (t) => [
          t > 0.86
            ? "8c7768"
            : t > 0.76
              ? "bba890"
              : t < 0.14
                ? "b8a488"
                : horn,
          1,
        ],
        { ref: [0, 0, 1], rings: 38, sides: 14 },
      );
      const [x, y, z] = eye;
      const ball = (
        color: string,
        u: number,
        v: number,
        w: number,
        d: number,
      ) =>
        c.ball(color, s * (x + u), y + v, z + w, d, d * 1.04, d * 0.94, {
          sides: 20,
          rings: 13,
          shade: 0,
          yaw: s * 0.75,
        });
      ball("2a1c1c", 0, 0, 0, 0.15);
      ball("120c0e", 0.012, 0, 0.012, 0.125);
      ball("ffffff", 0.043, 0.032, 0.05, 0.036);
      ball("b9a9a6", 0.055, -0.026, 0.039, 0.017);
      c.ball("4b3b41", s * 0.092, 1.045, 1.632, 0.06, 0.044, 0.03, {
        roll: s * 0.5,
        sides: 14,
        rings: 8,
      });
    }
  }, "head");
  for (const [n, s] of sides)
    f.dress((c) => {
      const [x, y, z] = mirror(eye, s);
      eyelid(c, "6a5e66", 0.082, "2f252a");
      for (const b of c.raw())
        for (let i = 0; i < b.pos.length; i += 3) {
          b.pos[i] += x;
          b.pos[i + 1] += y;
          b.pos[i + 2] += z;
        }
    }, "lid" + n);
  return spawner(f.bake());
}

let spawn: ReturnType<typeof build> | undefined;
export function buffaloes(scene: Scene) {
  spawn ??= build();
  const all = herd.map(([x, z, yaw, phase]) => {
    const { root, joints } = spawn!(scene, "Wasserbüffel");
    root.position.set(x, surface(x, z) - 0.04, z);
    root.rotation.y = yaw;
    root.scaling.setAll(1.12);
    const grass = assemble(
      scene,
      "grass",
      (c) => {
        for (let i = 0; i < 7; i++)
          c.blade(
            i % 2 ? "8fbf45" : "6aa23c",
            [0, 0, 0],
            0.3 + i * 0.42,
            0.16 + (i % 3) * 0.04,
            0.03,
            0.03,
          );
      },
      joints.jaw,
    ).root;
    grass.position.set(0.08, -0.09, 0.36);
    return { root, joints, grass, phase };
  });
  return (time: number) => {
    for (const { joints: j, grass, phase } of all) {
      const t = time + phase * 3;
      const breath = Math.sin(t * 1.3);
      // Looks around, then lowers the head to the rice for a while.
      const cycle = (t % 17) / 17;
      const graze = step(0.48, 0.6, cycle) - step(0.86, 0.98, cycle);
      const chew = Math.sin(t * 5.2);
      // The weight moves slowly while the hooves stay where they are.
      const dy = 0.008 * breath - 0.03 * graze,
        dz = 0.035 * Math.sin(t * 0.37) + 0.05 * graze,
        lean = 0.05 * graze + 0.012 * Math.sin(t * 0.37);
      j.hips.position.set(0, at.hips[1] + dy, at.hips[2] + dz);
      j.hips.rotation.set(lean, 0, 0);
      j.chest.scaling.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1);
      const follow = (p: P3): [number, number] => {
        const y = p[1] - at.hips[1],
          z = p[2] - at.hips[2];
        return [
          at.hips[1] + dy + y * Math.cos(lean) - z * Math.sin(lean),
          at.hips[2] + dz + y * Math.sin(lean) + z * Math.cos(lean),
        ];
      };
      for (const [n] of sides) {
        const [u, l] = limb(
          [at.shoulder, at.elbow, at.wrist],
          follow(at.shoulder),
          [at.wrist[1], at.wrist[2]],
          1,
        );
        j["shoulder" + n].rotation.x = u - lean;
        j["elbow" + n].rotation.x = l - u;
        j["wrist" + n].rotation.x = -l;
        const [v, m] = limb(
          [at.thigh, at.knee, at.hock],
          follow(at.thigh),
          [at.hock[1], at.hock[2]],
          -1,
        );
        j["thigh" + n].rotation.x = v - lean;
        j["knee" + n].rotation.x = m - v;
        j["hock" + n].rotation.x = -m;
      }
      const look = 0.34 * Math.sin(t * 0.43) * (1 - graze);
      j.neck.rotation.set(0.62 * graze + 0.015 * breath, look * 0.55, 0);
      j.head.rotation.set(
        0.3 * graze + 0.02 * chew + 0.02 * breath,
        look * 0.6,
        0.05 * Math.sin(t * 0.6),
      );
      j.jaw.rotation.set(0.05 + 0.05 * chew, 0.06 * Math.sin(t * 2.6), 0);
      grass.rotation.set(0.16 * chew, 0.2 * Math.sin(t * 2.6), 0);
      for (const [n, s] of sides) {
        // Quick flicks against the flies, one ear after the other.
        const flick = Math.max(0, Math.sin(t * 0.9 + s)) ** 14;
        j["ear" + n].rotation.set(
          0,
          0,
          s * (-0.04 + 0.03 * breath + 0.3 * flick * Math.sin(t * 24)),
        );
        j["lid" + n].rotation.set(
          mix(lidOpen, lidShut, (t + phase) % 5.1 < 0.17 ? 1 : 0),
          s * 0.75,
          0,
        );
      }
      const swish = Math.sin(t * 1.7) * (0.6 + 0.4 * Math.sin(t * 0.5));
      j.tail.rotation.set(0.05 * Math.sin(t * 1.1), 0, 0.3 * swish);
      j.tail2.rotation.z = 0.3 * Math.sin(t * 1.7 - 0.7);
      j.tuft.rotation.z = 0.4 * Math.sin(t * 1.7 - 1.4);
    }
  };
}
