import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { build } from "./mesh";
import { clay, dice } from "./clay";
import { field } from "./paddies";
import { garden } from "./garden";
import type { sites } from "./sites";
import {
  bank,
  bounds,
  channel,
  home,
  lookout,
  roads,
  shoreDistance,
  surface,
  tower,
} from "./land";

type Zone =
  | "meadow"
  | "sand"
  | "wet"
  | "sea"
  | "river"
  | "canal"
  | "paddy"
  | "duesseldorf"
  | "market"
  | "paris"
  | "hoian";
// Same boundaries as the current terrain colours.
export function zone(x: number, z: number): Zone {
  if (shoreDistance(x, z) > 0) return "sea";
  if (channel(x, z) > 0) return "river";
  if (x >= 183 && x <= 191 && z >= 110 && z <= 140) return "canal";
  if (field(x, z)) return "paddy";
  if (shoreDistance(x, z) > -3 && z < 82 && x > 84) return "wet";
  if (
    (x > 85 && shoreDistance(x, z) > -23 + 3 * Math.sin(z * 0.12) && z < 80) ||
    z < -4 + Math.sin(0.12 * x) * 2.1
  )
    return "sand";
  const edge = 2.7 * Math.sin(z * 0.17) + 1.8 * Math.sin(z * 0.36 + x * 0.08);
  if (x > 32 + edge && x < 61 && z > 149 + Math.sin(x * 0.32) * 2)
    return "meadow";
  if (x > 151 + edge && z > 100 + Math.cos(x * 0.26) * 3) return "hoian";
  if (x < 42 + edge && z > 113) return "paris";
  if (x > -8 && x < 6 && z > 92 && z < 105) return "market";
  if (x < 32 + edge && z > 65 + Math.sin(x * 0.18) * 2) return "duesseldorf";
  return "meadow";
}
const paved: Partial<
  Record<
    Zone,
    { reach: number; soil: string; path: string[]; square: string[] }
  >
> = {
  duesseldorf: {
    reach: 4.6,
    soil: "#c98f62",
    path: ["#e9b579", "#edc086", "#eac393", "#f3d09d", "#dca476", "#efc183"],
    square: ["#dd9c6c", "#e2a777", "#d69263", "#e6b183"],
  },
  market: {
    reach: 6,
    soil: "#a97a5c",
    path: ["#d8a67c", "#e0b48a", "#cf9a72", "#e6bf96"],
    square: ["#c08a68", "#c99674", "#b67f5f"],
  },
  paris: {
    reach: 5.4,
    soil: "#b99582",
    path: ["#efd9c0", "#f5e3cd", "#e8ccb6", "#f0d3c2", "#f8e8d2"],
    square: ["#dcbfae", "#e4c9b6", "#d3b3a6", "#e9d0bd"],
  },
  hoian: {
    reach: 5.2,
    soil: "#8e6348",
    path: ["#cf9464", "#dba273", "#c08455", "#e0b083"],
    square: ["#b0795a", "#ba8562", "#a66f52", "#c39170"],
  },
};
const hexes = new Map<string, Color3>();
const color = (hex: string) => {
  if (!hexes.has(hex)) hexes.set(hex, Color3.FromHexString(hex));
  return hexes.get(hex)!;
};

// Distance to the nearest path edge on a half-metre raster, negative on the path.
const step = 0.5,
  west = -48,
  south = -66,
  columns = 624,
  rows = 572;
