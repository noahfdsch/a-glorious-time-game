import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateCylinderVertexData } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";

// Model space in metres, road at Y=0, bonnet towards +Z.
export function jeepney(scene: Scene) {
  const root = new TransformNode("Jeepney", scene);
  const teal = "168b89",
    dark = "123f49",
    red = "db4830",
    ruby = "982929",
    butter = "ffe6ae",
    gold = "ffb633",
    chrome = "e3dad0",
    tyre = "2d2830",
    wood = "93502f",
    leather = "bd6535";
  const paint = new StandardMaterial("Mango Express enamel", scene);
  paint.specularColor = new Color3(0.21, 0.17, 0.12);
  paint.specularPower = 34;
  // Assemble one coloured mesh per moving part, including all trim and rivets.
  let pos: number[] = [],
    normals: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  function finish(name: string) {
    const mesh = new Mesh(name, scene),
      data = new VertexData();
    data.positions = pos;
    data.normals = normals;
    data.indices = indices;
    data.colors = colors;
    data.applyToMesh(mesh);
    mesh.parent = root;
    mesh.material = paint;
    mesh.isPickable = false;
    pos = [];
    normals = [];
    indices = [];
    colors = [];
    return mesh;
  }
  function tint(c: string, start: number, y: number, h: number) {
    const color = Color3.FromHexString("#" + c);
    for (let i = start; i < pos.length; i += 3) {
      const shade = 0.91 + (0.18 * (pos[i + 1] - y)) / h;
      colors.push(color.r * shade, color.g * shade, color.b * shade, 1);
    }
  }
  // Project each face grid onto a rounded box. Shared edge normals soften the highlights.
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.018,
  ) {
    const start = pos.length,
      half = [w / 2, h / 2, d / 2];
    r = Math.min(r, ...half) * 0.98;
    for (let axis = 0; axis < 3; axis++)
      for (const s of [-1, 1]) {
        const a = (axis + 1) % 3,
          b = (axis + 2) % 3;
        const grid = r > 0.008 ? [-1, -0.5, 0.5, 1] : [-1, 1],
          n = grid.length;
        const base = pos.length / 3;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const p = [0, 0, 0],
              v = [0, 0, 0];
            p[axis] = s * (half[axis] - r);
            v[axis] = s;
            p[a] = Math.sign(grid[i]) * (half[a] - r);
            v[a] = Math.trunc(grid[i]);
            p[b] = Math.sign(grid[j]) * (half[b] - r);
            v[b] = Math.trunc(grid[j]);
            const length = Math.hypot(...v);
            for (let k = 0; k < 3; k++) {
              v[k] /= length;
              normals.push(v[k]);
            }
            pos.push(
              x + p[0] + r * v[0],
              y + p[1] + r * v[1],
              z + p[2] + r * v[2],
            );
            if (i && j) {
              const q = base + j * n + i;
              if (s === 1)
                indices.push(q, q - n, q - 1, q - 1, q - n, q - n - 1);
              else indices.push(q, q - 1, q - n, q - 1, q - n - 1, q - n);
            }
          }
      }
    tint(c, start, y, h);
  }
  const disc = CreateCylinderVertexData({
    height: 1,
    diameter: 1,
    tessellation: 24,
  });
  function round(
    c: string,
    x: number,
    y: number,
    z: number,
    diam: number,
    depth: number,
    axis: "x" | "z" | "y" = "z",
  ) {
    const start = pos.length;
    for (let i = 0; i < disc.positions!.length; i += 3) {
      for (const source of [disc.positions!, disc.normals!]) {
        const point = source === disc.positions;
        const u = source[i] * (point ? diam : 1),
          v = source[i + 1] * (point ? depth : 1),
          w = source[i + 2] * (point ? diam : 1);
        const dx = axis === "x" ? v : u,
          dy = axis === "x" ? -u : axis === "y" ? v : -w,
          dz = axis === "z" ? v : w;
        if (point) pos.push(x + dx, y + dy, z + dz);
        else normals.push(dx, dy, dz);
      }
    }
    for (const i of disc.indices!) indices.push(start / 3 + i);
    tint(c, start, y, axis === "y" ? depth : diam);
  }
  const sides = [-1, 1],
    axles = [-1.42, 1.66];
  // Chassis and planked entrance with twin saddle benches.
  box(tyre, 0, 0.42, 0, 1.81, 0.28, 4.4, 0.08);
  box(teal, 0, 0.64, -0.42, 2.14, 0.33, 3.8, 0.08);
  for (let i = -5; i <= 5; i++)
    box(
      i % 2 ? "b97646" : "cb8852",
      i * 0.172,
      0.798,
      -0.43,
      0.166,
      0.064,
      3.64,
      0.01,
    );
  box(dark, 0, 0.97, 1.22, 2.09, 0.7, 0.5, 0.08);
  box("674337", 0, 1.32, 1.04, 1.96, 0.14, 0.27, 0.05);
  box(red, 0, 1.03, 1.88, 1.7, 0.67, 1.36, 0.14);
  box("f76338", 0, 1.38, 1.89, 1.76, 0.17, 1.42, 0.075);
  box(butter, 0, 1.467, 1.92, 0.1, 0.015, 1.28);
  box("172532", 0, 1.04, 2.576, 1.31, 0.69, 0.1, 0.05);
  for (let i = -4; i <= 4; i++)
    box(chrome, i * 0.137, 1.04, 2.64, 0.043, 0.553, 0.024, 0.011);
  box(gold, 0, 1.389, 2.59, 1.35, 0.055, 0.07);
  box(chrome, 0, 1.324, 2.639, 1.275, 0.038, 0.045);
  box(chrome, 0, 0.753, 2.639, 1.275, 0.038, 0.045);
  round(gold, 0, 1.186, 2.672, 0.218, 0.048);
  round(ruby, 0, 1.186, 2.705, 0.164, 0.023);
  round(butter, 0, 1.186, 2.726, 0.093, 0.025);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    round(
      gold,
      0.071 * Math.sin(a),
      1.186 + 0.071 * Math.cos(a),
      2.722,
      0.017,
      0.013,
    );
  }
  box(chrome, 0, 0.566, 2.65, 2.35, 0.17, 0.24, 0.073);
  box(dark, 0, 0.47, 2.64, 1.89, 0.1, 0.16);
  box(chrome, 0, 0.98, 2.865, 1.17, 0.064, 0.075, 0.03);
  for (const s of sides) {
    box(dark, s * 0.55, 0.559, 2.812, 0.119, 0.122, 0.167);
    box(chrome, s * 0.55, 0.76, 2.855, 0.086, 0.51, 0.08, 0.04);
    box(dark, s * 0.93, 0.93, 2.22, 0.47, 0.44, 0.69, 0.12);
    box(teal, s * 0.93, 1.19, 1.785, 0.55, 0.18, 1.62, 0.08);
    round(chrome, s * 0.87, 1.06, 2.599, 0.424, 0.129);
    round(gold, s * 0.87, 1.06, 2.671, 0.345, 0.033);
    round("fff4bd", s * 0.87, 1.06, 2.699, 0.27, 0.042);
    round(gold, s * 1.096, 0.797, 2.588, 0.122, 0.057);
    box(chrome, s * 1.23, 1.81, 1.24, 0.39, 0.042, 0.065);
    box(dark, s * 1.411, 1.954, 1.24, 0.21, 0.375, 0.104, 0.045);
    box("98c5c6", s * 1.411, 1.96, 1.183, 0.175, 0.32, 0.022);
    for (let i = 0; i < 5; i++)
      box(ruby, s * 0.854, 1.267, 1.47 + 0.107 * i, 0.02, 0.146, 0.043);
    // Window pillars, wooden handrails, pressed metal and running boards.
    box(teal, s * 1.043, 1.046, -0.52, 0.146, 0.97, 3.62, 0.065);
    box(dark, s * 1.12, 0.62, -0.52, 0.055, 0.17, 3.47);
    box(gold, s * 1.12, 1.318, -0.52, 0.055, 0.065, 3.59);
    box(red, s * 1.12, 1.414, -0.52, 0.064, 0.141, 3.59);
    box(butter, s * 1.121, 1.5, -0.52, 0.081, 0.05, 3.6);
    box(wood, s * 1.033, 1.536, -0.51, 0.191, 0.058, 3.64);
    box(chrome, s * 1.13, 0.492, 0.12, 0.27, 0.096, 2.09, 0.045);
    for (const z of [-2.18, -1.04, 0.082, 1.212]) {
      box(red, s * 1.034, 1.99, z, 0.125, 1.02, 0.105, 0.034);
      box(gold, s * 1.099, 2, z, 0.018, 0.965, 0.042);
    }
    for (const z of axles) {
      box(dark, s * 1.104, 0.879, z, 0.248, 0.197, 1.166, 0.084);
      box(chrome, s * 1.11, 0.948, z, 0.28, 0.076, 1.174, 0.036);
    }
    box(wood, s * 0.716, 0.917, -0.94, 0.595, 0.215, 2.4, 0.042);
    for (const z of [-1.732, -0.946, -0.16]) {
      box(leather, s * 0.704, 1.053, z, 0.589, 0.18, 0.775, 0.074);
      box("e8904e", s * 0.704, 1.063, z, 0.598, 0.022, 0.757);
      box(leather, s * 0.948, 1.327, z, 0.107, 0.416, 0.775, 0.05);
    }
    // Rear surround and grab rails.
    box(teal, s * 0.874, 1.104, -2.253, 0.51, 1.166, 0.181, 0.076);
    box(red, s * 0.874, 1.52, -2.353, 0.485, 0.15, 0.043);
    for (const y of [0.675, 1.408, 1.619])
      box(gold, s * 0.874, y, -2.35, 0.47, 0.041, 0.046);
    for (const [y, c] of [
      [1.184, "ff3928"],
      [0.883, "ffad20"],
    ] as const) {
      round(chrome, s * 0.9, y, -2.352, 0.252, 0.078);
      round(ruby, s * 0.9, y, -2.401, 0.21, 0.049);
      round(c, s * 0.9, y, -2.432, 0.158, 0.037);
      round("fff4bc", s * 0.9 - 0.021, y + 0.029, -2.454, 0.044, 0.008);
    }
    for (const y of [0.866, 2.228])
      box(chrome, s * 0.684, y, -2.326, 0.069, 0.062, 0.28);
    round(gold, s * 0.684, 1.548, -2.443, 0.07, 1.43, "y");
    box(tyre, s * 0.943, 0.312, -2.196, 0.343, 0.383, 0.059);
  }
  box(chrome, 0, 0.539, -2.396, 2.37, 0.166, 0.25, 0.07);
  box(dark, 0, 0.431, -2.572, 1.39, 0.115, 0.427, 0.05);
  for (let j = 0; j < 4; j++)
    box(chrome, 0, 0.495, -2.702 + 0.079 * j, 1.27, 0.016, 0.029);
  box(gold, 0, 0.788, -2.316, 1.23, 0.084, 0.085);
  box(red, 0, 2.385, -2.227, 2.18, 0.304, 0.177, 0.054);
  box(dark, 0, 2.365, 1.247, 2.21, 0.287, 0.144, 0.048);
  box(chrome, 0, 1.908, 1.23, 0.056, 0.862, 0.066);
  // Layered canopy, roof rails, travel cases with leather straps.
  box(wood, 0, 2.51, -0.435, 2.323, 0.117, 3.914, 0.051);
  box(gold, 0, 2.572, -0.435, 2.462, 0.103, 4.039, 0.044);
  box(red, 0, 2.65, -0.435, 2.451, 0.16, 4.008, 0.076);
  box(butter, 0, 2.73, -0.435, 2.392, 0.196, 3.929, 0.096);
  for (let i = -3; i <= 3; i++)
    box("f3ca87", i * 0.285, 2.832, -0.418, 0.043, 0.018, 3.49);
  for (const s of sides) {
    for (const z of [-1.63, -0.73, 0.17, 0.95])
      box(chrome, s * 0.984, 2.913, z, 0.04, 0.203, 0.048);
    box(chrome, s * 0.984, 3.011, -0.34, 0.056, 0.054, 2.68);
    box(gold, 0, 2.94, -0.34 + s * 1.3, 1.985, 0.046, 0.054);
  }
  for (const [x, z, w, h, d, c] of [
    [-0.396, -0.853, 0.949, 0.382, 1.063, "ac4f2c"],
    [0.502, -0.856, 0.748, 0.336, 0.895, teal],
    [-0.486, 0.232, 0.746, 0.255, 0.88, "d59a49"],
  ] as const) {
    box(c, x, 2.84 + h / 2, z, w, h, d, 0.104);
    for (const s of sides) {
      box(
        wood,
        x + s * w * 0.31,
        2.844 + h / 2,
        z,
        0.071,
        h + 0.027,
        d + 0.026,
        0.03,
      );
      box(
        gold,
        x + s * w * 0.31,
        2.84 + h * 0.57,
        z - d / 2 - 0.022,
        0.085,
        0.081,
        0.024,
      );
    }
    box(wood, x, 2.86 + h / 2, z - d / 2 - 0.03, 0.199, 0.051, 0.056);
  }
  for (let i = -3; i <= 3; i++) {
    round(red, i * 0.279, 2.861, 1.193, 0.156, 0.125);
    round("ffdb79", i * 0.279, 2.861, 1.263, 0.113, 0.038);
  }
  // Cab bench, piping and the small wheel behind the split windshield.
  box(wood, 0, 0.936, 0.573, 1.81, 0.237, 0.62, 0.066);
  box(leather, 0, 1.087, 0.573, 1.81, 0.179, 0.62, 0.078);
  box(wood, 0, 1.35, 0.312, 1.85, 0.693, 0.184, 0.078);
  box(leather, 0, 1.363, 0.357, 1.836, 0.708, 0.15, 0.071);
  box("faad68", 0, 1.63, 0.213, 1.722, 0.029, 0.028);
  for (let i = -5; i <= 5; i++)
    round(gold, i * 0.143, 1.381, 0.211, 0.041, 0.025);
  round(tyre, -0.49, 1.483, 0.907, 0.372, 0.062);
  round(wood, -0.49, 1.483, 0.865, 0.295, 0.042);
  round(gold, -0.49, 1.483, 0.83, 0.089, 0.056);
  box(wood, 0, 2.117, 1.131, 0.345, 0.115, 0.061, 0.03);
  box("b1dcda", 0, 2.119, 1.092, 0.303, 0.087, 0.013);
  round(gold, 0, 1.971, 1.082, 0.021, 0.207, "y");
  round("ffa91f", 0, 1.837, 1.077, 0.113, 0.083);
  box("5f974e", 0.043, 1.897, 1.061, 0.088, 0.041, 0.053);
  for (const s of sides) {
    // Brass inlays, fluted kick panels and rear reflectors.
    for (let i = 0; i < 5; i++) {
      box(gold, s * 1.167, 0.721 + i * 0.03, -0.492, 0.027, 0.014, 0.771);
      round(gold, s * (0.725 + 0.073 * i), 1.522, -2.381, 0.032, 0.021);
    }
    for (const z of [-1.648, -0.496, 0.652]) {
      box(wood, s * 1.036, 2.32, z, 0.11, 0.119, 1.056, 0.035);
      box(gold, s * 1.093, 2.307, z, 0.02, 0.036, 1.048);
    }
    box(chrome, s * 0.843, 0.539, -2.531, 0.321, 0.066, 0.029);
    box(red, s * 0.84, 0.518, -2.55, 0.208, 0.045, 0.02);
  }
  finish("Mango Express");

  // Two axles share geometry. Hub bolts make the rotation legible.
  for (const s of sides) {
    round(tyre, s * 1.034, 0, 0, 0.92, 0.356, "x");
    round("443338", s * 1.036, 0, 0, 0.819, 0.393, "x");
    round(butter, s * 1.045, 0, 0, 0.664, 0.397, "x");
    round(red, s * 1.064, 0, 0, 0.531, 0.388, "x");
    round(chrome, s * 1.088, 0, 0, 0.318, 0.38, "x");
    round(gold, s * 1.099, 0, 0, 0.195, 0.386, "x");
    for (let i = 0; i < 6; i++)
      round(
        chrome,
        s * 1.265,
        0.204 * Math.cos((i * Math.PI) / 3),
        0.204 * Math.sin((i * Math.PI) / 3),
        0.052,
        0.029,
        "x",
      );
  }
  const wheels = finish("wheels");
  const pair = [wheels, wheels.clone("front axle", root)];
  pair.forEach((m, i) => m.position.set(0, 0.462, axles[i]));
  // Local painted signs. Each pair shares one canvas, with readable type on both sides.
  function panel(
    name: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void,
  ) {
    const W = name === "jeepney shadow" ? 128 : 512,
      H = Math.round((W * h) / w);
    const tex = new DynamicTexture(name, { width: W, height: H }, scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    draw(ctx, W, H);
    tex.update();
    const mat = new StandardMaterial(name, scene);
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.emissiveColor = new Color3(0.23, 0.23, 0.23);
    mat.specularColor = Color3.Black();
    return (x: number, y: number, z: number, angle = 0) => {
      const plane = CreatePlane(name, { width: w, height: h }, scene);
      plane.parent = root;
      plane.position.set(x, y, z);
      plane.rotation.y = angle;
      plane.material = mat;
      plane.isPickable = false;
      return plane;
    };
  }
  const glass = panel("windscreen", 1.94, 0.786, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#336779bb");
    g.addColorStop(1, "#86cfcc47");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.transform(1, 0, -0.55, 1, 0, 0);
    ctx.fillStyle = "#ffffeb43";
    for (const x of [156, 403]) {
      ctx.fillRect(x, 0, 21, H);
      ctx.fillRect(x + 32, 0, 8, H);
    }
  })(0, 1.845, 1.254, Math.PI);
  const glazing = glass.material as StandardMaterial;
  glazing.diffuseTexture!.hasAlpha = true;
  glazing.useAlphaFromDiffuseTexture = true;
  glazing.backFaceCulling = false;
  const label =
    (title: string, bg: string, ink: string, font: string) =>
    (ctx: CanvasRenderingContext2D, W: number, H: number) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#ffca59";
      ctx.lineWidth = H * 0.055;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = font + " " + Math.round(H * 0.76) + "px Georgia, serif";
      ctx.fillText(title, W / 2, H * 0.55, W * 0.733);
      for (const x of [W * 0.076, W * 0.924]) {
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * i) / 8,
            r = H * (i % 2 ? 0.087 : 0.222);
          ctx.lineTo(x + r * Math.cos(a), H / 2 + r * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
      }
    };
  panel(
    "destination",
    2.01,
    0.245,
    label("DÜSSELDORF", "#153f49", "#fff1cd", "bold"),
  )(0, 2.369, 1.323, Math.PI);
  panel(
    "route",
    1.94,
    0.254,
    label("Mango Express", "#a72c23", "#fff0ba", "italic bold"),
  )(0, 2.383, -2.323);
  const side = panel(
    "livery",
    1.875,
    0.461,
    label("Mango Express", "#116761", "#fff1c8", "italic bold"),
  );
  for (const s of sides) side(s * 1.126, 1.034, 0.112, (-s * Math.PI) / 2);
  panel("plate", 0.552, 0.144, label("AGT 01", "#ffcc54", "#2f3035", "bold"))(
    0,
    0.567,
    2.789,
    Math.PI,
  );
  const shade = panel("jeepney shadow", 3.57, 6.83, (ctx, W, H) => {
    ctx.scale(W, H);
    const g = ctx.createRadialGradient(0.5, 0.5, 0.1, 0.5, 0.5, 0.5);
    g.addColorStop(0, "#321c22bd");
    g.addColorStop(0.58, "#301c2298");
    g.addColorStop(1, "#301c2200");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1, 1);
  })(0, 0.036, 0);
  shade.rotation.x = Math.PI / 2;
  const shadow = shade.material as StandardMaterial;
  shadow.diffuseTexture!.hasAlpha = true;
  shadow.useAlphaFromDiffuseTexture = true;
  shadow.emissiveTexture = null;
  shadow.emissiveColor = Color3.Black();
  return {
    root,
    rollWheels(metres: number) {
      for (const axle of pair) axle.rotation.x += metres / 0.46;
    },
  };
}
