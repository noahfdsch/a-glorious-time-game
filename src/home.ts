import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { bank, type HomeLayer } from "./land";

// All measurements below are in metres from the centreline of the living room.
// u is screen right at the entrance, v runs towards the inner doorway.
export function furnishHome(
  scene: Scene,
  cutaways: Map<HomeLayer, Mesh[]>,
  closet = false,
) {
  const floor = bank(7, 14);
  let seed = 381;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (palette: string[]) =>
    palette[Math.floor(rand() * palette.length)];
  const parquet = new DynamicTexture(
    "oak",
    { width: 1536, height: 1024 },
    scene,
    true,
  );
  const ctx = parquet.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#79503a";
  ctx.fillRect(0, 0, 1536, 1024);
  ctx.save();
  ctx.translate(768, 512);
  ctx.rotate(Math.PI / 4);
  const grain = [
    "#edc78d",
    "#dca972",
    "#dbad7b",
    "#f1cf9b",
    "#eabb83",
    "#e6bd89",
  ];
  function plank(x: number, y: number, angle: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = pick(grain);
    ctx.fillRect(0.6, 0.55, 167, 27);
    ctx.fillStyle = "#fff4";
    ctx.fillRect(1, 1, 166, 1.4);
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 2 ? "#72311612" : "#ffffff18";
      ctx.fillRect(rand() * 60, 2 + rand() * 24, rand() * 105, 0.4 + rand());
    }
    ctx.restore();
  }
  for (let i = -26; i <= 26; i++)
    for (let j = -5; j <= 5; j++) {
      const x = (6 * j - i) * 28,
        y = (6 * j + i) * 28;
      plank(x, y, 0);
      plank(x + 196, y, Math.PI / 2);
    }
  ctx.restore();
  function shade(u: number, v: number, w: number, d: number, alpha: number) {
    ctx.save();
    ctx.translate((v - 1) * 128, (u + 4) * 128);
    ctx.scale(d * 128, w * 128);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(41,15,7," + alpha + ")");
    g.addColorStop(0.58, "rgba(53,21,6," + alpha * 0.63 + ")");
    g.addColorStop(1, "rgba(65,20,5,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (const u of [-4, 4]) shade(u, 7, 1.8, 11, 0.59);
  for (const x of [1, 13]) shade(0, x, 8, 2, 0.56);
  shade(0, 9.85, 5.6, 3, 0.98);
  shade(0, 9.12, 3, 1.67, 0.91);
  for (const sign of [-1, 1]) {
    shade(2.6 * sign, 7.85, 2.12, 1.21, 0.73);
    shade(sign * 3.93, 6, 1.1, 7, 0.54);
  }
  for (const side of [-1, 1]) shade(2.6 * side, 8.2, 2.35, 1.4, 0.84);
  shade(2.68, 4.91, 1.84, 0.85, 0.82);
  shade(1.31, 5.04, 0.7, 0.53, 0.77);
  shade(-2.51, 5.61, 1.92, 1.82, 0.8);
  shade(-2.62, 2.24, 0.8, 0.54, 0.67);
  shade(-1.54, 4.19, 0.54, 0.42, 0.55);
  parquet.update();
  const boards = CreateGround("herringbone", { width: 12, height: 8 }, scene);
  boards.position.set(7, floor + 0.022, 14);
  const finish = new StandardMaterial("oiled oak", scene);
  finish.diffuseTexture = parquet;
  finish.specularColor = Color3.Black();
  boards.material = finish;

  const { shape, flush } = homeGeometry(scene, cutaways);
  const walnut = "73432c",
    dark = "492c23",
    oak = "ae7244",
    brass = "e8b05d",
    cream = "fff2cd",
    red = "b24a37";
  const books = [
    "5f7966",
    "aa5042",
    "365363",
    "ddad69",
    "74433c",
    "c9b896",
    "595049",
    "546858",
  ];
  const timber = ["b27c52", "996340", "bf8b5a", "8c5739", "c5915c", "ac7044"];
  // Individually staggered wall panels with shadowed seams.
  function panels(u: number, v: number, width: number, side = false) {
    for (let i = 0; i < 16; i++) {
      let left = 0;
      while (left < width - 0.001) {
        const span = Math.min(width - left, 0.85 + rand() * 1.7);
        const offset = left + span / 2 - width / 2;
        shape(
          pick(timber),
          u + (side ? 0 : offset),
          v + (side ? offset : 0),
          0.145 + i * 0.235,
          side ? 0.045 : span - 0.012,
          side ? span - 0.012 : 0.045,
          0.226,
        );
        left += span;
      }
    }
    for (const y of [0.14, 3.54])
      shape(dark, u, v, y, side ? 0.085 : width, side ? width : 0.085, 0.19);
  }
  function plant(u: number, v: number, y: number, size: number) {
    const pot = "877462";
    shape(
      pot,
      u,
      v,
      y + 0.19 * size,
      0.52 * size,
      0.52 * size,
      0.44 * size,
      0.42,
    );
    for (let i = 0; i < 6; i++)
      shape(
        "b59d7c",
        u,
        v,
        y + (0.07 + i * 0.061) * size,
        0.53 * size,
        0.53 * size,
        0.028 * size,
        0.55,
      );
    shape(
      dark,
      u,
      v,
      y + 0.41 * size,
      0.48 * size,
      0.48 * size,
      0.06 * size,
      1,
    );
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        r = (0.17 + 0.28 * rand()) * size,
        h = (0.68 + 0.54 * rand()) * size;
      const x = u + Math.cos(a) * r,
        z = v + Math.sin(a) * r;
      shape(
        "446236",
        x * 0.5 + u * 0.5,
        z * 0.5 + v * 0.5,
        y + 0.36 * size + 0.5 * h,
        0.025 * size,
        0.025 * size,
        Math.hypot(h, r),
        0,
        -Math.atan(r / h),
        a,
      );
      const tone = pick(["1c532e", "2a7145", "4d8c44", "136048", "277744"]);
      for (let k = 0; k < 5; k++) {
        const t = k / 4,
          reach = (0.06 + 0.34 * t) * size;
        const span = (0.24 - 0.135 * t) * size;
        const height = y + (0.36 - 0.23 * t * t) * size + h;
        for (const sign of [-1, 1]) {
          const lateral = sign * span * 0.4;
          shape(
            tone,
            x + Math.cos(a) * reach - Math.sin(a) * lateral,
            z + Math.sin(a) * reach + Math.cos(a) * lateral,
            height,
            0.15 * size,
            span,
            0.046 * size,
            1,
            -0.16 - t * 0.76,
            a + sign * 0.45,
          );
        }
        shape(
          "76a44d",
          x + Math.cos(a) * reach,
          z + Math.sin(a) * reach,
          height + 0.024 * size,
          0.124 * size,
          0.012 * size,
          0.014 * size,
          0,
          -0.16 - t * 0.76,
          a,
        );
      }
    }
  }
  function lamp(u: number, v: number, y: number, h: number) {
    shape(dark, u, v, y + 0.055, 0.52, 0.52, 0.1, 1);
    shape("835a3f", u, v, y + h * 0.5, 0.047, 0.047, h);
    // Pleated fabric diffuser with a brass lip.
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      shape(
        i % 2 ? "ffdb8d" : "fff6ce",
        u + 0.298 * Math.cos(a),
        v + 0.298 * Math.sin(a),
        y + h,
        0.053,
        0.077,
        0.5,
        0,
        0.24,
        a,
      );
    }
    shape("fff2cb", u, v, y + h + 0.224, 0.47, 0.47, 0.044, 0.46);
    shape("ffd67e", u, v, y + h - 0.23, 0.71, 0.71, 0.054, 0.5);
    shape(brass, u, v, y + h + 0.22, 0.11, 0.11, 0.12, 1);
  }
  function library(u: number, v: number, side = false) {
    function item(
      c: string,
      x: number,
      z: number,
      y: number,
      w: number,
      d: number,
      h: number,
    ) {
      shape(
        c,
        u + (side ? z : x),
        v + (side ? x : z),
        y,
        side ? d : w,
        side ? w : d,
        h,
      );
    }
    item(dark, 0, 0.24, 1.48, 2.52, 0.07, 2.94);
    for (const sign of [-1, 1])
      item(oak, sign * 1.22, 0, 1.48, 0.11, 0.67, 2.96);
    for (let row = 0; row <= 6; row++) {
      const y = 0.12 + row * 0.46;
      item(oak, 0, 0, y, 2.45, 0.68, 0.069);
      if (row === 6) break;
      for (let i = 0; i < 18; i++) {
        const h = 0.29 + rand() * 0.1,
          x = (i - 8.5) * 0.127;
        item(pick(books), x, -0.06, y + 0.04 + h * 0.5, 0.118, 0.41, h);
        for (const r of [0.22, 0.82])
          item("dab880", x, -0.27, y + 0.04 + r * h, 0.1, 0.012, 0.02);
      }
    }
    item(walnut, 0, 0, 2.95, 2.62, 0.76, 0.14);
  }
  // Oak portal, brick hearth, cupboard and reading wall.
  for (const sign of [-1, 1]) {
    panels(sign * 2.6, 8.31, 2.8);
    shape(walnut, sign * 1.18, 8.25, 1.32, 0.16, 0.28, 2.62);
    shape(oak, sign * 1.23, 8.09, 1.32, 0.043, 0.045, 2.62);
  }
  shape(walnut, 0, 8.25, 2.63, 2.54, 0.33, 0.15);

  for (let i = 0; i < 5; i++)
    shape(pick(timber), 0, 8.29, 2.79 + i * 0.21, 2.42, 0.09, 0.2);
  library(2.58, 7.92);
  shape(walnut, -2.83, 7.96, 0.6, 1.9, 0.68, 1.18);
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const x = -3.63 + i * 0.31 + (j % 2) * 0.09;
      if (j >= 4 || Math.abs(x + 2.83) > 0.52)
        shape(
          pick(["8d4230", "b46543", "934b36"]),
          x,
          7.59,
          0.13 + 0.18 * j,
          0.29,
          0.12,
          0.166,
        );
    }
  shape("291b1c", -2.83, 7.51, 0.44, 0.92, 0.11, 0.82);
  shape(dark, -2.83, 7.92, 1.19, 2.04, 0.93, 0.14);
  shape("604031", -2.83, 7.42, 0.12, 1.78, 0.49, 0.18);
  for (let i = 0; i < 9; i++) {
    const x = -3.16 + 0.08 * i;
    shape(
      i % 2 ? "ff8030" : "ffce49",
      x,
      7.41,
      0.4,
      0.18,
      0.16,
      0.22 + rand() * 0.45,
      1,
      0.4 * Math.sin(i),
    );
  }
  for (const sign of [-1, 1])
    shape(walnut, -2.83, 7.29, 0.26, 0.81, 0.19, 0.14, 0.52, 0.24 * sign);
  shape(walnut, -1.69, 7.91, 1.01, 1.04, 0.76, 1.99);
  for (const sign of [-1, 1]) {
    shape("935a3b", -1.69 + sign * 0.235, 7.49, 1.17, 0.44, 0.08, 1.46);
    shape(brass, -1.69 + sign * 0.075, 7.42, 1.11, 0.031, 0.056, 0.21);
  }
  shape(oak, -1.69, 7.9, 2.05, 1.16, 0.85, 0.1);
  shape("995e41", -1.69, 7.48, 0.24, 0.92, 0.09, 0.3);
  shape(brass, -1.69, 7.4, 0.25, 0.25, 0.06, 0.04);
  // Framed miniature sunset over green hills.
  const draw = shape;
  function picture(u: number, v: number, y: number, s: number, side = 1) {
    // side -1 faces the room from the west wall.
    const shape: typeof draw = (c, a, b, ...rest) =>
      draw(c, a, v + (b - v) * side, ...rest);
    shape(dark, u, v, y, 1.73 * s, 0.12 * s, 1.21 * s);
    shape(cream, u, v - 0.07 * s, y, 1.61 * s, 0.05 * s, 1.09 * s);
    shape("7cb8be", u, v - 0.11 * s, y, 1.48 * s, 0.04 * s, 0.96 * s);
    shape(
      "ffda78",
      u + 0.25 * s,
      v - 0.15 * s,
      y + 0.18 * s,
      0.36 * s,
      0.04 * s,
      0.36 * s,
      1,
    );
    for (const sign of [-1, 1])
      shape(
        sign === 1 ? "527657" : "78a265",
        u + 0.25 * s * sign,
        v - 0.19 * s,
        y - 0.2 * s,
        0.96 * s,
        0.048 * s,
        0.39 * s,
        1,
        0.28 * sign,
      );
    shape("3d6567", u, v - 0.22 * s, y - 0.38 * s, 1.46 * s, 0.04 * s, 0.2 * s);
  }
  picture(-2.91, 8.17, 2.22, 1.08);
  for (let i = 0; i < 18; i++) {
    const u = -3.6 + i * 0.08;
    shape(
      i % 2 ? "e99082" : "f6c361",
      u,
      7.91,
      1.91 + 0.14 * Math.sin(i * 0.87),
      0.091,
      0.02,
      0.114,
      1,
    );
  }
  // Firelight peeks between the logs.
  for (let i = 0; i < 7; i++)
    shape(
      i % 2 ? "ff6f1f" : "ffc535",
      -3.14 + i * 0.105,
      7.23,
      0.68,
      0.139,
      0.122,
      0.46 + rand() * 0.31,
      1,
      0.21 * Math.cos(i),
    );

  plant(-3.48, 7.94, 1.27, 0.4);
  shape("c35c37", -2.34, 7.78, 1.44, 0.37, 0.37, 0.39, 1);
  shape(brass, -2.34, 7.78, 1.63, 0.32, 0.32, 0.07, 0.5);
  flush("divider");

  layerSides();
  function layerSides() {
    for (const side of [-1, 1]) {
      const u = side * 3.84;
      for (const [x, length] of [
        side === 1 ? [2.13, 2.25] : [2.9, 3.7],
        [6.62, 3.75],
        [10.78, 4.35],
      ]) {
        for (const y of [0.21, 0.45, 0.69, 3.01, 3.25, 3.49])
          shape(pick(timber), u, x, y, 0.07, length, 0.23);
        for (const sign of [-1, 1]) {
          const tx = x + sign * (length / 2 - 0.23);
          shape(walnut, u, tx, 1.77, 0.16, 0.13, 2.31);
          for (let i = 0; i < 4; i++)
            shape(
              i % 2 ? "ca915f" : "e5af7e",
              side * 3.72,
              tx - sign * i * 0.077,
              1.84,
              0.12,
              0.105,
              2.14,
              0.28,
            );
        }
        shape(walnut, u, x, 0.73, 0.25, length, 0.14);
        shape(walnut, u, x, 2.96, 0.21, length, 0.16);
      }
      if (side === 1) {
        for (const x of [3.15, 4.85]) shape(dark, u, x, 1.16, 0.22, 0.13, 2.25);
        shape(walnut, u, 4, 2.25, 0.25, 1.85, 0.16);
        library(3.55, 6.85, true);
        lamp(3.29, 5.08, 1.07, 0.75);
      } else lamp(-3.53, 4.71, 0.03, 1.68);
      flush(side === 1 ? "south" : "north");
    }
  }
  panels(0, 1.16, 8);
  // The wardrobe of the draft needs the middle of this wall.
  if (closet) picture(2.02, 1.27, 1.8, 0.92, -1);
  else picture(-1.3, 1.27, 1.8, 1);
  flush("west");

  // Woven rug, opposing padded seats, low oval table and laptop.
  shape("ac774c", -2.5, 5.63, 0.036, 3.36, 2.99, 0.025, 0.5);
  shape("fae6bd", -2.5, 5.63, 0.052, 3.32, 2.96, 0.025, 0.5);
  shape("e6c699", -2.5, 5.63, 0.068, 3.07, 2.69, 0.022, 0.5);
  for (const sign of [-1, 1]) {
    for (let i = -16; i <= 16; i++) {
      const t = i / 17;
      shape(
        "fae6bd",
        -2.5 + 1.63 * t,
        5.63 + sign * 1.48 * Math.sqrt(1 - t * t),
        0.052,
        0.058,
        0.18,
        0.025,
        0.5,
      );
    }
    const x = -2.48 + sign * 0.94;
    shape("ad8b65", x, 5.68, 0.22, 0.86, 1.91, 0.32, 0.26);
    shape("ffe8c5", x, 5.68, 0.41, 0.89, 1.94, 0.39, 0.25);
    shape(
      "ffedcc",
      x + sign * 0.35,
      5.68,
      0.77,
      0.29,
      1.91,
      0.9,
      0.28,
      -sign * 0.12,
    );
    for (const dz of [-0.38, 0.38]) {
      shape("fff4db", x - sign * 0.07, 5.68 + dz, 0.61, 0.66, 0.72, 0.23, 0.35);
      shape(
        "ffedcc",
        x + sign * 0.22,
        5.68 + dz,
        0.89,
        0.24,
        0.77,
        0.63,
        0.36,
        -sign * 0.15,
      );
    }
    for (const dz of [-0.86, 0.86]) {
      shape("f4d7b6", x, 5.68 + dz, 0.65, 0.95, 0.23, 0.63, 0.32);
      shape(walnut, x, 5.68 + dz, 0.11, 0.73, 0.15, 0.13, 0.35);
    }
  }

  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      shape(
        walnut,
        -2.48 + sx * 0.27,
        5.69 + sz * 0.61,
        0.41,
        0.095,
        0.1,
        0.76,
        0,
        -0.08 * sx,
      );
  shape(dark, -2.48, 5.69, 0.795, 0.91, 1.88, 0.15, 0.64);
  shape(oak, -2.48, 5.69, 0.855, 0.94, 1.92, 0.1, 0.64);
  shape("352c32", -2.48, 5.25, 0.94, 0.56, 0.68, 0.054, 0.21);
  shape("362f35", -2.75, 5.25, 1.14, 0.054, 0.7, 0.45, 0.15, 0.22);
  shape("78c4dd", -2.716, 5.25, 1.14, 0.013, 0.64, 0.39, 0, 0.22);
  for (let i = 0; i < 5; i++)
    shape("797680", -2.64 + i * 0.069, 5.25, 0.972, 0.052, 0.56, 0.01);
  function basket(u: number, v: number, y: number) {
    shape(oak, u, v, y + 0.1, 0.68, 0.68, 0.22, 0.63);
    for (let i = 0; i < 4; i++)
      shape(
        i % 2 ? "ac6f3a" : "ce9952",
        u,
        v,
        y + 0.053 + i * 0.062,
        0.64 + i * 0.03,
        0.64 + i * 0.03,
        0.053,
        0.75,
      );
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39,
        r = i < 6 ? 0.215 : 0.09;
      const x = u + Math.sin(a) * r,
        z = v + Math.cos(a) * r,
        h = y + (i < 6 ? 0.24 : 0.4);
      shape(
        [red, "d95437", "f59527", "92a845"][i % 4],
        x,
        z,
        h,
        0.24,
        0.23,
        0.24,
        1,
      );
      shape("426b2d", x + 0.024, z, h + 0.123, 0.096, 0.06, 0.05, 1, 0.46);
    }
  }
  basket(-2.34, 5.99, 0.91);
  basket(-1.55, 4.19, 0.04);
  // Chest of drawers, woven planter, stacked books and reading nook.
  function chest(u: number, v: number) {
    shape(dark, u, v, 0.53, 1.99, 0.74, 0.96);
    for (let i = 0; i < 3; i++) {
      const y = 0.26 + 0.29 * i;
      shape(i === 1 ? "824c32" : "8d5437", u, v - 0.389, y, 1.86, 0.057, 0.25);
      shape("663922", u, v - 0.427, y - 0.079, 1.8, 0.021, 0.022);
      for (const sign of [-1, 1])
        shape(brass, u + 0.52 * sign, v - 0.436, y, 0.12, 0.071, 0.051, 0.62);
    }
    for (const sign of [-1, 1])
      shape(walnut, u + 0.958 * sign, v - 0.39, 0.52, 0.094, 0.1, 0.99);
    shape(walnut, u, v, 1.035, 2.13, 0.91, 0.115, 0.14);
    shape(oak, u, v, 1.097, 2.04, 0.85, 0.042);
  }
  chest(2.71, 4.99);
  picture(2.04, 4.92, 1.43, 0.49);
  for (let i = 0; i < 4; i++)
    shape(
      books[i],
      2.65,
      5.16,
      1.16 + i * 0.081,
      0.48,
      0.32,
      0.076,
      0,
      0,
      i * 0.16,
    );
  shape("eacaa2", 3.31, 4.72, 1.25, 0.46, 0.34, 0.25, 0.26);
  shape(cream, 3.29, 4.7, 1.4, 0.16, 0.095, 0.13, 0.35);
  plant(1.27, 5.14, 0.03, 1.22);
  plant(-2.6, 2.25, 0.03, 1.44);
  plant(3.06, 5.41, 1.13, 0.58);
  shape("9d3731", 2.32, 6.53, 0.042, 2.57, 2.18, 0.03, 0.69);
  shape("bf5d38", 2.32, 6.53, 0.059, 2.26, 1.97, 0.012, 0.69);
  plant(3.04, 7.23, 0.03, 1.12);
  for (const side of [-1, 1]) {
    shape(walnut, 2.44 + side * 0.36, 6.53, 0.32, 0.09, 0.75, 0.49);
    shape(oak, 2.44 + side * 0.36, 6.53, 0.82, 0.1, 0.84, 0.13, 0.23);
  }
  shape("924935", 2.44, 6.54, 0.59, 0.79, 0.78, 0.26, 0.34);
  shape(walnut, 2.44, 6.92, 1.06, 0.79, 0.14, 0.97, 0.34);
  // The adjoining room remains accessible through the opening.
  chest(2.5, 10.8);
  shape("325d53", -1.92, 12, 0.49, 2.64, 1.26, 0.83, 0.26);
  shape("537d6c", -1.92, 12.41, 0.92, 2.64, 0.38, 0.99, 0.31);
  for (let i = -1; i < 2; i++)
    shape(cream, -1.92 + i * 0.77, 11.86, 0.89, 0.76, 0.78, 0.16, 0.38);
  plant(2.64, 10.88, 1.12, 0.89);
  flush();
}

