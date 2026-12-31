import type { Scene } from "@babylonjs/core/scene";
import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { PointLight } from "@babylonjs/core/Lights/pointLight";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { assemble } from "./assemble";
import type { Brush } from "./cafe";
import { lawn, mat, posts, screen, type Show } from "./cinema";
import type { Clay, P3 } from "./clay";
import { along } from "./food";
import { bank } from "./land";
import { frame, paintSlide, slides } from "./photos";

// Everything is drawn around the middle of the sofa: x to the right, y up from
// the grass, z towards the screen.
const wood = "8a5a38",
  dark = "5b3a27",
  light = "b98253",
  bulb = "ffb448";
const lens: P3 = [0, 0.74, 1.98];

function sofa(c: Clay) {
  // A woven mat below everything.
  c.box("d9b27a", 0, 0.012, 0.35, mat.w, 0.024, mat.d, { soft: 0 });
  for (let i = 0; i < 9; i++)
    c.box(
      ["b5483a", "2f7f78", "e0a03a"][i % 3],
      -1.76 + i * 0.44,
      0.026,
      0.35,
      0.12,
      0.006,
      2.5,
      { soft: 0 },
    );
  // Two pallets on top of each other.
  for (const y of [0.09, 0.25]) {
    for (let i = 0; i < 5; i++)
      c.box(
        i % 2 ? wood : light,
        0,
        y + 0.055,
        -0.4 + i * 0.19,
        2.66,
        0.035,
        0.16,
        { soft: 0.008 },
      );
    for (const x of [-1.2, 0, 1.2])
      c.box(dark, x, y, -0.02, 0.14, 0.09, 0.88, { soft: 0.008 });
  }
  for (const s of [-1, 0, 1]) {
    const x = s * 0.86;
    c.box("efe2cb", x, 0.4, -0.05, 0.84, 0.17, 0.72, { soft: 0.06 });
    c.box(
      ["2f7f78", "e3a83f", "b5483a"][s + 1],
      x,
      0.62,
      -0.37,
      0.74,
      0.34,
      0.16,
      { pitch: -0.2, soft: 0.07 },
    );
  }
  // A blanket over the free end.
  c.box("c9566a", 1.33, 0.36, 0.02, 0.05, 0.36, 0.6, { soft: 0.02 });
  c.box("c9566a", 1.2, 0.497, 0.02, 0.3, 0.03, 0.6, { soft: 0.012 });
  for (let i = 0; i < 9; i++)
    c.box("f4e6d2", 1.36, 0.16, -0.25 + i * 0.067, 0.02, 0.07, 0.02, {
      soft: 0,
    });
}

function crate(c: Clay) {
  const z = 1.85;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      c.box(
        i % 2 ? wood : light,
        0,
        0.12 + i * 0.18,
        z + s * 0.23,
        0.7,
        0.15,
        0.03,
        { soft: 0.006 },
      );
      c.box(
        i % 2 ? light : wood,
        s * 0.34,
        0.12 + i * 0.18,
        z,
        0.03,
        0.15,
        0.46,
        { soft: 0.006 },
      );
    }
    for (const t of [-1, 1])
      c.box(dark, s * 0.31, 0.29, z + t * 0.2, 0.05, 0.56, 0.05, { soft: 0 });
  }
  c.box(light, 0, 0.58, z, 0.74, 0.035, 0.52, { soft: 0.008 });
  // The projector: rounded body, vents, buttons and the lens in front.
  c.box("e8e6e1", 0, 0.735, z - 0.02, 0.36, 0.16, 0.27, { soft: 0.045 });
  c.box("cfccc6", 0, 0.818, z - 0.02, 0.27, 0.012, 0.18, { soft: 0.004 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      c.box(
        "55565c",
        s * 0.181,
        0.735,
        z - 0.1 + i * 0.035,
        0.006,
        0.09,
        0.014,
        { soft: 0 },
      );
    for (const t of [-1, 1])
      c.ball(
        "3a3b40",
        s * 0.13,
        0.645,
        z - 0.02 + t * 0.09,
        0.035,
        0.05,
        0.035,
      );
  }
  for (let i = 0; i < 3; i++)
    c.ball(
      i ? "8d8f95" : "3fae7a",
      -0.06 + i * 0.06,
      0.829,
      z - 0.07,
      0.028,
      0.014,
      0.028,
      { sides: 10, rings: 5 },
    );
  c.lathe(
    "2c2d32",
    0,
    lens[1],
    z + 0.13,
    0.125,
    0.07,
    0.125,
    along([
      [0, -1],
      [1, -1],
      [1, 0.8],
      [0.8, 1],
      [0.7, 0.4],
      [0, 0.4],
    ]),
    {
      pitch: Math.PI / 2,
      sides: 20,
      rings: 12,
      shade: 0.05,
    },
  );
  // The cable runs off through the grass.
  c.sweep(
    (t) => [
      0.14 + t * 1.7,
      0.66 * (1 - t) ** 4 + 0.03,
      z - 0.17 - 0.3 * Math.sin(t * 5),
    ],
    () => [0.012, 0.012],
    () => ["2c2d32", 1],
    { rings: 26, sides: 6, ref: [0, 0, 1] },
  );
}

