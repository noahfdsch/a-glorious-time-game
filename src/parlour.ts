import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { grotesk, signPainter, words, type Brush } from "./cafe";
import { dice, type P3 } from "./clay";
import { corner } from "./sites";
import { greeting, type Edge, type Hole } from "./nokomi";

// Everything painted on the walls inside Nokomi: glazed tiles, framed ramen
// posters in our own drawings and the lit sign with the greeting.
type Walls = Record<"D" | "S" | "W" | "E" | "N", Edge>;
const display = 'Impact,"Arial Black","Helvetica Neue",Arial,sans-serif';
const kana =
  '"Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo","Noto Sans CJK JP","WenQuanYi Zen Hei",sans-serif';

// ------------------------------------------------------------------ Tiles
// Blue bricks in a running bond, near the top a double band of white ones.
const rows = 16,
  high = 1.92,
  period = 1.92;
function glaze(g: Brush, w: number, h: number) {
  const rand = dice(3, 89, 2);
  g.fillStyle = "#d7dbe0";
  g.fillRect(0, 0, w, h);
  const n = 8,
    tw = w / n,
    th = h / rows,
    gap = th * 0.07;
  for (let j = 0; j < rows; j++)
    for (let i = -1; i < n; i++) {
      const band = j === 2 || j === 3,
        x = (i + (j % 2) / 2) * tw + gap,
        y = j * th + gap,
        // The same tile at both ends of the picture.
        k = ((i + n) % n) + j * n;
      const tone = 0.5 + 0.5 * Math.sin(k * 12.9 + Math.sin(k) * 4);
      const mixed = (a: number, b: number) => Math.round(a + (b - a) * tone);
      g.fillStyle = band
        ? `rgb(${mixed(232, 250)},${mixed(232, 249)},${mixed(228, 244)})`
        : `rgb(${mixed(18, 36)},${mixed(66, 104)},${mixed(152, 200)})`;
      g.fillRect(x, y, tw - gap * 2, th - gap * 2);
      // Light runs along the upper edge, a soft spot sits in the glaze.
      g.fillStyle = band ? "#ffffff" : "#6fa3e055";
      g.fillRect(x, y, tw - gap * 2, th * 0.1);
      g.fillStyle = band ? "#b9bcbd55" : "#0b2a6066";
      g.fillRect(x, y + th * 0.78, tw - gap * 2, th * 0.09);
      if (!band && rand() > 0.55) {
        g.fillStyle = "#a8cbf23a";
        g.beginPath();
        g.ellipse(
          x + tw * (0.2 + 0.4 * rand()),
          y + th * 0.36,
          tw * 0.16,
          th * 0.13,
          0,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
}

// ---------------------------------------------------------------- Posters
const palettes = [
  ["#f7c531", "#e8472f", "#24548b"],
  ["#f4a6b8", "#fbe9d2", "#c2352b"],
  ["#2f9c8f", "#f6e3b0", "#e8552f"],
  ["#ef7d2f", "#fbd27a", "#2c2a33"],
  ["#2f6db5", "#a9d3ee", "#f7c531"],
  ["#d5392c", "#f7b13a", "#fff4d8"],
  ["#f3ead3", "#e3cfa2", "#c2352b"],
  ["#6b4aa0", "#e88bb4", "#ffe08a"],
];
function rays(
  g: Brush,
  x: number,
  y: number,
  r: number,
  colors: string[],
  n = 20,
) {
  for (let i = 0; i < n * 2; i++) {
    g.fillStyle = colors[i % 2];
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, r, (i * Math.PI) / n, ((i + 1.04) * Math.PI) / n);
    g.fill();
  }
}
function bowlArt(
  g: Brush,
  x: number,
  y: number,
  r: number,
  shell: string,
  line = "#231f24",
) {
  g.lineWidth = r * 0.07;
  g.strokeStyle = line;
  g.lineJoin = g.lineCap = "round";
  // Steam in three curls.
  for (const k of [-0.45, 0, 0.45]) {
    g.beginPath();
    g.moveTo(x + k * r, y - r * 0.62);
    g.bezierCurveTo(
      x + (k + 0.25) * r,
      y - r * 0.85,
      x + (k - 0.22) * r,
      y - r * 1.05,
      x + (k + 0.05) * r,
      y - r * 1.3,
    );
    g.stroke();
  }
  // Chopsticks lift the noodles.
  g.strokeStyle = "#8a4a28";
  g.lineWidth = r * 0.08;
  for (const s of [0, 0.13]) {
    g.beginPath();
    g.moveTo(x + r * 0.2, y - r * (0.38 + s));
    g.lineTo(x + r * 1.2, y - r * (0.95 + s));
    g.stroke();
  }
  g.strokeStyle = "#ffe7a8";
  g.lineWidth = r * 0.055;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(x + r * (0.24 + i * 0.055), y - r * (0.42 + i * 0.035));
    g.quadraticCurveTo(
      x + r * (0.2 + i * 0.07),
      y - r * 0.2,
      x + r * (0.12 + i * 0.08),
      y,
    );
    g.stroke();
  }
  const part = (color: string, draw: () => void) => {
    g.beginPath();
    draw();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = line;
    g.lineWidth = r * 0.05;
    g.stroke();
  };
  part("#1f3a2c", () => g.rect(x - r * 0.75, y - r * 0.62, r * 0.36, r * 0.6));
  part("#f0b27a", () =>
    g.ellipse(x - r * 0.2, y - r * 0.12, r * 0.3, r * 0.22, 0, 0, Math.PI * 2),
  );
  part("#fff8ea", () =>
    g.ellipse(
      x + r * 0.52,
      y - r * 0.12,
      r * 0.24,
      r * 0.22,
      0,
      0,
      Math.PI * 2,
    ),
  );
  part("#f59a26", () =>
    g.arc(x + r * 0.52, y - r * 0.1, r * 0.11, 0, Math.PI * 2),
  );
  part(shell, () => {
    g.moveTo(x - r, y);
    g.bezierCurveTo(
      x - r * 0.95,
      y + r * 0.62,
      x - r * 0.5,
      y + r * 0.82,
      x - r * 0.36,
      y + r * 0.86,
    );
    g.lineTo(x + r * 0.36, y + r * 0.86);
    g.bezierCurveTo(
      x + r * 0.5,
      y + r * 0.82,
      x + r * 0.95,
      y + r * 0.62,
      x + r,
      y,
    );
    g.closePath();
  });
  g.fillStyle = "#fff4d8";
  g.fillRect(x - r * 0.93, y + r * 0.1, r * 1.86, r * 0.1);
}
// A friendly cat with stripes waits for its soup.
function tiger(g: Brush, x: number, y: number, r: number) {
  const dot = (color: string, dx: number, dy: number, a: number, b = a) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, a * r, b * r, 0, 0, Math.PI * 2);
    g.fill();
  };
  for (const s of [-1, 1]) {
    dot("#2a2226", s * 0.68, -0.68, 0.3);
    dot("#f39a33", s * 0.68, -0.68, 0.24);
    dot("#fbe0c0", s * 0.68, -0.66, 0.12);
  }
  dot("#2a2226", 0, 0, 1.04, 0.92);
  dot("#f39a33", 0, 0, 0.98, 0.86);
  dot("#fff1dc", 0, 0.4, 0.56, 0.4);
  g.strokeStyle = "#2a2226";
  g.lineCap = "round";
  g.lineWidth = r * 0.09;
  for (const [a, b, c, d] of [
    [0, -0.82, 0, -0.5],
    [-0.24, -0.78, -0.17, -0.52],
    [0.24, -0.78, 0.17, -0.52],
    [-0.94, 0, -0.66, 0.04],
    [0.94, 0, 0.66, 0.04],
    [-0.88, 0.26, -0.62, 0.24],
    [0.88, 0.26, 0.62, 0.24],
  ]) {
    g.beginPath();
    g.moveTo(x + a * r, y + b * r);
    g.lineTo(x + c * r, y + d * r);
    g.stroke();
  }
  for (const s of [-1, 1]) {
    dot("#2a2226", s * 0.36, -0.06, 0.14, 0.18);
    dot("#ffffff", s * 0.36 - 0.04, -0.13, 0.05);
  }
  dot("#d8505a", 0, 0.24, 0.13, 0.09);
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.moveTo(x - r * 0.24, y + r * 0.42);
  g.quadraticCurveTo(x - r * 0.1, y + r * 0.56, x, y + r * 0.36);
  g.quadraticCurveTo(x + r * 0.1, y + r * 0.56, x + r * 0.24, y + r * 0.42);
  g.stroke();
}
function poster(g: Brush, w: number, h: number, i: number) {
  const [a, b, c] = palettes[i];
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.fillStyle = a;
  g.fillRect(0, 0, w, h);
  const title = (
    text: string,
    y: number,
    size: number,
    color: string,
    font = `900 * ${display}`,
    shade = "#231f24",
  ) => {
    g.fillStyle = shade;
    words(g, text, w / 2 + size * 0.05, y + size * 0.06, w * 0.88, size, font);
    g.fillStyle = color;
    words(g, text, w / 2, y, w * 0.88, size, font);
  };
  if (i === 0) {
    rays(g, w / 2, h * 0.58, h, [a, "#fbe08a"]);
    bowlArt(g, w / 2, h * 0.62, w * 0.33, b);
    title("NO RAMEN", h * 0.12, h * 0.13, b, undefined, "#fff4d8");
    title("NO LIFE", h * 0.93, h * 0.1, c, undefined, "#fff4d8");
  } else if (i === 1) {
    g.fillStyle = b;
    g.beginPath();
    g.arc(w / 2, h * 0.46, w * 0.4, 0, Math.PI * 2);
    g.fill();
    tiger(g, w / 2, h * 0.46, w * 0.27);
    title("ラーメン", h * 0.87, h * 0.13, c, `900 * ${kana}`, "#fff4d8");
    title("HUNGRY TIGER", h * 0.09, h * 0.07, c, undefined, "#fff4d8");
  } else if (i === 2) {
    // Bowl on the waves.
    for (let y = 0; y < 6; y++)
      for (let x = -1; x < 6; x++)
        for (const [k, color] of [
          [0.13, "#ffffff"],
          [0.105, "#1f7f76"],
          [0.075, "#ffffff"],
          [0.05, "#1f7f76"],
        ] as const) {
          g.fillStyle = color;
          g.beginPath();
          g.arc(
            w * (x * 0.24 + (y % 2) * 0.12),
            h * (0.66 + y * 0.075),
            w * k,
            Math.PI,
            0,
          );
          g.fill();
        }
    g.fillStyle = c;
    g.beginPath();
    g.arc(w * 0.5, h * 0.36, w * 0.3, 0, Math.PI * 2);
    g.fill();
    bowlArt(g, w / 2, h * 0.52, w * 0.3, "#24548b");
    title("OCEAN BOWL", h * 0.09, h * 0.09, b);
  } else if (i === 3) {
    rays(g, w / 2, h * 0.4, h, [a, b], 14);
    bowlArt(g, w / 2, h * 0.5, w * 0.34, c);
    title("麺", h * 0.86, h * 0.2, "#fff4d8", `900 * ${kana}`);
  } else if (i === 4) {
    // Night street with lanterns.
    g.fillStyle = "#1e3f78";
    g.fillRect(0, h * 0.0, w, h);
    g.fillStyle = c;
    g.beginPath();
    g.arc(w * 0.72, h * 0.24, w * 0.15, 0, Math.PI * 2);
    g.fill();
    for (const [x, y, k] of [
      [0.05, 0.42, 0.26],
      [0.34, 0.34, 0.2],
      [0.6, 0.45, 0.35],
    ]) {
      g.fillStyle = "#12284f";
      g.fillRect(w * x, h * y, w * k, h);
      g.fillStyle = "#f7c531";
      for (let q = 0; q < 6; q++)
        g.fillRect(
          w * (x + 0.03 + (q % 2) * k * 0.45),
          h * (y + 0.05 + Math.floor(q / 2) * 0.1),
          w * k * 0.28,
          h * 0.05,
        );
    }
    for (const x of [0.2, 0.5, 0.8]) {
      g.fillStyle = "#e8472f";
      g.beginPath();
      g.ellipse(w * x, h * 0.72, w * 0.09, h * 0.07, 0, 0, Math.PI * 2);
      g.fill();
    }
    title("TOKYO", h * 0.12, h * 0.13, "#fff4d8");
    title("NIGHT NOODLES", h * 0.92, h * 0.08, c);
  } else if (i === 5) {
    rays(g, w * 0.5, h, h * 1.4, [a, b], 16);
    for (const [x, y] of [
      [0.3, 0.42],
      [0.62, 0.5],
      [0.42, 0.66],
    ]) {
      // Folded dumplings.
      g.fillStyle = "#fff4d8";
      g.strokeStyle = "#231f24";
      g.lineWidth = w * 0.014;
      g.beginPath();
      g.moveTo(w * (x - 0.2), h * y);
      g.quadraticCurveTo(w * x, h * (y - 0.19), w * (x + 0.2), h * y);
      g.quadraticCurveTo(w * x, h * (y + 0.06), w * (x - 0.2), h * y);
      g.fill();
      g.stroke();
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(w * (x + k * 0.055), h * (y - 0.085 + Math.abs(k) * 0.014));
        g.lineTo(w * (x + k * 0.045), h * (y - 0.045));
        g.stroke();
      }
    }
    title("GYOZA", h * 0.13, h * 0.16, c);
    title("6 STÜCK GLÜCK", h * 0.92, h * 0.075, c);
  } else if (i === 6) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(w / 2, h * 0.4, w * 0.34, 0, Math.PI * 2);
    g.fill();
    bowlArt(g, w / 2, h * 0.5, w * 0.27, "#2c2a33");
    title("JAPANESE", h * 0.8, h * 0.08, "#2c2a33", undefined, "#0000");
    title("RAMEN KITCHEN", h * 0.89, h * 0.075, c, undefined, "#0000");
  } else {
    rays(g, w / 2, h * 0.5, h, [a, "#8a5fbf"], 12);
    g.fillStyle = b;
    g.beginPath();
    g.arc(w / 2, h * 0.5, w * 0.36, 0, Math.PI * 2);
    g.fill();
    bowlArt(g, w / 2, h * 0.58, w * 0.27, c);
    title("SLURP!", h * 0.14, h * 0.16, c);
    title("VEGGIE · CHICKEN", h * 0.92, h * 0.07, "#fff4d8");
  }
  g.restore();
}
// Four by two pictures share one texture, each in an antique frame.
function gallery(g: Brush, w: number, h: number) {
  const cw = w / 4,
    ch = h / 2;
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * cw,
      y = Math.floor(i / 4) * ch,
      b = cw * 0.075;
    const [light, mid, dark] =
      i % 3 === 1
        ? ["#f0f1f0", "#b4b8bb", "#7e8387"]
        : i % 3
          ? ["#7a5136", "#54341f", "#2f1c12"]
          : ["#ffe9a8", "#c99a3f", "#7f5a1f"];
    g.fillStyle = dark;
    g.fillRect(x, y, cw, ch);
    g.fillStyle = mid;
    g.fillRect(x + b * 0.12, y + b * 0.12, cw - b * 0.24, ch - b * 0.24);
    g.strokeStyle = light;
    g.lineWidth = b * 0.16;
    g.strokeRect(x + b * 0.32, y + b * 0.32, cw - b * 0.64, ch - b * 0.64);
    // Beads all around.
    g.fillStyle = light;
    for (let k = 0; k < 17; k++)
      for (const yy of [y + b * 0.62, y + ch - b * 0.62]) {
        g.beginPath();
        g.arc(
          x + b * 0.6 + (k * (cw - b * 1.2)) / 16,
          yy,
          b * 0.11,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    for (let k = 0; k < 23; k++)
      for (const xx of [x + b * 0.62, x + cw - b * 0.62]) {
        g.beginPath();
        g.arc(
          xx,
          y + b * 0.6 + (k * (ch - b * 1.2)) / 22,
          b * 0.11,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    g.fillStyle = dark;
    g.fillRect(x + b * 0.86, y + b * 0.86, cw - b * 1.72, ch - b * 1.72);
    g.save();
    g.translate(x + b, y + b);
    poster(g, cw - b * 2, ch - b * 2, i);
    g.restore();
  }
}
// Orange box with brush letters and a cheerful cook.
function hello(g: Brush, w: number, h: number) {
  g.fillStyle = "#f28a1e";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#ffd08a";
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
  const plum = "#5a2358";
  g.fillStyle = plum;
  [..."いらっしゃいませ"].forEach((sign, i) => {
    const small = sign === "っ" || sign === "ゃ";
    words(
      g,
      sign,
      w * (small ? 0.68 : 0.62),
      h * (0.075 + i * 0.079),
      w * 0.6,
      h * (small ? 0.062 : 0.088),
      `900 * ${kana}`,
    );
  });
  // Shouting face with a headband.
  const x = w * 0.5,
    y = h * 0.8,
    r = w * 0.33;
  g.beginPath();
  g.ellipse(x, y, r, r * 1.05, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f28a1e";
  g.fillRect(x - r, y - r * 0.62, r * 2, r * 0.24);
  g.beginPath();
  g.ellipse(x, y + r * 0.5, r * 0.42, r * 0.36, 0, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = r * 0.12;
  g.strokeStyle = "#f28a1e";
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * r * 0.62, y - r * 0.2);
    g.quadraticCurveTo(
      x + s * r * 0.4,
      y + r * 0.02,
      x + s * r * 0.2,
      y - r * 0.08,
    );
    g.stroke();
  }
  g.fillStyle = plum;
  words(
    g,
    "IMPORTED FROM JAPAN",
    w / 2,
    h * 0.945,
    w * 0.84,
    h * 0.024,
    `800 * ${grotesk}`,
  );
}

export function parlour(
  scene: Scene,
  walls: Walls,
  place: {
    at: (e: Edge, u: number, y: number, v: number) => P3;
    yawOf: (e: Edge) => number;
  },
  holes: Map<Edge, Hole[]>,
  covered: Hole,
) {
  const { paint } = signPainter(scene);
  // Planes that look into the room, all with one picture.
  const flat = (
    e: Edge,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    [a, b, c, d]: [number, number, number, number],
  ) => {
    const mesh = CreatePlane("Wand", { width: w, height: h }, scene);
    mesh.position.set(...place.at(e, u, y, v));
    mesh.rotation.y = place.yawOf(e) + Math.PI;
    mesh.setVerticesData("uv", [a, c, b, c, b, d, a, d]);
    return mesh;
  };
  const together = (name: string, list: Mesh[], mat: StandardMaterial) => {
    const mesh = Mesh.MergeMeshes(list, true)!;
    mesh.name = name;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    mesh.addLODLevel(45, null);
  };
  const tiles: Mesh[] = [];
  const tiled = (
    e: Edge,
    from: number,
    to: number,
    low: number,
    top: number,
  ) => {
    if (to - from < 0.02 || top - low < 0.02) return;
    // Seen from inside, u runs to the left.
    tiles.push(
      flat(
        e,
        (from + to) / 2,
        0.03 + (low + top) / 2,
        -0.124,
        to - from,
        top - low,
        [-to / period, -from / period, low / high, top / high],
      ),
    );
  };
  for (const e of Object.values(walls)) {
    let u = 0;
    for (const h of [...holes.get(e)!].sort((a, b) => a.from - b.from)) {
      // Plaster covers these on the inside.
      if (h === covered || e === walls.N) continue;
      tiled(e, u, h.from, 0, high);
      tiled(e, h.from, h.to, 0, Math.min(high, h.low - 0.03));
      u = h.to;
    }
    tiled(e, u, e.long, 0, high);
  }
  // Both sides and the ends of the wall between the tables.
  const { divider } = corner,
    base = place.at(walls.W, 0, 0, 0)[1];
  for (const s of [-1, 1])
    for (const across of [true, false]) {
      const long = across ? divider.d : divider.w,
        mesh = CreatePlane("Wand", { width: long, height: high }, scene);
      mesh.position.set(
        divider.x + (across ? s * (divider.w / 2 + 0.002) : 0),
        base + 0.03 + high / 2,
        divider.z + (across ? 0 : s * (divider.d / 2 + 0.002)),
      );
      mesh.rotation.y = across ? (-s * Math.PI) / 2 : s > 0 ? Math.PI : 0;
      const b = long / period;
      mesh.setVerticesData("uv", [0, 0, b, 0, b, 1, 0, 1]);
      tiles.push(mesh);
    }
  const glazed = paint("Nokomi Fliesen", 2.7, 2.7, glaze, 0.34);
  const image = glazed.diffuseTexture as Texture;
  image.wrapU = Texture.WRAP_ADDRESSMODE;
  glazed.specularColor = new Color3(0.3, 0.32, 0.36);
  glazed.specularPower = 48;
  together("Nokomi tiles", tiles, glazed);

  const { S, W, E, N } = walls;
  const pictures: [Edge, number, number, number, number][] = [
    // wall, u, y, height, picture
    [N, 7.42, 2.56, 0.92, 0],
    [N, 6.66, 2.42, 0.72, 4],
    [N, 7.44, 1.42, 0.9, 1],
    [N, 5.62, 2.45, 0.9, 3],
    [N, 5.62, 1.42, 0.84, 7],
    [N, 0.55, 2.72, 0.7, 2],
    [E, 0.62, 1.62, 0.84, 3],
    [E, 3.62, 2.52, 0.92, 7],
    [E, 4.36, 2.46, 0.8, 1],
    [E, 4.45, 1.45, 0.72, 0],
    [E, 7.3, 2.45, 0.92, 2],
    [E, 7.28, 1.42, 0.84, 6],
    [S, 4.55, 2.48, 0.86, 4],
    [S, 4.55, 1.5, 0.8, 5],
    [W, 5.0, 2.5, 0.74, 3],
    [W, 5.0, 1.6, 0.74, 1],
  ];
  const share = (i: number): [number, number, number, number] => [
    (i % 4) / 4,
    ((i % 4) + 1) / 4,
    i < 4 ? 0.5 : 0,
    i < 4 ? 1 : 0.5,
  ];
  // On the wall in between: side, z, y, height, picture.
  const between = [
    [-1, 86, 2.5, 0.8, 6],
    [-1, 86.85, 2.56, 0.92, 5],
    [-1, 87.7, 2.5, 0.8, 2],
    [-1, 88.55, 2.56, 0.92, 7],
    [-1, 89.4, 2.5, 0.8, 0],
    [1, 86.15, 2.52, 0.86, 1],
    [1, 87, 2.52, 0.86, 3],
    [1, 87.85, 2.52, 0.86, 4],
    [1, 88.7, 2.52, 0.86, 6],
  ].map(([s, z, y, h, i]) => {
    const mesh = CreatePlane("Bild", { width: h * 0.72, height: h }, scene);
    mesh.position.set(divider.x + s * (divider.w / 2 + 0.03), base + y, z);
    mesh.rotation.y = (-s * Math.PI) / 2;
    const [a, b, c, d] = share(i);
    mesh.setVerticesData("uv", [a, c, b, c, b, d, a, d]);
    return mesh;
  });
  together(
    "Nokomi posters",
    [
      ...between,
      ...pictures.map(([e, u, y, h, i]) =>
        flat(e, u, y, -0.15, h * 0.72, h, share(i)),
      ),
    ],
    paint("Nokomi Plakate", 5.2, 3.6, gallery, 0.5),
  );
  // The greeting shows on both sides of its box.
  const at = place.at(W, greeting.u, greeting.y, 0);
  const sides = [-1, 1].map((s) => {
    const mesh = CreatePlane(
      "Gruß",
      { width: 0.42, height: greeting.h },
      scene,
    );
    mesh.position.set(at[0] + 0.32, at[1], at[2] + s * 0.068);
    mesh.rotation.y = s < 0 ? 0 : Math.PI;
    return mesh;
  });
  together(
    "Nokomi greeting",
    sides,
    paint("Nokomi Gruß", 1.4, (1.4 * greeting.h) / 0.42, hello, 0.95),
  );
}