export function homeGeometry(
  scene: Scene,
  cutaways: Map<HomeLayer, Mesh[]>,
  exterior = false,
) {
  const floor = bank(7, 14);
  // One vertex-coloured mesh per cutaway group. No per-book draw calls.
  let pos: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const material = new StandardMaterial(
    exterior ? "cottage" : "home furnishings",
    scene,
  );
  material.backFaceCulling = false;
  material.specularColor = Color3.Black();
  function flush(layer?: HomeLayer) {
    const mesh = new Mesh(
      (exterior ? "outside-" : "interior-") + (layer ?? "fixed"),
      scene,
    );
    const data = new VertexData();
    data.positions = pos;
    data.normals = normals;
    data.colors = colors;
    data.indices = indices;
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.freezeWorldMatrix();
    if (layer) cutaways.get(layer)!.push(mesh);
    pos = [];
    normals = [];
    colors = [];
    indices = [];
    return mesh;
  }
  type Pt = [number, number, number];
  function shape(
    c: string,
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    power = 0,
    tilt = 0,
    yaw = 0,
  ) {
    // Exterior parts use world X/Z. Interior furnishings use the room centreline.
    if (exterior) yaw += Math.PI / 2;
    const col = Color3.FromHexString("#" + c);
    const ca = Math.cos(tilt),
      sa = Math.sin(tilt),
      cb = Math.cos(yaw),
      sb = Math.sin(yaw);
    function rotate(x: number, z: number, b: number): Pt {
      const a = ca * x - sa * b;
      return [sb * a + cb * z, sa * x + ca * b, sb * z - cb * a];
    }
    function vertex(
      x: number,
      z: number,
      b: number,
      nx: number,
      nz: number,
      ny: number,
    ) {
      const [dx, dy, dz] = rotate(w * x * 0.5, d * z * 0.5, h * b * 0.5);
      const n = rotate(nx, nz, ny),
        len = Math.hypot(...n) || 1;
      pos.push(
        (exterior ? u : v) + dx,
        floor + y + dy,
        (exterior ? v : 14 - u) + dz,
      );
      normals.push(n[0] / len, n[1] / len, n[2] / len);
      const light =
        (0.9 + b * 0.1) *
        (0.68 + 0.32 * Math.min(1, Math.max(0, y + dy) * 1.6)) *
        (!exterior && v > 9 ? 0.71 : 1);
      colors.push(col.r * light, col.g * light, col.b * light, 1);
    }
    const quad = (i: number, j: number) =>
      indices.push(i, i + 1, j, j, i + 1, j + 1);
    if (!power) {
      for (let a = 0; a < 3; a++)
        for (const sign of [-1, 1]) {
          const i = pos.length / 3,
            n = [0, 0, 0];
          n[a] = sign;
          for (const t of [-1, 1])
            for (const s of [-1, 1]) {
              const r = n.slice();
              r[(a + 1) % 3] = s;
              r[(a + 2) % 3] = t;
              vertex(r[0], r[1], r[2], n[0], n[1], n[2]);
            }
          quad(i, i + 2);
        }
    } else {
      const sp = (x: number, p: number) =>
        Math.sign(x) * Math.pow(Math.abs(x) < 1e-8 ? 0 : Math.abs(x), p);
      const steps = exterior
          ? power === 1 && w > 0.6
            ? 24
            : power === 1
              ? 6
              : 8
          : power === 1
            ? 10
            : 16,
        rings = steps / 2;
      for (let j = 0; j <= rings; j++)
        for (let i = 0; i <= steps; i++) {
          const a = (i * 2 * Math.PI) / steps,
            b = Math.PI * (j / rings - 0.5);
          const x = Math.cos(a) * Math.cos(b),
            z = Math.sin(a) * Math.cos(b),
            yy = Math.sin(b);
          if (i < steps && j < rings) {
            // A pole is a triangle fan. Skip its zero-area halves.
            const v = pos.length / 3,
              next = v + steps + 1;
            if (j > 0) indices.push(v, v + 1, next);
            if (j + 1 < rings) indices.push(next, v + 1, next + 1);
          }
          vertex(
            sp(x, power),
            sp(z, power),
            sp(yy, power),
            sp(x, 2 - power) / w,
            sp(z, 2 - power) / d,
            sp(yy, 2 - power) / h,
          );
        }
    }
  }
  return { shape, flush };
}
