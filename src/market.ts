import type { Scene } from "@babylonjs/core/scene";
import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { assemble } from "./assemble";
import { booths, type Visit } from "./browse";
import { signPainter, words, type Brush } from "./cafe";
import type { Clay, P3 } from "./clay";
import { backs, pasteCover, printComics, sheet } from "./comics";
import { bank } from "./land";
import {
  cast,
  forge,
  jeweller,
  pieces,
  silverMaterial,
  twinkles,
} from "./silver";
import { build } from "./mesh";
import { shelf } from "./shelf";
import { stalls } from "./sites";

// Goods of the comic stand and the jewelry stand, and the closer look at them.
const top = 0.84;
// Flat albums and thick little paperbacks.
const album = { w: 0.28, h: 0.37, d: 0.014 },
  pocket = { w: 0.23, h: 0.306, d: 0.042 };
const books = shelf.map(({ pocket: small }) => (small ? pocket : album));
// Own covers that lie in the folder right now, by file name.
const plain = (name: string) => name.normalize("NFC").toLowerCase();
const covers = new Map(
  Object.entries(
    import.meta.glob<string>(
      ["../eigene-comics/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}"],
      { eager: true, query: "?url", import: "default" },
    ),
  ).map(([path, url]) => [plain(path.split("/").pop()!), url]),
);
// Seen from the visitor: x to the right, y up, z away from her.
function place(scene: Scene, title: string) {
  const { x, z, side } = stalls.find((s) => s.title === title)!;
  const root = new TransformNode("Stand " + title, scene);
  root.position.set(x, bank(x, z) + top, z);
  root.rotation.y = -side * (Math.PI / 2);
  return root;
}

// Pictures cut out of the shared sheet.
type Corner = [number, number];
const cut = (cell: number): Corner[] => {
  const col = cell % sheet.columns,
    line = Math.floor(cell / sheet.columns);
  // Half a dot of margin keeps the neighbours out.
  const e = 0.0008;
  const u0 = col / sheet.columns + e,
    u1 = (col + 1) / sheet.columns - e,
    v0 = 1 - (line + 1) / sheet.rows + e,
    v1 = 1 - line / sheet.rows - e;
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
};
function printed(scene: Scene) {
  const map = new DynamicTexture(
    "Comics",
    { width: sheet.columns * sheet.width, height: sheet.rows * sheet.height },
    scene,
    true,
  );
  const ctx = map.getContext() as unknown as Brush;
  printComics(ctx);
  map.update();
  // Decode in parallel, then upload the entire atlas just once more.
  const files = new Set(shelf.map(({ image }) => image));
  const loading = [...files].map(async (image) => {
    if (!image) return;
    const url = covers.get(plain(image)),
      missing = () => console.warn("Coverbild fehlt oder ist defekt: " + image);
    if (!url) return missing();
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      return missing();
    }
    if (scene.isDisposed) return;
    shelf.forEach((comic, i) => {
      if (comic.image === image) pasteCover(ctx, i, img);
    });
    return true;
  });
  void Promise.all(loading).then((loaded) => {
    if (!scene.isDisposed && loaded.some(Boolean)) map.update();
  });
  map.anisotropicFilteringLevel = 8;
  const mat = new StandardMaterial("Comics", scene);
  mat.diffuseTexture = map;
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(0.4, 0.4, 0.4);
  return mat;
}
// Flat pictures in one mesh. Each has a middle, a size and two directions.
type Print = {
  cell: number;
  at: P3;
  w: number;
  h: number;
  tilt?: number;
  yaw?: number;
};
function prints(scene: Scene, mat: StandardMaterial, list: Print[]) {
  const data = new VertexData(),
    pos: number[] = [],
    uvs: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  for (const { cell, at, w, h, tilt = 0, yaw = 0 } of list) {
    const base = pos.length / 3,
      turn = Matrix.RotationYawPitchRoll(yaw, tilt, 0);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = Vector3.TransformCoordinates(
        new Vector3((sx * w) / 2, (sy * h) / 2, 0),
        turn,
      );
      pos.push(at[0] + p.x, at[1] + p.y, at[2] + p.z);
    }
    const n = Vector3.TransformNormal(new Vector3(0, 0, -1), turn);
    for (let i = 0; i < 4; i++) normals.push(n.x, n.y, n.z);
    for (const c of cut(cell)) uvs.push(...c);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  data.positions = pos;
  data.uvs = uvs;
  data.normals = normals;
  data.indices = indices;
  const mesh = new Mesh("Comics", scene);
  data.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  return mesh;
}

