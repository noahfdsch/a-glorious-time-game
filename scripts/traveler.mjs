// Original faceted character. Generate a self-contained glTF binary with two clips.
import { writeFileSync } from "node:fs";
const gltf = {
  asset: {
    version: "2.0",
    generator: "a-glorious-time",
    copyright: "Original project placeholder",
  },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: "Traveler", children: [] }],
  meshes: [],
  materials: [],
  accessors: [],
  bufferViews: [],
  animations: [],
};
const chunks = [];
let size = 0;
function floats(data, width) {
  const values = new Float32Array(data);
  const bufferView =
    gltf.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: values.byteLength,
    }) - 1;
  size += values.byteLength;
  chunks.push(Buffer.from(values.buffer));
  const columns = Array.from({ length: width }, (_, i) =>
    data.filter((_, k) => k % width === i),
  );
  return (
    gltf.accessors.push({
      bufferView,
      componentType: 5126,
      count: data.length / width,
      type: width === 1 ? "SCALAR" : "VEC" + width,
      min: columns.map((c) => Math.min(...c)),
      max: columns.map((c) => Math.max(...c)),
    }) - 1
  );
}
const vertices = [],
  normals = [];
function point(i, j) {
  const lat = (j / 8 - 0.5) * Math.PI,
    a = (i * Math.PI) / 6;
  return [
    Math.cos(lat) * Math.cos(a),
    Math.sin(lat),
    Math.cos(lat) * Math.sin(a),
  ];
}
for (let i = 0; i < 12; i++)
  for (let j = 0; j < 8; j++) {
    const a = point(i, j),
      b = point(i + 1, j),
      c = point(i, j + 1),
      d = point(i + 1, j + 1);
    for (const tri of [
      [a, c, b],
      [b, c, d],
    ]) {
      const n = a.map((_, k) => tri.reduce((sum, p) => sum + p[k], 0));
      const len = Math.hypot(...n);
      for (const v of tri) {
        vertices.push(...v);
        normals.push(...n.map((x) => x / len));
      }
    }
  }
const attributes = {
  POSITION: floats(vertices, 3),
  NORMAL: floats(normals, 3),
};
const colors = new Map();
function part(name, color, translation, scale, parent = 0) {
  if (!colors.has(color)) {
    const rgb = color.match(/../g).map((s) => (parseInt(s, 16) / 255) ** 2.2);
    const material =
      gltf.materials.push({
        pbrMetallicRoughness: {
          baseColorFactor: [...rgb, 1],
          metallicFactor: 0,
          roughnessFactor: 1,
        },
      }) - 1;
    colors.set(
      color,
      gltf.meshes.push({ primitives: [{ attributes, material }] }) - 1,
    );
  }
  const id =
    gltf.nodes.push({
      name,
      translation,
      scale,
      mesh: colors.get(color),
      children: [],
    }) - 1;
  gltf.nodes[parent].children.push(id);
  return id;
}
const navy = "293750",
  red = "d55031",
  gold = "efaa42",
  hair = "4b2d29",
  skin = "efa67a";
part("Coat", gold, [0, 0.77, 0], [0.32, 0.42, 0.24]);
part("Head", skin, [0, 1.31, 0], [0.35, 0.35, 0.32]);
part("Hair", hair, [0, 1.36, -0.095], [0.38, 0.36, 0.33]);
part("Scarf", red, [0, 1.07, 0], [0.37, 0.13, 0.31]);
part("Cap", "ffcd64", [0, 1.59, 0], [0.4, 0.28, 0.4]);
part("Rib", gold, [0, 1.52, 0], [0.43, 0.115, 0.43]);
part("Pom", "fff3cf", [0, 1.88, 0], [0.11, 0.11, 0.11]);
part("Pack", "924932", [0, 0.78, -0.235], [0.26, 0.28, 0.145]);
part("Flap", "c86a3b", [0, 0.87, -0.27], [0.27, 0.15, 0.13]);
part("Clasp", "ffe198", [0, 0.8, -0.4], [0.045, 0.05, 0.016]);
const limbs = [];
for (const side of [-1, 1]) {
  part("Eye", navy, [side * 0.14, 1.3, 0.296], [0.035, 0.051, 0.02]);
  part("Lock", hair, [side * 0.32, 1.28, 0.09], [0.074, 0.15, 0.12]);
  for (const leg of [true, false]) {
    const id =
      gltf.nodes.push({
        name: leg ? "Hip" : "Shoulder",
        translation: [side * (leg ? 0.14 : 0.3), leg ? 0.57 : 0.95, 0],
        children: [],
      }) - 1;
    gltf.nodes[0].children.push(id);
    limbs.push([id, side * (leg ? 1 : -1)]);
    part(
      leg ? "Leg" : "Sleeve",
      leg ? navy : gold,
      [0, -0.18, 0],
      [0.114, 0.26, 0.12],
      id,
    );
    part(
      leg ? "Boot" : "Glove",
      leg ? hair : red,
      [0, leg ? -0.46 : -0.38, leg ? 0.05 : 0],
      [0.117, 0.112, leg ? 0.17 : 0.104],
      id,
    );
  }
}
for (const moving of [false, true]) {
  const clip = { name: moving ? "Walk" : "Idle", channels: [], samplers: [] };
  const keys = [0, 1, 2, 3, 4],
    input = floats(
      keys.map((k) => k * (moving ? 0.19 : 0.6)),
      1,
    );
  function channel(node, path, data, width) {
    const sampler =
      clip.samplers.push({ input, output: floats(data, width) }) - 1;
    clip.channels.push({ sampler, target: { node, path } });
  }
  channel(
    0,
    "translation",
    keys.flatMap((k) => [0, moving ? (k % 2) * 0.055 : k === 2 ? 0.024 : 0, 0]),
    3,
  );
  for (const [id, sign] of limbs) {
    const angles = keys.map(
      (k) => sign * Math.cos((k * Math.PI) / 2) * (moving ? 0.26 : 0.01),
    );
    channel(
      id,
      "rotation",
      angles.flatMap((a) => [Math.sin(a), 0, 0, Math.cos(a)]),
      4,
    );
  }
  gltf.animations.push(clip);
}
for (const node of gltf.nodes) if (!node.children.length) delete node.children;
gltf.buffers = [{ byteLength: size }];
const json = Buffer.from(JSON.stringify(gltf));
const pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
const length = json.length + pad.length;
const words = (...n) => Buffer.from(new Uint32Array(n).buffer);
writeFileSync(
  "assets/traveler.glb",
  Buffer.concat([
    words(0x46546c67, 2, 28 + length + size, length, 0x4e4f534a),
    json,
    pad,
    words(size, 0x004e4942),
    ...chunks,
  ]),
);
