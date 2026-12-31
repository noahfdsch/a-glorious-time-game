import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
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
  swing,
  tint,
} from "./flesh";
import { spawner } from "./mesh";
import type { georgeView } from "./george";

const white = "fffdf8",
  cream = "fbeed8",
  sand = "f1dcb8",
  ear = "e6c597",
  mask = "4a4144",
  leather = "754636",
  webbing = "cf7f42",
  brass = "e2b04a";
// Joints of the standing dog. He looks towards +z, his right side is +x.
const at = {
  hips: [0, 0.42, -0.24],
  chest: [0, 0.44, 0.1],
  head: [0, 0.58, 0.22],
  shoulder: [0.135, 0.35, 0.21],
  elbow: [0.148, 0.195, 0.175],
  wrist: [0.15, 0.07, 0.2],
  thigh: [0.12, 0.35, -0.25],
  knee: [0.15, 0.215, -0.17],
  hock: [0.145, 0.115, -0.3],
  toes: [0.15, 0.045, -0.255],
} satisfies Record<string, P3>;
const mirror = ([x, y, z]: P3, s: number): P3 => [x * s, y, z];
const eye: P3 = [0.163, 0.728, 0.452];

// Height of the mouth at a distance from the middle.
const lips = (x: number) => 0.588 + (x < 0.05 ? 2.6 : 5.2) * (x - 0.05) ** 2;