function popcorn(c: Clay) {
  const [x, y, z] = [0.4, 0.49, 0.2];
  c.lathe(
    "c8453a",
    x,
    y + 0.07,
    z,
    0.27,
    0.14,
    0.27,
    along([
      [0, -1],
      [0.62, -1],
      [1, 1],
      [0.92, 1],
      [0.6, -0.6],
      [0, -0.6],
    ]),
    {
      sides: 20,
      rings: 14,
      paint: (_, a) => [
        Math.floor((a / (Math.PI * 2)) * 16) % 2 ? "f6ecdb" : "c8453a",
        1.04,
      ],
    },
  );
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 0.108 * Math.sqrt(((i * 0.618) % 1) + 0.02);
    c.ball(
      ["fff3d0", "ffe6a8", "fffaf0"][i % 3],
      x + Math.cos(a) * r,
      y + 0.135 + 0.04 * (1 - r / 0.11) + 0.012 * (i % 3),
      z + Math.sin(a) * r,
      0.042,
      0.036,
      0.04,
      { yaw: a, lump: 0.35, sides: 8, rings: 5 },
    );
  }
}

function canvas(c: Clay) {
  const { w, h, low, ahead: z } = screen,
    mid = low + h / 2;
  for (const s of [-1, 1]) {
    c.box(dark, s * (w / 2 + 0.2), 1.81, z, 0.09, 3.62, 0.09, { soft: 0.02 });
    // Ropes hold the posts.
    c.sweep(
      (t) => [
        s * (w / 2 + 0.2 + 0.55 * t),
        3.45 * (1 - t) + 0.05,
        z + 0.42 * t,
      ],
      () => [0.009, 0.009],
      () => ["efe2cb", 1],
      { rings: 2, sides: 5 },
    );
    c.box(dark, s * (w / 2 + 0.76), 0.08, z + 0.43, 0.05, 0.2, 0.05, {
      roll: s * 0.4,
      soft: 0,
    });
    for (const y of [low - 0.06, mid, low + h + 0.06])
      c.box("efe2cb", s * (w / 2 + 0.12), y, z - 0.01, 0.13, 0.016, 0.016, {
        soft: 0,
      });
  }
  c.box(dark, 0, 3.57, z, w + 0.62, 0.07, 0.07, { soft: 0.02 });
  // A white sheet with a dark border.
  c.box("2b2624", 0, mid, z, w + 0.18, h + 0.18, 0.024, { soft: 0 });
  c.box("f3eee4", 0, mid, z - 0.014, w, h, 0.01, { soft: 0 });
}