let raster: Float32Array | undefined;
export function margin(x: number, z: number) {
  if (!raster) {
    raster = new Float32Array(columns * rows).fill(12);
    for (const { points, width } of roads)
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1],
          [e, f] = points[i];
        const dx = e - a,
          dz = f - b,
          span = dx * dx + dz * dz;
        const i0 = Math.max(0, Math.floor((Math.min(a, e) - 10 - west) / step)),
          i1 = Math.min(
            columns - 1,
            Math.ceil((Math.max(a, e) + 10 - west) / step),
          );
        const j0 = Math.max(
            0,
            Math.floor((Math.min(b, f) - 10 - south) / step),
          ),
          j1 = Math.min(
            rows - 1,
            Math.ceil((Math.max(b, f) + 10 - south) / step),
          );
        for (let j = j0; j <= j1; j++)
          for (let k = i0; k <= i1; k++) {
            const u = west + k * step - a,
              v = south + j * step - b;
            const t = Math.min(1, Math.max(0, (u * dx + v * dz) / span));
            const m =
              Math.sqrt((u - dx * t) ** 2 + (v - dz * t) ** 2) - width / 2;
            const n = j * columns + k;
            if (m < raster[n]) raster[n] = m;
          }
      }
  }
  const u = Math.min(columns - 2, Math.max(0, (x - west) / step)),
    v = Math.min(rows - 2, Math.max(0, (z - south) / step));
  const i = Math.floor(u),
    j = Math.floor(v),
    s = u - i,
    t = v - j,
    n = j * columns + i;
  return (
    (raster[n] * (1 - s) + raster[n + 1] * s) * (1 - t) +
    (raster[n + columns] * (1 - s) + raster[n + columns + 1] * s) * t
  );
}
const ragged = (x: number, z: number) =>
  0.9 * Math.sin(x * 0.7 + z * 0.31) + 0.6 * Math.sin(z * 0.93 - x * 0.4);
// How far a town square reaches beyond the paths. Greenery starts behind it.
function square(x: number, z: number, name = zone(x, z)) {
  const p = paved[name];
  if (!p) return -9;
  // The tower terrace and the open promenade that the optional park covers.
  const terrace =
    name === "paris"
      ? Math.max(
          9.5 - Math.hypot(x - tower.x, z - tower.z),
          Math.min(x + 27, 7.5 - Math.abs(z - 150.5), 4 - x),
        )
      : -9;
  return Math.max(p.reach - margin(x, z), terrace) + ragged(x, z);
}
const soils = {
  dike: "#b08d55",
  young: "#86a07a",
  green: "#7cae40",
  ripe: "#d2b14a",
};
export function groundTone(x: number, z: number) {
  const name = zone(x, z);
  if (name === "sea") return color("#d9bd83");
  if (x < bounds.west || z > bounds.north + 4) return color("#6f9c50");
  if (name === "river") {
    // Earth banks above the water that covers the flat bed.
    const deep = channel(x, z);
    return color(deep > 0.85 ? "#6c8478" : deep > 0.4 ? "#9c8a6a" : "#8aa255");
  }
  if (name === "canal") return color("#6d5a50");
  if (name === "paddy") {
    return color(soils[field(x, z)!.crop]);
  }
  if (name === "wet") return color("#d9a873");
  const edge = margin(x, z);
  if (edge < 0) return color(paved[name]?.soil ?? "#eabd7e");
  if (name === "sand") return color("#efd087");
  if (square(x, z, name) > 0) return color(paved[name]!.soil);
  if (name === "paris") return color("#a5bf68");
  if (name === "hoian") return color("#86b062");
  if (Math.hypot(x - lookout.x, z - lookout.z) < 6) return color("#b4c667");
  return color("#91bb59");
}

