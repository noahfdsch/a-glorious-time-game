import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { gardenHuts, type GardenTree, type GroveTree } from "./sites";
import { bank } from "./land";
import { sizeOf } from "./crown";

const tau = Math.PI * 2;
const radial = (a: number, r: number, h: number) =>
  new V(Math.cos(a) * r, h, Math.sin(a) * r);
const hex = (c: string) => Color3.FromHexString("#" + c);
const wood = hex("ad6941"),
  bark = hex("73412e"),
  twig = hex("69482a");
const defaultGreens = ["307654", "459352", "6aae47", "92c247", "bad657"].map(
  hex,
);
const highlight = hex("fff4b7");
const mangoColors = ["ff9b24", "ffb72c", "e9c73d", "ffc445"].map(hex);

// One static mesh per grove. The fixed trunk positions also drive shadows and collisions.
export function growTrees(scene: Scene, trees: GardenTree[]) {
  const mat = new StandardMaterial("Orchard", scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  for (const grove of [
    trees.filter((p) => p.x < -20),
    trees.filter((p) => p.x >= -20),
  ]) {
    if (!grove.length) continue;
    const data = groveGeometry(grove);
    const mesh = new Mesh("Mango grove", scene);
    data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
  }
}

// Lighter relatives of the mango trees for the rest of the map.
const blossoms = ["d8718f", "ea8fa6", "f5aab8", "ffc6c9", "ffe0da"].map(hex);
export function growGroves(scene: Scene, trees: GroveTree[]) {
  const mat = new StandardMaterial("Groves", scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  const groups = new Map<string, GroveTree[]>();
  for (const t of trees) {
    const key = [
      t.group,
      t.blossom,
      Math.floor(t.x / 48),
      Math.floor(t.z / 48),
    ].join("/");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  }
  return [...groups.values()].map((grove) => {
    const mesh = new Mesh("Grove", scene);
    groveGeometry(
      grove,
      grove[0].blossom ? blossoms : defaultGreens,
      true,
    ).applyToMesh(mesh);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    return { mesh, group: grove[0].group };
  });
}

function groveGeometry(
  trees: GardenTree[],
  greens = defaultGreens,
  light = false,
) {
  const pos: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  let seed = 1;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function vertex(p: V, n: V, c: Color3, k = 1) {
    pos.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    colors.push(c.r * k, c.g * k, c.b * k, 1);
  }
  function join(start: number, sides: number, first = false, last = false) {
    for (let j = 0; j < sides; j++) {
      const a = start + j,
        b = start + ((j + 1) % sides);
      if (!first) indices.push(a, b, a + sides);
      if (!last) indices.push(b, b + sides, a + sides);
    }
  }
  // Tapered cross sections, with one warm and one shaded side to the bark.
  function branch(points: V[], radii: number[], color: Color3, sides = 7) {
    const axis = points[points.length - 1].subtract(points[0]).normalize();
    const a = V.Cross(
      axis,
      Math.abs(axis.z) > 0.85 ? V.Right() : V.Forward(),
    ).normalize();
    const b = V.Cross(axis, a);
    for (let i = 0; i < points.length; i++) {
      if (i) join(pos.length / 3 - sides, sides);
      for (let j = 0; j < sides; j++) {
        const t = (tau * j) / sides,
          n = a.scale(Math.cos(t)).add(b.scale(Math.sin(t)));
        const r = radii[i] * (1 + 0.07 * Math.sin(t * 3));
        vertex(
          points[i].add(n.scale(r)),
          n,
          color,
          (j % 2 ? 0.94 : 1.04) * (i === 0 ? 0.73 : 1),
        );
      }
    }
  }
  // A folded blade with a bright central ridge and a curved, drooping tip.
  function leaf(
    p: V,
    a: number,
    length: number,
    lift: number,
    color: Color3,
    width = 0.15,
  ) {
    const start = pos.length / 3;
    const side = radial(a + Math.PI / 2, 1, 0);
    vertex(p, V.Up(), color, 0.8);
    const mid = p.add(radial(a, length * 0.52, length * (lift * 0.52 + 0.224)));
    for (const sign of [-1, 0, 1]) {
      const point = mid.add(side.scale(length * width * sign));
      point.y -= Math.abs(sign) * 0.077 * length;
      vertex(
        point,
        new V(side.x * sign * 0.45, 0.89, side.z * sign * 0.45),
        color,
        sign ? 0.81 : 1.13,
      );
    }
    vertex(p.add(radial(a, length, length * lift)), V.Up(), color, 1.04);
    for (const edge of [start + 1, start + 3])
      indices.push(start, edge, start + 2, start + 2, edge, start + 4);
  }
  function spray(p: V, a: number, size: number, count: number) {
    for (let j = 0; j < count; j++) {
      const angle = a + (j - (count - 1) / 2) * 0.82;
      leaf(
        p,
        angle,
        size * (0.7 + rand() * 0.45),
        -0.62 + rand() * 0.92,
        greens[1 + Math.floor(rand() * 4)],
      );
    }
  }
  // Irregular rounded leaf masses, shaded from the dark underside to the sunlit tips.
  function crown(p: V, r: number, c: Color3) {
    const phase = rand() * tau;
    const sides = light ? 9 : 10,
      rings = light ? 5 : 6;
    for (let j = 0; j <= rings; j++) {
      if (j) join(pos.length / 3 - sides, sides, j === 1, j === rings);
      const pitch = (j / rings - 0.5) * Math.PI;
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides;
        const n = radial(a, Math.cos(pitch), Math.sin(pitch));
        const d =
          1 +
          0.088 * Math.cos(pitch) * Math.sin(3 * a + phase) +
          0.055 * rand() * Math.cos(pitch);
        const v = new V(n.x, 0.84 * n.y, n.z).scale(r * d);
        const light =
          1.01 + 0.15 * n.y + 0.09 * Math.sin(3 * a + phase) * Math.cos(pitch);
        vertex(p.add(v), new V(n.x, n.y + 0.31, n.z).normalize(), c, light);
      }
    }
  }
  // A curved shoulder, tapered tip, green stem and warm blush on one cheek.
  function mango(stem: V, angle: number, drop: number, r: number) {
    const top = stem.add(radial(angle, 0.06, -drop));
    branch([stem, top.add(new V(0, -0.045, 0))], [0.021, 0.013], twig, 5);
    const col = mangoColors[Math.floor(rand() * mangoColors.length)];
    const blush = hex("ef5030"),
      stemGreen = hex("99ae37");
    const sides = 10;
    for (let j = 0; j <= 8; j++) {
      if (j) join(pos.length / 3 - sides, sides, j === 1, j === 8);
      const t = j / 8,
        ring = Math.sin(Math.PI * t),
        y = Math.cos(Math.PI * t);
      const centre = top.add(
        radial(angle, r * (0.5 * t * t - 0.16 * ring), 1.51 * r * (y - 1)),
      );
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides;
        const n = radial(a, ring, y);
        const side = radial(a, ring * r * (1.02 + 0.14 * y), 0);
        const red = Math.max(
          0,
          0.28 + y * 0.57 + 0.45 * Math.cos(a - angle) * ring,
        );
        const skin = Color3.Lerp(
          Color3.Lerp(col, blush, red),
          stemGreen,
          Math.max(0, (y - 0.75) * 2.5),
        );
        const shine =
          0.36 * Math.pow(Math.max(0, n.x * 0.49 + n.y * 0.5 - n.z * 0.71), 12);
        vertex(
          centre.add(side),
          n,
          Color3.Lerp(skin, highlight, shine),
          1.04 + 0.04 * y,
        );
      }
    }
  }
  for (const tree of trees) {
    const { x, z, size, fruit } = tree;
    seed = (Math.round(x * 19381) + Math.round(z * 617)) >>> 0;
    const base = new V(x, bank(x, z), z);
    const phase = rand() * tau;
    // Lean away from nearby eaves and prune only the branches that face them.
    const hut = gardenHuts.find(
      ([hx, hz]) => Math.abs(x - hx) < 6.2 && Math.abs(z - hz) < 6.2,
    );
    const lean = hut
      ? Math.sign(x - hut[0]) * Math.max(0, 4.07 - Math.abs(x - hut[0]))
      : 0;
    const { high, spread } = sizeOf(tree, light, lean);
    if (hut && lean !== 0) {
      base.x += lean * 0.21;
      base.z += Math.sign(z - hut[1]) * 0.145;
    }
    const fork = base.add(radial(phase, 0.068, high * 0.57));
    fork.x += lean * 0.36;
    const core = base.add(radial(phase + 0.9, 0.21, high + 0.58));
    core.x += lean;
    const foot = base.add(radial(phase, 0.03, 0.43));
    foot.x += lean * 0.21;
    branch(
      [base.add(new V(0, -0.06, 0)), foot, fork, core],
      [0.383, 0.264, 0.216, 0.117],
      wood,
      11,
    );
    // Exposed roots and a little variation along the foot of the trunk.
    for (let j = 0; j < 6; j++) {
      const a = phase + (tau * j) / 6;
      if (
        hut &&
        Math.abs(base.x + 0.86 * Math.cos(a) - hut[0]) < 3.19 &&
        Math.abs(base.z + 0.86 * Math.sin(a) - hut[1]) < 3.19
      )
        continue;
      branch(
        [
          base.add(radial(a, 0.145, 0.54)),
          base.add(radial(a, 0.369, 0.135)),
          base.add(radial(a, 0.64 + rand() * 0.21, -0.038)),
        ],
        [0.109, 0.124, 0.026],
        j % 2 ? wood : bark,
      );
      if (j % 2 === 0 && !lean)
        spray(base.add(radial(a + 0.41, 0.414, 0.036)), a + 0.41, 0.35, 5);
    }
    crown(core.add(new V(0, spread * 0.457, 0)), spread * 0.689, greens[2]);
    const limbs = light ? 4 : 5 + Math.floor(rand() * 2);
    for (let j = 0; j < limbs; j++) {
      const a = phase + (tau * j) / limbs + rand() * 0.17;
      const reach = spread * (0.51 + rand() * 0.16);
      const tip = base.add(radial(a, reach, high + rand() * 0.48));
      const elbow = base.add(
        radial(a - 0.09, reach * 0.68, high * 0.77 + rand() * 0.2),
      );
      tip.x += lean;
      elbow.x += lean * 0.68;
      const nearRoof =
        hut &&
        Math.abs(tip.x - hut[0]) < 4.83 &&
        Math.abs(tip.z - hut[1]) < 4.83;
      if (nearRoof) {
        tip.y = Math.max(tip.y, base.y + 5.23);
        elbow.x = core.x;
        elbow.z = core.z;
        elbow.y = base.y + 4.28;
      }
      const joint = V.Lerp(fork, core, rand() * 0.24);
      branch([joint, elbow, tip], [0.165, 0.119, 0.07], wood);
      const radius = spread * (0.4 + rand() * 0.116);
      const centre = tip.add(new V(0, 0.39 * radius, 0));
      crown(centre, radius, greens[j % 2 ? 1 : 0]);
      const tufts = light ? 3 : 4;
      for (let k = 0; k < tufts; k++) {
        const angle = a + (k - (tufts - 1) / 2) * 1.23;
        const v = centre.add(
          radial(angle, 0.616 * radius, (k % 2 ? 0.42 : 0.11) * radius),
        );
        const d = radius * (0.54 + 0.18 * rand());
        crown(v, d, greens[1 + (k % 2) + Math.floor(rand() * 2)]);
        spray(
          v.add(radial(angle, d * 0.91, d * 0.07)),
          angle,
          0.44 + rand() * 0.26,
          5,
        );
        // Long leaves fold over the edge rather than sticking out horizontally.
        const fringe = v.add(radial(angle, d * 0.775, -d * 0.398));
        for (let q = -1; q <= 1; q++) {
          leaf(
            fringe,
            angle + q * 0.62,
            0.44 + 0.1 * Math.cos(q + a),
            -0.72 + 0.16 * q,
            greens[2 + ((j + k + q + 1) % 3)],
            0.19,
          );
        }
      }
      if (nearRoof || (light && !fruit)) continue;
      // The fruit hangs from the outer branch, below the shadow of the crown.
      const stem = tip.add(radial(a, 0.49 * radius, -0.39 * radius));
      branch([elbow, stem, tip], [0.062, 0.042, 0.044], wood);
      spray(stem, a, 0.59, 6);
      if (fruit) {
        const drop = 0.19 + rand() * 0.159;
        mango(stem, a + 0.49, drop, 0.151 + rand() * 0.04);
        if (rand() > 0.36) {
          const second = stem.add(radial(a + 1.5, 0.345, -0.035));
          branch([stem, second], [0.032, 0.021], twig, 5);
          mango(second, a + 1.49, drop + 0.166, 0.132 + rand() * 0.033);
          leaf(second, a + 1.65, 0.447, -0.52, greens[3]);
        }
      }
    }
  }
  const data = new VertexData();
  data.positions = pos;
  data.normals = normals;
  data.colors = colors;
  data.indices = indices;
  return data;
}