function comicStand(scene: Scene) {
  const root = place(scene, "Comics"),
    mat = printed(scene);
  const pictures: Print[] = [];
  // Albums lean in the boxes, unless there are only paperbacks.
  const all = shelf.map((_, i) => i),
    flat = all.filter((i) => !shelf[i].pocket),
    boxed = flat.length ? flat : all;
  assemble(
    scene,
    "Comicstand",
    (c) => {
      c.box("d8503c", 0, 0.008, 0, 2.76, 0.016, 1.4, { soft: 0 });
      c.box("d8503c", 0, -0.09, -0.695, 2.76, 0.2, 0.016, { soft: 0 });
      for (let i = 0; i < 23; i++)
        c.lathe(
          "f6c944",
          -1.32 + i * 0.12,
          -0.2,
          -0.708,
          0.12,
          0.09,
          0.012,
          (t) => [t, t * 2 - 1],
          { sides: 6, rings: 1 },
        );
      // Wooden boxes, comics leaning in rows like in a record shop.
      [-0.9, 0, 0.9].forEach((x, b) => {
        crate(c, x, 0.36);
        if (b === 2) return spines(c, x);
        for (const [k, s] of [
          [0, -0.17],
          [1, 0.17],
        ])
          for (let i = 0; i < 9; i++) {
            const z = 0.62 - i * 0.052,
              tilt = 0.2 + 0.02 * Math.sin(i * 4 + b);
            const cell = boxed[(b + k * 2 + i) % boxed.length];
            const width = album.w;
            const y = 0.235 + 0.008 * Math.sin(i * 7 + k);
            const at: P3 = [x + s + 0.006 * Math.sin(i * 5 + b), y, z];
            c.box(
              ["d8372c", "f2b51f", "1f6fa8", "c2412f"][cell % 4],
              ...at,
              width,
              album.h,
              0.012,
              { pitch: tilt, soft: 0 },
            );
            c.box(
              "fff6e4",
              at[0] + 0.004,
              at[1] + 0.001,
              at[2] + 0.004,
              width - 0.006,
              album.h,
              0.01,
              { pitch: tilt, soft: 0 },
            );
            // Only the first ones show more than their upper edge.
            pictures.push({
              cell,
              at: [
                at[0],
                at[1] + Math.sin(tilt) * 0.0066,
                at[2] - Math.cos(tilt) * 0.0066,
              ],
              w: width - 0.004,
              h: album.h - 0.004,
              tilt,
            });
          }
      });
      // Line with pegs under the canopy.
      c.beam("6b4a35", [-1.25, 1.33, 0.45], [1.25, 1.33, 0.45], 0.012);
      [-0.93, -0.47, 0.01, 0.49, 0.95].forEach((x, i) => {
        c.box("e9c48a", x - 0.09, 1.325, 0.44, 0.018, 0.06, 0.03, { soft: 0 });
        c.box("e9c48a", x + 0.09, 1.325, 0.44, 0.018, 0.06, 0.03, { soft: 0 });
        const cell = (i * 3 + 2) % shelf.length;
        const width = 0.37;
        const turn = 0.05 * Math.sin(i * 3);
        c.box("fff6e4", x, 1.09, 0.452, width, 0.49, 0.008, {
          yaw: turn,
          soft: 0,
        });
        pictures.push({
          cell,
          at: [x, 1.09, 0.446],
          w: width - 0.004,
          h: 0.486,
          yaw: turn,
        });
      });
    },
    root,
  );
  const wall = prints(scene, mat, pictures);
  wall.parent = root;
  wall.addLODLevel(60, null);
  const { panel } = signPainter(scene);
  for (const [x, text, price] of [
    [-0.45, "2 €", "das Stück"],
    [0.45, "5 €", "drei Stück"],
  ] as const) {
    const card = panel(
      "Preisschild " + text,
      [x, 0.12, -0.0],
      0.27,
      0.16,
      (g, w, h) => {
        g.fillStyle = "#f3e2bd";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#c23a2c";
        g.lineWidth = w * 0.03;
        g.strokeRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.06);
        g.fillStyle = "#c23a2c";
        words(
          g,
          text,
          w / 2,
          h * 0.38,
          w * 0.82,
          h * 0.34,
          "900 * Georgia,serif",
        );
        g.fillStyle = "#3b2b25";
        words(
          g,
          price,
          w / 2,
          h * 0.69,
          w * 0.78,
          h * 0.22,
          "italic 700 * Georgia,serif",
        );
      },
      [0.5, 0, 0],
      0.35,
    );
    card.unfreezeWorldMatrix();
    card.parent = root;
  }
  // Comics lying in front, ready to be picked up.
  const goods = booths[0].goods.map((good, cell) => {
    const book = books[cell];
    const item = assemble(
      scene,
      good.name,
      (c) => {
        c.box(
          "fff6e4",
          0.002,
          0,
          book.d * 0.5,
          book.w - 0.006,
          book.h - 0.008,
          book.d,
          { soft: 0 },
        );
        c.box("c23a2c", 0, 0, book.d * 1.1, book.w, book.h, 0.003, { soft: 0 });
        // Coloured spine on the left.
        c.box(
          "c23a2c",
          -book.w / 2 + 0.002,
          0,
          book.d * 0.55,
          0.005,
          book.h,
          book.d * 1.1,
          { soft: 0 },
        );
      },
      root,
    ).root;
    // The back shows up when she turns the comic round.
    const face = prints(scene, mat, [
      { cell, at: [0, 0, -0.001], w: book.w, h: book.h },
      {
        cell: shelf[cell].pocket ? backs.pocket : backs.album,
        at: [0, 0, book.d * 1.1 + 0.003],
        w: book.w,
        h: book.h,
        yaw: Math.PI,
      },
    ]);
    face.parent = item;
    face.addLODLevel(60, null);
    return { node: item };
  });
  return { root, goods };
}
// Paperbacks standing in two rows, their colourful spines towards her.
function spines(c: Clay, x: number) {
  const colors = ["5b3fa8", "c8372f", "2d7d55", "e08a1f", "2f7fb5", "d94f86"];
  for (const [line, z] of [0.2, 0.5].entries())
    for (let i = 0; i < 14; i++) {
      const color = colors[(i * 5 + line * 2 + (i >> 2)) % 6],
        px = x - 0.299 + i * 0.046,
        y = 0.045 + line * 0.1 + pocket.h / 2,
        front = z - pocket.w / 2;
      if (line) c.box("8f5f3a", px, 0.09, z, 0.046, 0.1, 0.24, { soft: 0 });
      c.box("fff6e4", px, y + 0.001, z + 0.003, 0.034, pocket.h, pocket.w, {
        soft: 0,
      });
      c.box(color, px, y, z, pocket.d, pocket.h - 0.004, pocket.w, {
        soft: 0.004,
      });
      // Label and number on the spine.
      c.box("fff6e4", px, y + 0.03, front - 0.001, 0.026, 0.07, 0.004, {
        soft: 0,
      });
      c.box("ffcb3d", px, y + 0.115, front - 0.001, 0.028, 0.028, 0.004, {
        soft: 0,
      });
    }
}
function crate(c: Clay, x: number, z: number) {
  const w = 0.7,
    d = 0.62,
    wood = "c08a55",
    pale = "d3a06a";
  c.box("8f5f3a", x, 0.026, z, w, 0.02, d, { soft: 0 });
  for (const s of [-1, 1]) {
    for (const [k, y] of [0.07, 0.155].entries()) {
      c.box(k ? pale : wood, x, y, z + (s * d) / 2, w, 0.07, 0.022, {
        soft: 0,
      });
      c.box(k ? wood : pale, x + (s * w) / 2, y, z, 0.022, 0.07, d, {
        soft: 0,
      });
    }
    for (const t of [-1, 1])
      c.box(
        "8f5f3a",
        x + (s * w) / 2 - s * 0.02,
        0.105,
        z + (t * d) / 2 - t * 0.02,
        0.03,
        0.19,
        0.03,
        { soft: 0 },
      );
  }
}

