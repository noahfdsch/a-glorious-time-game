import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Point } from "./motion";
import type { Air } from "./air";

const amount: Record<Air, number> = {
  petals: 150,
  butterflies: 9,
  fireflies: 75,
  fluff: 34,
};

// Small, drifting details around the player. One draw call per kind.
export function breeze(scene: Scene, ground: (x: number, z: number) => number) {
  const reach = 11;
  function kind(name: Air, colors: string[], points: number[][], glow: number) {
    return colors.map((color) => {
      const mesh = new Mesh(name, scene),
        data = new VertexData();
      data.positions = points.flat();
      data.indices =
        points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 0, 3, 4];
      data.normals = points.flatMap(() => [0, 1, 0]);
      data.applyToMesh(mesh);
      const mat = new StandardMaterial(name, scene);
      mat.diffuseColor = Color3.FromHexString(color);
      mat.emissiveColor = mat.diffuseColor.scale(glow);
      mat.specularColor = Color3.Black();
      mat.backFaceCulling = false;
      mat.disableLighting = glow >= 1;
      mesh.material = mat;
      mesh.isPickable = false;
      mesh.alwaysSelectAsActiveMesh = true;
      return mesh;
    });
  }
  const leaf = [
    [0, 0, -0.075],
    [0.05, 0.011, 0],
    [0, 0, 0.075],
    [-0.05, 0.011, 0],
  ];
  // One wing. The other one is the same shape, mirrored.
  const wing = [
    [0, 0, -0.03],
    [0.085, 0, -0.085],
    [0.1, 0, 0],
    [0.075, 0, 0.075],
    [0, 0, 0.03],
  ];
  const dot = leaf.map(([x, y, z]) => [x * 0.95, y, z * 0.62]);
  const kinds: Record<Air, Mesh[]> = {
    petals: kind("petals", ["#ffc3d3", "#fbe3ea", "#f493b1"], leaf, 0.42),
    butterflies: kind(
      "butterflies",
      ["#ffb23f", "#6fb6e8", "#fff3d6"],
      wing,
      0.35,
    ),
    fireflies: kind("fireflies", ["#fff3a0"], dot, 1),
    fluff: kind("fluff", ["#fffdf2"], dot, 0.7),
  };
  const bits = Array.from({ length: 150 }, (_, i) => {
    const r = (n: number) => {
      const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    return {
      x: r(1),
      y: r(2),
      z: r(3),
      spin: r(4) * 6.3,
      pace: 0.6 + r(5) * 0.8,
    };
  });
  const matrix = new Matrix(),
    turn = new Quaternion(),
    at = new Vector3(),
    size = new Vector3();
  const wrap = (n: number) => n - Math.floor(n);
  let shown: Air | undefined,
    strength = 0;
  function update(
    p: Point,
    eye: Vector3,
    time: number,
    dt: number,
    air: Air | undefined,
    clear = 1.6,
  ) {
    // One kind fades out before the next one appears.
    const goal = air === shown && air ? 1 : 0;
    strength += (goal - strength) * (1 - Math.exp(-2.5 * dt));
    if (strength < 0.03 && air !== shown) shown = air;
    for (const [name, meshes] of Object.entries(kinds) as [Air, Mesh[]][]) {
      const on = name === shown && strength > 0.02;
      meshes.forEach((m) => m.setEnabled(on));
      if (!on) continue;
      const total = amount[name],
        pair = name === "butterflies" ? 2 : 1;
      meshes.forEach((mesh, c) => {
        const mine = bits
          .slice(0, total)
          .filter((_, i) => i % meshes.length === c);
        const data = new Float32Array(mine.length * pair * 16);
        mine.forEach((b, i) => {
          // Positions repeat in a square that moves along with the player.
          const drift = name === "petals" ? 0.05 : name === "fluff" ? 0.035 : 0;
          const wx = wrap(b.x + time * drift * b.pace - p.x / (2 * reach)),
            wz = wrap(b.z + time * drift * 0.4 - p.z / (2 * reach));
          let x = p.x + (wx - 0.5) * 2 * reach,
            z = p.z + (wz - 0.5) * 2 * reach;
          let y = 0,
            yaw = b.spin,
            scale = strength;
          // Shrink at the edge of the square instead of popping.
          scale *= Math.min(
            1,
            6 * Math.min(wx, 1 - wx),
            6 * Math.min(wz, 1 - wz),
          );
          const s = time * b.pace;
          if (name === "petals") {
            y = 0.05 + 4.4 * wrap(b.y - s * 0.07);
            x += 0.35 * Math.sin(s * 1.3 + b.spin);
            Quaternion.RotationYawPitchRollToRef(
              s + b.spin,
              s * 1.7,
              Math.sin(s * 2 + b.spin),
              turn,
            );
          } else if (name === "butterflies") {
            const a = s * 0.55 + b.spin;
            x += Math.sin(a) * 1.4;
            z += Math.sin(a * 1.7) * 1.1;
            y =
              0.75 +
              b.y * 0.9 +
              0.22 * Math.sin(s * 3.1) +
              0.1 * Math.sin(s * 7);
            yaw = Math.atan2(Math.cos(a) * 1.4, Math.cos(a * 1.7) * 1.87);
          } else if (name === "fireflies") {
            y = 0.35 + b.y * 1.7 + 0.25 * Math.sin(s * 0.9 + b.spin);
            x += 0.6 * Math.sin(s * 0.6 + b.spin);
            scale *= Math.max(0, Math.sin(s * 1.6 + b.spin * 3)) * 1.9;
            // Always turned to the camera.
            Quaternion.RotationYawPitchRollToRef(
              Math.atan2(eye.x - x, eye.z - z),
              Math.PI / 2,
              0,
              turn,
            );
          } else {
            y = 0.4 + 2.2 * wrap(b.y + s * 0.02) + 0.15 * Math.sin(s);
            Quaternion.RotationYawPitchRollToRef(s * 0.6 + b.spin, s, 0, turn);
          }
          y += ground(x, z);
          at.set(x, y, z);
          // Nothing flutters right in front of the lens.
          const close = (Vector3.Distance(at, eye) - clear) / 1.6;
          scale *= Math.min(1, Math.max(0, close));
          for (let k = 0; k < pair; k++) {
            size.set(k ? -scale : scale, scale, scale);
            if (pair === 2)
              Quaternion.RotationYawPitchRollToRef(
                yaw,
                -0.25,
                (k ? -1 : 1) * (0.35 + 0.85 * Math.sin(s * 15)),
                turn,
              );
            Matrix.ComposeToRef(size, turn, at, matrix);
            matrix.copyToArray(data, (i * pair + k) * 16);
          }
        });
        mesh.thinInstanceSetBuffer("matrix", data, 16, false);
      });
    }
  }
  return { update };
}