const tau = Math.PI * 2;
function paint(
  scene: Scene,
  box: { x0: number; x1: number; z0: number; z1: number },
  scale: number,
  { blocks, lush, gardenTrees }: ReturnType<typeof sites>,
) {
  const { x0, x1, z0, z1 } = box;
  const w = x1 - x0,
    h = z1 - z0;
  const tex = new DynamicTexture(
    "ground " + x0 + "/" + z0,
    { width: w * scale, height: h * scale },
    scene,
    true,
  );
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 4;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.save();
  // One pixel per metre underneath gives soft transitions.
  const base = document.createElement("canvas");
  base.width = w + 5;
  base.height = h + 5;
  const pixels = base.getContext("2d")!,
    image = pixels.createImageData(w + 5, h + 5);
  for (let j = 0; j < h + 5; j++)
    for (let i = 0; i < w + 5; i++) {
      const c = groundTone(x0 - 2 + i, z0 - 2 + j);
      image.data.set(
        [c.r * 255, c.g * 255, c.b * 255, 255],
        (j * (w + 5) + i) * 4,
      );
    }
  pixels.putImageData(image, 0, 0);
  ctx.scale(scale, scale);
  ctx.translate(-x0, -z0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(base, x0 - 2.5, z0 - 2.5, w + 5, h + 5);

  function dot(c: string, x: number, z: number, r: number, d = r, a = 0) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, z, r, d, a, 0, tau);
    ctx.fill();
  }
  // Pre-rendered soft brush per colour. Far cheaper than a new gradient each time.
  const brushes = new Map<string, HTMLCanvasElement>();
  function soft(x: number, z: number, r: number, d: number, c: string) {
    let brush = brushes.get(c);
    if (!brush) {
      brush = document.createElement("canvas");
      brush.width = brush.height = 64;
      const b = brush.getContext("2d")!;
      const g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, c);
      g.addColorStop(1, c.slice(0, 7) + "00");
      b.fillStyle = g;
      b.fillRect(0, 0, 64, 64);
      brushes.set(c, brush);
    }
    ctx.drawImage(brush, x - r, z - d, r * 2, d * 2);
  }
  // Every mark belongs to a fixed cell in the world, so neighbouring tiles agree.
  function scatter(
    size: number,
    salt: number,
    pad: number,
    draw: (x: number, z: number, rand: () => number) => void,
  ) {
    for (let j = Math.floor((z0 - pad) / size); j * size < z1 + pad; j++)
      for (let i = Math.floor((x0 - pad) / size); i * size < x1 + pad; i++) {
        const rand = dice(i, j, salt);
        const x = (i + rand()) * size,
          z = (j + rand()) * size;
        if (
          x > garden.west &&
          x < garden.east - 1 &&
          z > garden.south &&
          z < garden.north - 1
        )
          continue;
        draw(x, z, rand);
      }
  }
  const pick = (a: string[], rand: () => number) =>
    a[Math.floor(rand() * a.length)];
  const green = (x: number, z: number, name: Zone) =>
    name === "meadow" || (!!paved[name] && square(x, z, name) < 0);

  scatter(2.3, 1, 5, (x, z, rand) => {
    const name = zone(x, z);
    const tones = green(x, z, name)
      ? ["#f7dd5d72", "#3e954c83", "#4494608a", "#ffe9906a", "#6fae4a80"]
      : name === "sand" || name === "wet"
        ? ["#fff0b85c", "#dba35e4a", "#ffe19a60", "#e9b77650"]
        : name === "river"
          ? ["#b8a98a60", "#5f776c60", "#c9b99650"]
          : undefined;
    if (!tones || (name === "river" && Math.abs(z - 150) > 2.8)) return;
    const r = 1 + rand() * 3.6;
    soft(
      x,
      z,
      r,
      name === "river"
        ? 0.5 + rand() * 0.4
        : name === "sand"
          ? r * 0.5
          : r * 0.75,
      pick(tones, rand),
    );
  });
  scatter(0.95, 2, 1, (x, z, rand) => {
    const name = zone(x, z);
    if (name === "sea" || name === "canal" || name === "river") return;
    if (name === "sand" || name === "wet") {
      if (rand() < 0.55)
        dot("#fff3c65c", x, z, 0.4 + rand() * 0.7, 0.05, 0.12 * Math.sin(z));
      else
        dot(
          pick(["#c98f5a66", "#fff6da99", "#e59a7480"], rand),
          x,
          z,
          0.03 + rand() * 0.05,
        );
      return;
    }
    if (!green(x, z, name)) return;
    const c = pick(["#ffe87940", "#27784733", "#f7eeaa42", "#42915642"], rand);
    for (let k = 0; k < 6; k++)
      dot(
        c,
        x + rand() * 0.7,
        z + rand() * 0.45,
        0.06 + rand() * 0.14,
        0.04 + rand() * 0.05,
        rand() - 0.5,
      );
  });

  // Crisp rice beds with trodden dikes, a quarter metre at a time.
  if (x1 > 60 && x0 < 161 && z1 > 93 && z0 < 161)
    for (let z = z0; z < z1; z += 0.25)
      for (let x = x0; x < x1; x += 0.25) {
        const bed = field(x + 0.125, z + 0.125);
        if (!bed) continue;
        const rand = dice(x * 4, z * 4, 12);
        ctx.fillStyle =
          bed.crop === "dike"
            ? pick(
                bed.edge < -0.24
                  ? ["#c69c62", "#bd9259", "#cda66c"]
                  : ["#93a24b", "#a6a852", "#86994a"],
                rand,
              )
            : pick(
                bed.crop === "young"
                  ? ["#7f9a72", "#86a07a", "#78946e"]
                  : bed.crop === "green"
                    ? ["#6f9f39", "#7cae40", "#86b848"]
                    : ["#cba843", "#d2b14a", "#dcbf58"],
                rand,
              );
        ctx.fillRect(x, z, 0.27, 0.27);
      }

  // Same layered borders and packed earth as in the garden. Bridges carry the
  // paths across the river and the canal, so the water below stays free.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, z0, w, h);
  ctx.rect(50, 144, 148, 12);
  ctx.rect(183, 110, 8, 29);
  ctx.clip("evenodd");
  ctx.lineCap = ctx.lineJoin = "round";
  const near = roads.filter(({ points }) => {
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1]);
    return (
      Math.min(...xs) < x1 + 4 &&
      Math.max(...xs) > x0 - 4 &&
      Math.min(...zs) < z1 + 4 &&
      Math.max(...zs) > z0 - 4
    );
  });
  function stroke(
    points: (typeof roads)[0]["points"],
    width: number,
    c: string,
    shift = 0,
  ) {
    ctx.beginPath();
    for (const [x, z] of points) ctx.lineTo(x + shift, z);
    ctx.lineWidth = width;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  for (const r of near) stroke(r.points, r.width + 0.36, "#779441a0");
  for (const r of near) stroke(r.points, r.width + 0.16, "#b08a55");
  for (const r of near) stroke(r.points, r.width, "#eabd7e");
  for (const r of near) {
    if (r.width !== 5) continue;
    stroke(r.points, 4.91, "#cc8857");
    stroke(r.points, 4.48, "#db9b63");
    for (const side of [-1, 1]) {
      stroke(r.points, 1.08, "#fcc98554", side * 1.03);
      stroke(r.points, 0.59, "#f8ce9166", side * 1.03);
    }
  }
  ctx.restore();
  scatter(0.21, 3, 0.5, (x, z, rand) => {
    const edge = margin(x, z);
    if (edge > 0.44) return;
    const name = zone(x, z);
    if (paved[name] || name === "river" || name === "canal" || name === "sea")
      return;
    if (edge > -0.18) {
      const tones =
        name === "sand" || name === "wet"
          ? ["#efd087", "#f6dc9c", "#dfb56f"]
          : ["#9bad4d", "#baca62", "#dba764", "#729740", "#a4b450"];
      dot(pick(tones, rand), x, z, 0.06 + rand() * 0.14, 0.06 + rand() * 0.12);
    } else if (rand() < 0.62) {
      dot(
        pick(["#fff1c75e", "#af68353b", "#ffd79970"], rand),
        x,
        z,
        0.035 + rand() * 0.115,
        0.023 + rand() * 0.047,
        rand() - 0.5,
      );
      if (edge > -0.58 && rand() < 0.4) {
        dot("#b07349", x, z, 0.108, 0.073);
        dot(
          pick(["#e1ae77", "#ffe3ae", "#c98a5e"], rand),
          x,
          z + 0.034,
          0.097,
          0.067,
        );
      }
    }
  });

  // Bevelled paving in the towns. Lighter on the paths, worn towards the greenery.
  const depth = 0.56;
  for (let j = Math.floor(z0 / depth) - 1; j * depth < z1 + 1; j++)
    for (let i = Math.floor(x0 / 0.82) - 2; i * 0.82 < x1 + 1; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * 0.82,
        z = j * depth;
      const name = zone(x, z),
        p = paved[name];
      if (!p) continue;
      const edge = margin(x, z),
        reach = square(x, z, name);
      const onPath = edge < -0.12;
      if (!onPath && reach < 0.1) continue;
      const rand = dice(i, j, 7);
      if (!onPath && rand() > 0.55 + reach * 0.35) continue;
      const wide = 0.79 - rand() * 0.05,
        deep = depth - 0.035;
      const border = edge > -0.62 && onPath;
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate((rand() - 0.5) * 0.05);
      const r = 0.09 + rand() * 0.08;
      const top = border
        ? pick(
            name === "paris"
              ? ["#c98f86", "#d39c8f", "#bd837c"]
              : ["#b66546", "#be764b", "#d28b5b"],
            rand,
          )
        : pick(onPath ? p.path : p.square, rand);
      for (const [y, c] of [
        [-0.045, "#5b382a66"],
        [0.006, onPath ? "#fff4d6" : "#ffe9c8a0"],
        [0.034, top],
      ] as const) {
        ctx.beginPath();
        ctx.roundRect(-wide / 2, y - deep / 2, wide, deep, r);
        ctx.fillStyle = c;
        ctx.fill();
      }
      for (let k = 0; k < 2; k++)
        dot(
          k ? "#ffffff2e" : "#8a452822",
          (rand() - 0.5) * 0.5,
          (rand() - 0.5) * 0.3,
          0.05 + rand() * 0.07,
          0.03,
        );
      ctx.restore();
    }
  // Moss and grass between the outer stones.
  scatter(0.42, 4, 1, (x, z, rand) => {
    const name = zone(x, z);
    if (!paved[name] || margin(x, z) < 0.15) return;
    const reach = square(x, z, name);
    if (reach > 1.4 || reach < -0.4 || rand() > 0.75 - reach * 0.4) return;
    dot(
      pick(["#8fae52", "#7ca04a", "#a9bf5f", "#6d9447"], rand),
      x,
      z,
      0.07 + rand() * 0.19,
      0.06 + rand() * 0.11,
      rand() * 3,
    );
  });
  // A round compass inlay links the squares to the sun on the garden path.
  for (const [cx, cz] of [
    [0, 67],
    [0, 134],
    [180, 120],
  ] as const) {
    if (cx + 2 < x0 || cx - 2 > x1 || cz + 2 < z0 || cz - 2 > z1) continue;
    for (const [r, c] of [
      [1.24, "#a46243"],
      [1.17, "#f6d794"],
      [1.09, "#b66545"],
      [1.015, "#266c66"],
    ] as const)
      dot(c, cx, cz, r);
    ctx.save();
    ctx.translate(cx, cz);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(tau / 8);
      ctx.fillStyle = "#ffd88b";
      ctx.beginPath();
      ctx.moveTo(0, 0.943);
      ctx.lineTo(0.153, 0.581);
      ctx.lineTo(0, 0.489);
      ctx.lineTo(-0.153, 0.581);
      ctx.fill();
    }
    ctx.restore();
    dot("#ffe2a0", cx, cz, 0.435);
    dot("#efab46", cx, cz, 0.364);
  }
  // Contact shade under trees, walls and boulders.
  for (const t of [...lush.filter((t) => !t.group), ...gardenTrees]) {
    const r = Math.min(4.3, t.size * 0.54) * 1.05;
    if (t.x + r < x0 || t.x - r > x1 || t.z + r < z0 || t.z - r > z1) continue;
    soft(t.x, t.z, r, r, "#2d4c3a88");
    const rand = dice(t.x, t.z, 9);
    for (let i = 0; i < 16; i++) {
      const a = rand() * tau,
        d = rand() * r * 0.85;
      dot(
        "#30543518",
        t.x + Math.sin(a) * d,
        t.z + Math.cos(a) * d,
        0.3 + rand() * 0.6,
        0.24 + rand() * 0.4,
      );
    }
    soft(t.x, t.z, 0.8, 0.75, "#352719bd");
  }
  for (const b of blocks) {
    if (b.h < 0.4 || b.base > 1 || b.w > 20 || channel(b.x, b.z) > 0) continue;
    if (
      b.x > home.west - 1 &&
      b.x < home.east + 1 &&
      b.z > home.south - 1 &&
      b.z < home.north + 1
    )
      continue;
    const out = Math.min(1.1, 0.35 + b.h * 0.2);
    if (
      b.x + b.w / 2 + 2 < x0 ||
      b.x - b.w / 2 - 2 > x1 ||
      b.z + b.d / 2 + 2 < z0 ||
      b.z - b.d / 2 - 2 > z1
    )
      continue;
    for (
      let u = -b.w / 2;
      u <= b.w / 2 + 0.01;
      u += Math.max(0.3, b.w / Math.ceil(b.w / 0.6))
    )
      for (const s of [-1, 1])
        soft(b.x + u, b.z + (s * b.d) / 2, out, out, "#59302340");
    for (
      let u = -b.d / 2;
      u <= b.d / 2 + 0.01;
      u += Math.max(0.3, b.d / Math.ceil(b.d / 0.6))
    )
      for (const s of [-1, 1])
        soft(b.x + (s * b.w) / 2, b.z + u, out, out, "#59302340");
  }
  ctx.restore();
  tex.update(false);
  return tex;
}