function silverStand(scene: Scene) {
  const root = place(scene, "Schmuck"),
    metal = silverMaterial(scene);
  const rest = forge();
  jeweller(rest);
  const parts = [
    cast(rest.s, scene, metal),
    ...build(rest.c, scene).map((p) => p.mesh as Mesh),
  ];
  for (const mesh of parts) {
    mesh.unfreezeWorldMatrix();
    mesh.parent = root;
  }
  // The many small links are only drawn from the market on.
  parts[0].addLODLevel(38, null);
  const goods = booths[1].goods.map((good, i) => {
    const node = new TransformNode(good.name, scene);
    node.parent = root;
    const own = forge();
    pieces[i](own);
    for (const mesh of [
      cast(own.s, scene, metal),
      ...build(own.c, scene).map((p) => p.mesh as Mesh),
    ]) {
      mesh.unfreezeWorldMatrix();
      mesh.parent = node;
      mesh.addLODLevel(38, null);
    }
    return { node };
  });
  const { panel } = signPainter(scene);
  const card = panel(
    "Silber 925",
    [0, 0.135, 0.105],
    0.34,
    0.1,
    (g, w, h) => {
      g.fillStyle = "#1c2340";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#cfd6dc";
      g.lineWidth = w * 0.014;
      g.strokeRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.06);
      g.fillStyle = "#eef2f5";
      words(
        g,
        "Silber · 925",
        w / 2,
        h * 0.53,
        w * 0.8,
        h * 0.52,
        "italic 700 * Georgia,serif",
      );
    },
    [0.25, 0, 0],
    0.35,
  );
  card.unfreezeWorldMatrix();
  card.parent = root;
  const shine = twinkles(scene, root, [
    [-0.92, 0.5, 0.4],
    [0, 0.48, 0.4],
    [0.92, 0.52, 0.4],
    [-0.42, 0.52, 0.42],
    [0.55, 0.52, 0.42],
    [-1.2, 0.14, -0.02],
    [-0.36, 0.14, 0],
    [0.45, 0.14, -0.02],
    [1.17, 0.14, 0],
    [-1.02, 0.25, 0.15],
    [0.3, 0.25, 0.15],
    [0.98, 0.25, 0.15],
    [-0.7, 0.07, -0.52],
    [0.2, 0.07, -0.55],
    [0.9, 0.07, -0.52],
  ]);
  return { root, goods, shine };
}

