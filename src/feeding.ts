import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { dice } from "./clay";
import { pondLevel } from "./land";
import { duckFamily } from "./duck";

type Spot = { x: number; y: number; z: number };
// Seconds at which a handful leaves the hand, and the whole scene.
const throws = [1.05, 2.95, 4.85];
export const feedingTime = 11;
const handful = 8;
export const pondCenter = { x: 39, z: 159.6 };

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// Reach into the bag, swing back, throw, follow through. Negative lifts the arm.
const swing: [number, number][] = [
  [-0.95, 0],
  [-0.68, -1.05],
  [-0.5, -1.05],
  [-0.2, 0.75],
  [0.02, -1.75],
  [0.2, -2.05],
  [0.65, 0],
];
export function throwPose(clock: number) {
  const blend =
    smooth(clamp(clock / 0.4, 0, 1)) *
    (1 - smooth(clamp((clock - throws[2] - 0.7) / 0.5, 0, 1)));
  let arm = 0;
  for (const release of throws)
    for (let i = 1; i < swing.length; i++) {
      const [a, from] = swing[i - 1],
        [b, to] = swing[i],
        t = clock - release;
      if (t >= a && t < b) arm = from + (to - from) * smooth((t - a) / (b - a));
    }
  return { blend, arm };
}

