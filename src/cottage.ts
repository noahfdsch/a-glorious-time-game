import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { bank, home, type HomeLayer } from "./land";
import { homeGeometry } from "./home";

// The load-bearing walls and door collision stay in sites(). Every finish belongs
// to the same cutaway group as its wall, including the glazing and hanging vines.
export function dressCottage(
  scene: Scene,
  cutaways: Map<HomeLayer, Mesh[]>,
  frontReplaced: boolean,
) {
  const { shape, flush } = homeGeometry(scene, cutaways, true);
  const { west, east, south, north, door } = home;
  const mid = (east + west) / 2;
  const jambOffset = 0.918; // Keep a full 1.50 m clear below the header, even at the lantern rims.
  const oak = "a65d36",
    walnut = "6e3925",
    dark = "492c23",
    cream = "fff0c1",
    gold = "ffbc47",
    teal = "237773",
    pine = "154f52",
    mint = "58aba0";
  const slate = ["b47a56", "d39a6c", "dca877", "cc8f5e", "ebbc86"];
  const clay = ["b94532", "db5e38", "c54b32", "e77647", "cb5431", "b54832"];
  const leaf = ["36754b", "509147", "73ad47", "86b742", "285c41"];
  const petals = ["ff704b", "fff2ba", "f79d44", "f95544", "ffd552"];
  let seed = 217;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)];
  const slope = 0.458,
    ridge = 6.67,
    angle = Math.atan(slope);
  // Timber roof with a shadow line below the rows of overlapping tiles.
  for (const sign of [-1, 1]) {
    const tilt = -sign * angle;
    shape(
      walnut,
      mid + sign * 3.32,
      14,
      ridge - 3.32 * slope - 0.12,
      7.36,
      9.43,
      0.235,
      0,
      tilt,
    );
    shape(
      "973a2b",
      mid + sign * 3.32,
      14,
      ridge - 3.32 * slope,
      7.35,
      9.53,
      0.145,
      0,
      tilt,
    );
    for (let i = 0; i < 13; i++) {
      const x = 0.27 + i * 0.51;
      // Each row overlaps the next with a raised lip.
      for (let j = 0; j < 18; j++) {
        const z = 9.51 + j * 0.528;
        shape(
          pick(clay),
          mid + sign * x,
          z,
          ridge - x * slope + 0.101,
          0.654,
          0.538,
          0.167,
          0.32,
          tilt * 0.78,
        );
      }
    }
    for (const front of [-1, 1]) {
      const z = 14 + front * 4.79;
      shape(
        dark,
        mid + sign * 3.32,
        z,
        ridge - 3.32 * slope - 0.103,
        7.47,
        0.173,
        0.34,
        0,
        tilt,
      );
      shape(
        oak,
        mid + sign * 3.32,
        z + front * 0.063,
        ridge - 3.32 * slope - 0.048,
        7.45,
        0.124,
        0.264,
        0,
        tilt,
      );
      shape(
        "ffc578",
        mid + sign * 3.32,
        z + front * 0.138,
        ridge - 3.32 * slope - 0.101,
        7.41,
        0.03,
        0.044,
        0,
        tilt,
      );
    }
    shape(dark, mid + sign * 6.584, 14, 3.519, 0.232, 9.71, 0.222, 0.29);
    for (let j = 0; j < 12; j++)
      shape(
        walnut,
        mid + sign * 6.243,
        9.62 + j * 0.797,
        3.508,
        0.74,
        0.15,
        0.207,
        0,
        tilt,
      );
  }
  for (let j = 0; j < 18; j++)
    shape(pick(clay), mid, 9.51 + j * 0.528, 6.821, 0.494, 0.606, 0.327, 0.55);
  // A capped brick chimney on the side of the hearth.
  const chimneyX = 7.83,
    chimneyZ = 16.95;
  shape("864731", chimneyX, chimneyZ, 6.859, 0.928, 0.887, 2.13);
  for (let row = 0; row < 8; row++) {
    for (const s of [-1, 1]) {
      const x = chimneyX + s * 0.237;
      shape(
        pick(clay),
        x,
        chimneyZ,
        6.14 + row * 0.226,
        0.461,
        0.94,
        0.209,
        0.16,
      );
      if (row % 2)
        shape(
          "e49561",
          chimneyX,
          chimneyZ + s * 0.466,
          6.14 + row * 0.226,
          0.419,
          0.049,
          0.19,
        );
    }
  }
  shape(walnut, chimneyX, chimneyZ, 7.887, 1.15, 1.126, 0.164, 0.18);
  shape("f0b976", chimneyX, chimneyZ, 7.999, 1.075, 1.044, 0.101, 0.21);
  for (const x of [7.594, 8.066]) {
    shape("ad4932", x, chimneyZ, 8.226, 0.344, 0.377, 0.446, 0.41);
    shape("de7646", x, chimneyZ, 8.446, 0.414, 0.435, 0.145, 0.32);
  }
  for (const s of [-1, 1]) {
    const z = s === -1 ? south : north;
    for (let i = 0; i < 13; i++) {
      const y = 3.745 + i * 0.223,
        w = ((ridge - y - 0.084) * 2) / slope;
      shape(i % 3 === 0 ? "f2bd78" : "f7cd8b", mid, z, y, w, 0.29, 0.232);
      shape("d39052", mid, z + s * 0.147, y - 0.102, w, 0.027, 0.023);
    }
    shape(walnut, mid, z + s * 0.162, 3.762, 12.5, 0.193, 0.209);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        const x = 1.92 + j * 1.78,
          h = 2.633 - slope * x;
        shape(
          oak,
          mid + x * side,
          z + s * 0.184,
          3.838 + h / 2,
          0.132,
          0.146,
          h,
        );
      }
      shape(
        walnut,
        mid + 3.09 * side,
        z + s * 0.179,
        5.104,
        6.908,
        0.175,
        0.194,
        0,
        -side * angle,
      );
      shape(
        oak,
        mid + 2.803 * side,
        z + s * 0.198,
        4.547,
        2.159,
        0.163,
        0.144,
        0,
        -side * 0.681,
      );
    }
    // The eight-point sun and teal enamel echo the inlay on the path.
    const y = 4.914;
    for (const [color, d, depth] of [
      [dark, 2.052, 0.245],
      [gold, 1.909, 0.292],
      [pine, 1.78, 0.348],
      [teal, 1.627, 0.394],
    ] as const)
      shape(color, mid, z + s * depth, y, d, 0.19, d, 1);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      shape(
        "ffdc7d",
        mid + 0.592 * Math.sin(a),
        z + s * 0.484,
        y + 0.592 * Math.cos(a),
        0.193,
        0.083,
        0.359,
        0.98,
        -a,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * Math.PI) / 4;
      shape(
        gold,
        mid + 0.698 * Math.sin(a),
        z + s * 0.461,
        y + 0.698 * Math.cos(a),
        0.089,
        0.108,
        0.089,
        1,
      );
    }
    shape("ed9139", mid, z + s * 0.514, y, 0.767, 0.14, 0.767, 1);
    shape("ffe382", mid, z + s * 0.565, y, 0.622, 0.158, 0.622, 1);
  }
  flush("roof");
  const glass = new StandardMaterial("Window reflections", scene);
  glass.specularColor = Color3.Black();
  glass.emissiveColor = new Color3(0.13, 0.105, 0.068);
  glass.disableDepthWrite = true;
  const lampMaterial = new StandardMaterial("Lantern glow", scene);
  lampMaterial.emissiveColor = new Color3(0.86, 0.417, 0.093);
  lampMaterial.backFaceCulling = false;
  for (const layer of ["south", "north", "west", "east"] as const) {
    // A replacement portico must not change the stone or planting on other walls.
    seed = 217 + layer.charCodeAt(0);
    const side = layer === "east" || layer === "west";
    const sign = layer === "south" || layer === "west" ? -1 : 1;
    const line = home[layer];
    const start = side ? south : west,
      end = side ? north : east;
    // u follows the face, v is the projection beyond the outside wall.
    function detail(
      c: string,
      u: number,
      v: number,
      y: number,
      w: number,
      d: number,
      h: number,
      power = 0,
      tilt = 0,
    ) {
      shape(
        c,
        side ? line + sign * v : u,
        side ? u : line + sign * v,
        y,
        w,
        d,
        h,
        power,
        tilt,
        side ? Math.PI / 2 : 0,
      );
    }
    function beam(
      c: string,
      x: number,
      y: number,
      x2: number,
      y2: number,
      v: number,
      width: number,
    ) {
      detail(
        c,
        (x + x2) / 2,
        v,
        (y + y2) / 2,
        Math.hypot(x2 - x, y2 - y),
        width,
        width,
        0,
        Math.atan2(y2 - y, x2 - x),
      );
    }
    function flower(u: number, v: number, y: number, r: number) {
      const c = pick(petals);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        detail(
          c,
          u + Math.sin(a) * r * 0.69,
          v,
          y + Math.cos(a) * r * 0.69,
          r * 0.83,
          r * 0.51,
          r,
          1,
          -a,
        );
      }
      detail("ffc434", u, v + 0.031, y, r * 0.84, r * 0.86, r * 0.85, 1);
    }
    function foliage(u: number, v: number, y: number, r: number) {
      for (const s of [-1, 1])
        detail(
          pick(leaf),
          u + s * r * 0.47,
          v + rand() * 0.051,
          y,
          r * 0.933,
          r * 0.873,
          r * 1.64,
          1,
          -s * 0.85,
        );
    }
    function ivy(u: number, top: number, len: number, v: number) {
      for (let i = 0; i < len; i++) {
        const x = u + Math.sin(i * 0.844 + u * 2.7) * 0.103;
        foliage(
          x,
          v,
          top - 0.172 * i,
          0.18 + 0.035 * Math.cos(i * 3 + u) - (0.055 * i) / len,
        );
        if ((i + Math.floor(u * 7)) % 4 === 2)
          flower(x, v + 0.123, top - 0.172 * i, 0.085);
      }
    }
    // Light plaster and stone plinth with a walnut rail under the eaves.
    for (const [a, b] of layer !== "south"
      ? [[start, end]]
      : [
          [start, door - 0.75],
          [door + 0.75, end],
        ]) {
      const n = Math.ceil((b - a) / 0.76),
        step = (b - a) / n;
      detail("945635", (a + b) / 2, 0.145, 0.332, b - a, 0.058, 0.634);
      for (let i = 0; i < n; i++)
        for (let row = 0; row < 2; row++)
          detail(
            pick(slate),
            a + (i + 0.5) * step,
            0.187,
            0.178 + 0.31 * row,
            step - 0.021,
            0.132,
            0.284,
            0.19,
          );
    }
    detail("ffda9d", (start + end) / 2, 0.148, 3.199, end - start, 0.043, 0.55);
    detail(
      walnut,
      (start + end) / 2,
      0.22,
      3.49,
      end - start + 0.3,
      0.23,
      0.17,
    );
    detail(
      "e2a35d",
      (start + end) / 2,
      0.274,
      3.384,
      end - start + 0.27,
      0.142,
      0.065,
    );
    for (const x of [start, end]) {
      detail(walnut, x, 0.136, 1.836, 0.213, 0.212, 3.6, 0.11);
      detail(oak, x, 0.256, 1.845, 0.112, 0.063, 3.41);
      detail(dark, x, 0.172, 0.31, 0.277, 0.233, 0.571);
      detail("dc955b", x, 0.182, 0.609, 0.304, 0.242, 0.085);
    }
    const panes: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    function reflection(
      u: number,
      width: number,
      height: number,
      alpha: number,
      slant = 0,
    ) {
      const first = panes.length / 3;
      for (const top of [0, 1])
        for (const s of [-1, 1]) {
          const x = u + (s * width) / 2 + slant * (top - 0.5);
          const depth = line + sign * (0.09 + (slant ? 0.003 : 0));
          panes.push(
            side ? depth : x,
            bank(7, 14) + 0.82 + top * height,
            side ? x : depth,
          );
          normals.push(side ? sign : 0, 0, side ? 0 : sign);
          colors.push(
            ...(slant
              ? [1, 1, 0.95, alpha]
              : top
                ? [0.42, 0.77, 0.86, alpha]
                : [1, 0.74, 0.34, alpha * 0.8]),
          );
        }
      for (const i of (side ? -sign : sign) === 1
        ? [2, 1, 0, 3, 1, 2]
        : [0, 1, 2, 2, 1, 3])
        indices.push(first + i);
    }
    function window(u: number, w: number) {
      detail(pine, u, 0.224, 2.921, w + 0.25, 0.204, 0.197, 0.09);
      detail(mint, u, 0.297, 2.967, w + 0.267, 0.104, 0.049);
      detail(pine, u, 0.263, 0.737, w + 0.293, 0.327, 0.164, 0.1);
      detail(cream, u, 0.285, 0.814, w + 0.318, 0.352, 0.059);
      for (const s of [-1, 1]) {
        detail(teal, u + (s * w) / 2, 0.196, 1.793, 0.152, 0.172, 2.177);
        detail(
          cream,
          u + s * (w / 2 - 0.121),
          0.194,
          1.799,
          0.078,
          0.164,
          2.106,
        );
        detail(
          "cc8746",
          u + s * (w / 2 - 0.212),
          0.17,
          1.793,
          0.064,
          0.053,
          2.043,
        );
      }
      detail(cream, u, 0.177, 2.323, w - 0.16, 0.105, 0.087);
      detail(teal, u, 0.174, 1.781, 0.101, 0.098, 2.071);
      if (w > 2)
        for (const s of [-1, 1])
          detail(teal, u + s * w * 0.267, 0.171, 2.583, 0.069, 0.094, 0.468);
      reflection(u, w - 0.321, 2.019, 0.41);
      for (const t of [-1, 1]) {
        const x = u + t * w * 0.218;
        reflection(x, w * 0.047, 2, 0.145, w * 0.179);
        reflection(x + w * 0.052, w * 0.016, 2, 0.157, w * 0.179);
      }
      const length = w * 0.86;
      detail(walnut, u, 0.374, 0.563, length, 0.421, 0.314, 0.126);
      detail(teal, u, 0.588, 0.583, length, 0.051, 0.212);
      for (const y of [0.44, 0.727])
        detail(oak, u, 0.407, y, length + 0.06, 0.481, 0.072);
      for (const s of [-1, 1])
        detail(gold, u + length * s * 0.386, 0.636, 0.568, 0.055, 0.041, 0.197);
      for (let i = 0; i < Math.floor(length * 4.4); i++) {
        const x = u - length * 0.449 + i * 0.221;
        foliage(x, 0.491, 0.852, 0.196);
        if (i % 3 === 0) foliage(x + 0.053, 0.591, 0.712, 0.141);
        flower(x, 0.592, 0.918 + 0.143 * rand(), 0.098 + rand() * 0.048);
      }
    }
    if (layer === "west") {
      // Trellis on the solid wall, with a pair of closed shutters.
      detail("fbd3a0", 14, 0.132, 1.976, 7.88, 0.02, 2.795);
      for (const u of [11.51, 16.49]) {
        for (let i = 0; i < 5; i++)
          detail(oak, u - 0.933 + i * 0.466, 0.196, 1.893, 0.08, 0.094, 2.537);
        for (let i = 0; i < 6; i++)
          detail(walnut, u, 0.181, 0.819 + i * 0.456, 2.036, 0.084, 0.085);
        for (let j = 0; j < 7; j++)
          ivy(u - 0.84 + j * 0.28, 3.126, 6 + Math.floor(rand() * 10), 0.305);
      }
      detail(dark, 14, 0.185, 1.881, 2.53, 0.168, 2.381);
      for (const s of [-1, 1]) {
        const u = 14 + s * 0.593;
        for (let i = 0; i < 5; i++)
          detail(
            i % 2 ? teal : "288481",
            u - 0.447 + i * 0.222,
            0.28,
            1.916,
            0.211,
            0.119,
            2.204,
          );
        for (const y of [1.124, 2.644])
          detail(pine, u, 0.339, y, 1.118, 0.099, 0.156);
        beam(mint, u - s * 0.463, 1.207, u + s * 0.463, 2.563, 0.35, 0.098);
        detail(gold, 14 + s * 0.145, 0.416, 1.84, 0.104, 0.129, 0.117, 1);
      }
      for (const y of [0.738, 3.079])
        detail(oak, 14, 0.34, y, 2.674, 0.474, 0.143);
    } else if (layer === "east") {
      for (const u of [12, 16]) window(u, 3.36);
    } else {
      if (layer === "north") window(2.875, 3.11);
      else window(2.125, 1.61);
      for (const u of [6.8125, 10.9375]) window(u, 3.485);
      if (layer === "south" && !frontReplaced) {
        // A little tiled portico over the front door.
        for (const s of [-1, 1]) {
          const u = door + s * jambOffset;
          detail(pine, u, 0.273, 1.278, 0.198, 0.238, 2.49, 0.114);
          detail(mint, u, 0.403, 1.26, 0.105, 0.044, 2.34);
          for (const y of [0.279, 2.13])
            detail(walnut, u, 0.286, y, 0.239, 0.323, 0.224);
          detail("edba6d", u, 0.295, 0.441, 0.246, 0.325, 0.073);
          const a = -s * 0.415;
          detail(
            walnut,
            door + s * 0.626,
            0.753,
            2.781,
            1.444,
            1.398,
            0.159,
            0,
            a,
          );
          detail(
            cream,
            door + s * 0.626,
            1.463,
            2.763,
            1.448,
            0.098,
            0.096,
            0,
            a,
          );
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < 5; k++)
              detail(
                pick(clay),
                door + s * (0.216 + j * 0.427),
                0.23 + k * 0.289,
                3.069 - j * 0.189,
                0.537,
                0.31,
                0.149,
                0.27,
                a,
              );
          detail(dark, u, 0.745, 2.489, 0.117, 1.2, 0.131);
          detail(gold, u, 1.097, 2.193, 0.051, 0.056, 0.523);
          for (const y of [1.928, 2.296])
            detail(dark, u, 1.097, y, 0.302, 0.287, 0.074, 0.22);
          for (const dx of [-0.119, 0.119])
            detail(walnut, u + dx, 1.217, 2.109, 0.035, 0.038, 0.325);
        }
        detail(walnut, door, 0.349, 2.297, 1.902, 0.351, 0.196);
        detail(cream, door, 0.521, 2.351, 1.73, 0.064, 0.057);
        detail("da6337", door, 0.812, 3.248, 0.239, 1.531, 0.191, 0.42);
        detail(teal, door, 0.217, 2.661, 1.693, 0.163, 0.53);
        detail(gold, door, 0.333, 2.635, 0.315, 0.089, 0.315, 1);
      }
    }
    // Shallow arcs of little warm lights over the two broad garden windows.
    const bulbs: [number, number][] = [];
    if (!side) {
      detail(walnut, 8.875, 0.209, 1.788, 0.132, 0.157, 3.33);
      detail("e2ad64", 8.875, 0.292, 1.799, 0.036, 0.03, 3.21);
      for (const u of [6.8125, 10.9375]) {
        const wire = (t: number) => 3.54 - 0.337 * Math.sin(Math.PI * t);
        for (let i = 0; i < 8; i++) {
          const x = u + (i - 4) * 0.487;
          beam(
            walnut,
            x,
            wire(i / 8),
            x + 0.487,
            wire((i + 1) / 8),
            0.353,
            0.031,
          );
          if (i > 0) {
            detail(dark, x, 0.35, wire(i / 8) - 0.048, 0.055, 0.06, 0.098);
            bulbs.push([x, wire(i / 8) - 0.124]);
          }
        }
      }
    }
    for (const s of [-1, 1]) {
      const x = s === -1 ? start : end;
      for (let j = 0; j < 4; j++)
        ivy(
          x - s * (0.118 + 0.206 * j),
          3.49,
          j === 0 ? (s > 0 ? 13 : 8) : s > 0 ? 8 - j * 2 : 5 - j,
          0.344,
        );
    }
    flush(layer);
    if (panes.length) {
      const m = new Mesh(layer + " glass", scene),
        data = new VertexData();
      data.positions = panes;
      data.normals = normals;
      data.colors = colors;
      data.indices = indices;
      data.applyToMesh(m);
      m.hasVertexAlpha = true;
      m.material = glass;
      m.isPickable = false;
      m.freezeWorldMatrix();
      cutaways.get(layer)!.push(m);
    }
    if (layer === "south" && !frontReplaced) {
      for (const s of [-1, 1])
        detail(
          "ffcf74",
          door + s * jambOffset,
          1.097,
          2.11,
          0.243,
          0.252,
          0.34,
          0.21,
        );
    }
    for (const [x, y] of bulbs)
      detail("ffe297", x, 0.35, y, 0.102, 0.107, 0.136, 1);
    if (bulbs.length) {
      flush(layer).material = lampMaterial;
    }
  }
}