// Tiles share the metre grid and its heights with the current terrain.
export function landTiles(scene: Scene, places: ReturnType<typeof sites>) {
  const xs = [-40, 10, 60, 110, 160, 210, 252],
    zs = [-58, -14, 40, 94, 148, 202, 208];
  const sharp = new Set(["0/2", "1/2", "0/3", "1/3", "0/4", "1/4", "4/3"]);
  for (let j = 0; j + 1 < zs.length; j++)
    for (let i = 0; i + 1 < xs.length; i++) {
      const box = { x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1] };
      const { x0, x1, z0, z1 } = box;
      const outer = j === 0 || j === 5 || i === 5;
      const pos: number[] = [],
        normals: number[] = [],
        uvs: number[] = [],
        colors: number[] = [],
        indices: number[] = [];
      const height = (x: number, z: number) =>
        shoreDistance(x, z) > 0 ? -0.6 : surface(x, z);
      const stride = x1 - x0 + 1;
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const k = pos.length / 3;
          pos.push(x, height(x, z), z);
          // Slopes from the height itself, identical on both sides of a seam.
          const n = [
            height(x - 1, z) - height(x + 1, z),
            2,
            height(x, z - 1) - height(x, z + 1),
          ];
          const len = Math.hypot(...n);
          normals.push(n[0] / len, n[1] / len, n[2] / len);
          uvs.push((x - x0) / (x1 - x0), (z - z0) / (z1 - z0));
          if (outer) {
            const c = groundTone(x, z);
            colors.push(c.r, c.g, c.b, 1);
          }
          if (
            x >= garden.west &&
            x < garden.east &&
            z >= garden.south &&
            z < garden.north
          )
            continue;
          if (z < z1 && x < x1)
            indices.push(
              k,
              k + 1,
              k + stride,
              k + 1,
              k + stride + 1,
              k + stride,
            );
        }
      const mesh = new Mesh("land " + i + "/" + j, scene),
        data = new VertexData();
      data.positions = pos;
      data.normals = normals;
      data.indices = indices;
      if (outer) data.colors = colors;
      else data.uvs = uvs;
      data.applyToMesh(mesh);
      const mat = new StandardMaterial(mesh.name, scene);
      mat.backFaceCulling = false;
      mat.specularColor = Color3.Black();
      if (!outer)
        mat.diffuseTexture = paint(
          scene,
          box,
          sharp.has(i + "/" + j) ? 28 : 18,
          places,
        );
      mesh.material = mat;
      mesh.freezeWorldMatrix();
    }
  plant(scene, places);
}