function build() {
  const f = flesh(0.0142, 0.04);
  f.joint("hips", undefined, at.hips);
  f.joint("chest", "hips", at.chest);
  f.joint("head", "chest", at.head);
  f.joint("jaw", "head", [0, 0.6, 0.4]);
  f.joint("tail", "hips", [0, 0.52, -0.4]);
  f.joint("curl", "tail", [0, 0.66, -0.41]);
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const) {
    f.joint("ear" + n, "head", [s * 0.19, 0.9, 0.29]);
    f.joint("lid" + n, "head", mirror(eye, s));
    f.joint("shoulder" + n, "chest", mirror(at.shoulder, s));
    f.joint("elbow" + n, "shoulder" + n, mirror(at.elbow, s));
    f.joint("wrist" + n, "elbow" + n, mirror(at.wrist, s));
    f.joint("thigh" + n, "hips", mirror(at.thigh, s));
    f.joint("knee" + n, "thigh" + n, mirror(at.knee, s));
    f.joint("hock" + n, "knee" + n, mirror(at.hock, s));
    f.joint("toes" + n, "hock" + n, mirror(at.toes, s));
  }

  // Barrel trunk that runs into the neck without a seam.
  f.use("hips", white, 0.09);
  f.tube(
    [
      [0, 0.41, -0.27],
      [0, 0.415, -0.06],
      [0, 0.44, 0.16],
    ],
    [0.185, 0.198, 0.232],
    { joints: ["hips", "chest"] },
  );
  f.tube(
    [
      [0, 0.47, 0.17],
      [0, 0.66, 0.24],
    ],
    [0.215, 0.215],
    { joint: "chest" },
  );
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const) {
    f.use("shoulder" + n, white, 0.075);
    f.tube(
      [[s * 0.12, 0.4, 0.2], mirror(at.elbow, s), mirror(at.wrist, s)],
      [0.105, 0.068, 0.056],
      { joints: ["shoulder" + n, "elbow" + n] },
    );
    f.use("wrist" + n, white, 0.035);
    f.blob([s * 0.152, 0.045, 0.232], [0.07, 0.046, 0.09]);
    f.use("thigh" + n, white, 0.09);
    f.blob([s * 0.115, 0.32, -0.235], [0.105, 0.155, 0.14]);
    f.tube(
      [
        mirror(at.thigh, s),
        mirror(at.knee, s),
        mirror(at.hock, s),
        mirror(at.toes, s),
      ],
      [0.1, 0.074, 0.047, 0.044],
      { joints: ["thigh" + n, "knee" + n, "hock" + n], k: 0.06 },
    );
    f.use("toes" + n, white, 0.035);
    f.blob([s * 0.152, 0.043, -0.225], [0.066, 0.044, 0.086]);
    // Soft toes with a shallow groove in between.
    for (const k of [-1, 0, 1]) {
      const z = 0.018 * Math.abs(k);
      f.blob([s * 0.152 + k * 0.042, 0.04, 0.297 - z], [0.026, 0.034, 0.036], {
        joint: "wrist" + n,
        k: 0.016,
      });
      f.blob([s * 0.152 + k * 0.04, 0.038, -0.163 - z], [0.025, 0.032, 0.034], {
        joint: "toes" + n,
        k: 0.016,
      });
    }
  }
  // Broad, round head with full cheeks and a short, flat face.
  f.use("head", white, 0.08);
  f.blob([0, 0.715, 0.29], [0.292, 0.258, 0.245]);
  for (const s of [-1, 1]) {
    f.blob([s * 0.155, 0.628, 0.35], [0.135, 0.125, 0.14]);
    f.use("head", mask, 0.045);
    f.blob([s * 0.062, 0.628, 0.51], [0.088, 0.078, 0.085]);
    f.use("head", white, 0.035);
    // Raised, friendly brow and a soft fold on the forehead.
    f.tube(
      f.curve(
        [
          [s * 0.23, 0.806, 0.455],
          [s * 0.165, 0.848, 0.478],
          [s * 0.09, 0.832, 0.508],
        ],
        8,
      ),
      Array.from(
        { length: 9 },
        (_, i) => 0.004 + 0.011 * Math.sin((i / 8) * 3.1),
      ),
    );
    f.use("head", white, 0.08);
  }
  // Fold over the nose.
  f.use("head", cream, 0.02);
  f.tube(
    f.curve(
      [
        [-0.165, 0.625, 0.485],
        [-0.125, 0.695, 0.535],
        [0, 0.738, 0.555],
        [0.125, 0.695, 0.535],
        [0.165, 0.625, 0.485],
      ],
      16,
    ),
    Array.from(
      { length: 17 },
      (_, i) => 0.01 + 0.016 * Math.sin((i / 16) * 3.1),
    ),
  );
  f.use("head", "241d20", 0.014);
  f.blob([0, 0.678, 0.592], [0.062, 0.038, 0.034]);
  f.use("jaw", mask, 0.03);
  f.blob([0, 0.56, 0.47], [0.1, 0.05, 0.1]);
  // Button ears: one soft flap that folds forwards.
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const) {
    f.use("ear" + n, ear, 0.05);
    f.fin(
      [s * 0.125, 0.925, 0.29],
      [s * 0.262, 0.85, 0.235],
      [s * 0.26, 0.868, 0.37],
      0.02,
    );
    f.fin(
      [s * 0.14, 0.93, 0.34],
      [s * 0.286, 0.852, 0.27],
      [s * 0.272, 0.79, 0.437],
      0.02,
    );
  }
  // Curled tail that grows out of the back.
  const coil = Array.from({ length: 21 }, (_, i): P3 => {
    const t = i / 20,
      a = -1.15 + t * 5.6,
      r = 0.098 - 0.036 * t;
    return [-0.02 + 0.075 * t, 0.6 + Math.sin(a) * r, -0.385 - Math.cos(a) * r];
  });
  f.use("tail", white, 0.035);
  f.tube(
    coil,
    coil.map((_, i) => 0.047 - 0.019 * (i / 20)),
    { joints: coil.slice(1).map((_, i) => (i < 7 ? "tail" : "curl")) },
  );

  f.paint((p, n, base) => {
    let c = base;
    const [x, y, z] = p,
      side = Math.abs(x);
    const face = step(0.36, 0.44, z);
    if (z < 0.1) c = blend(c, tint(sand), 0.55 * step(0.35, 0.95, n[1]));
    if (y > 0.8 && z > 0) c = blend(c, tint(cream), 0.6 * step(0.8, 0.95, y));
    // The mask fades into the cheeks, the eyes sit in a soft shadow.
    const muzzle = Math.hypot(x / 0.19, (y - 0.6) / 0.125, (z - 0.52) / 0.16);
    if (y < 0.78 && z > 0.3)
      c = blend(
        c,
        tint("6d6061"),
        0.75 * (1 - step(0.72, 1.06, muzzle)) * face,
      );
    const socket = Math.hypot((side - eye[0]) / 0.112, (y - eye[1]) / 0.106);
    c = blend(c, tint("574a4b"), 0.7 * (1 - step(0.72, 1.02, socket)) * face);
    // Shade between the jowls and inside of the mouth.
    if (z > 0.43 && side < 0.135)
      c = blend(
        c,
        tint("1f181b"),
        0.75 *
          (1 - step(0.004, 0.024, Math.abs(y - lips(side)))) *
          (1 - step(0.1, 0.135, side)),
      );
    if (y > 0.76 && side > 0.2 && n[1] < -0.2)
      c = blend(c, tint("d9a58c"), 0.5);
    return c;
  });

  const across: P3 = [0, 0, 1];
  const ring =
    (z: number, y: number) =>
    (t: number): [P3, P3] => {
      const a = t * Math.PI * 2;
      return [
        [0, y, z],
        [Math.sin(a), -Math.cos(a), 0],
      ];
    };
  f.dress(
    (c) => {
      // Leather harness with orange webbing.
      f.strap(
        c,
        ring(-0.075, 0.43),
        across,
        0.075,
        0.011,
        () => leather,
        48,
        0.27,
      );
      f.strap(
        c,
        ring(-0.15, 0.425),
        across,
        0.018,
        0.018,
        () => webbing,
        48,
        0.27,
      );
      f.strap(
        c,
        ring(0.0, 0.435),
        across,
        0.018,
        0.018,
        () => webbing,
        48,
        0.27,
      );
      f.strap(
        c,
        (t) => {
          const a = (t - 0.5) * 3.9;
          return [
            [0, 0.47 - 0.05 * Math.cos(a), 0.045],
            [Math.sin(a), -0.12 * Math.cos(a), Math.cos(a)],
          ];
        },
        [0, 1, 0],
        0.024,
        0.015,
        () => webbing,
        34,
        0.42,
      );
      for (const s of [-1, 1])
        for (const [z, y] of [
          [-0.15, 0.46],
          [0.0, 0.49],
        ]) {
          const p = f.cast([0, y, z], [s, 0, 0], 0.016, 0.3);
          c.box(brass, p[0], y, z, 0.016, 0.058, 0.046, { soft: 0 });
        }
      const p = f.cast([0, 0.42, 0.045], [0, -0.12, 1], 0.012, 0.42);
      c.ball(brass, 0, p[1], p[2] + 0.006, 0.036, 0.036, 0.022);
      c.ball("cfe3ea", 0, p[1] - 0.052, p[2] + 0.004, 0.082, 0.082, 0.016, {
        sides: 16,
        rings: 9,
        pitch: 0.25,
      });
    },
    ["hips", "chest"],
  );
  f.dress((c) => {
    for (const s of [-1, 1]) {
      // His right eye is blind and a little smaller.
      const k = s > 0 ? 0.9 : 1;
      const [x, y, z] = mirror(eye, s);
      const ball = (
        color: string,
        u: number,
        v: number,
        w: number,
        d: number,
        h = d,
        deep = d,
      ) =>
        c.ball(color, x + u * k, y + v * k, z + w * k, d * k, h * k, deep * k, {
          sides: 22,
          rings: 14,
          shade: 0,
          yaw: s * 0.22,
        });
      ball("2d1c17", 0, 0, 0, 0.146);
      ball(s > 0 ? "2f292d" : "0f0a0b", s * 0.006, 0.002, 0.024, 0.104, 0.108);
      ball(
        "ffffff",
        -0.02,
        0.028,
        0.061,
        s < 0 ? 0.034 : 0.025,
        s < 0 ? 0.036 : 0.025,
        0.018,
      );
      ball("bcaaa2", 0.02, -0.022, 0.0655, 0.015, 0.015, 0.01);
    }
    for (const s of [-1, 1])
      c.ball("5b4b4d", s * 0.026, 0.674, 0.622, 0.02, 0.016, 0.012);
  }, "head");
  // A fine, dark line for the smile. It bends with the skin.
  f.dress(
    (c) => {
      const line = (at: (t: number) => P3) =>
        c.sweep(
          at,
          (t) => {
            const k = 0.0062 * Math.max(0.05, Math.sin(Math.PI * t)) ** 0.5;
            return [k, k];
          },
          () => ["1c1518", 1],
          { ref: [0.02, 0.05, 1], rings: 30, sides: 7 },
        );
      const on = (x: number, y: number) =>
        f.cast([x * 0.5, y, 0.36], [x * 0.5, 0, 0.17], 0, 0.5);
      line((t) => {
        const x = (t - 0.5) * 0.25;
        return on(x, lips(Math.abs(x)));
      });
      line((t) => on(0, 0.594 + 0.066 * t));
    },
    ["head", "jaw"],
  );
  for (const [n, s] of [
    ["R", 1],
    ["L", -1],
  ] as const)
    f.dress((c) => {
      // Drawn around the eye, so that the lid turns about its joint.
      const [x, y, z] = mirror(eye, s);
      const k = s > 0 ? 0.0755 : 0.0825;
      eyelid(c, "b0a097", k, "2a2022");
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
type View = ReturnType<typeof georgeView>;
export type PugPose = Parameters<View["draw"]>[0] & {
  // Commands: how far the paw is offered, lying with open eyes, joy and voice.
  paw?: number;
  down?: boolean;
  joy?: number;
  hop?: number;
  bark?: number;
  // Being petted.
  pet?: number;
};
export function pugView(scene: Scene) {
  spawn ??= build();
  const { root, joints } = spawn(scene, "George");
  const shadow = CreateCylinder(
    "George shadow",
    { height: 0.006, diameter: 1, tessellation: 24 },
    scene,
  );
  const shade = new StandardMaterial("George shadow", scene);
  shade.diffuseColor = Color3.FromHexString("#3b2a24");
  shade.specularColor = Color3.Black();
  shade.alpha = 0.24;
  shadow.material = shade;
  shadow.parent = root;
  shadow.position.y = 0.012;
  shadow.scaling.set(0.66, 1, 1.02);
  shadow.isPickable = false;
  const tongue = assemble(
    scene,
    "tongue",
    (c) =>
      c.sweep(
        (t) => [0, -0.075 * t * t - 0.01 * t, 0.1 * Math.sin(t * 1.9)],
        (t) => [0.036 * Math.max(0, 1 - t ** 4) ** 0.5 + 0.002, 0.011],
        (_, a) => [Math.sin(a) > 0.6 ? "e07579" : "ee8a8c", 1],
        { rings: 12, sides: 12 },
      ),
    joints.jaw,
  ).root;
  tongue.position.set(0.008, 0.0, 0.1);

  let last = performance.now() / 1000,
    sit = 0,
    lie = 0,
    still = 0,
    tilt = 0,
    nod = 0,
    happy = 0,
    lids = 0,
    give = 0,
    lag = 0;
  const legs = (["R", "L"] as const).map((n) => ({ n, s: n === "R" ? 1 : -1 }));
  const draw = (pose: PugPose, floor = 0, sitting = false, lying = false) => {
    const t = performance.now() / 1000,
      dt = Math.min(0.1, t - last);
    last = t;
    const { position, yaw, speed, phase, state, sneeze } = pose;
    const { paw = 0, down = false, joy = 0, hop = 0, bark = 0 } = pose;
    const { pet = 0 } = pose;
    root.position.set(position.x, floor, position.z);
    root.rotation.y = yaw;
    const stride = Math.min(1, speed / 2);
    const watching = state === "Zuschauen",
      dip = state === "Schnüffeln";
    // After a short wait George sits down and looks up at his favourite person.
    still = stride < 0.05 && (state === "Warten" || watching) ? still + dt : 0;
    const wantsSit =
      sitting || paw > 0 || pet > 0 || still > (watching ? 0.5 : 2.6);
    const ease = (value: number, target: number, rate: number) =>
      value + (target - value) * (1 - Math.exp(-rate * dt));
    sit = sitting && !lying ? 1 : ease(sit, wantsSit && !lying ? 1 : 0, 7);
    lie = lying ? 1 : ease(lie, down ? 1 : 0, 7);
    give = ease(give, sit > 0.7 ? paw : 0, 9);
    const rest = Math.max(sit, lie);
    const achoo = sneeze > 0 ? Math.sin((sneeze / 0.66) * Math.PI) ** 6 : 0;
    const breath = Math.sin(t * (lie > 0.5 ? 1.7 : 3.1));

    // Trunk: hips and chest move against each other.
    const bob = stride * 0.022 * Math.cos(phase * 2);
    const hipsY =
        mix(mix(at.hips[1], 0.19, sit), 0.21, lie) -
        0.014 * stride +
        bob +
        0.025 * achoo +
        0.035 * hop,
      hipsZ = at.hips[2] + 0.1 * sit;
    const a =
      -0.5 * sit +
      0.02 * lie +
      (dip ? 0.13 : 0) * (1 - rest) +
      0.035 * stride * Math.sin(phase * 2 + 0.6) +
      0.05 * achoo -
      0.62 * hop;
    const b =
      a -
      0.02 * sit +
      (dip ? 0.12 : 0) * (1 - rest) -
      0.05 * stride * Math.sin(phase * 2);
    const roll = 0.045 * stride * Math.sin(phase);
    joints.hips.position.set(0, hipsY, hipsZ);
    // The whole back half wags along when he is happy.
    const wiggle = 0.17 * joy * Math.sin(t * 17);
    joints.hips.rotation.set(
      a,
      0.07 * stride * Math.sin(phase) + wiggle,
      roll + 0.2 * wiggle,
    );
    joints.chest.rotation.set(
      b - a,
      -0.12 * stride * Math.sin(phase) - 1.5 * wiggle,
      -roll * 1.6,
    );
    joints.chest.scaling.set(1 + 0.014 * breath, 1 + 0.01 * breath, 1);

    // Where a joint of the trunk ends up in the side view.
    const chestAt = swing(
      [at.chest[1] - at.hips[1], at.chest[2] - at.hips[2]],
      a,
    );
    const follow = (p: P3, front: boolean): [number, number] => {
      const base = front ? at.chest : at.hips,
        [y, z] = swing([p[1] - base[1], p[2] - base[2]], front ? b : a);
      return [
        hipsY + y + (front ? chestAt[0] : 0),
        hipsZ + z + (front ? chestAt[1] : 0),
      ];
    };
    for (const { n, s } of legs)
      for (const front of [true, false]) {
        const cycle = phase * 1 + (s * (front ? 1 : -1) > 0 ? 0 : Math.PI);
        const reach = 0.135 * stride * Math.sin(cycle),
          lift = 0.062 * stride * Math.max(0, Math.cos(cycle)) ** 0.8;
        if (front) {
          const from = follow(at.shoulder, true);
          const to: [number, number] = [
            mix(at.wrist[1], 0.052, lie) + lift,
            mix(
              mix(at.wrist[2] + reach, from[1] + 0.035, sit),
              from[1] + 0.27,
              lie,
            ),
          ];
          if (hop) {
            // The front paws leave the ground, the hind paws stay.
            to[0] += Math.max(0, from[0] - at.shoulder[1]) + 0.05 * hop;
            to[1] = mix(to[1], from[1] + 0.07, Math.min(1, hop * 1.4));
          }
          const offered = s < 0 ? give : 0;
          if (offered) {
            const wave = 0.018 * Math.sin(t * 6.5);
            to[0] = mix(to[0], from[0] + 0.02 + wave, offered);
            to[1] = mix(to[1], from[1] + 0.268, offered);
          }
          const [u, l] = limb(
            [at.shoulder, at.elbow, at.wrist],
            from,
            to,
            // The elbow points backwards.
            1,
          );
          joints["shoulder" + n].rotation.set(u - b, 0, 0);
          joints["elbow" + n].rotation.set(l - u, 0, 0);
          joints["wrist" + n].rotation.set(
            0.5 * lift * 14 * 0.6 -
              l +
              0.25 * Math.max(0, -reach) * 5 +
              0.5 * hop -
              0.35 * offered,
            s * 0.1 * rest,
            0,
          );
        } else {
          const from = follow(at.thigh, false);
          const to: [number, number] = [
            mix(at.hock[1], 0.052, rest) +
              lift +
              0.03 * Math.max(0, -reach) * 6,
            mix(at.hock[2] + reach, from[1] + 0.06, rest),
          ];
          const [u, l] = limb([at.thigh, at.knee, at.hock], from, to, -1);
          joints["thigh" + n].rotation.set(
            u - a,
            s * 0.34 * rest,
            s * (0.2 * sit + 0.3 * lie),
          );
          joints["knee" + n].rotation.set(l - u, 0, 0);
          const foot = -0.82 * rest + 0.9 * Math.max(0, -reach) * 4 * stride;
          joints["hock" + n].rotation.set(foot - l, 0, 0);
          joints["toes" + n].rotation.set(-foot * (1 - 0.4 * stride), 0, 0);
        }
      }

    // Pugs tilt their head when something interests them.
    const curious = watching
      ? 0.34 * Math.sign(Math.sin(t * 0.9))
      : state === "Warten" || state === "Zurückblicken"
        ? 0.3 *
          Math.sign(Math.sin(t * 0.55)) *
          (Math.sin(t * 1.1) > -0.4 ? 1 : 0)
        : 0;
    tilt = ease(
      tilt,
      pet
        ? // He leans into the hand.
          0.22 * Math.sin(t * 1.9)
        : sitting && !watching
          ? 0.1 * Math.sin(t * 0.8)
          : curious,
      6,
    );
    nod = ease(
      nod,
      dip
        ? 0.95
        : lie > 0.5
          ? down
            ? -0.24
            : 0.2
          : joy
            ? -0.22
            : paw || pet
              ? -0.2
              : sit > 0.5
                ? -0.1
                : stride > 0.1
                  ? 0
                  : -0.1,
      10,
    );
    joints.head.rotation.set(
      nod -
        b +
        (dip ? 0.09 * Math.sin(t * 13) : 0.03 * Math.sin(t * 2.6)) +
        0.04 * stride * Math.sin(phase * 2 + 1) +
        achoo * 0.7 -
        0.3 * bark,
      lie > 0.5 && !down ? 0.25 : 0.12 * Math.sin(t * 0.7) * (1 - stride),
      tilt,
    );
    // Ears and tail trail behind the step.
    lag = ease(lag, stride * Math.sin(phase * 2), 16);
    for (const { n, s } of legs) {
      joints["ear" + n].rotation.set(
        -0.2 * lag - 0.3 * achoo,
        0,
        s * (0.16 * lag + 0.35 * achoo + 0.02 * breath),
      );
    }
    // Slow blinks, closed eyes while sneezing or dozing.
    const blink = t % 4.3 < 0.13 || (t % 11.7 > 6 && t % 11.7 < 6.13);
    lids = ease(
      lids,
      (lie > 0.6 && !down) || achoo > 0.12 || pet || blink ? 1 : 0,
      34,
    );
    for (const { n, s } of legs)
      joints["lid" + n].rotation.set(mix(lidOpen, lidShut, lids), s * 0.22, 0);
    happy = ease(
      happy,
      speed > 2.2 ||
        joy ||
        paw ||
        state === "Begrüßung" ||
        (sitting && lie < 0.5)
        ? 1
        : 0,
      7,
    );
    joints.jaw.rotation.x =
      happy * (0.27 + 0.05 * Math.sin(t * 11)) + 0.2 * achoo + 0.34 * bark;
    tongue.setEnabled(happy > 0.25 && achoo < 0.1);
    tongue.scaling.set(1, happy, happy * (1 + 0.07 * Math.sin(t * 11)));
    const beat = joy || sneeze > 0 || state === "Begrüßung" ? 24 : 11;
    const wag =
      (lie > 0.5 && !down ? 0.05 : 0.26 + 0.4 * joy) *
      Math.sin(t * beat) *
      (0.55 + 0.45 * Math.max(stride, joy));
    joints.tail.rotation.set(0.12 * sit, 0.4 * wag, wag);
    joints.curl.rotation.set(
      0,
      0,
      (lie > 0.5 && !down ? 0.03 : 0.2) * Math.sin(t * beat - 0.9),
    );
    shadow.scaling.set(mix(0.66, 0.76, rest), 1, mix(1.02, 0.94, rest));
    shadow.position.z = 0;
  };
  return { draw, root: root as TransformNode };
}