function garlands(c: Clay) {
  const top = posts.map(([x, z, h]): P3 => [x, h - 0.05, z]);
  for (const [x, z, h] of posts) {
    c.box(wood, x, h / 2, z, 0.075, h, 0.075, { soft: 0.015 });
    c.ball(light, x, h + 0.02, z, 0.12, 0.1, 0.12, { sides: 10, rings: 6 });
  }
  const string = (a: P3, b: P3, sag: number, count: number) => {
    const at = (t: number): P3 => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ];
    c.sweep(
      at,
      () => [0.01, 0.01],
      () => ["3b2c26", 1],
      {
        rings: 18,
        sides: 5,
        ref: [0.1, 1, 0.1],
      },
    );
    for (let i = 1; i < count; i++) {
      const [x, y, z] = at(i / count);
      c.box("3b2c26", x, y - 0.03, z, 0.028, 0.045, 0.028, { soft: 0 });
      c.ball(bulb, x, y - 0.085, z, 0.075, 0.095, 0.075, {
        sides: 10,
        rings: 7,
      });
    }
  };
  string(top[0], top[2], 0.42, 11);
  string(top[1], top[3], 0.42, 11);
  string(top[2], top[3], 0.26, 14);
}

// Candles in jars along the mat.
function candles(c: Clay) {
  for (const [x, z] of [
    [-1.75, 1.35],
    [1.78, 1.2],
    [-1.72, -0.55],
    [1.75, -0.62],
    [-2.15, 3.9],
    [2.2, 3.95],
  ]) {
    c.lathe(
      "cfe0dc",
      x,
      0.1,
      z,
      0.14,
      0.2,
      0.14,
      along([
        [0, -1],
        [0.9, -1],
        [1, -0.7],
        [1, 0.6],
        [0.8, 0.85],
        [0.86, 1],
      ]),
      { sides: 14, rings: 10 },
    );
    c.ball(bulb, x, 0.225, z, 0.05, 0.09, 0.05, { sides: 8, rings: 6 });
  }
}

