import { garden, paintGarden } from "./garden";
import type { GardenTree, sites } from "./sites";
import { mat as rug } from "./cinema";
import { groundTone, landTiles } from "./ground";
import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import {
  surface,
  paddy,
  roads,
  channel,
  bank,
  lookout,
  shoreDistance,
} from "./land";

// A metre grid shares vertices along roads and slopes so there is no second
// road surface that could intersect the hillside.
export function terrain(
  scene: Scene,
  trees: GardenTree[],
  draft?: ReturnType<typeof sites>,
) {
  const sections = roads.flatMap((r) =>
    r.points.slice(1).map(([a, b], i) => {
      const [x, z] = r.points[i],
        dx = a - x,
        dz = b - z;
      const pad = r.width / 2 + 1;
      return {
        x,
        z,
        dx,
        dz,
        span: dx * dx + dz * dz,
        radius: r.width / 2,
        left: Math.min(x, a) - pad,
        right: Math.max(x, a) + pad,
        bottom: Math.min(z, b) - pad,
        top: Math.max(z, b) + pad,
      };
    }),
  );
  const palette = new Map<string, Color3>();
  function shade(x: number, z: number) {
    if (shoreDistance(x, z) > 0) return "53b7cf";
    if (x < -40 || z > 201) return "466e59";
    if (channel(x, z) > 0) return "43b9ce";
    if (x >= 183 && x <= 191 && z >= 110 && z <= 140) return "63544e";
    const bed = paddy(x, z);
    if (bed) return bed.u > 0.77 ? "698346" : bed.row % 2 ? "cee05e" : "9fce48";
    if (z > 110 && z < 114 && x < 34) return "97645a";
    if (shoreDistance(x, z) > -3 && z < 82 && x > 84) return "d28269";
    if (
      (x > 85 &&
        shoreDistance(x, z) > -23 + 3 * Math.sin(z * 0.12) &&
        z < 80) ||
      z < -4 + Math.sin(0.12 * x) * 2.1
    )
      return "f4c778";
    const edge = 2.7 * Math.sin(z * 0.17) + 1.8 * Math.sin(z * 0.36 + x * 0.08);
    if (x > 32 + edge && x < 61 && z > 149 + Math.sin(x * 0.32) * 2)
      return "a5c954";

    if (x > 151 + edge && z > 100 + Math.cos(x * 0.26) * 3) return "63aa9b";
    if (x < 42 + edge && z > 113) return "db9eb3";
    if (Math.abs(x) < 6 && z > 92 && z < 105) return "85757a";
    if (x < 32 + edge && z > 65 + Math.sin(x * 0.18) * 2) return "db8961";
    if (Math.hypot(x - lookout.x, z - lookout.z) < 6) return "b4ce6a";
    if (x < 23 + edge && z < 30 + Math.cos(x * 0.34) * 3) return "cbca6d";
    return "8cbd77";
  }
  const lane = Color3.FromHexString("#f6d79e");
  const street = Color3.FromHexString("#dba974");
  function roadColor(x: number, z: number, base: Color3) {
    let coverage = 0,
      paint = lane;
    for (const s of sections) {
      if (x < s.left || x > s.right || z < s.bottom || z > s.top) continue;
      const u = x - s.x,
        v = z - s.z;
      const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) / s.span));
      const dist = Math.sqrt((u - t * s.dx) ** 2 + (v - t * s.dz) ** 2);
      const weight = s.radius + 0.5 - dist;
      if (weight > coverage) {
        coverage = weight;
        paint = s.radius > 2 ? street : lane;
      }
    }
    return coverage > 0
      ? Color3.Lerp(base, paint, Math.min(1, coverage))
      : base;
  }
  function sheet(
    name: string,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    water = false,
  ) {
    const pos: number[] = [],
      colors: number[] = [],
      indices: number[] = [],
      normals: number[] = [];
    const local = name === "garden";
    const uvs: number[] = [];
    const stride = x1 - x0 + 1;
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const k = pos.length / 3;
        const sea = shoreDistance(x, z) > 0;
        pos.push(x, water ? bank(x, z) + 0.02 : sea ? -0.6 : surface(x, z), z);
        const hex = water ? "cc9c6d" : shade(x, z);
        if (!palette.has(hex))
          palette.set(hex, Color3.FromHexString("#" + hex));
        const base = palette.get(hex)!;
        const c =
          draft && !water
            ? groundTone(x, z)
            : water || channel(x, z) > 0
              ? base
              : roadColor(x, z, base);
        colors.push(c.r, c.g, c.b, 1);
        if (local) uvs.push((x - x0) / (x1 - x0), (z - z0) / (z1 - z0));
        // Replace only these cells, sharing the same edge coordinates and height sampling.
        if (
          !local &&
          x >= garden.west &&
          x < garden.east &&
          z >= garden.south &&
          z < garden.north
        )
          continue;
        if (z < z1 && x < x1)
          indices.push(k, k + 1, k + stride, k + 1, k + stride + 1, k + stride);
      }
    VertexData.ComputeNormals(pos, indices, normals);
    const mesh = new Mesh(name, scene),
      data = new VertexData();
    data.positions = pos;
    data.indices = indices;
    data.normals = normals;
    if (local) data.uvs = uvs;
    else data.colors = colors;
    data.applyToMesh(mesh);
    const mat = new StandardMaterial(name, scene);
    if (local)
      mat.diffuseTexture = draft
        ? paintGarden(scene, trees, colors, 1.5, rug)
        : paintGarden(scene, trees, colors);
    mat.backFaceCulling = false;
    mat.specularColor = Color3.Black();
    mesh.material = mat;
    mesh.freezeWorldMatrix();
  }
  if (draft) landTiles(scene, draft);
  else sheet("land", -40, 252, -58, 208);
  sheet("garden", garden.west, garden.east, garden.south, garden.north);
  sheet("footbridge", 90, 94, 144, 156, true);
}
