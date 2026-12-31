import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { roads, surface, home } from "./land";
import type { GardenTree } from "./sites";

export const garden = { west: -40, east: 28, south: -14, north: 32 };

// One local painting on the actual terrain. Coordinates in metres, +Z down the canvas.
export function paintGarden(
  scene: Scene,
  trees: GardenTree[],
  base: number[],
  fade = 5,
  bare?: { x: number; z: number; w: number; d: number },
) {
  const { west, east, south, north } = garden;
  const w = east - west,
    h = north - south,
    scale = 32;
  const tex = new DynamicTexture(
    "meadow and sandstone",
    { width: w * scale, height: h * scale },
    scene,
    true,
  );
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 4;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-west, -south);
  let seed = 127;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)];
  const tau = Math.PI * 2;
  function dot(c: string, x: number, z: number, r: number, d = r, a = 0) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, z, r, d, a, 0, tau);
    ctx.fill();
  }
  function soft(x: number, z: number, r: number, d: number, c: string) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(r, d);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, c);
    g.addColorStop(1, c.slice(0, 7) + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.fillStyle = "#91bb59";
  ctx.fillRect(west, south, w, h);
  for (let i = 0; i < 630; i++) {
    const x = west + rand() * w,
      z = south + rand() * h;
    soft(
      x,
      z,
      1 + rand() * 5,
      1 + rand() * 3,
      pick(["#f7dd5d72", "#3e954c83", "#4494608a", "#ffe9906a"]),
    );
  }
  for (let i = 0; i < 5300; i++) {
    const x = west + rand() * w,
      z = south + rand() * h;
    const c = pick(["#ffe87936", "#2778472b", "#f7eeaa39", "#42915636"]);
    for (let k = 0; k < 4; k++)
      dot(
        c,
        x + rand() * 0.45,
        z + rand() * 0.25,
        0.052 + rand() * 0.13,
        0.035 + rand() * 0.04,
        rand() - 0.5,
      );
  }
  // Sand fringe at the southern edge.
  for (let x = west; x < east + 0.4; x += 0.29) {
    const z = -4 + Math.sin(0.12 * x) * 2.1;
    dot("#b4b961", x, z - 0.25 + rand() * 0.31, 0.53, 0.49);
    dot("#efd087", x, z - 5.3, 0.77, 5.21 + rand() * 0.24);
    ctx.fillStyle = "#efd087";
    ctx.fillRect(x, south, 0.4, z - south - 2);
  }
  const paths = roads.filter((r) =>
    r.points.some(([x, z]) => x <= east && z <= north),
  );
  const lane = paths.find((r) => r.width === 5)!;
  // All paths share the navigation centre lines. Paint the borders before the
  // fill so there are no lines running across intersections.
  function stroke(path: typeof lane, width: number, c: string, offset = 0) {
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath();
    for (const [x, z] of path.points) ctx.lineTo(x + offset, z);
    ctx.lineWidth = width;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  for (const path of paths) stroke(path, path.width + 0.36, "#779441");
  for (const path of paths) stroke(path, path.width + 0.16, "#b08a55");
  for (const path of paths) stroke(path, path.width, "#eabd7e");
  stroke(lane, 4.91, "#cc8857");
  stroke(lane, 4.48, "#db9b63");
  for (const side of [-1, 1]) {
    stroke(lane, 1.08, "#fcc98554", side * 1.03);
    stroke(lane, 0.59, "#f8ce9166", side * 1.03);
  }
  const segs = paths.flatMap((path) =>
    path.points
      .slice(1)
      .map(([a, b], i) => {
        const [x, z] = path.points[i],
          dx = a - x,
          dz = b - z;
        return { x, z, dx, dz, len: dx * dx + dz * dz, r: path.width / 2 };
      })
      .filter(
        (s) =>
          Math.min(s.x, s.x + s.dx) < east + 4 &&
          Math.min(s.z, s.z + s.dz) < north + 4,
      ),
  );
  function margin(x: number, z: number) {
    let m = Infinity;
    for (const s of segs) {
      const u = x - s.x,
        v = z - s.z,
        t = Math.min(1, Math.max(0, (u * s.dx + v * s.dz) / s.len));
      m = Math.min(
        m,
        Math.sqrt((u - s.dx * t) ** 2 + (v - s.dz * t) ** 2) - s.r,
      );
    }
    return m;
  }
  // Soften the edges of the packed-earth lanes with patches of turf.
  for (let i = 0; i < 900; i++) {
    const x = -12 + rand() * 40,
      z = -7 + rand() * 39;
    if (Math.abs(margin(x, z) - 0.13) > 0.2) continue;
    soft(x, z, 0.51, 0.5, "#a4b450b5");
  }
  for (let i = 0; i < 13400; i++) {
    const x = -12 + rand() * 40,
      z = -7 + rand() * 39;
    const edge = margin(x, z);
    if (edge > 0.44) continue;
    if (edge > -0.18) {
      dot(
        pick(["#9bad4d", "#baca62", "#dba764", "#729740"]),
        x,
        z,
        0.06 + rand() * 0.14,
        0.06 + rand() * 0.12,
      );
    } else {
      dot(
        pick(["#fff1c75e", "#af68353b", "#ffd79970"]),
        x,
        z,
        0.035 + rand() * 0.115,
        0.023 + rand() * 0.047,
        rand() - 0.5,
      );
      if (edge > -0.58 && rand() < 0.49) {
        dot("#b07349", x, z, 0.108, 0.073);
        dot(
          pick(["#e1ae77", "#ffe3ae", "#c98a5e"]),
          x,
          z + 0.034,
          0.097,
          0.067,
        );
      }
    }
  }
  // Individually bevelled paving with softly worn corners and staggered joints.
  function stone(
    x: number,
    z: number,
    width: number,
    depth: number,
    color: string,
    angle: number,
  ) {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(angle);
    const r = Math.min(width, depth) * (0.15 + rand() * 0.17);
    for (const [y, c] of [
      [-0.055, "#71482e69"],
      [-0.024, "#9f6543"],
      [0.008, "#fff0bd"],
      [0.035, color],
    ] as const) {
      ctx.beginPath();
      ctx.roundRect(-width / 2, y - depth / 2, width, depth, r);
      ctx.fillStyle = c;
      ctx.fill();
    }
    for (let i = 0; i < 4; i++)
      dot(
        "#99451828",
        (rand() - 0.5) * width * 0.72,
        (rand() - 0.5) * depth * 0.68,
        0.025 + rand() * 0.035,
        0.02,
      );
    ctx.restore();
  }
  const paving = [
    "#e9b579",
    "#edc086",
    "#eac393",
    "#f3d09d",
    "#dca476",
    "#efc183",
  ];
  for (let i = 0; i < 42; i++) {
    const z = 0.31 + i * 0.572;
    if (z > 9.9) break;
    let x = 2.79;
    const n = i % 2 ? 4 : 3;
    for (let j = 0; j < n; j++) {
      const d = n === 4 && (j === 0 || j === 3) ? 0.41 : 0.806;
      stone(
        x + d / 2,
        z,
        d - 0.029,
        0.518,
        pick(paving),
        (rand() - 0.5) * 0.045,
      );
      x += d;
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 32; i++) {
      const z = 0.36 + i * 0.75;
      if (z > 9.9) break;
      stone(
        4 + s * 1.385,
        z,
        0.274,
        0.689,
        pick(["#b66546", "#be764b", "#d28b5b"]),
        0,
      );
    }
  // Match the eight-point sun on the gable.
  for (const [r, c] of [
    [1.24, "#a46243"],
    [1.17, "#f6d794"],
    [1.09, "#b66545"],
    [1.015, "#266c66"],
  ] as const)
    dot(c, 4, 5, r);
  ctx.save();
  ctx.translate(4, 5);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(tau / 8);
    ctx.fillStyle = "#ffd88b";
    ctx.beginPath();
    ctx.moveTo(0, 0.943);
    ctx.lineTo(0.153, 0.581);
    ctx.lineTo(0, 0.489);
    ctx.lineTo(-0.153, 0.581);
    ctx.fill();
    dot("#e19654", 0.323, 0.78, 0.073);
  }
  ctx.restore();
  dot("#ffe2a0", 4, 5, 0.435);
  dot("#efab46", 4, 5, 0.364);
  // Dappled shade baked from the actual tree positions.
  for (const p of trees) {
    const r = (p.size * 0.76 + 0.45) * 0.84;
    soft(p.x, p.z, r, r, "#244c369a");
    for (let i = 0; i < 22; i++) {
      const a = rand() * tau,
        d = rand() * r * 0.8;
      dot(
        "#30543518",
        p.x + Math.sin(a) * d,
        p.z + Math.cos(a) * d,
        0.3 + rand() * 0.6,
        0.24 + rand() * 0.4,
      );
    }
    soft(p.x, p.z, 0.8, 0.75, "#352719bd");
  }
  for (let x = home.west; x <= home.east; x += 0.58)
    for (const z of [home.south, home.north])
      soft(x, z, 1.3, 1.08, "#693a2343");
  for (let z = home.south; z <= home.north; z += 0.58)
    for (const x of [home.west, home.east]) soft(x, z, 1.2, 1.4, "#693a2343");
  // Low clumps and wildflowers, all in one mesh without extra colliders.
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function vertex(x: number, y: number, z: number, c: Color3, k: number) {
    positions.push(x, y, z);
    colors.push(c.r * k, c.g * k, c.b * k, 1);
  }
  function leaf(
    x: number,
    y: number,
    z: number,
    a: number,
    length: number,
    height: number,
    width: number,
    c: Color3,
  ) {
    const j = positions.length / 3,
      dx = Math.sin(a),
      dz = Math.cos(a);
    vertex(x, y, z, c, 0.72);
    for (const s of [-1, 1])
      vertex(
        x + dx * length * 0.55 + s * dz * width,
        y + height * 0.68,
        z + dz * length * 0.55 - s * dx * width,
        c,
        0.98,
      );
    vertex(x + dx * length, y + height, z + dz * length, c, 1.14);
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  function tuft(x: number, z: number, flower: boolean, size: number) {
    soft(x, z, size * 1.7, size * 1.58, "#24582c91");
    const green = Color3.FromHexString(
      pick(["#54923c", "#78ad42", "#599e49", "#a5c94b"]),
    );
    const y = surface(x, z) - 0.009;
    for (let k = 0; k < 6; k++)
      leaf(
        x,
        y,
        z,
        k * 2.39,
        size * (0.37 + rand() * 0.65),
        size * (0.32 + rand() * 0.66),
        size * 0.16,
        green,
      );
    if (flower) {
      const petal = Color3.FromHexString(
        pick(["#ffefcc", "#fffbe8", "#ffb14d", "#ff8260"]),
      );
      const height = size * 1.11;
      leaf(x, y, z, 1, 0.02, height, 0.018, green);
      for (let j = 0; j < 5; j++)
        leaf(
          x,
          y + height - 0.019,
          z,
          (j * tau) / 5,
          0.114,
          0.044,
          0.047,
          petal,
        );
      const gold = new Color3(1, 0.65, 0.1);
      for (let j = 0; j < 4; j++)
        leaf(
          x,
          y + height + 0.017,
          z,
          (j * tau) / 4,
          0.053,
          -0.019,
          0.032,
          gold,
        );
    }
  }
  // Small clumps flank the front stones and continue along the garden wall.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const z = 2 + i * 0.245;
      const x = 4 + s * (1.71 + rand() * 0.31);
      if (Math.sin(z * 1.98 + s) > 0.65) continue;
      tuft(x, z, rand() < 0.52, 0.17 + rand() * 0.215);
    }
    for (let i = 0; i < 42; i++) {
      const x = 5.75 + i * 0.17;
      const z = 14 + s * (4.25 + 0.66 * rand());
      tuft(x, z, rand() < 0.43, 0.2 + rand() * 0.205);
    }
  }
  for (let i = 0; i < 1950; i++) {
    const x = -27 + rand() * 53,
      z = -4 + rand() * 34;
    if (
      z < -3.4 + Math.sin(0.12 * x) * 2.1 ||
      (x > 0.83 && x < 13.2 && z > 9.83 && z < 18.17) ||
      (x > 13 && x < 20.5 && z > 9 && z < 14)
    )
      continue;
    const edge = margin(x, z);
    if (edge < 0.05 || (edge > 1.3 && rand() < 0.61)) continue;
    const before = indices.length;
    tuft(x, z, rand() < 0.29, 0.13 + rand() * 0.16);
    if (
      bare &&
      Math.abs(x - bare.x) < bare.w / 2 + 0.12 &&
      Math.abs(z - bare.z) < bare.d / 2 + 0.12
    )
      indices.length = before;
  }
  // Small banks of sunlit pebbles break up the grass verge.
  for (let i = 0; i < 105; i++) {
    const x = rand() < 0.5 ? -9.83 - rand() * 0.44 : -4.11 + rand() * 0.33;
    const z = 1.96 + rand() * 27.8;
    const y = surface(x, z);
    const r = 0.055 + rand() * 0.119;
    const c = Color3.FromHexString(pick(["#c69c6f", "#e7c491", "#ad8b70"]));
    soft(x, z, r * 1.8, r * 1.65, "#5b402cc1");
    const j = positions.length / 3;
    vertex(x, y + r * 0.59, z, c, 1.14);
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos((k * tau) / 8) * r,
        dz = Math.sin((k * tau) / 8) * r;
      vertex(x + dx * 0.61, y + r * 0.48, z + dz * 0.74, c, 1);
      vertex(x + dx * 0.83, y - 0.009, z + dz, c, 0.64);
      const a = j + 1 + k * 2,
        b = j + 1 + ((k + 1) % 8) * 2;
      indices.push(j, a, b, a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const mesh = new Mesh("garden flowers", scene),
    data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  const normals: number[] = [];
  for (let i = 0; i < positions.length; i += 3) normals.push(0, 1, 0);
  data.normals = normals;
  data.applyToMesh(mesh);
  const leaves = new StandardMaterial("meadow", scene);
  leaves.backFaceCulling = false;
  leaves.specularColor = Color3.Black();
  mesh.material = leaves;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();

  // Fade back into the original metre grid on the boundary of Zuhause.
  ctx.globalCompositeOperation = "destination-out";
  for (const [x, z, dx, dz] of [
    [east, 0, -fade, 0],
    [0, north, 0, -fade],
    [0, south, 0, Math.min(4, fade)],
  ]) {
    const g = ctx.createLinearGradient(x, z, x + dx, z + dz);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "#0000");
    ctx.fillStyle = g;
    ctx.fillRect(west, south, w, h);
  }
  const edge = document.createElement("canvas");
  edge.width = w + 1;
  edge.height = h + 1;
  const pixels = edge.getContext("2d")!;
  const image = pixels.createImageData(w + 1, h + 1);
  for (let i = 0; i < base.length; i++) image.data[i] = base[i] * 255;
  pixels.putImageData(image, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  ctx.drawImage(edge, west - 0.5, south - 0.5, w + 1, h + 1);
  ctx.restore();
  tex.update(false);
  return tex;
}
