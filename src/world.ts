import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { flitzo } from "./flitzo";
import { jeepney } from "./jeepney";
import { dressCottage } from "./cottage";
import { furnishHome } from "./home";
import { closet } from "./closet";
import { dressWorld, inHouse } from "./scenery";
import { growTrees } from "./trees";
import { covers } from "./camera";
import { projector } from "./projector";
import { dinghy } from "./boat";
import { grotto } from "./cave";
import { feeding } from "./feeding";
import { buffaloes } from "./buffalo";
import { waters } from "./water";
import { cafeSigns } from "./cafe";
import { nokomiSigns } from "./nokomi";
import { market } from "./market";
import { kitchen } from "./kitchen";
import { terrain } from "./terrain";
import { sites, shopSigns, slots } from "./sites";
import {
  bank,
  home,
  homeLayers,
  type HomeLayer,
  skyChange,
  sunrise,
  tower,
} from "./land";
import { coast, east } from "./coast";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";

export function world(
  scene: Scene,
  replacements: Partial<Record<keyof typeof slots, TransformNode>> = {},
  draft = false,
) {
  const ids = (Object.keys(slots) as (keyof typeof slots)[]).filter(
    (id) => replacements[id],
  );
  const places = sites(ids, draft);
  const { blocks, pieces, cameraBlocks, gardenTrees } = places;
  for (const id of ids) {
    const root = replacements[id]!;
    const { x, z, yaw, ANCHOR_UI_PROMPT } = slots[id];
    root.position.set(x, bank(x, z), z);
    root.rotationQuaternion = null;
    root.rotation.y = yaw;
    if (
      !root.getChildTransformNodes().some((n) => n.name === "ANCHOR_UI_PROMPT")
    ) {
      const anchor = new TransformNode("ANCHOR_UI_PROMPT", scene);
      anchor.parent = root;
      anchor.position.copyFromFloats(
        ANCHOR_UI_PROMPT[0],
        ANCHOR_UI_PROMPT[1],
        ANCHOR_UI_PROMPT[2],
      );
    }
  }
  terrain(scene, gardenTrees, draft ? places : undefined);
  growTrees(scene, gardenTrees);
  const ocean = coast(scene);
  const glow = new GlowLayer("lanterns", scene, {
    mainTextureRatio: 0.5,
    blurKernelSize: 38,
  });
  const lamps = [
    [4.55, 14.7],
    [6.1, 11.46],
  ].map(([x, z]) => {
    const light = new PointLight(
      "home-lamp",
      new Vector3(x, bank(x, z) + 2.75, z),
      scene,
    );
    light.diffuse = new Color3(1, 0.77, 0.49);
    light.range = 6.5;
    light.setEnabled(false);
    return light;
  });
  const lanternLights = [123, 135].map((z) => {
    const light = new PointLight(
      "lantern-" + z,
      new Vector3(180, bank(180, z) + 3.5, z),
      scene,
    );
    light.diffuse = new Color3(1, 0.12, 0.04);
    light.range = 9;
    return light;
  });
  function signFace(
    text: string,
    x: number,
    z: number,
    h: number,
    color: string,
    width: number,
    reverse = false,
  ) {
    const height = width > 4 ? 1.05 : 0.75;
    const panel = CreatePlane(text, { width, height }, scene);
    panel.position.set(x, bank(x, z) + h, z);
    if (x > 50)
      panel.rotation.y =
        x > 150 || text === "MOONCOVE COFFEE" ? -Math.PI / 2 : Math.PI / 2;
    if (reverse) panel.rotation.y += Math.PI;
    const sign = new DynamicTexture(
      text,
      { width: Math.round(width * 128), height: Math.round(height * 128) },
      scene,
      true,
    );
    const ctx = sign.getContext(),
      size = sign.getSize();
    ctx.fillStyle = "#" + color;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = "#ffe5aa";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, size.width - 12, size.height - 12);
    const font = Math.min(
      size.height * 0.66,
      (size.width * 1.35) / text.length,
    );
    sign.drawText(
      text,
      null,
      Math.round((size.height + font * 0.7) / 2),
      "bold " + Math.floor(font) + "px Arial",
      "#fff6d8",
      null,
    );
    const mat = new StandardMaterial(text, scene);
    mat.diffuseTexture = sign;
    mat.emissiveColor = new Color3(0.64, 0.64, 0.64);
    mat.specularColor = Color3.Black();
    panel.material = mat;
  }
  const opposite: Record<string, string> = { "↑": "↓", "→": "←", "↖": "↘" };
  if (draft) {
    cafeSigns(scene);
    nokomiSigns(scene);
  }
  for (const [text, x, z, h, color, width] of shopSigns) {
    // The draft has its own signs for these.
    if (draft && /^(COFFEE|NOKOMI|FLOHMARKT)$/.test(text)) continue;
    signFace(text, x, z, h, color, width);
    if (text !== "MOONCOVE COFFEE")
      signFace(
        text.replace(/[↑→↖]/g, (arrow) => opposite[arrow]),
        x,
        z,
        h,
        color,
        width,
        true,
      );
  }
  const batches = new Map<string, { color: string; meshes: Mesh[] }>();
  let seed = 312;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function shape(
    kind: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m =
      kind === "box"
        ? CreateBox(kind, {}, scene)
        : kind === "cone" || kind === "pyramid" || kind === "pond"
          ? CreateCylinder(
              kind,
              {
                diameterTop: kind === "pond" ? 1 : 0,
                diameterBottom: 1,
                height: 1,
                tessellation: kind === "pyramid" ? 4 : kind === "pond" ? 36 : 9,
              },
              scene,
            )
          : CreateIcoSphere(
              kind,
              draft
                ? { radius: 0.5, subdivisions: 3, flat: false }
                : { radius: 0.5, subdivisions: 1, flat: true },
              scene,
            );
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    return m;
  }
  const box = shape.bind(null, "box"),
    ball = shape.bind(null, "ball");

  const cutaways = new Map<HomeLayer, Mesh[]>();
  const optional = { park: [] as Mesh[], feed: [] as Mesh[] };
  for (const p of pieces) {
    if (draft && !inHouse(p)) continue;
    const part = shape(p.kind, p.x, p.base + p.h / 2, p.z, p.w, p.h, p.d);
    part.rotation.z = p.tilt;
    part.rotation.x = p.turn;
    part.rotation.y = p.yaw;
    // Keep static geometry local. Moving meshes never enter these batches.
    const key =
      (p.layer ?? p.slot ?? "") +
      "/" +
      p.color +
      "/" +
      Math.floor(p.x / 64) +
      "/" +
      Math.floor(p.z / 64);
    if (!batches.has(key)) batches.set(key, { color: p.color, meshes: [] });
    batches.get(key)!.meshes.push(part);
  }
  // Keep opaque walls in the glow depth pass so they hide distant lanterns.
  const lights = new Set<Mesh>();
  glow.customEmissiveColorSelector = (mesh, _, __, result) => {
    const mat = mesh.material;
    if (
      mesh instanceof Mesh &&
      lights.has(mesh) &&
      mat instanceof StandardMaterial
    ) {
      const { r, g, b } = mat.emissiveColor;
      result.set(r, g, b, 1);
    } else result.set(0, 0, 0, 1);
  };
  for (const [key, { color, meshes }] of batches) {
    const mat = new StandardMaterial(color, scene);
    mat.diffuseColor = Color3.FromHexString("#" + color);
    mat.specularColor = Color3.Black();
    const merged = Mesh.MergeMeshes(meshes, true, true)!;
    if (color === "ff2719" || color === "ffb448") {
      mat.emissiveColor = mat.diffuseColor.clone();
      lights.add(merged);
    }
    for (const group of ["park", "feed"] as const) {
      if (key.startsWith(group + "/")) {
        optional[group].push(merged);
        merged.setEnabled(false);
      }
    }
    if (
      color === "246788" ||
      color === "ffcf76" ||
      color === "bf6231" ||
      color === "a03e2a"
    ) {
      mat.emissiveColor = mat.diffuseColor.scale(
        color === "246788" ? 0.23 : 0.53,
      );
    }
    const layer = key.split("/")[0] as HomeLayer;
    if (["roof", "north", "south", "west", "east", "divider"].includes(layer)) {
      if (!cutaways.has(layer)) cutaways.set(layer, []);
      cutaways.get(layer)!.push(merged);
    }
    merged.material = mat;
    merged.freezeWorldMatrix();
  }

  batches.clear();
  if (draft) {
    const dressed = dressWorld(scene, places, inHouse);
    for (const mesh of dressed.lanterns) lights.add(mesh);
    for (const group of ["park", "feed"] as const) {
      optional[group] = dressed.optional(group);
      for (const mesh of optional[group]) mesh.setEnabled(false);
    }
  }
  furnishHome(scene, cutaways, draft);
  dressCottage(scene, cutaways, !!replacements["home.front"]);
  // The wardrobe belongs to the draft, where the figure can be changed.
  const wardrobe = draft ? closet(scene) : undefined;
  if (wardrobe) {
    cutaways.get("west")!.push(...(wardrobe.meshes as Mesh[]));
    blocks.push(wardrobe.block);
  }
  // Stagger the lights around the four legs and tapering spire.
  const glints = Array.from({ length: 8 }, (_, i) => {
    const parts: Mesh[] = [];
    for (let j = 0; j < 12; j++) {
      const y = 2 + (j * 8 + i) * 0.33;
      const r =
        y < 14 ? 5.45 - 0.23 * y : Math.max(0.35, 2.95 - 0.15 * (y - 13));
      const a = ((i + j * 3) * Math.PI) / 2 + Math.PI / 4;
      const x = tower.x + Math.sin(a) * r * (y < 14 ? 1.42 : 1);
      const z = tower.z + Math.cos(a) * r * (y < 14 ? 1.42 : 1);
      const size = j % 3 === 0 ? 0.85 : 0.57;
      parts.push(ball(x, bank(tower.x, tower.z) + y, z, size, size, size));
    }
    const mesh = Mesh.MergeMeshes(parts, true, true)!;
    const mat = new StandardMaterial("Paris lights", scene);
    mat.disableLighting = true;
    mat.fogEnabled = false;
    mesh.material = mat;
    lights.add(mesh);
    return { mesh, mat };
  });
  function makeRaft() {
    const root = new TransformNode("Boot", scene);
    function part(
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) {
      const m = box(x, y, z, w, h, d);
      const mat = new StandardMaterial(c, scene);
      mat.diffuseColor = Color3.FromHexString("#" + c);
      mat.specularColor = Color3.Black();
      m.material = mat;
      m.parent = root;
    }
    part("ffbc14", 0, 0.28, 0, 2.4, 0.48, 4);
    for (const s of [-1, 1]) part("ffc322", s * 1.05, 0.56, 0, 0.4, 0.5, 4);
    return root;
  }
  const { root: jeep, rollWheels } = jeepney(scene);
  const boat = draft ? dinghy(scene) : undefined;
  for (const mesh of boat?.lanterns ?? []) lights.add(mesh);
  const bike = draft ? flitzo(scene) : undefined;
  const raft = boat?.root ?? makeRaft();
  const flow = draft ? waters(scene) : undefined;
  const graze = draft ? buffaloes(scene) : undefined;
  const pond = draft ? feeding(scene) : undefined;
  const goods = draft ? market(scene) : undefined;
  const cook = draft ? kitchen(scene) : undefined;
  for (const mesh of cook?.lanterns ?? []) lights.add(mesh);
  // The evening at the end, set up on the lawn once the journey is complete.
  const cinema = draft ? projector(scene) : undefined;
  for (const mesh of cinema?.lanterns ?? []) lights.add(mesh);
  if (draft) grotto(scene);
  // The lantern at the prow lights the cave walls.
  const prow = draft
    ? new PointLight("prow", new Vector3(0, 1.9, 2.4), scene)
    : undefined;
  if (prow) {
    // It moves to the scooter for the ride through the night.
    prow.parent = raft;
    prow.diffuse = new Color3(1, 0.66, 0.36);
    prow.specular = Color3.Black();
    prow.range = 11;
    prow.setEnabled(false);
  }
  function headlight(on: boolean, strength: number) {
    if (!prow) return;
    prow.parent = on ? bike!.root : raft;
    prow.position.set(0, on ? 1.5 : 1.9, on ? 2.3 : 2.4);
    prow.intensity = on ? strength : 1;
    if (on) prow.setEnabled(true);
  }
  let afloat = false;
  const foam = new StandardMaterial("spray", scene);
  foam.emissiveColor = new Color3(0.64, 0.87, 0.94);
  const drops = Array.from({ length: 20 }, (_, i) => {
    const m = CreateIcoSphere(
      "drop",
      { subdivisions: 1, radius: 0.085 },
      scene,
    );
    m.parent = raft;
    m.setEnabled(false);
    m.material = foam;
    return { m, phase: (i * 0.618) % 1, side: i % 2 ? 1 : -1 };
  });
  let spraying = false;
  function spray(onboard: boolean, seconds: number) {
    const x = raft.position.x;
    afloat = onboard;
    prow?.setEnabled(onboard && x > 100 && x < 146);
    const active = onboard && x > 54 && x < 107;
    if (active !== spraying) {
      for (const { m } of drops) m.setEnabled(active);
      spraying = active;
    }
    if (!active) return;
    const splash = Math.exp(-((x - 72) ** 2) / 3);
    for (const { m, phase, side } of drops) {
      const t = (seconds * 1.9 + phase) % 1;
      const height =
        (0.42 + 0.48 * phase + (side < 0 ? splash : 0)) * 4 * t * (1 - t);
      m.position.set(
        side * (1.18 + t * 0.88),
        0.12 + height,
        2 - t * 4.5 + phase * 0.5,
      );
      m.scaling.set(1 - t * 0.7, 1.3 - t, 1.6 - t);
    }
  }
  const sky = CreateBox("sky", { size: 680 }, scene);
  sky.infiniteDistance = true;
  const shader = new ShaderMaterial(
    "sky",
    scene,
    {
      vertexSource: `precision highp float; attribute vec3 position; uniform mat4 worldViewProjection;
    varying vec3 v; void main(){v=position;gl_Position=worldViewProjection*vec4(position,1.);}`,
      fragmentSource: `precision highp float; varying vec3 v;
    uniform float before,after,progress,screenWidth;
    vec3 palette(float key, vec3 dir){
      float a=sqrt(clamp(dir.y*1.7,0.,1.));
      if(key>.95){
        vec3 violet=mix(vec3(.26,.12,.32),vec3(.014,.019,.105),a);
        float moon=distance(dir,normalize(vec3(-.25,.43,1.)));
        return violet+vec3(.69,.73,.85)*(1.-smoothstep(.038,.041,moon)+.15*exp(-moon*9.));
      }
      if(key>.75){
        float height=max(dir.y,0.);
        float sun=distance(dir,normalize(vec3(${east}.x,.088,${east}.y)));
        vec3 sky=mix(vec3(1.,.34,.14),vec3(.82,.028,.105),smoothstep(0.,.21,height));
        sky=mix(sky,vec3(.19,.035,.23),smoothstep(.12,.78,height));
        sky+=vec3(.26,.12,.015)*exp(-sun*4.);
        vec3 disk=mix(vec3(1.,.025,.006),vec3(1.,.21,.018),smoothstep(.015,.16,height));
        return mix(sky,disk,1.-smoothstep(.074,.077,sun));
      }
      vec3 color=key<.1?mix(vec3(1.,.89,.71),vec3(.27,.75,.91),a):
        key<.5?mix(vec3(.94,.97,1.),vec3(.045,.38,.86),a):mix(vec3(1.,.65,.43),vec3(.67,.23,.58),a);
      float sun=distance(dir,normalize(vec3(-.34,.32,1.)));
      return mix(color,vec3(1.,.94,.7),1.-smoothstep(.064,.069,sun))+.27*exp(-sun*7.);
    }
    void main(){
      vec3 dir=normalize(v);
      float x=gl_FragCoord.x/screenWidth;
      float phase=smoothstep(-.12,.12,progress*1.24-.12-(after<before?1.-x:x));
      gl_FragColor=vec4(mix(palette(before,dir),palette(after,dir),phase),1.);
    }`,
    },
    {
      attributes: ["position"],
      uniforms: [
        "worldViewProjection",
        "before",
        "after",
        "progress",
        "screenWidth",
      ],
    },
  );
  shader.backFaceCulling = false;
  sky.material = shader;
  const clouds = [0, 1].map((layer) => {
    const parts: Mesh[] = [];
    for (let i = 0; i < 22; i++) {
      const z = random() * 270 - 40,
        x = random() * 330 - 60;
      // Fuller, rounder banks in the draft.
      if (draft)
        for (let j = 0; j < 6; j++) {
          const mid = 1 - Math.abs(j - 2.5) / 3.4,
            s = 2.4 + mid * 3.4 + random();
          parts.push(
            ball(
              x + j * 1.9,
              35 + layer * 10 + mid * 0.9,
              z + random() * 2 - 1,
              s * 1.25,
              s * 0.8,
              s,
            ),
          );
        }
      else
        for (let j = 0; j < 4; j++)
          parts.push(
            ball(
              x + j * 2,
              35 + layer * 10 + random() * 1.7,
              z,
              6,
              2 + random() * 3,
              5,
            ),
          );
    }
    const group = Mesh.MergeMeshes(parts, true, true)!;
    const mat = new StandardMaterial("clouds", scene);
    mat.specularColor = Color3.Black();
    group.material = mat;
    return group;
  });
  let time = 0;
  const sweep = skyChange();
  function update(t: number, dt: number, enabled: boolean, athome = false) {
    const frame = sweep(t, dt);
    const weight = (key: number) =>
      (frame.from === key ? 1 - frame.progress : 0) +
      (frame.to === key ? frame.progress : 0);
    const night = weight(1),
      dawn = weight(sunrise);
    const evening = athome && cinema?.isUp();
    const shine = evening ? Math.max(night, 0.5) : night;
    glow.isEnabled = shine > 0.01;
    glints.forEach(({ mesh, mat }, i) => {
      mesh.setEnabled(night > 0.01);
      const flash = Math.pow(
        0.5 + 0.5 * Math.cos(time * (4.7 + i * 0.23) + i * 2.4),
        7,
      );
      const power = night * (0.45 + flash * 3);
      mat.emissiveColor.set(
        power,
        power * (0.54 + 0.39 * flash),
        power * (0.12 + 0.66 * flash),
      );
    });
    for (const light of lanternLights) light.intensity = night * 1.25;
    cinema?.lend(lanternLights, athome, night);
    glow.intensity = shine * 1.15;
    ocean(time, dawn, night);
    shader.setFloat("before", enabled ? frame.from : 0);
    shader.setFloat("after", enabled ? frame.to : 0);
    shader.setFloat("progress", frame.progress);
    shader.setFloat("screenWidth", scene.getEngine().getRenderWidth());
    if (enabled) time += dt;
    graze?.(time);
    flow?.(time, frame.t, dawn, night, {
      x: afloat ? raft.position.x : 0,
      z: raft.position.z,
      yaw: raft.rotation.y,
    });
    clouds.forEach((m, i) => {
      m.setEnabled(enabled);
      m.position.x = Math.sin(time * 0.026) * (i ? 24 : 11);
    });
    return { t: frame.t, night, dawn };
  }
  let initial = true;
  let settledOutside = false;
  function showHome(
    player: { x: number; z: number },
    camera: Vector3,
    inside: number,
    dt: number,
  ) {
    const outside =
      player.x < home.west - 6 ||
      player.x > home.east + 6 ||
      player.z < home.south - 6 ||
      player.z > home.north + 6;
    if (outside && settledOutside) return;
    settledOutside = outside;
    const hidden = homeLayers(player, camera);
    for (const light of lamps) {
      light.setEnabled(inside > 0);
      light.intensity = inside * 0.52;
    }
    for (const [layer, meshes] of cutaways) {
      const target = hidden.has(layer) ? 0 : 1;
      const previous = meshes[0].visibility;
      if (!initial && target === previous) continue;
      const step = dt * (target ? 4.8 : 10);
      const alpha =
        initial || outside
          ? target
          : previous + Math.max(-step, Math.min(step, target - previous));
      for (const mesh of meshes) {
        mesh.visibility = alpha;
        mesh.setEnabled(alpha > 0);
      }
    }
    replacements["home.front"]?.setEnabled(!hidden.has("south"));
    initial = false;
  }
  return {
    optional,
    blocks,
    parkBlocks: places.parkBlocks,
    cameraBlocks,
    cover: covers(places, places.overhead),
    jeep,
    rollWheels,
    raft,
    bike,
    headlight,
    update,
    spray,
    pond,
    goods,
    cook,
    cinema,
    showHome,
    wardrobe,
  };
}