export function projector(scene: Scene) {
  const y = bank(lawn.x, lawn.z);
  const { root, lanterns } = assemble(scene, "Filmabend", (c) => {
    sofa(c);
    crate(c);
    popcorn(c);
    canvas(c);
    garlands(c);
    candles(c);
  });
  root.position.set(lawn.x, y, lawn.z);
  const middle = screen.low + screen.h / 2;

  // The picture ignores the light and the haze of the world, photos keep
  // their own colours.
  const sheet = CreatePlane(
    "Leinwand",
    { width: screen.w, height: screen.h },
    scene,
  );
  sheet.parent = root;
  sheet.position.set(0, middle, screen.ahead - 0.024);
  const picture = new ShaderMaterial(
    "Leinwand",
    scene,
    {
      vertexSource: `precision highp float; attribute vec3 position; attribute vec2 uv;
    uniform mat4 worldViewProjection; varying vec2 v;
    void main(){v=uv;gl_Position=worldViewProjection*vec4(position,1.);}`,
      fragmentSource: `precision highp float; varying vec2 v;
    uniform sampler2D before,after; uniform float blend,light,time; uniform vec2 zoom;
    vec3 look(sampler2D map,float z){return texture2D(map,(v-.5)/z+.5).rgb;}
    void main(){
      vec3 c=mix(look(before,zoom.x),look(after,zoom.y),blend);
      vec2 q=v-.5;
      c*=1.-.32*dot(q,q);
      c*=.992+.008*sin(time*43.);
      gl_FragColor=vec4(mix(vec3(.17,.16,.2),c,light),1.);
    }`,
    },
    {
      attributes: ["position", "uv"],
      uniforms: ["worldViewProjection", "blend", "light", "time", "zoom"],
      samplers: ["before", "after"],
    },
  );
  // Edges of the facade right behind must not shine through as thin lines.
  picture.zOffsetUnits = -2000;
  sheet.material = picture;
  sheet.isPickable = false;

  // The cone of light from the lens to the four corners.
  const beam = new Mesh("Lichtkegel", scene);
  const corners: P3[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => [
    (a * screen.w) / 2,
    middle + (b * screen.h) / 2,
    screen.ahead - 0.04,
  ]);
  const data = new VertexData(),
    positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % 4],
      first = positions.length / 3;
    positions.push(...lens, ...corner, ...next);
    colors.push(1, 1, 1, 1, 1, 1, 1, 0.12, 1, 1, 1, 0.12);
    indices.push(first, first + 1, first + 2);
  });
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  data.applyToMesh(beam);
  const haze = new StandardMaterial("Lichtkegel", scene);
  haze.disableLighting = true;
  haze.backFaceCulling = false;
  haze.disableDepthWrite = true;
  haze.fogEnabled = false;
  haze.specularColor = Color3.Black();
  beam.material = haze;
  beam.hasVertexAlpha = true;
  beam.parent = root;
  beam.isPickable = false;
  const spark = CreateSphere("Linse", { diameter: 0.075, segments: 10 }, scene);
  const shine = new StandardMaterial("Linse", scene);
  shine.disableLighting = true;
  shine.fogEnabled = false;
  spark.material = shine;
  spark.parent = root;
  spark.position.set(...lens);

  // Only the slides around the current one are kept.
  const ready = new Map<number, { map: DynamicTexture; tone: Color3 }>();
  function slide(i: number) {
    let entry = ready.get(i);
    if (entry) return entry;
    const map = new DynamicTexture(
      "Bild " + i,
      { width: frame.w, height: frame.h },
      scene,
      true,
    );
    map.anisotropicFilteringLevel = 8;
    entry = { map, tone: new Color3(0.3, 0.26, 0.3) };
    ready.set(i, entry);
    const { tone } = entry;
    const g = map.getContext() as unknown as Brush;
    void paintSlide(g, i).then(() => {
      if (scene.isDisposed || ready.get(i)?.map !== map) return;
      map.update();
      // Its average colour lights the lawn.
      const dot = document.createElement("canvas");
      dot.width = dot.height = 1;
      const one = dot.getContext("2d", { willReadFrequently: true })!;
      one.drawImage(g.canvas, 0, 0, 1, 1);
      const [r, gr, b] = one.getImageData(0, 0, 1, 1).data;
      tone.set(r / 255, gr / 255, b / 255);
    });
    return entry;
  }

  let up = false,
    near = 0,
    push = 0,
    clock = 0,
    shining = 0;
  const color = new Color3(0.3, 0.26, 0.3);
  const zoom = new Vector2(1, 1);
  const set = (on: boolean) => {
    up = on;
    root.setEnabled(on);
    if (on) slide(0);
  };
  set(false);
  function update(dt: number, film: Show | undefined) {
    if (!up) return;
    clock += dt;
    const v = film?.view();
    shining = v?.light ?? Math.max(0, shining - dt * 2.5);
    for (const mesh of [sheet, beam, spark]) mesh.setEnabled(shining > 0.002);
    if (v) {
      for (const [i, { map }] of ready)
        if (i !== v.before?.index && Math.abs(i - v.index) > 1 && i) {
          map.dispose();
          ready.delete(i);
        }
      const now = slide(v.index);
      if (v.index + 1 < slides.length) slide(v.index + 1);
      const old = v.before ? slide(v.before.index) : now;
      picture.setTexture("before", old.map);
      picture.setTexture("after", now.map);
      picture.setFloat("blend", v.blend);
      // Barely noticeable movement towards the picture.
      zoom.set(
        1 + 0.006 * Math.min(8, v.before?.shown ?? 0),
        1 + 0.006 * Math.min(8, v.shown),
      );
      picture.setVector2("zoom", zoom);
      Color3.LerpToRef(old.tone, now.tone, v.blend, color);
    }
    picture.setFloat("light", shining);
    picture.setFloat("time", clock);
    const flicker = shining * (0.97 + 0.03 * Math.sin(clock * 31));
    const mean = 0.35 + 0.65 * color.toLuminance();
    haze.emissiveColor.set(
      0.55 + 0.45 * color.r,
      0.55 + 0.45 * color.g,
      0.55 + 0.45 * color.b,
    );
    // From behind the lens the cone would only veil the photos.
    haze.alpha = 0.32 * flicker * mean * (1 - 0.85 * push);
    shine.emissiveColor.set(flicker, flicker, 0.96 * flicker);
  }
  // The two lights of Hội An are far away while she is at home, so they help
  // out here: warm ones from the garlands, coloured ones from the screen.
  const borrowed: {
    light: PointLight;
    at: Vector3;
    color: Color3;
    range: number;
  }[] = [];
  function lend(lights: PointLight[], home: boolean, night: number) {
    if (!up || !home) {
      for (const { light, at, color, range } of borrowed.splice(0)) {
        light.position.copyFrom(at);
        light.diffuse.copyFrom(color);
        light.range = range;
      }
      return;
    }
    if (!borrowed.length)
      for (const light of lights)
        borrowed.push({
          light,
          at: light.position.clone(),
          color: light.diffuse.clone(),
          range: light.range,
        });
    const [warm, cool] = lights;
    warm.position.set(lawn.x + 0.5, y + 2.6, lawn.z - 1.7);
    warm.diffuse.set(1, 0.62, 0.28);
    warm.range = 9;
    warm.intensity = 0.35 + 0.8 * night - 0.35 * shining;
    cool.position.set(lawn.x, y + 2.1, lawn.z + screen.ahead - 1.1);
    cool.diffuse.set(0.35 + color.r, 0.35 + color.g, 0.35 + color.b);
    cool.range = 8;
    cool.intensity = 0.75 * shining;
  }
  // First the whole garden from beside the sofa, then slowly behind the two
  // until the picture stands large above their heads.
  function look(camera: FreeCamera, film: Show | undefined, dt: number) {
    near = Math.min(1, Math.max(0, near + dt / (film ? 1.8 : -0.9)));
    // No flight across the whole map after a jump to another place.
    if (
      !film &&
      Math.hypot(camera.position.x - lawn.x, camera.position.z - lawn.z) > 14
    )
      near = 0;
    if (!near) {
      push = 0;
      return;
    }
    const ease = (t: number) => t * t * (3 - 2 * t);
    if (film) push = Math.min(1, push + (film.view().time > 3 ? dt / 5.5 : 0));
    const k = ease(push),
      t = ease(near);
    const back = 2.75,
      eye = 2.5,
      far = screen.ahead + back;
    // Upper and lower edge of the final view, seen from the camera. In a
    // narrow window the width of the screen decides.
    const top = Math.atan((screen.low + screen.h + 0.16 - eye) / far),
      bottom = Math.atan((1.44 - eye) / back);
    const aspect = camera.getEngine().getAspectRatio(camera);
    const open = Math.max(
      top - bottom,
      2 * Math.atan(screen.w / 1.86 / far / aspect),
    );
    const place = new Vector3(
        lawn.x + 1.35 * (1 - k),
        y + 2.3 + (eye - 2.3) * k,
        lawn.z - 3.5 + (3.5 - back) * k,
      ),
      aim = new Vector3(
        lawn.x,
        y + 1.75 + (eye + far * Math.tan(top - open / 2) - 1.75) * k,
        lawn.z + screen.ahead * (0.75 + 0.25 * k),
      );
    const from = camera.position.clone(),
      ahead = camera.getDirection(Vector3.Forward());
    const seen = from.add(ahead.scale(Vector3.Distance(from, aim)));
    camera.position = Vector3.Lerp(from, place, t);
    camera.setTarget(Vector3.Lerp(seen, aim, t));
    camera.fov += (0.86 + (open - 0.86) * k - camera.fov) * t;
  }
  return { lanterns, set, isUp: () => up, update, lend, look };
}