export function market(scene: Scene) {
  const paper = comicStand(scene),
    silver = silverStand(scene);
  const stands = { Comics: paper, Schmuck: silver };
  // How far each piece rises to show that it is chosen.
  const raise = new Map<TransformNode, number>();
  const held = new Vector3(),
    // Where her hands go, in the world.
    grip = { right: new Vector3(), left: new Vector3() };
  let time = 0;

  // Camera above the table, in the coordinates of the stand.
  const eye = (x: number) => new Vector3(x * 0.92, 0.93, -0.52),
    aim = (x: number) => new Vector3(x * 0.96, 0, -0.13);
  const focal = 0.8;

  function update(dt: number, visit: Visit | undefined, near: boolean) {
    time += dt;
    silver.shine(time, near ? 0.05 : 0);
    const seen = visit?.view();
    for (const booth of booths) {
      const { goods } = stands[booth.title],
        here = visit?.booth === booth ? seen : undefined;
      booth.goods.forEach((good, i) => {
        const { node } = goods[i];
        const chosen = here && here.index === i;
        const goal = chosen && here.here && !here.leaving ? 1 : 0;
        const up =
          (raise.get(node) ?? 0) +
          (goal - (raise.get(node) ?? 0)) * (1 - Math.exp(-9 * dt));
        raise.set(node, up);
        const lift = chosen ? here.lift : 0;
        const comics = booth.title === "Comics";
        // Lying on its back, the upper edge away from her.
        const lying = Math.PI / 2 - 0.34 * up,
          book = comics ? books[i] : album,
          low = comics ? 0.022 + book.d : 0.06;
        const at = new Vector3(
          good.x,
          low +
            up * (0.05 + 0.006 * Math.sin(time * 2.4)) +
            (comics ? Math.sin(0.34 * up) * book.h * 0.5 : 0),
          good.z,
        );
        const flat = Quaternion.RotationYawPitchRoll(good.yaw ?? 0, lying, 0);
        node.rotationQuaternion ??= new Quaternion();
        if (!lift) {
          node.position.copyFrom(at);
          node.rotationQuaternion.copyFrom(flat);
          return;
        }
        // Between the table and the camera, turned to face it.
        const from = eye(good.x),
          line = aim(good.x).subtract(from).normalize();
        const pitch = Math.asin(-line.y);
        const far = comics ? book.h * 1.54 : 0.4;
        const goalAt = from.add(line.scale(far));
        if (!comics) goalAt.y -= 0.015;
        if (!comics) goalAt.y += 0.006 * Math.sin(time * 1.9);
        Vector3.LerpToRef(at, goalAt, lift, held);
        const facing = Quaternion.RotationYawPitchRoll(here!.spin, 0, 0);
        const toEye = Quaternion.RotationYawPitchRoll(
          Math.atan2(line.x, line.z),
          pitch,
          0,
        );
        const turn = Quaternion.Slerp(flat, toEye.multiply(facing), lift);
        node.position.copyFrom(held);
        node.rotationQuaternion.copyFrom(turn);
      });
    }
    if (!visit || !seen) return;
    const { root } = stands[visit.booth.title];
    const good = visit.booth.goods[seen.index],
      comics = visit.booth.title === "Comics",
      book = comics ? books[seen.index] : album;
    // Resting on the edge of the table, reaching for the piece, holding it.
    const wide = comics ? book.w * 0.52 : 0.07;
    const spot = (s: number, out: Vector3) => {
      const rest = new Vector3(good.x + s * (s > 0 ? 0.17 : 0.24), 0.05, -0.56);
      if (s > 0) rest.addInPlaceFromFloats(-0.08, 0.02, 0.07);
      const hold = held.add(
        new Vector3(s * wide, comics ? -0.13 : -0.075, comics ? -0.11 : -0.05),
      );
      const both = comics || s > 0 ? seen.lift : 0;
      Vector3.LerpToRef(rest, hold, both, out);
      Vector3.TransformCoordinatesToRef(
        out,
        root.computeWorldMatrix(true),
        out,
      );
    };
    spot(1, grip.right);
    spot(-1, grip.left);
  }

  // Lean over the table and move both hands to their place. Runs after the
  // figure has taken its usual pose.
  function reach(
    hands: { right: TransformNode; left: TransformNode },
    amount: number,
  ) {
    reachTo(hands, grip, amount, 0.2);
  }

  const from = new Vector3(),
    to = new Vector3();
  // Glide from the usual view to the table, over her right shoulder.
  function look(camera: FreeCamera, visit: Visit) {
    const { near, index } = visit.view();
    if (!near) return;
    const { root } = stands[visit.booth.title];
    const x = (sight += (visit.booth.goods[index].x - sight) * ease);
    const world = root.computeWorldMatrix(true);
    Vector3.TransformCoordinatesToRef(eye(x), world, from);
    Vector3.TransformCoordinatesToRef(aim(x), world, to);
    const d = to.subtractInPlace(from),
      yaw = Math.atan2(d.x, d.z),
      pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
    // Come down early, then slip between her head and the canopy.
    const arc = Math.sin(Math.PI * near),
      fall = 1 - (1 - near) ** 2;
    camera.position.set(
      camera.position.x + (from.x - camera.position.x) * near,
      camera.position.y + (from.y - camera.position.y) * fall + 0.62 * arc,
      camera.position.z + (from.z - camera.position.z) * near + 0.5 * arc,
    );
    const turn = yaw - camera.rotation.y;
    camera.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * near;
    camera.rotation.x += (pitch - camera.rotation.x) * near;
    camera.fov += (focal - camera.fov) * near;
  }
  let sight = 0,
    ease = 1;
  return {
    update,
    reach,
    look(camera: FreeCamera, visit: Visit, dt: number) {
      ease = visit.view().near < 0.05 ? 1 : 1 - Math.exp(-5 * dt);
      look(camera, visit);
    },
    // Piece under the mouse, if any.
    at(
      camera: FreeCamera,
      visit: Visit,
      x: number,
      y: number,
      width: number,
      height: number,
    ) {
      const { root } = stands[visit.booth.title];
      const view = scene.getTransformMatrix(),
        port = camera.viewport.toGlobal(width, height);
      let best = -1,
        gap = width * 0.1;
      visit.booth.goods.forEach((good, i) => {
        const p = Vector3.Project(
          new Vector3(good.x, 0.05, good.z),
          root.getWorldMatrix(),
          view,
          port,
        );
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < gap) [gap, best] = [d, i];
      });
      return best;
    },
  };
}
export type Market = ReturnType<typeof market>;

