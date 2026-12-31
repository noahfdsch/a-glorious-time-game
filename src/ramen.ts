import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { assemble } from "./assemble";
import { grotesk, signPainter, words, type Brush } from "./cafe";
import type { Clay } from "./clay";
import { bowl, nest, ramenBowl, ramenSoup, soups, toppings } from "./food";
import { bank } from "./land";
import { ramens } from "./meal";
import { corner } from "./sites";

// Her place at the window in Nokomi: the menu she can read and the bowl she
// orders from it. Seen from her: x to the right, y up, z away from her.
export const card = { w: 0.34, h: 0.46 };
const blue = "#24548b",
  cream = "#fbf4e4",
  ink = "#27323a";
const entry = (i: number, w: number, h: number) => ({
  x: w * (0.05 + 0.465 * (i % 2)),
  y: h * (0.17 + 0.265 * Math.floor(i / 2)),
  w: w * 0.435,
  h: h * 0.25,
});
function dish(g: Brush, x: number, y: number, r: number, i: number) {
  const dot = (color: string, dx: number, dy: number, k: number, flat = 1) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, k * r, k * r * flat, 0, 0, Math.PI * 2);
    g.fill();
  };
  dot("#0002", 0.06, 0.1, 1.03);
  dot("#2b2a2e", 0, 0, 1);
  dot("#c9483a", 0, 0, 0.95);
  dot("#" + soups[i], 0, 0, 0.86);
  g.strokeStyle = "#fbf1d2";
  g.lineWidth = r * 0.05;
  for (let k = 0; k < 7; k++) {
    g.beginPath();
    g.arc(
      x - r * 0.05,
      y - r * 0.28 + k * r * 0.03,
      r * (0.18 + k * 0.055),
      0.5 + k * 0.4,
      3.4 + k * 0.4,
    );
    g.stroke();
  }
  const slices = (color: string, edge: string) => {
    for (let k = 0; k < 3; k++) {
      dot(edge, -0.42 + k * 0.05, 0.16 + k * 0.17, 0.27, 0.62);
      dot(color, -0.42 + k * 0.05, 0.15 + k * 0.17, 0.23, 0.6);
    }
  };
  if (i === 3)
    for (let k = 0; k < 16; k++)
      dot(
        k % 2 ? "#7a3d1e" : "#95502a",
        -0.36 + 0.24 * Math.cos(k * 2.4) * Math.sqrt(k / 16),
        0.26 + 0.24 * Math.sin(k * 2.4) * Math.sqrt(k / 16),
        0.085,
      );
  else if (i === 5)
    for (const [a, b] of [
      [-0.5, 0.1],
      [-0.25, 0.22],
      [-0.48, 0.38],
    ]) {
      g.fillStyle = "#fbf0d8";
      g.fillRect(x + (a - 0.1) * r, y + (b - 0.1) * r, r * 0.24, r * 0.22);
      g.strokeStyle = "#d9c08c";
      g.strokeRect(x + (a - 0.1) * r, y + (b - 0.1) * r, r * 0.24, r * 0.22);
    }
  else slices("#ecc690", "#a5662f");
  if (i !== 5) {
    dot("#fff8ea", 0.42, 0.3, 0.25, 1.15);
    dot("#f59a26", 0.42, 0.3, 0.13);
  } else
    for (const k of [0, 1, 2])
      dot("#8a5a3a", 0.32 + k * 0.17, 0.36 - k * 0.1, 0.13, 0.7);
  if (i === 1 || i === 5)
    for (let k = 0; k < 14; k++)
      dot(
        "#f9cf3f",
        0.45 + 0.2 * Math.cos(k * 2.4) * Math.sqrt(k / 14),
        -0.2 + 0.2 * Math.sin(k * 2.4) * Math.sqrt(k / 14),
        0.05,
      );
  if (i === 2)
    for (const a of [0.36, 0.56]) {
      dot("#f6dc4e", a, -0.24, 0.17);
      dot("#fff6c4", a, -0.24, 0.12);
    }
  if (i === 3 || i === 5 || i === 1)
    for (const a of [-0.15, 0.08, 0.3])
      dot(a ? "#4f9638" : "#7fbf4a", a, -0.62 + Math.abs(a) * 0.3, 0.15, 1.3);
  if (i === 0 || i === 2 || i === 4) {
    g.fillStyle = "#1f3a2c";
    g.fillRect(x - r * 0.16, y - r * 1.02, r * 0.44, r * 0.5);
  }
  if (i === 4)
    for (let k = 0; k < 14; k++)
      dot(
        k % 2 ? "#b8742c" : "#d99a48",
        0.02 + 0.2 * Math.cos(k * 2.4),
        0.56 + 0.12 * Math.sin(k * 3.1),
        0.05,
        0.6,
      );
  for (let k = 0; k < 12; k++)
    dot(
      k % 3 ? "#6fb03f" : "#d5ecb0",
      0.02 + 0.17 * Math.cos(k * 2.4) * Math.sqrt(k / 12),
      0.06 + 0.17 * Math.sin(k * 2.4) * Math.sqrt(k / 12),
      0.045,
    );
}
function wrap(
  g: Brush,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
) {
  g.font = `500 ${size}px ${grotesk}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = (lines[lines.length - 1] + " " + word).trim();
    if (g.measureText(longer).width > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  lines.forEach((line, i) => g.fillText(line, x, y + i * size * 1.2));
}
function menu(g: Brush, w: number, h: number) {
  g.fillStyle = cream;
  g.fillRect(0, 0, w, h);
  g.fillStyle = blue;
  g.fillRect(0, 0, w, h * 0.13);
  g.fillStyle = cream;
  words(g, "NOKOMI", w / 2, h * 0.052, w * 0.7, h * 0.066, `800 * ${grotesk}`);
  words(
    g,
    "HANDMADE  ·  JAPANESE RAMEN",
    w / 2,
    h * 0.105,
    w * 0.7,
    h * 0.022,
    `700 * ${grotesk}`,
  );
  // Wave pattern along the lower edge.
  g.strokeStyle = blue;
  g.lineWidth = h * 0.0025;
  for (let row = 0; row < 2; row++)
    for (let i = -1; i < 15; i++)
      for (const r of [0.036, 0.024, 0.012]) {
        g.beginPath();
        g.arc(
          w * (i + (row % 2) / 2) * 0.075,
          h * (1.004 + row * 0.016 - 0.016),
          w * r,
          Math.PI,
          0,
        );
        g.stroke();
      }
  ramens.forEach(({ name, text }, i) => {
    const e = entry(i, w, h);
    dish(g, e.x + e.w / 2, e.y + e.h * 0.3, e.h * 0.29, i);
    g.fillStyle = blue;
    words(
      g,
      name.toUpperCase(),
      e.x + e.w / 2,
      e.y + e.h * 0.68,
      e.w * 0.9,
      e.h * 0.13,
      `800 * ${grotesk}`,
    );
    g.fillStyle = ink;
    wrap(g, text, e.x + e.w / 2, e.y + e.h * 0.79, e.w * 0.96, e.h * 0.078);
  });
}

export function ramenPlace(
  scene: Scene,
  food: (
    name: string,
    parent: TransformNode,
    draw: (c: Clay) => void,
  ) => TransformNode,
) {
  const root = new TransformNode("Platz am Fenster", scene),
    { x, z } = corner.seat;
  // Laid out as in Hội An, only higher up. She looks towards the door.
  root.position.set(x, bank(x, z) + corner.top - 0.72, z - 0.9);
  root.rotation.y = Math.PI;
  const { paint, panel } = signPainter(scene);
  const paper = new TransformNode("Speisekarte", scene);
  paper.parent = root;
  assemble(
    scene,
    "Kartenrücken",
    (c) =>
      c.box("24548b", 0, 0, 0.004, card.w + 0.008, card.h + 0.008, 0.005, {
        soft: 0,
      }),
    paper,
  );
  const attach = (mesh: Mesh) => {
    mesh.unfreezeWorldMatrix();
    mesh.parent = paper;
    mesh.addLODLevel(14, null);
    return mesh;
  };
  attach(
    panel(
      "Speisekarte Nokomi",
      [0, 0, 0],
      card.w,
      card.h,
      // Painted larger than its size, to be read from close by.
      paint("Speisekarte Nokomi", card.w * 7, card.h * 7, menu, 0.6),
    ),
  );
  // Frame around the chosen dish.
  const frame = entry(0, card.w, card.h);
  const mark = attach(
    panel("Auswahl", [0, 0, -0.002], frame.w, frame.h, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "#e0702c";
      g.lineWidth = h * 0.045;
      g.lineJoin = "round";
      g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h * 0.92);
    }),
  );
  (
    mark.material as { diffuseTexture?: { hasAlpha: boolean } }
  ).diffuseTexture!.hasAlpha = true;

  const served = food("Ramen", root, ramenBowl);
  const dishes = ramens.map((_, kind) => {
    let made:
      | {
          node: TransformNode;
          soup: TransformNode;
          noodles: TransformNode;
          tops: TransformNode[];
        }
      | undefined;
    return () => {
      if (made) return made;
      const node = new TransformNode("Ramen " + kind, scene);
      node.parent = served;
      const soup = food("Brühe", node, (c) => ramenSoup(c, kind));
      soup.position.y = bowl.broth;
      const noodles = food("Nudeln", node, (c) => nest(c, 0.1, 0.05));
      noodles.position.set(0.0, 0.066, -0.04);
      const tops = toppings(kind).map(([at, draw]) => {
        const top = food("Einlage", node, draw);
        top.position.set(...at);
        return top;
      });
      return (made = { node, soup, noodles, tops });
    };
  });
  let shown: ReturnType<(typeof dishes)[number]> | undefined;
  return {
    root,
    paper,
    served,
    // What is left in the bowl, from 1 to 0.
    fill(kind: number, share: number, taken: boolean) {
      const next = dishes[kind]();
      if (shown !== next) shown?.node.setEnabled(false);
      shown = next;
      next.node.setEnabled(true);
      next.tops.forEach((top, i) =>
        top.setEnabled(
          share * next.tops.length > next.tops.length - 1 - i + 0.01,
        ),
      );
      next.noodles.setEnabled(share > 0 || taken);
      next.noodles.scaling.set(
        0.6 + 0.4 * share,
        0.4 + 0.6 * share,
        0.6 + 0.4 * share,
      );
      next.soup.position.y = bowl.broth - 0.03 * (1 - share);
      const full = 1 - 0.12 * (1 - share);
      next.soup.scaling.set(full, 1, full);
    },
    select(i: number) {
      const e = entry(i, card.w, card.h);
      mark.position.x = e.x + e.w / 2 - card.w / 2;
      mark.position.y = card.h / 2 - e.y - e.h / 2;
    },
  };
}