// Grass, wildflowers and pebbles along the paths. No extra collisions.
function plant(scene: Scene, { blocks }: ReturnType<typeof sites>) {
  const c = clay();
  const taken = new Set<string>();
  for (const b of blocks) {
    if (b.h < 0.3) continue;
    for (let x = Math.floor(b.x - b.w / 2); x <= b.x + b.w / 2; x++)
      for (let z = Math.floor(b.z - b.d / 2); z <= b.z + b.d / 2; z++)
        taken.add(x + "/" + z);
  }
  const grass = ["54923c", "78ad42", "599e49", "a5c94b"];
  const petals = ["ffefcc", "fffbe8", "ffb14d", "ff8260"];
  const size = 0.85;
  c.near(() => {
    for (let j = -6; j < 236; j++)
      for (let i = -46; i < 246; i++) {
        const rand = dice(i, j, 21);
        const x = (i + rand()) * size,
          z = (j + rand()) * size;
        if (x < 26 && x > garden.west && z > garden.south && z < 30.5) continue;
        if (x < bounds.west || z > bounds.north) continue;
        if (taken.has(Math.floor(x) + "/" + Math.floor(z))) continue;
        const name = zone(x, z),
          edge = margin(x, z);
        if (
          name === "sea" ||
          name === "river" ||
          name === "canal" ||
          name === "paddy" ||
          name === "wet"
        )
          continue;
        if (edge < 0.1 || Math.abs(channel(x + 1, z) + channel(x - 1, z)) > 0)
          continue;
        if (Math.abs(x) < 14 && z > 107 && z < 114.5) continue;
        if (Math.hypot((x - 39) / 6.8, (z - 161) / 6.3) < 1) continue;
        const y = surface(x, z) - 0.02;
        if (name === "sand") {
          if (rand() < 0.045) {
            const s = 0.1 + rand() * 0.16;
            c.ball(
              rand() < 0.5 ? "fff0dc" : "e7a98a",
              x,
              y + s * 0.2,
              z,
              s * 1.4,
              s * 0.6,
              s,
            );
          } else if (rand() < 0.05)
            for (let k = 0; k < 6; k++)
              c.blade(
                "b7bd62",
                [x, y, z],
                k * 1.05 + rand(),
                0.25 + rand() * 0.3,
                0.4 + rand() * 0.4,
                0.035,
              );
          continue;
        }
        const reach = square(x, z, name);
        if (paved[name] && reach > 0.2) continue;
        const chance =
          edge < 1.4 || (paved[name] && reach > -1.5)
            ? 0.62
            : edge < 6
              ? 0.2
              : 0.07;
        if (rand() > chance) continue;
        const s = 0.17 + rand() * 0.2;
        const leafTone = grass[Math.floor(rand() * 4)];
        for (let k = 0; k < 6; k++)
          c.blade(
            leafTone,
            [x, y, z],
            k * 2.39,
            s * (0.37 + rand() * 0.65),
            s * (0.4 + rand() * 0.8),
            s * 0.16,
          );
        if (rand() < 0.34) {
          const petal = petals[Math.floor(rand() * 4)],
            top = s * 1.25;
          c.blade(leafTone, [x, y, z], 1, 0.02, top, 0.018);
          for (let k = 0; k < 5; k++)
            c.blade(
              petal,
              [x, y + top - 0.02, z],
              (k * tau) / 5,
              0.125,
              0.045,
              0.05,
            );
          c.blade("ffa61a", [x, y + top + 0.015, z], 0, 0.05, 0.02, 0.035);
          c.blade(
            "ffa61a",
            [x, y + top + 0.015, z],
            Math.PI,
            0.05,
            0.02,
            0.035,
          );
        } else if (rand() < 0.1) {
          const r = 0.14 + rand() * 0.25;
          c.ball(
            ["c69c6f", "e7c491", "ad8b70"][Math.floor(rand() * 3)],
            x + 0.3,
            bank(x, z) + r * 0.15,
            z,
            r * 1.5,
            r,
            r * 1.2,
          );
        }
      }
  });
  build(c, scene);
}