// Leans the chest forward and moves the hands to points in the world.
export function reachTo(
  hands: { right: TransformNode; left: TransformNode },
  goals: { right?: Vector3; left?: Vector3 },
  amount: number,
  lean: number,
) {
  if (!amount) return;
  const chest = hands.right.parent!.parent!.parent as TransformNode;
  chest.rotation.x += lean * amount;
  const inverse = Matrix.Invert(chest.computeWorldMatrix(true));
  for (const [name, s] of [
    ["right", 1],
    ["left", -1],
  ] as const) {
    const at = goals[name];
    if (!at) continue;
    const hand = hands[name],
      elbow = hand.parent as TransformNode,
      shoulder = elbow.parent as TransformNode;
    const goal = Vector3.TransformCoordinates(at, inverse).subtractInPlace(
      shoulder.position,
    );
    const [lift, out, bent] = aimArm(goal, elbow.position, hand.position, s);
    shoulder.rotation.x += (lift - shoulder.rotation.x) * amount;
    shoulder.rotation.z += (out - shoulder.rotation.z) * amount;
    elbow.rotation.x += (bent - elbow.rotation.x) * amount;
  }
}

// Angles of shoulder and elbow that bring the hand closest to a point.
export function aimArm(
  goal: { x: number; y: number; z: number },
  upper: { x: number; y: number; z: number },
  lower: { x: number; y: number; z: number },
  s: number,
): [number, number, number] {
  const miss = ([lift, out, bent]: number[]) => {
    // Forearm around the elbow, then roll and pitch of the shoulder.
    const cb = Math.cos(bent),
      sb = Math.sin(bent);
    const x = upper.x + lower.x,
      y = upper.y + lower.y * cb - lower.z * sb,
      z = upper.z + lower.y * sb + lower.z * cb;
    const co = Math.cos(out),
      so = Math.sin(out);
    const x1 = x * co - y * so,
      y1 = x * so + y * co;
    const cl = Math.cos(lift),
      sl = Math.sin(lift);
    const y2 = y1 * cl - z * sl,
      z2 = y1 * sl + z * cl;
    return Math.hypot(x1 - goal.x, y2 - goal.y, z2 - goal.z);
  };
  const best = [-1, 0, -0.7],
    low = [-2.2, -0.9, -2.2],
    high = [0.6, 0.9, 0];
  // Elbows stay outside of the body.
  if (s > 0) low[1] = -0.6;
  else high[1] = 0.6;
  let error = miss(best);
  for (let step = 0.4; step > 0.004;) {
    let better = false;
    for (let k = 0; k < 3; k++)
      for (const d of [-step, step]) {
        const next = [...best];
        next[k] = Math.min(high[k], Math.max(low[k], next[k] + d));
        const e = miss(next);
        if (e < error - 1e-6) {
          best[k] = next[k];
          error = e;
          better = true;
        }
      }
    if (!better) step /= 2;
  }
  return best as [number, number, number];
}