export function feeding(scene: Scene) {
  const rand = dice(39, 155, 3);
  const birds = duckFamily(scene).map((d, i) => ({
    ...d,
    home: { x: d.x, z: d.z },
    // The models look towards -z.
    heading: d.yaw + Math.PI,
    speed: 0,
    peck: 0,
    wiggle: 0,
    ripple: i * 0.1,
    goal: undefined as Crumb | undefined,
  }));
  type Crumb = {
    mesh: Mesh;
    from: Spot;
    to: Spot;
    t: number;
    span: number;
    state: "free" | "flying" | "floating";
  };
  const colors = ["f6d99a", "ffc83c", "9ccb4e"].map((c) => {
    const m = new StandardMaterial("feed " + c, scene);
    m.diffuseColor = Color3.FromHexString("#" + c);
    m.emissiveColor = m.diffuseColor.scale(0.25);
    m.specularColor = Color3.Black();
    return m;
  });
  const zero = { x: 0, y: 0, z: 0 };
  const crumbs: Crumb[] = Array.from(
    { length: throws.length * handful },
    (_, i) => {
      const mesh = CreateIcoSphere(
        "Futter",
        { subdivisions: 2, radius: 0.072 },
        scene,
      );
      // Flat oat flakes between round maize and peas.
      if (!(i % 3)) mesh.bakeTransformIntoVertices(Matrix.Scaling(1, 0.45, 1));
      mesh.material = colors[i % 3];
      mesh.isPickable = false;
      mesh.setEnabled(false);
      return { mesh, from: zero, to: zero, t: 0, span: 1, state: "free" };
    },
  );
  const foam = new StandardMaterial("ripple", scene);
  foam.diffuseColor = Color3.FromHexString("#f2fffb");
  foam.emissiveColor = Color3.FromHexString("#3f6a68");
  foam.specularColor = Color3.Black();
  foam.alpha = 0.7;
  const rings = Array.from({ length: 26 }, () => {
    const mesh = CreateTorus(
      "ripple",
      { diameter: 1, thickness: 0.032, tessellation: 24 },
      scene,
    );
    mesh.material = foam;
    mesh.isPickable = false;
    mesh.setEnabled(false);
    return { mesh, age: 1, size: 1 };
  });
  let nextRing = 0;
  function ring(x: number, z: number, size: number) {
    const r = rings[nextRing++ % rings.length];
    r.age = 0;
    r.size = size;
    r.mesh.position.set(x, pondLevel + 0.03, z);
    r.mesh.setEnabled(true);
  }

  let clock = Infinity,
    time = 0,
    thrown = 0;
  const active = () => clock < feedingTime;
  function start() {
    if (active()) return;
    clock = thrown = 0;
  }
  // Walking away ends the throwing. Food on the water still gets eaten.
  function stop() {
    if (clock < throws[2] + 0.7) clock = throws[2] + 0.7;
    thrown = throws.length;
  }
  function toss(hand: Spot) {
    const middle = [38.5, 40.4, 39.3][thrown];
    for (let i = 0; i < handful; i++) {
      const c = crumbs[thrown * handful + i];
      c.from = { x: hand.x, y: hand.y, z: hand.z };
      c.to = {
        x: middle + (rand() - 0.5) * 2.8,
        y: pondLevel + 0.03,
        z: 159.6 + (rand() - 0.5) * 2.2,
      };
      c.t = -rand() * 0.09;
      c.span = 0.72 + rand() * 0.22;
      c.state = "flying";
      c.mesh.position.set(hand.x, hand.y, hand.z);
      c.mesh.setEnabled(true);
    }
    thrown++;
  }
  function clear(c: Crumb) {
    c.state = "free";
    c.mesh.setEnabled(false);
  }
  function update(dt: number, hand?: Spot) {
    time += dt;
    if (active()) {
      clock += dt;
      while (thrown < throws.length && clock >= throws[thrown] && hand)
        toss(hand);
      if (!active()) {
        clock = Infinity;
        crumbs.forEach(clear);
      }
    }
    // Leftovers sink before the ducks swim home.
    const left = active() ? clamp((feedingTime - clock) / 0.6, 0.01, 1) : 1;
    for (const c of crumbs) {
      c.mesh.scaling.setAll(left);
      if (c.state === "flying") {
        c.t += dt / c.span;
        const t = clamp(c.t, 0, 1);
        c.mesh.position.set(
          c.from.x + (c.to.x - c.from.x) * t,
          c.from.y + (c.to.y - c.from.y) * t + 2.6 * t * (1 - t),
          c.from.z + (c.to.z - c.from.z) * t,
        );
        if (t === 1) {
          c.state = "floating";
          ring(c.to.x, c.to.z, 0.5);
        }
      } else if (c.state === "floating")
        c.mesh.position.y = c.to.y + 0.012 * Math.sin(time * 3 + c.to.x * 5);
    }
    for (const r of rings) {
      if (r.age >= 1) continue;
      r.age = Math.min(1, r.age + dt / 1.1);
      const s = r.size * (0.2 + 0.8 * Math.sqrt(r.age));
      r.mesh.scaling.set(s, 0.25, s);
      r.mesh.visibility = 0.8 * (1 - r.age);
      if (r.age >= 1) r.mesh.setEnabled(false);
    }
    birds.forEach((b, i) => {
      const small = b.kind === "chick",
        reach = 0.66 * b.r;
      const fx = Math.sin(b.heading),
        fz = Math.cos(b.heading);
      const bill = { x: b.x + fx * reach, z: b.z + fz * reach };
      if (b.goal && b.goal.state !== "floating") b.goal = undefined;
      if (active() && !b.goal && b.peck <= 0) {
        let best = Infinity;
        for (const c of crumbs) {
          if (c.state !== "floating" || birds.some((o) => o.goal === c))
            continue;
          const d = Math.hypot(c.to.x - bill.x, c.to.z - bill.z);
          if (d < best) {
            best = d;
            b.goal = c;
          }
        }
      }
      // Gather in front of the pier while the bag is open, then drift home.
      let to = b.home;
      if (b.goal) to = b.goal.to;
      else if (active() && clock > 0.5 && clock < throws[2] + 2)
        to = {
          x: 39.4 + (b.home.x - 39.4) * 0.6,
          z: 159.6 + (b.home.z - 159.6) * 0.5,
        };
      const dx = to.x - (b.goal ? bill.x : b.x),
        dz = to.z - (b.goal ? bill.z : b.z),
        far = Math.hypot(dx, dz);
      const eager = b.goal || active();
      const cruise = eager ? (small ? 1.5 : 1.25) : 0.45;
      if (b.peck > 0) {
        const before = b.peck;
        b.peck -= dt;
        if (before > 0.36 && b.peck <= 0.36 && b.goal) {
          ring(b.goal.to.x, b.goal.to.z, 0.45);
          // One mouthful takes the crumbs next to it as well.
          const eaten = b.goal.to;
          for (const c of crumbs)
            if (
              c.state === "floating" &&
              Math.hypot(c.to.x - eaten.x, c.to.z - eaten.z) < 0.32
            )
              clear(c);
          b.goal = undefined;
          b.wiggle = 0.55;
        }
      } else if (b.goal && far < 0.13) b.peck = 0.62;
      const moving = b.peck <= 0 && far > (b.goal ? 0.1 : 0.22);
      const ideal = Math.atan2(to.x - b.x, to.z - b.z);
      const rest = b.yaw + Math.PI + 0.16 * Math.sin(time * 0.4 + i * 1.9);
      const off = turn(
        (moving ? ideal : b.peck > 0 ? b.heading : rest) - b.heading,
      );
      b.heading += clamp(off, -dt * (small ? 5 : 3.4), dt * (small ? 5 : 3.4));
      // Slow down in bends and close to the food.
      const wanted = moving
        ? cruise *
          clamp(far * 1.9, 0.25, 1) *
          clamp(1.25 - Math.abs(off), 0.12, 1)
        : 0;
      b.speed += (wanted - b.speed) * (1 - Math.exp(-dt * 6));
      b.x += Math.sin(b.heading) * b.speed * dt;
      b.z += Math.cos(b.heading) * b.speed * dt;
      for (const o of birds) {
        if (o === b) continue;
        const ox = b.x - o.x,
          oz = b.z - o.z,
          d = Math.hypot(ox, oz) || 1,
          room = 0.62 * (b.r + o.r);
        if (d < room) {
          const push = (room - d) * Math.min(1, dt * 14);
          b.x += (ox / d) * push;
          b.z += (oz / d) * push;
        }
      }
      b.z = Math.max(157.75, b.z);
      b.ripple -= dt * b.speed;
      if (b.ripple <= 0 && b.speed > 0.3) {
        b.ripple = 0.42;
        ring(b.x - fx * 0.3 * b.r, b.z - fz * 0.3 * b.r, 0.95 * b.r);
      }
      b.wiggle = Math.max(0, b.wiggle - dt);
      const p = i * 1.9,
        dip = b.peck > 0 ? Math.sin((Math.PI * b.peck) / 0.62) ** 0.7 : 0,
        // The drake goes bottoms up.
        dive = b.kind === "drake" ? 0.75 : 0.2,
        hop =
          small && b.goal && !dip
            ? 0.05 * Math.abs(Math.sin(time * 11 + p))
            : 0;
      b.root.position.set(
        b.x,
        pondLevel + 0.018 * Math.sin(time * 1.9 + p) + hop,
        b.z,
      );
      b.root.rotation.set(
        0.035 * Math.sin(time * 1.6 + p) - dip * dive,
        b.heading + Math.PI + 0.06 * Math.sin(time * 26) * (b.wiggle / 0.55),
        0.03 * Math.sin(time * 1.3 + p) +
          0.05 * b.speed * Math.sin(time * 9 + p),
      );
      const look = clamp(b.wiggle * 2.4, 0, 1) - dip;
      b.pose({
        time: time + p,
        pitch:
          dip * -(small ? 1.15 : 1.5) +
          0.22 * Math.max(0, look) +
          0.07 * b.speed * Math.sin(time * 9 + p),
        yaw: dip
          ? 0
          : 0.3 * Math.sin(time * 0.6 + p) * (1 - Math.min(1, b.speed * 2)),
        dip,
        wiggle: b.wiggle / 0.55,
        speed: b.speed,
      });
    });
  }
  return { start, stop, update, active, pose: () => throwPose(clock) };
}
