import "./style.css";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF/2.0/glTFLoader";
import "@babylonjs/loaders/glTF/glTFFileLoader";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import model from "../assets/traveler.glb?url";
import { world } from "./world";
import { start, clamp, walk, type Point } from "./motion";
import { clear, glide } from "./camera";
import {
  ground,
  homeBlend,
  home,
  surface,
  lightAt,
  sunHeading,
  loungerAhead,
  loungerGap,
  nearLounger,
  lookout,
  sunrise,
  nearGlobe,
  mooncove,
  region,
  beachStop,
  farewellPose,
  farewellTime,
  rides,
  ridePose,
  jetty,
  type climbPose,
  raftFloor,
  type Ride,
} from "./land";
import { atlas } from "./atlas";
import { skin, type Anchor } from "./skin";
import { measure } from "./measure";
import { companion, joy, nearestStand, type Trick } from "./companion";
import { editor } from "./editor";
import { recall } from "./wardrobe";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { georgeView } from "./george";
import { pugView, type PugPose } from "./pug";
import { assemble } from "./assemble";
import { traveler } from "./figure";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { feedingTime, pondCenter } from "./feeding";
import { ambience } from "./ambience";
import { gift } from "./gift";
import { read, write } from "./diary";
import { steady } from "./relief";
import { barSeat } from "./cafe";
import {
  filmBlocks,
  filmExit,
  filmSeat,
  journey,
  lawn,
  nearFilm,
  show,
  type Show,
} from "./cinema";
import { slides } from "./photos";
import { corner } from "./sites";
import { brim, helmet, middle, pillion } from "./flitzo";
import { boothOf, browse, type Visit } from "./browse";
import {
  dine,
  isDrink,
  kitchenOf,
  lunch,
  type Lunch,
  type Meal,
  type Portion,
} from "./meal";
import { arrival, arrived, closetPlace, closetSpot, standing } from "./arrival";

const canvas = document.querySelector("canvas")!;
const message = document.querySelector("#message")!;
const place = document.querySelector("#place")!;
const sky = document.querySelector<HTMLInputElement>("#sky")!;
const metrics = document.querySelector<HTMLButtonElement>("#metrics")!;
const panel = document.querySelector("aside")!;
metrics.onclick = () => {
  panel.hidden = !panel.hidden;
  metrics.setAttribute("aria-expanded", String(!panel.hidden));
};
async function run() {
  if (!canvas.getContext("webgl2", { antialias: true }))
    throw Error(
      "Für diese Strecke wird WebGL 2 benötigt. Bitte die Grafikbeschleunigung prüfen.",
    );
  const engine = new Engine(canvas, true);
  if (engine.webGLVersion !== 2)
    throw Error("WebGL 2 konnte nicht gestartet werden.");
  const scene = new Scene(engine);
  const camera = new FreeCamera("view", new Vector3(0, 3, -6), scene);
  camera.minZ = 0.035;
  // Half the original focal length, with a shorter boom to keep the traveler readable.
  const normalFov = 0.94;
  const wideFov = 2 * Math.atan(Math.tan(normalFov / 2) / 0.5);
  camera.fov = wideFov;
  const followDistance = 4.1,
    jeepDistance = 7.25;
  const initialPitch = 0.29;
  const ambient = new HemisphericLight("ambient", Vector3.Up(), scene);
  ambient.groundColor = new Color3(0.64, 0.5, 0.46);
  ambient.intensity = 0.78;
  const sun = new DirectionalLight("sun", new Vector3(0.65, -1, 0.38), scene);
  sun.intensity = 0.44;
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 42;
  scene.fogEnd = 196;
  // The previous look stays available with ?stil=bisher.
  const draft =
    (new URLSearchParams(location.search).get("stil") ??
      document.documentElement.dataset.stil) !== "bisher";
  const level = world(scene, {}, draft);
  const dog = companion([
    ...level.blocks,
    ...level.parkBlocks,
    ...(level.cinema ? filmBlocks : []),
  ]);
  const {
    draw: drawGeorge,
    root: georgeRoot,
  }: {
    draw: (
      pose: PugPose,
      floor?: number,
      sitting?: boolean,
      lying?: boolean,
    ) => void;
    root: TransformNode;
  } = draft ? pugView(scene) : georgeView(scene);
  const hint = document.querySelector<HTMLElement>("#stall")!;
  const tip = document.querySelector<HTMLElement>("#george-tip")!;
  let tipSeconds = 6;
  let inspecting: ReturnType<typeof nearestStand> | undefined;
  // A closer look at the comics or the jewelry.
  let visit: Visit | undefined;
  const browsing = () => !!visit && !visit.view().leaving;
  // A meal at a stand, and the snack she carries on her walk.
  let meal: Meal | undefined, snack: Portion | undefined;
  // The menu and the noodles at the window in Nokomi.
  let noodles: Lunch | undefined;
  const dining = () => !!meal && !meal.view().leaving;
  // Whatever holds her in front of a stand.
  const atTable = () =>
    visit && browsing() ? visit : meal && dining() ? meal : undefined;
  // The last step from the boat onto the jetty, and where the boat lies.
  let ashore:
    { from: Point; floor: number; seat: number; t: number } | undefined;
  let moored: { x: number; z: number; yaw: number; floor: number } | undefined;
  const cup = CreateCylinder(
    "Latte macchiato",
    { height: 0.22, diameterTop: 0.16, diameterBottom: 0.12 },
    scene,
  );
  const cupMat = new StandardMaterial("coffee", scene);
  cupMat.diffuseColor = Color3.FromHexString("#fff1cc");
  cup.material = cupMat;
  const lid = CreateCylinder("lid", { height: 0.035, diameter: 0.18 }, scene);
  lid.parent = cup;
  lid.position.y = 0.12;
  lid.material = new StandardMaterial("cup lid", scene);
  (lid.material as StandardMaterial).diffuseColor =
    Color3.FromHexString("#573729");
  let coffee = false;
  const result = await ImportMeshAsync(model, scene);
  // The draft has its own figure with a skeleton instead of the model file.
  const look0 = recall();
  const figure = draft ? traveler(scene, look0) : undefined;
  const dressing = figure ? editor(look0, figure.wear) : undefined;
  if (figure) result.meshes[0].setEnabled(false);
  const hero: TransformNode = figure?.root ?? result.meshes[0];
  const modelScale = hero.scaling.clone();
  const clips = result.animationGroups;
  clips.forEach((c) => c.stop());
  const idle =
    clips.find((c) => c.name === "idle") ??
    clips.find((c) => c.name === "Idle");
  const moving =
    clips.find((c) => c.name === "walk") ??
    clips.find((c) => c.name === "Walk");
  if (!idle || !moving) throw Error("Die Animationen fehlen.");
  const shadow = CreateCylinder(
    "shadow",
    { height: 0.008, diameter: 1.04 },
    scene,
  );
  const shade = new StandardMaterial("shade", scene);
  shade.diffuseColor = Color3.FromHexString("#4c3630");
  shade.specularColor = Color3.Black();
  shade.alpha = 0.27;
  shadow.material = shade;
  const probe = new URLSearchParams(location.search).has("probe");
  let waiting = !probe,
    greetingTime = 0,
    feedTime = 0;
  let p = waiting ? { x: 4.12, z: 14 } : start(),
    boatOffset = 0,
    boatPitch = 0.16,
    boatHeading = 0,
    yaw = waiting ? Math.PI / 2 : 0,
    pitch = initialPitch,
    distance = waiting ? 7.7 : followDistance,
    facing = waiting ? -Math.PI / 2 : 0;
  let active = idle;
  idle.start(true);
  const keys = new Set<string>();
  const seats: {
    x: number;
    z: number;
    yaw: number;
    dog: Point;
    label: string;
    raise?: number;
  }[] = [
    {
      x: -5.85,
      z: 72.32,
      yaw: Math.PI,
      dog: { x: -6.8, z: 72.3 },
      label: "Latte macchiato holen",
    },
    draft
      ? {
          ...corner.seat,
          yaw: Math.PI,
          dog: { x: 3.6, z: 87.75 },
          label: "Ans Fenster setzen",
          raise: corner.top - 0.78,
        }
      : {
          x: 7,
          z: 85.28,
          yaw: Math.PI,
          dog: { x: 6.14, z: 85.46 },
          label: "Ramen am Fenster essen",
        },
  ];
  if (draft) seats.push(barSeat);
  let seated: (typeof seats)[number] | undefined;
  // The evening at home at the end of the journey.
  const diary = read();
  const travels = journey(diary.seen);
  let film: Show | undefined,
    watched = diary.watched;
  const note = () => write({ seen: travels.seen(), watched });
  function setUpFilm() {
    if (!level.cinema || level.cinema.isUp()) return;
    level.cinema.set(true);
    level.blocks.push(...filmBlocks);
    level.cameraBlocks.push(
      ...filmBlocks.map((b) => ({ ...b, base: ground(b.x, b.z) })),
    );
  }
  const nearSeat = () =>
    (level.cinema?.isUp() && nearFilm(p) ? filmSeat : undefined) ??
    (draft && Math.hypot(p.x - barSeat.x, p.z - barSeat.z) < 2.1
      ? barSeat
      : undefined) ??
    seats
      .slice(0, 2)
      .find(
        (s, i) =>
          Math.hypot(p.x - s.x, p.z - s.z) < (i ? 3.4 : 3.5) &&
          (i ? p.z > 83.4 && p.z < 89 && p.x > 2 : p.z < 72.4),
      );
  const atCloset = () =>
    !!dressing &&
    !waiting &&
    Math.hypot(p.x - closetSpot.x, p.z - closetSpot.z) < 1.15;
  const pier = () => Math.hypot(p.x - 39, p.z - 155) < 3.2;
  const paris = document.querySelector<HTMLButtonElement>("#paris")!;
  // C with the small park is the standard, B leaves the terrace open.
  let park = false;
  paris.onclick = () => {
    park = !park;
    const { blocks, parkBlocks } = level;
    if (park) blocks.push(...parkBlocks);
    else blocks.splice(blocks.indexOf(parkBlocks[0]), parkBlocks.length);
    paris.textContent = park ? "Paris C" : "Paris B";
    level.optional.park.forEach((m) => m.setEnabled(park));
  };
  paris.click();
  // Two bodies for the shawarma at the flea market, to choose from.
  const sha = level.cook?.shawarma;
  if (sha) {
    const button = document.querySelector<HTMLButtonElement>("#shawarma")!;
    const show = (kind: "stand" | "truck") => {
      sha.show(kind);
      button.textContent =
        kind === "truck" ? "Shawarma Foodtruck" : "Shawarma Stand";
    };
    button.hidden = false;
    button.onclick = () => show(sha.kind() === "stand" ? "truck" : "stand");
    show(/[?&]shawarma=stand/.test(location.search) ? "stand" : "truck");
  }
  if (level.cinema) {
    const button = document.querySelector<HTMLButtonElement>("#film")!;
    button.hidden = false;
    button.onclick = () => {
      setUpFilm();
      jump({ x: lawn.x - 0.3, z: lawn.z - 1.7 });
    };
    if (!gift && new URLSearchParams(location.search).has("filmabend"))
      setUpFilm();
  }
  let resting: ReturnType<typeof nearLounger>;
  // On her way to a sun lounger further off.
  let heading: { chair: NonNullable<typeof resting>; time: number } | undefined;
  const lieDown = (chair: NonNullable<typeof resting>) => {
    resting = chair;
    heading = undefined;
    keys.clear();
    yaw = sunHeading;
    pitch = 0.21;
  };
  // Keep the legs horizontal while the upper body follows the backrest.
  const hips = hero.getChildTransformNodes().filter((n) => n.name === "Hip");
  const shoulders = hero
    .getChildTransformNodes()
    .filter((n) => n.name === "Shoulder");
  const glove =
    figure?.hand ??
    shoulders[0].getChildMeshes().find((m) => m.name.startsWith("Glove"));
  // Paper bag with oats, maize and peas in the left hand.
  const bag = level.pond
    ? assemble(
        scene,
        "Futtertüte",
        (c) => {
          c.lathe("e8c48e", 0, 0, 0, 0.26, 0.3, 0.2, (t) => [
            0.8 + 0.2 * t,
            t * 2 - 1,
          ]);
          c.box("d9654a", 0, 0.01, 0.092, 0.12, 0.1, 0.02, { soft: 0 });
          for (let i = 0; i < 9; i++)
            c.ball(
              ["f6d99a", "ffc83c", "9ccb4e"][i % 3],
              Math.cos(i * 2.4) * 0.07,
              0.15,
              Math.sin(i * 2.4) * 0.05,
              0.07,
              0.06,
              0.07,
            );
        },
        figure?.left ?? shoulders[1],
      ).root
    : undefined;
  bag?.position.set(0, figure ? -0.1 : -0.43, 0.1);
  bag?.setEnabled(false);
  let feedView = 0,
    closeUp = 0,
    // How close the camera leans in on a command and the squat for the paw.
    attention = 0,
    squat = 0,
    greeted = false;
  let climb: ReturnType<typeof climbPose> | undefined;
  let stepPhase = 0;
  scene.onAfterAnimationsObservable.add(() => {
    if (figure) return;
    if (climb && climb.blend > 0) {
      const { cycle, blend } = climb;
      for (const [joints, rest, swing] of [
        [shoulders, -2.05, -0.62],
        [hips, -0.56, 0.44],
      ] as const) {
        joints.forEach((joint, i) => {
          const angle =
            (rest + swing * (i === 0 ? 1 : -1) * Math.sin(cycle)) * blend;
          joint.rotationQuaternion?.set(
            Math.sin(angle / 2),
            0,
            0,
            Math.cos(angle / 2),
          );
        });
      }
      return;
    }
    const toss = level.pond?.pose();
    if (toss && toss.blend > 0 && !ride && !resting && !seated) {
      const lift = -0.95 * toss.blend;
      bag?.rotation.set(-lift, 0, 0);
      [toss.arm * toss.blend, lift].forEach((angle, i) =>
        shoulders[i].rotationQuaternion?.set(
          Math.sin(angle / 2),
          0,
          0,
          Math.cos(angle / 2),
        ),
      );
      return;
    }
    const afloat = draft && ride?.name === "Boot";
    if (!resting && !seated && !afloat && ride !== rides[0]) return;
    const angle = resting?.angle ?? Math.PI / 2;
    for (const hip of hips)
      hip.rotationQuaternion?.set(
        -Math.sin(angle / 2),
        0,
        0,
        Math.cos(angle / 2),
      );
  });
  const moods = document.querySelector<HTMLElement>("#moods")!;
  const options = [
    ["Morgen", 0],
    ["Nachmittag", 0.27],
    ["Abend", 0.64],
    ["Sonnenaufgang", sunrise],
    ["Nacht", 1],
    ["Automatisch", undefined],
  ] as const;
  // A sky chosen at the lookout stays on the whole map until she chooses
  // again. Without a choice every region brings its own.
  let mood: number | undefined;
  function showMood() {
    for (const [i, button] of Array.from(moods.children).entries())
      button.setAttribute("aria-pressed", String(options[i][1] === mood));
  }
  function selectMood(index: number) {
    mood = options[index][1];
    sky.checked = true;
    showMood();
  }
  options.forEach(([label], i) => {
    const button = document.createElement("button");
    button.textContent = i + 1 + " · " + label;
    button.onclick = () => selectMood(i);
    moods.append(button);
  });
  const tempo = document.querySelector<HTMLButtonElement>("#tempo")!;
  let speed = 4,
    elapsed = 0,
    ride: Ride | undefined;
  const changeSpeed = () => {
    speed = speed === 4 ? 2.5 : speed === 2.5 ? 3.25 : 4;
    tempo.textContent = String(speed).replace(".", ",") + " m/s";
  };
  tempo.onclick = changeSpeed;
  // After the ride the Flitzo driver is on his way for a while.
  let departed: number | undefined;
  const nearby = () =>
    rides.find(
      (r) =>
        Math.hypot(p.x - r.points[0][0], p.z - r.points[0][1]) < 3 &&
        (r.name !== "Flitzo" || (level.bike && departed === undefined)),
    );
  // Rides with a free view all around.
  const lookout360 = () => ride?.name === "Boot" || ride?.name === "Flitzo";
  const hat =
    figure &&
    assemble(
      scene,
      "Flitzo helmet",
      (c) => helmet(c, [0, 0.31, -0.01], 1),
      figure.head,
    ).root;
  hat?.setEnabled(false);
  const reset = () => {
    resting = heading = undefined;
    moods.hidden = true;
    ride = departed = undefined;
    elapsed = 0;
    seated = noodles = film = undefined;
    watched = false;
    waiting = !probe;
    greetingTime = feedTime = feedView = 0;
    level.pond?.stop();
    level.optional.feed.forEach((m) => m.setEnabled(false));
    p = waiting ? { x: 4.12, z: 14 } : start();
    dog.reset();
    tipSeconds = 6;
    tip.hidden = true;
    inspecting = visit = meal = snack = undefined;
    ashore = moored = undefined;
    coffee = false;
    yaw = waiting ? Math.PI / 2 : 0;
    pitch = initialPitch;
    facing = waiting ? -Math.PI / 2 : 0;
    distance = waiting ? 7.7 : followDistance;
    keys.clear();
  };
  const jump = (point: Point) => {
    reset();
    waiting = false;
    yaw = facing = 0;
    p = { x: point.x, z: point.z };
    if (p.x || p.z) {
      dog.reset({ ...p });
      tipSeconds = 0;
    }
    if (p.x === -7 && p.z === 4) yaw = -2.69;
    if (p.x === 5 && p.z === 85) yaw = 1.93;
    if (p.x === 39) pitch = 0.45;
    if (p.x === -17) {
      yaw = facing = 1.61;
      pitch = 0.03;
    }
    if (p.x === 122) {
      yaw = facing = 1.09;
      pitch = 0.36;
    }
    if (p.x === 48) yaw = Math.PI / 2;
    if (p.x === 58) yaw = 1.78;
    if (nearGlobe(p)) {
      yaw = -0.06;
      pitch = 0.12;
    }
    if (p.x === mooncove.x + 3 && p.z === mooncove.z)
      yaw = facing = -Math.PI / 2;
    if (p.x === 114) {
      facing = yaw = sunHeading;
      pitch = 0.21;
    }
  };
  const map = atlas(jump);
  // Switching reloads the page and returns to the same spot for comparison.
  const look = document.querySelector<HTMLButtonElement>("#look")!;
  look.textContent = draft ? "Stil: Neu" : "Stil: Bisher";
  look.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("stil", draft ? "bisher" : "neu");
    const spot = [p.x, p.z, yaw, pitch].map((n) => n.toFixed(2)).join(",");
    url.hash = waiting || ride ? "" : "ort=" + spot;
    location.href = url.href;
  };
  const spot = location.hash
    .match(/^#ort=([-\d.,]+)$/)?.[1]
    .split(",")
    .map(Number);
  if (spot?.length === 4 && spot.every(Number.isFinite)) {
    waiting = false;
    p = { x: spot[0], z: spot[1] };
    yaw = facing = spot[2];
    pitch = spot[3];
    distance = followDistance;
    dog.reset({ ...p });
    history.replaceState(null, "", location.pathname + location.search);
  }
  // Commands for George. The list opens with Q.
  const commands = document.querySelector<HTMLElement>("#commands")!;
  const commandKey = document.querySelector<HTMLButtonElement>("#command-key")!;
  const commandList = document.querySelector<HTMLElement>("#command-list")!;
  const said = document.querySelector<HTMLElement>("#say-player")!;
  const heard = document.querySelector<HTMLElement>("#say-george")!;
  const orders: [Trick, string, string][] = [
    ["paw", "Paw", "Paw!"],
    ["down", "Down", "Down!"],
    ["out", "You wanna go out, George?", "You wanna go out, George?"],
    ["pet", "Streicheln", "Good boy!"],
  ];
  let spoken = "",
    spokenTime = 0;
  const toggleCommands = (open = commandList.hidden) => {
    commandList.hidden = !open;
    commandKey.setAttribute("aria-expanded", String(open));
  };
  const give = (i: number) => {
    const [kind, , words] = orders[i];
    if (commands.hidden) return;
    if (!dog.command(kind, p, yaw)) return;
    spoken = words;
    spokenTime = 2.1;
    tipSeconds = 0;
    tip.hidden = true;
    inspecting = undefined;
    keys.clear();
    toggleCommands(false);
    canvas.focus();
  };
  orders.forEach(([, label], i) => {
    const button = document.createElement("button");
    const key = document.createElement("kbd");
    key.textContent = String(i + 1);
    button.append(key, label);
    button.onclick = () => give(i);
    commandList.append(button);
  });
  commandKey.onclick = () => toggleCommands();
  // Speech bubble above a point of the world.
  function speak(
    bubble: HTMLElement,
    text: string,
    x: number,
    y: number,
    z: number,
  ) {
    bubble.hidden = !text;
    if (!text) return;
    if (bubble.textContent !== text) bubble.textContent = text;
    const at = project({ x, y, z });
    bubble.style.transform =
      "translate(" + at.x + "px," + (at.y - 10) + "px) translate(-50%,-100%)";
  }
  // Position of a point of the world within the window.
  function project({ x, y, z }: Anchor) {
    const w = engine.getRenderWidth(),
      h = engine.getRenderHeight();
    const at = Vector3.Project(
      new Vector3(x, y, z),
      Matrix.IdentityReadOnly,
      scene.getTransformMatrix(),
      camera.viewport.toGlobal(w, h),
    );
    const k = canvas.clientWidth / w;
    return { x: at.x * k, y: at.y * k, front: at.z > 0 && at.z < 1 };
  }
  const drafts = skin({
    jump,
    give,
    toggle: toggleCommands,
    project,
    press: (code) => handleKey({ code, key: "", repeat: false }),
    awaited: () => !!level.cinema?.isUp() && !watched && !film,
  });
  const outfit = document.querySelector<HTMLButtonElement>("#outfit")!;
  outfit.hidden = !dressing;
  // "home" begins the game with the walk to the wardrobe, "closet" starts in
  // front of it, "away" only borrows the place and returns afterwards.
  type Scenario = "home" | "closet" | "away";
  let scenario: Scenario = "away",
    // Seconds within the scene, and since the choice was confirmed.
    act = -1,
    after = -1;
  const staged = () => act >= 0;
  const dressUp = (how: Scenario) => {
    heading = undefined;
    keys.clear();
    level.cook?.stow();
    moods.hidden = true;
    toggleCommands(false);
    scenario = how;
    act = how === "home" ? 0 : how === "closet" ? standing : arrived;
    after = -1;
    view = undefined;
    document.body.classList.add("editing");
    if (how === "away") chooseLook();
  };
  const chooseLook = () =>
    dressing!.open(() => {
      canvas.focus();
      if (scenario === "away") act = -1;
      else {
        // The doors close and the camera returns before the player takes over.
        after = 0;
        document.body.classList.add("editing");
      }
    });
  const around = draft ? ambience(scene) : undefined;
  outfit.onclick = () => dressUp("away");
  const showMap = () => {
    moods.hidden = true;
    keys.clear();
    if (drafts?.active()) drafts.show(p);
    else map.show(p);
  };
  document.querySelector<HTMLButtonElement>("#atlas")!.onclick = showMap;
  document.querySelector<HTMLButtonElement>("#reset")!.onclick = reset;
  function handleKey(e: Pick<KeyboardEvent, "code" | "key" | "repeat">) {
    if (e.repeat) return;
    if (staged()) return;
    // Any key takes over from walking there on her own.
    heading = undefined;
    if (e.code === "KeyL") around?.toggle();
    for (const plan of [map.dialog, drafts?.dialog])
      if (plan?.open) {
        if (e.code === "KeyK") plan.close();
        return;
      }
    if (e.code === "KeyK") {
      showMap();
      return;
    }
    const stop = atTable();
    if (stop) {
      if (e.code === "KeyA" || e.code === "ArrowLeft") stop.choose(-1);
      if (e.code === "KeyD" || e.code === "ArrowRight") stop.choose(1);
      if (e.code === "KeyE") stop.act();
      // Walking on ends the closer look.
      if (["KeyW", "KeyS", "Escape"].includes(e.code)) {
        stop.leave();
        keys.add(e.code);
      }
      if (e.code !== "KeyR" && e.code !== "KeyM") return;
    }
    if (ashore && e.code === "KeyE") return;
    if (e.code === "KeyC" && dressing) {
      dressUp("away");
      return;
    }
    if (e.code === "KeyQ" && !commands.hidden) {
      toggleCommands();
      return;
    }
    if (!commandList.hidden) {
      if (e.code === "Escape") {
        toggleCommands(false);
        return;
      }
      if (Number(e.key) >= 1 && Number(e.key) <= orders.length) {
        give(Number(e.key) - 1);
        return;
      }
    }
    if (!gift) {
      if (e.code === "KeyP") paris.click();
      if (e.code === "KeyT") changeSpeed();
      if (e.code === "KeyR") reset();
      if (e.code === "KeyM") metrics.click();
    }
    if (!moods.hidden) {
      if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code))
        moods.hidden = true;
      if (e.code === "Escape" || e.code === "KeyE") {
        moods.hidden = true;
        canvas.focus();
        return;
      }
      if (/^[1-6]$/.test(e.key)) {
        selectMood(Number(e.key) - 1);
        return;
      }
    }
    // At the table in Nokomi E belongs to the menu.
    if (seated && noodles) {
      if (e.code === "KeyA" || e.code === "ArrowLeft") noodles.choose(-1);
      if (e.code === "KeyD" || e.code === "ArrowRight") noodles.choose(1);
      if (e.code === "KeyE") {
        noodles.act();
        return;
      }
      if (["KeyS", "Escape"].includes(e.code) && noodles.back()) return;
    }
    if (film) {
      if (e.code === "KeyA" || e.code === "ArrowLeft") film.skip(-1);
      if (e.code === "KeyD" || e.code === "ArrowRight") film.skip(1);
    }
    if (
      seated &&
      (e.code === "KeyE" ||
        e.code === "Escape" ||
        ((noodles || film) && e.code === "KeyS"))
    ) {
      if (seated === seats[0]) {
        dog.stepDown(seated.dog, { x: seated.dog.x, z: 71.5 });
        yaw = Math.PI / 2;
      } else if (seated === barSeat) {
        p = { x: seated.x - 0.75, z: seated.z };
        dog.reset(seated.dog);
      } else if (film) {
        p = { ...filmExit.her };
        dog.reset({ ...filmExit.dog });
        yaw = facing = 0;
        watched = true;
        note();
      } else {
        dog.reset(seated.dog);
        yaw = draft ? 0.6 : -2.4;
      }
      seated = noodles = film = undefined;
      keys.clear();
      return;
    }
    if (!ride && e.code === "KeyE") {
      if (waiting) {
        waiting = false;
        greetingTime = 2.3;
        dog.reset({ x: 10, z: 14 }, true);
        yaw = Math.PI / 2;
        return;
      }
      if (atCloset()) {
        p = { ...closetSpot };
        dog.reset({ x: 3.05, z: 12.75 });
        dressUp("closet");
        return;
      }
      if (pier()) {
        if (level.pond) {
          if (feedTime > 0) return;
          level.pond.start();
          feedTime = feedingTime;
          feedView = 1.5;
          return;
        }
        feedTime = 4;
        level.optional.feed.forEach((m) => m.setEnabled(true));
        return;
      }
      const seat = nearSeat();
      if (seat) {
        seated = seat;
        coffee = seat === seats[0];
        yaw =
          seat === seats[0]
            ? 0.35
            : seat === barSeat
              ? 0.72
              : seat === filmSeat
                ? 0
                : draft
                  ? -0.72
                  : 2.1;
        if (seat === seats[1] && level.cook && figure) noodles = lunch();
        if (seat === filmSeat) film = show(slides.length);
        keys.clear();
        return;
      }
    }
    if (!ride && (e.code === "KeyE" || (resting && e.code === "Escape"))) {
      if (resting) {
        dog.leaveChair(resting);
        resting = undefined;
        keys.clear();
        return;
      }
      if (nearGlobe(p)) {
        keys.clear();
        moods.hidden = false;
        showMood();
        return;
      }
      const chair = loungerAhead(p, yaw);
      if (chair) {
        if (nearLounger(p)) lieDown(chair);
        else heading = { chair, time: 0 };
        return;
      }
    }
    if (e.code === "KeyE" && !ride && nearby()) {
      ride = nearby();
      if (ride === rides[0]) distance = jeepDistance;
      boatOffset = 0;
      boatPitch = 0.16;
      boatHeading = ride?.name === "Flitzo" ? yaw : Math.PI / 2;
      elapsed = 0;
      keys.clear();
      tipSeconds = 0;
      tip.hidden = true;
      return;
    }
    if (e.code === "KeyE" && !hint.hidden && !ride && greetingTime <= 0) {
      const stand = nearestStand(p);
      if (level.goods && boothOf(stand)) {
        // The camera is still on its way back from the last one.
        if (visit || meal) return;
        visit = browse(stand);
        tipSeconds = 0;
        tip.hidden = true;
        keys.clear();
        return;
      }
      if (level.cook && figure && kitchenOf(stand)) {
        if (visit || meal) return;
        meal = dine(stand);
        snack = undefined;
        tipSeconds = 0;
        tip.hidden = true;
        keys.clear();
        return;
      }
      inspecting = inspecting === stand ? undefined : stand;
      if (stand.title === "Mooncove Coffee") coffee = true;
      tipSeconds = 0;
      tip.hidden = true;
    }
    if (e.code !== "KeyE") keys.add(e.code);
  }
  window.addEventListener("keydown", handleKey);
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());
  canvas.onpointerdown = (e) => {
    feedView = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
    if (visit && browsing() && level.goods) {
      const { held } = visit.view();
      const [x, y] = [e.offsetX, e.offsetY],
        { clientWidth: w, clientHeight: h } = canvas;
      if (!held) visit.pick(level.goods.at(camera, visit, x, y, w, h));
    }
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (dressing?.isOpen()) {
      dressing.drag(e.movementX);
      return;
    }
    if (visit && browsing()) {
      visit.drag(e.movementX);
      return;
    }
    if (dining()) return;
    if (lookout360()) {
      boatOffset += e.movementX * 0.006;
      boatPitch = clamp(boatPitch + e.movementY * 0.005, -0.24, 0.88);
    } else {
      yaw += e.movementX * 0.006;
      pitch = clamp(pitch + e.movementY * 0.005, -0.05, 1);
    }
  };
  window.addEventListener("resize", () => engine.resize());
  const query = new URLSearchParams(location.search);
  sky.checked = query.get("sky") !== "0";

  const meter = measure(engine, sky, reset, probe);
  const held = (code: string) => Number(keys.has(code));
  let frame = 0;
  await scene.whenReadyAsync();
  message.setAttribute("hidden", "");
  // What stays in view between camera and figure. Next to the west wall the
  // branches of the mango tree outside would hang into the picture.
  const roomDepth = (x: number, view: number) =>
    dressing && Math.sin(view) > 0.3
      ? clamp((x - 1.1) / Math.sin(view), 1.2, 3.3)
      : 3.3;
  // Camera of the wardrobe scene, on an orbit around the figure.
  type View = {
    yaw: number;
    tilt: number;
    far: number;
    eye: number;
    aside: number;
    fov: number;
  };
  let view: View | undefined, last: View | undefined;
  const mix = (a: View, b: View, u: number) =>
    Object.fromEntries(
      Object.entries(a).map(([k, v]) => [k, v + (b[k as keyof View] - v) * u]),
    ) as View;
  const indoors = 0.82,
    leaving = 1.9;
  function dressingRoom(dt: number) {
    const time = performance.now() / 1000;
    // The card opens at the end of the walk.
    if (after < 0 && !dressing!.isOpen()) {
      act = Math.min(arrived, act + dt);
      if (act === arrived) chooseLook();
    }
    if (after >= 0) after = Math.min(leaving, after + dt);
    const now = arrival(act),
      { turn, pop, focus } = dressing!.view(time, dt);
    const spot = now.position,
      floor = ground(spot.x, spot.z);
    const card = dressing!.isOpen();
    const exit = after < 0 ? 0 : after / leaving;
    const doors = after < 0 ? now.doors : 1 - Math.min(1, after / 0.9);
    level.wardrobe?.open(doors);
    // Facing the wardrobe first, then the camera.
    const back = now.heading + Math.PI,
      front = -Math.PI / 2 + (card || after >= 0 ? turn : -0.28) + Math.PI * 2;
    figure!.draw(
      {
        walk: now.speed > 0.05 ? now.speed : 0,
        phase: now.way * 2.9,
        arms: now.reach
          ? {
              right: [-1.25, -0.05, -0.25],
              left: [-1.25, -0.05, -0.25],
              blend: now.reach,
            }
          : undefined,
      },
      dt,
      time,
    );
    hero.position.set(spot.x, floor + 0.06, spot.z);
    hero.rotationQuaternion = null;
    hero.rotation.set(0, back + (front - back) * now.turned, 0);
    const grow = card ? pop : 1;
    hero.scaling.set(
      (2 - grow) * indoors,
      grow * indoors,
      (2 - grow) * indoors,
    );
    hero.getChildMeshes().forEach((m) => (m.isVisible = true));
    shadow.setEnabled(true);
    shadow.position.set(spot.x, floor + 0.069, spot.z);
    cup.setEnabled(false);
    bag?.setEnabled(false);
    said.hidden = heard.hidden = tip.hidden = true;
    // George waits next to the wardrobe once he is part of the household.
    const company = scenario === "closet" && !waiting;
    georgeRoot.setEnabled(company);
    if (company)
      drawGeorge(
        {
          position: { x: 3.05, z: 12.75 },
          yaw: 0.2,
          phase: 0,
          speed: 0,
          sneeze: 0,
          state: "Warten",
        },
        floor + 0.045,
        true,
      );
    document.body.classList.add("interior");
    level.update(mood ?? lightAt(spot.x, spot.z), dt, false);
    ambient.diffuse.set(0.94, 0.99, 1);
    ambient.groundColor.set(0.64, 0.5, 0.46);
    sun.diffuse.set(1, 0.9, 0.72);
    scene.fogColor.set(1, 0.91, 0.74);

    // Leave room for the card on the right or, on small screens, below.
    const wide = canvas.clientWidth > 760;
    const far = focus[1] * 0.95 * (wide ? 1 : 1.35);
    const half = Math.tan(0.35) * far;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const portraitView: View = {
      yaw: -Math.PI / 2,
      tilt: 0.05,
      far,
      eye: 0.06 + focus[0] * indoors - (wide ? 0 : half * 0.5),
      aside: wide ? half * aspect * 0.34 : 0,
      fov: 0.7,
    };
    const follow: View = {
      yaw: -Math.PI / 2 - 0.16 * (1 - Math.min(1, act / standing)),
      tilt: 0.3,
      far: 3.5,
      eye: 0.95,
      aside: 0,
      fov: 0.86,
    };
    if (after < 0) {
      const goal = act > standing + 0.55 ? portraitView : follow;
      view = view
        ? mix(view, goal, 1 - Math.exp(-(card ? 5 : 3.2) * dt))
        : { ...goal };
      last = view;
    } else {
      // Half a circle around the figure into the usual view of the room.
      // It stays close until it has passed the desk.
      const ease = (t: number) => {
        const u = clamp(t, 0, 1);
        return u * u * (3 - 2 * u);
      };
      const goal: View = {
        yaw: Math.PI / 2,
        tilt: initialPitch + 0.405 - 0.43 * initialPitch,
        far: 7.7,
        eye: 0.98,
        aside: 0,
        fov: 0.7,
      };
      view = {
        ...mix(last!, goal, ease((exit - 0.4) / 0.6)),
        yaw: mix(last!, goal, ease(exit / 0.72)).yaw,
      };
    }
    const dx = Math.sin(view.yaw),
      dz = Math.cos(view.yaw);
    const cx = spot.x + dz * view.aside,
      cz = spot.z - dx * view.aside,
      y = floor + view.eye;
    camera.fov = view.fov;
    camera.minZ =
      0.035 +
      (after < 0 ? 0 : Math.max(0, view.far - roomDepth(spot.x, view.yaw)));
    camera.position.set(
      cx - dx * Math.cos(view.tilt) * view.far,
      y + Math.sin(view.tilt) * view.far,
      cz - dz * Math.cos(view.tilt) * view.far,
    );
    camera.setTarget(new Vector3(cx, y, cz));
    camera.rotation.x -= 0.05 * exit;
    level.showHome(spot, camera.position, 1, dt);
    scene.render();
    if (after === leaving) {
      // From here on the player is in control.
      act = after = -1;
      p = { ...spot };
      yaw = facing = Math.PI / 2;
      pitch = initialPitch;
      distance = 7.7;
      keys.clear();
      document.body.classList.remove("editing");
      if (company) dog.reset({ x: 3.05, z: 12.75 });
    }
  }
  if (dressing && !probe && query.get("ui") === "frei") {
    waiting = false;
    p = { ...closetSpot };
    yaw = facing = -Math.PI / 2;
    dog.reset({ x: 3.05, z: 12.75 });
  } else if (dressing && !probe && waiting) dressUp("home");
  // Only in the version to give away, it would blur the measurements.
  const net = gift
    ? steady((level) => engine.setHardwareScalingLevel(level))
    : undefined;
  engine.runRenderLoop(() => {
    if (map.dialog.open) return;
    net?.update(engine.getDeltaTime() / 1000);
    const dt = Math.min(0.08, engine.getDeltaTime() / 1000);
    if (staged()) {
      dressingRoom(dt);
      return;
    }
    if (feedTime > 0 && (feedTime -= dt) <= 0)
      level.optional.feed.forEach((m) => m.setEnabled(false));
    greetingTime = Math.max(0, greetingTime - dt);
    const pan = atTable()
      ? 0
      : (held("ArrowRight") - held("ArrowLeft")) * 2 * dt;
    if (lookout360()) {
      boatOffset += pan;
      boatPitch = clamp(
        boatPitch + dt * (held("ArrowDown") - held("ArrowUp")),
        -0.24,
        0.88,
      );
    } else yaw += pan;
    climb = undefined;
    const table = atTable();
    const prev = { ...p },
      prevFacing = facing;
    let bob = 0,
      roll = 0;
    if (ride) {
      elapsed = Math.min(ride.duration, elapsed + dt);
      const pose = ridePose(ride, elapsed);
      p = { x: pose.x, z: pose.z };
      facing = pose.yaw;
      if ("cycle" in pose) {
        climb = pose;
        roll = pose.roll;
        yaw = -0.68 * pose.camera;
      } else if (ride.name === "Boot") {
        bob = pose.bob;
        roll = pose.roll;
        const harbor = clamp((p.x - 140) / 15, 0, 1);
        // Looks down the canal by the time the boat reaches the jetty.
        const bend = clamp((p.x - 171) / 13, 0, 1);
        const view = Math.PI / 2 + harbor * (0.68 + 0.89 * bend);
        const turn =
          (harbor === 0 ? facing : Math.max(facing, view)) - boatHeading;
        boatHeading +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-7 * dt));
        yaw = boatHeading + boatOffset;
      } else if (ride.name === "Flitzo") {
        roll = pose.roll;
        // From behind on the land side: George in the middle, the sea ahead.
        const town = clamp((p.z - 88) / 18, 0, 1);
        const turn = facing - 1 + 1.35 * town - boatHeading;
        boatHeading +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) *
          (1 - Math.exp(-2.4 * dt));
        yaw = boatHeading + boatOffset;
      } else {
        // Ease the heading across road bends. Settle behind the open back before COFFEE.
        const ahead = ridePose(ride, elapsed + 0.28);
        const behind = ridePose(ride, elapsed - 0.28);
        facing = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
        yaw =
          facing -
          (0.7 * (1 - Math.cos(Math.PI * clamp((5.5 - elapsed) / 4.5, 0, 1)))) /
            2;
      }
      if (elapsed >= ride.duration) {
        if (ride.name === "Boot") {
          const floor = raftFloor(p, facing, roll, bob);
          moored = { ...p, yaw: facing, floor };
          ashore = {
            from: { x: hero.position.x, z: hero.position.z },
            floor,
            seat: draft ? 0.36 : 0.55,
            t: 0,
          };
          dog.reset({ x: jetty.x + 1.15, z: jetty.z - 0.2 });
        } else if (ride.name === "Flitzo") {
          // They get off on the side of the beach.
          p = { x: beachStop.x, z: beachStop.z };
          dog.reset({ ...beachStop.dog });
          departed = 0;
        } else {
          yaw = 0;
          dog.reset(climb ? { x: -1.55, z: 114.85 } : { ...p });
        }
        ride = undefined;
        climb = undefined;
        keys.clear();
      }
    } else if (ashore) {
      ashore.t = Math.min(1, ashore.t + dt / 0.9);
      const { from, t } = ashore;
      p = {
        x: from.x + (jetty.x - from.x) * t,
        z: from.z + (jetty.z - from.z) * t,
      };
    } else if (table) {
      // Step up to the table, later along it to the chosen piece.
      const spot = table.spot(),
        dx = spot.x - p.x,
        dz = spot.z - p.z,
        gap = Math.hypot(dx, dz),
        step = (table.view().here ? 0.9 : 2.6) * dt;
      if (gap <= Math.max(0.01, step) || table.late()) p = spot;
      else walk(p, 0, 1, Math.atan2(dx, dz), dt, level.blocks, step / dt);
      table.update(dt, p.x === spot.x && p.z === spot.z);
    } else if (heading) {
      const { chair } = heading;
      walk(
        p,
        0,
        1,
        Math.atan2(chair.x - p.x, chair.z - p.z),
        dt,
        level.blocks,
        speed,
      );
      heading.time += dt;
      const still = Math.hypot(p.x - prev.x, p.z - prev.z) < speed * dt * 0.2;
      if (loungerGap(chair, p) < 1.35 || still || heading.time > 6)
        lieDown(chair);
    } else if (!resting && !seated)
      walk(
        p,
        held("KeyD") - held("KeyA"),
        probe && frame === 1 ? 1 : held("KeyW") - held("KeyS"),
        yaw,
        dt,
        level.blocks,
        speed,
      );
    if (waiting && (p.x > home.divider - 0.5 || p.z < home.south + 0.5)) {
      waiting = false;
      dog.reset({ x: 10, z: 14 }, true);
    }
    const changed = p.x !== prev.x || p.z !== prev.z;
    if (changed && !ride) facing = Math.atan2(p.x - prev.x, p.z - prev.z);
    const stop = visit ?? meal;
    if (stop) {
      const { here, leaving, done } = stop.view();
      if (leaving) stop.update(dt, true);
      else if (here) {
        const turn = stop.heading - prevFacing;
        facing =
          prevFacing +
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-9 * dt));
      }
      if (done) visit = meal = undefined;
    }
    // Bought food stays with her until it is eaten up.
    if (meal && !meal.kitchen.seat) snack = meal.portion();
    (snack ?? meal?.portion())?.update(dt);
    if (snack?.view().empty && !dining()) snack = undefined;
    if (moored && Math.hypot(p.x - moored.x, p.z - moored.z) > 60)
      moored = undefined;
    noodles?.update(dt);
    level.cook?.update(
      dt,
      meal,
      Math.hypot(p.x - 176.8, p.z - 125) < 32,
      Math.hypot(p.x - 3.4, p.z - 95) < 28 && !ride,
    );
    const eatingSeat = meal?.view().seated ? level.cook?.seat(meal) : undefined;
    level.goods?.update(
      dt,
      visit,
      Math.hypot(p.x + 6.3, p.z - 103) < 26 && !ride,
    );
    const driving = ride === rides[0];
    if (level.pond) {
      if (changed || !pier()) level.pond.stop();
      const { blend } = level.pond.pose();
      const throwing = blend > 0 && !changed && !ride && !resting && !seated;
      if (throwing) {
        // Turn to the ducks and look over the shoulder unless the player steers.
        const goal = Math.atan2(pondCenter.x - p.x, pondCenter.z - p.z);
        const ease = 1 - Math.exp(-5 * dt);
        const angle = (from: number, to: number) =>
          Math.atan2(Math.sin(to - from), Math.cos(to - from)) * ease;
        facing += angle(facing, goal);
        if (pan) feedView = 0;
        if (feedView > 0) {
          feedView -= dt;
          yaw += angle(yaw, goal - 0.62);
          pitch += (0.42 - pitch) * ease;
        }
      }
      // Lean in on the pond while the ducks are eating.
      const near = level.pond.active() && pier() && !ride ? 1 : 0;
      closeUp += (near - closeUp) * (1 - Math.exp(-2.6 * dt));
      if (!near && closeUp < 0.004) closeUp = 0;
      bag?.setEnabled(throwing && blend > 0.15);
      level.pond.update(dt, glove?.getAbsolutePosition());
    }
    const riding = ride?.name === "Flitzo",
      boating = ride?.name === "Boot",
      climbing = ride?.name === "Wand";
    const floor = climb
      ? climb.y
      : boating
        ? raftFloor(p, facing, roll, bob)
        : seated
          ? ground(seated.x, seated.z)
          : ashore
            ? ashore.floor +
              (ground(jetty.x, jetty.z) - ashore.floor) * ashore.t
            : ground(p.x, p.z);
    level.spray(boating, elapsed);
    const seat = ashore
      ? ashore.seat + (0.06 - ashore.seat) * ashore.t
      : ride && !climbing
        ? 0.55
        : 0.06;
    for (const [vehicle, route, offset] of [
      [level.jeep, rides[0], -2],
      [level.raft, rides[2], 4],
    ] as const) {
      const onboard = ride === route,
        berth = route === rides[2] && !onboard ? moored : undefined;
      const x = onboard ? p.x : (berth?.x ?? route.points[0][0] + offset),
        z = onboard ? p.z : (berth?.z ?? route.points[0][1]);
      vehicle.position.set(
        x,
        onboard ? floor : (berth?.floor ?? surface(x, z)),
        z,
      );
      vehicle.rotation.z = onboard ? roll : 0;
      vehicle.rotation.y = onboard
        ? facing
        : route === rides[2]
          ? (berth?.yaw ?? Math.PI / 2)
          : 0;
    }
    if (level.bike) {
      if (departed !== undefined && (departed += dt) > farewellTime)
        departed = undefined;
      const { root } = level.bike,
        way = departed !== undefined ? farewellPose(departed) : undefined;
      const at = riding ? { ...p, yaw: facing, roll } : way;
      const spot = at ?? {
        x: rides[3].points[0][0],
        z: rides[3].points[0][1],
        yaw: Math.PI,
        roll: 0,
      };
      const rolled = at
        ? Math.hypot(at.x - root.position.x, at.z - root.position.z)
        : 0;
      const [sin, cos] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
      const slope =
        ground(spot.x + 0.75 * sin, spot.z + 0.75 * cos) -
        ground(spot.x - 0.75 * sin, spot.z - 0.75 * cos);
      root.position.set(spot.x, ground(spot.x, spot.z), spot.z);
      root.rotation.set(-Math.atan2(slope, 1.5), spot.yaw, spot.roll);
      // He looks at her while waiting and waves before he rides on.
      const far = Math.hypot(p.x - spot.x, p.z - spot.z);
      const glance = Math.atan2(p.x - spot.x, p.z - spot.z) - spot.yaw;
      const parted = departed !== undefined && departed < 1.7;
      level.bike.update(dt, {
        rolled: rolled < 2 ? rolled : 0,
        eyes:
          !riding && far < 8 && (!way || parted)
            ? Math.atan2(Math.sin(glance), Math.cos(glance))
            : 0,
        wave: parted ? 1 : 0,
      });
    }
    if (riding)
      level.headlight(
        true,
        clamp(((mood ?? lightAt(p.x, p.z)) - 0.86) * 9, 0, 1),
      );
    else if (hat?.isEnabled(false)) {
      level.headlight(false, 0);
      figure!.crop(null);
    }
    hat?.setEnabled(riding);
    // A place on the bike, leaning along with it.
    const aboard = (at: { x: number; y: number; z: number }) =>
      Vector3.TransformCoordinates(
        new Vector3(at.x, at.y, at.z),
        level.bike!.root.computeWorldMatrix(true),
      );
    if (driving) level.rollWheels(Math.hypot(p.x - prev.x, p.z - prev.z));
    // Seat both passengers in local space so they follow the open rear around bends.
    const passenger = (side: number) => ({
      x: p.x + side * 0.572 * Math.cos(facing) - 1.595 * Math.sin(facing),
      z: p.z - side * 0.572 * Math.sin(facing) - 1.595 * Math.cos(facing),
    });
    if (driving) {
      drawGeorge(
        {
          position: passenger(1),
          yaw: facing - Math.PI * 0.66,
          phase: elapsed * 8,
          speed: 0,
          sneeze: 0,
          state: "Sitzen",
        },
        floor + 1.135,
        true,
      );
    } else if (riding) {
      const spot = aboard(middle);
      drawGeorge(
        {
          position: spot,
          // He looks past the driver to the sea.
          yaw: facing - 0.42,
          phase: 0,
          speed: 0,
          sneeze: 0,
          state: "Flitzo",
        },
        spot.y,
        true,
      );
    } else if (ride) {
      // George waits on the terrace, clear of the route and the handholds.
      // In the rubber boat he sits next to the player and watches the bow.
      const rubber = draft && boating;
      const dogX = climb
        ? -1.55
        : rubber
          ? p.x + Math.sin(facing) * 0.12 + Math.cos(facing) * 0.37
          : p.x + Math.cos(facing) * 0.75;
      const dogZ = climb
        ? 114.85
        : rubber
          ? p.z + Math.cos(facing) * 0.12 - Math.sin(facing) * 0.37
          : p.z - Math.sin(facing) * 0.75;
      drawGeorge(
        {
          position: { x: dogX, z: dogZ },
          yaw: climb ? Math.atan2(p.x - dogX, p.z - dogZ) : facing,
          phase: elapsed * 8,
          speed: 0,
          sneeze: 0,
          state: "Begleiten",
        },
        climb
          ? ground(dogX, dogZ) + 0.05
          : floor + seat + (rubber ? 0.37 : 0.75) * Math.sin(roll),
        rubber,
      );
    }
    const george = waiting
      ? { state: "Nebenraum", position: { x: 10, z: 14 }, sneeze: 0 }
      : seated
        ? {
            state: coffee || film ? "Sitzen" : "Liegen",
            position: seated.dog,
            sneeze: 0,
          }
        : resting
          ? {
              state: "Sitzen",
              position: { x: resting.x + 0.55, z: resting.otherZ },
              sneeze: 0,
            }
          : ride
            ? { state: ride.name, position: p, sneeze: 0 }
            : dog.update(
                // Until she stands on the jetty he looks for her there.
                ashore ? { x: jetty.x, z: jetty.z } : p,
                facing,
                changed,
                dt,
                level.pond?.active() ? pondCenter : undefined,
              );
    const trick = "trick" in george ? george.trick : undefined;
    const happy = joy(trick?.kind === "out" ? trick.t : -1);
    // After the greeting in the house George cannot contain his joy.
    if (draft && greeted && george.state !== "Begrüßung" && !george.sneeze) {
      greeted = false;
      if (!changed) dog.command("out", p, yaw);
    } else if (george.state === "Begrüßung") greeted = true;
    if (trick) {
      const angle =
        Math.atan2(george.position.x - p.x, george.position.z - p.z) - facing;
      facing +=
        Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-7 * dt));
    }
    if (seated) {
      // On the bench or the sofa he sits next to her.
      const upright = coffee || seated === filmSeat;
      drawGeorge(
        {
          position: seated.dog,
          yaw: seated.yaw,
          speed: 0,
          phase: 0,
          sneeze: 0,
          state: "Warten",
        },
        ground(seated.x, seated.z) + (upright ? 0.5 : 0.05),
        upright,
        !upright,
      );
    } else if (resting) {
      drawGeorge(
        {
          position: george.position,
          yaw: Math.PI / 2 + Math.sign(resting.otherZ - resting.z) * 0.36,
          phase: 0,
          speed: 0,
          sneeze: 0,
          state: "Begleiten",
        },
        ground(george.position.x, george.position.z) + 0.603,
        true,
      );
    } else if ("speed" in george)
      drawGeorge(
        trick
          ? {
              ...george,
              paw:
                trick.kind !== "paw" || trick.t > 4
                  ? 0
                  : trick.t > 0.35
                    ? 1
                    : 0.01,
              down: trick.kind === "down" && trick.t > 0.25 && trick.t < 8.5,
              joy: trick.kind === "out" ? 1 : 0,
              pet:
                trick.kind === "pet" && trick.t > 0.3 && trick.t < 5.4 ? 1 : 0,
              ...(trick.kind === "out"
                ? { bark: happy.bark, hop: happy.hop }
                : {}),
            }
          : level.pond?.active() && george.state === "Warten"
            ? { ...george, state: "Zuschauen" }
            : george,
        ground(george.position.x, george.position.z) +
          0.045 +
          (george.lift ?? 0),
      );
    if (
      !waiting &&
      tipSeconds > 0 &&
      george.state !== "Begrüßung" &&
      !george.sneeze
    ) {
      tipSeconds -= dt;
      tip.hidden = tipSeconds <= 0;
    }
    const stall = nearestStand(p),
      station = nearby();
    hint.hidden =
      !ride &&
      !station &&
      (stall.title === "Coffee" ||
        (p.x - stall.x) * stall.side < 0 ||
        Math.hypot(p.x - stall.x, p.z - stall.z) > 3.55);
    if (hint.hidden || inspecting !== stall) inspecting = undefined;
    const prompt = ride
      ? ride.name + " · " + Math.ceil(ride.duration - elapsed) + " s"
      : station
        ? "E · " + station.label
        : inspecting
          ? stall.reply
          : "E · " +
            (coffee && stall.title === "Mooncove Coffee"
              ? "Eiskaffee genießen"
              : ((figure && kitchenOf(stall)?.action) ?? stall.action));
    const name = region(p.x, p.z);
    if (name !== "Aussichtshügel") moods.hidden = true;
    const seatOffer = !ride && nearSeat();
    const action = waiting
      ? "E · Geschirr und Leine"
      : greetingTime > 0
        ? "You wanna go out?"
        : seated
          ? noodles || film
            ? (noodles ?? film)!.text()
            : (seated === barSeat
                ? "An der Bar"
                : coffee
                  ? "Latte macchiato"
                  : "Ramen am Fenster") + " · E zum Aufstehen"
          : seatOffer
            ? "E · " + seatOffer.label
            : !ride && atCloset()
              ? "E · Umziehen"
              : !ride && pier()
                ? feedTime > 0
                  ? "Die Enten picken das Futter auf."
                  : "E · Enten füttern"
                : resting
                  ? "E · Aufstehen"
                  : !ride && !heading && loungerAhead(p, yaw)
                    ? "E · Auf die Liege legen"
                    : nearGlobe(p)
                      ? moods.hidden
                        ? "E · Himmel wählen"
                        : "E · Auswahl schließen"
                      : undefined;
    const closer = atTable()?.text();
    document.body.classList.toggle("eating", dining() && meal!.view().eating);
    document.body.classList.toggle("browsing", !!closer);
    document.body.classList.toggle("holding", !!visit?.view().held);
    if (closer || action || ashore) hint.hidden = !!ashore;
    if (film) hint.hidden = !film.text();
    document.body.classList.toggle("cinema", !!film);
    hint.classList.toggle("resting", !!resting);
    const words = closer ?? action ?? prompt;
    if (hint.textContent !== words) hint.textContent = words;
    const clip =
      changed && (!ride || (climb && climb.blend < 0.05)) ? moving : idle;
    moving.speedRatio = speed / 4;
    if (clip !== active) {
      active.stop();
      active = clip;
      clip.start(true);
    }
    if (riding) hero.position.copyFrom(aboard(pillion));
    else if (driving) {
      const spot = passenger(-1);
      hero.position.set(spot.x, floor + 0.746, spot.z);
    } else if (seated)
      hero.position.set(
        seated.x,
        ground(seated.x, seated.z) + 0.04 + (seated.raise ?? 0),
        seated.z,
      );
    else if (resting)
      hero.position.set(
        resting.x + 0.26 + 0.57 * Math.cos(resting.angle),
        ground(resting.x, resting.z) + 0.9 - 0.57 * Math.sin(resting.angle),
        resting.z,
      );
    else if (draft && boating)
      hero.position.set(
        p.x - 0.78 * Math.sin(facing) - 0.35 * Math.cos(facing),
        floor + 0.36 - 0.35 * Math.sin(roll),
        p.z - 0.78 * Math.cos(facing) + 0.35 * Math.sin(facing),
      );
    else if (eatingSeat)
      hero.position.set(
        eatingSeat.x,
        ground(eatingSeat.x, eatingSeat.z) + eatingSeat.raise,
        eatingSeat.z,
      );
    else
      hero.position.set(
        p.x,
        floor + seat + (ashore ? 0.34 * Math.sin(Math.PI * ashore.t) : 0),
        p.z,
      );
    if (ashore?.t === 1) ashore = undefined;
    hero.rotationQuaternion = null;
    hero.rotation.set(
      resting
        ? Math.PI / 2 - resting.angle
        : climb
          ? 0.09 * climb.blend
          : riding
            ? -level.bike!.root.rotation.x
            : 0,
      (driving
        ? facing + Math.PI * 0.67
        : seated
          ? seated.yaw
          : resting
            ? Math.PI / 2
            : facing) + Math.PI,
      -roll,
    );
    cup.setEnabled(
      coffee &&
        !ride &&
        !resting &&
        !visit &&
        !meal &&
        !snack &&
        !bag?.isEnabled() &&
        distance > 0.9,
    );
    if (figure) {
      const reaching =
        (trick?.kind === "paw" && trick.t > 0 && trick.t < 4.1) ||
        (trick?.kind === "pet" && trick.t > 0 && trick.t < 5.5);
      squat += ((reaching ? 1 : 0) - squat) * (1 - Math.exp(-6 * dt));
      if (squat < 0.002) squat = 0;
      const walking = clip === moving;
      if (walking) stepPhase += dt * (speed / 4) * 9.6;
      const toss =
        !ride && !resting && !seated ? level.pond?.pose() : undefined;
      figure.draw(
        {
          walk: walking ? speed : 0,
          phase: stepPhase,
          sit:
            resting?.angle ??
            (riding
              ? 0.95
              : seated || eatingSeat || boating || driving
                ? Math.PI / 2
                : undefined),
          knee: resting
            ? 0.1
            : boating
              ? 0.5
              : seated || eatingSeat
                ? 1.25
                : 1.1,
          // Both arms around George, the hands on the driver.
          ...(riding
            ? {
                astride: 0.36,
                arms: {
                  right: [-1.12, 0.12, -0.32],
                  left: [-1.12, 0.12, -0.32],
                  blend: 1,
                },
              }
            : {}),
          climb,
          toss,
          cup: cup.isEnabled() && !seated,
          offer: squat,
          stroke: trick?.kind === "pet",
        },
        dt,
        performance.now() / 1000,
      );
      bag?.rotation.set(figure.level(), 0, 0);
      if (riding && hat) {
        const matrix = hat.computeWorldMatrix(true);
        const [x, y, z] = brim.point;
        figure.crop(
          Plane.FromPositionAndNormal(
            Vector3.TransformCoordinates(
              new Vector3(x, y + 0.31, z - 0.01),
              matrix,
            ),
            Vector3.TransformNormal(new Vector3(...brim.normal), matrix),
          ),
        );
      }
      level.cook?.pose(
        figure,
        meal,
        ride ||
          seated ||
          (resting && snack && !isDrink(snack.dish)) ||
          bag?.isEnabled()
          ? undefined
          : snack,
        resting
          ? { ...p, floor, heading: Math.PI / 2, lying: resting.angle }
          : { x: p.x, z: p.z, floor: floor + seat, heading: facing },
        dt,
        noodles,
      );
      if (visit)
        level.goods?.reach(
          { right: figure.hand, left: figure.left },
          visit.view().near,
        );
    }
    shadow.setEnabled(
      !resting &&
        !seated &&
        !eatingSeat &&
        !climbing &&
        !driving &&
        !riding &&
        !(draft && boating),
    );
    cup.position.set(
      seated
        ? seated.x - 0.4
        : p.x + 0.42 * Math.cos(facing) + 0.15 * Math.sin(facing),
      floor + 0.94,
      seated
        ? seated.z - 0.38
        : p.z - 0.42 * Math.sin(facing) + 0.15 * Math.cos(facing),
    );
    if (figure && cup.isEnabled() && !seated) {
      // The cup sits in the hand and moves with it.
      figure.hand.computeWorldMatrix(true);
      const { x, y, z } = figure.hand.getAbsolutePosition();
      cup.position.set(
        x + 0.05 * Math.sin(facing),
        y + 0.07,
        z + 0.05 * Math.cos(facing),
      );
    }
    shadow.position.set(p.x, floor + seat + 0.009, p.z);
    const athome = /^(Zuhause|Wiesenhaus)$/.test(name);
    if (!waiting && !staged() && travels.visit(name)) note();
    if (travels.complete()) setUpFilm();
    film?.update(dt);
    level.cinema?.update(dt, film);
    // Dusk waits at home for the film, during the film and afterwards it is night.
    const dusk =
      athome && level.cinema?.isUp() ? (watched ? 1 : 0.64) : undefined;
    const { t, night, dawn } = level.update(
      film ? 1 : (mood ?? dusk ?? lightAt(p.x, p.z)),
      dt,
      sky.checked,
      athome,
    );
    // On the jeepney the lane begins at the garden fence. Announced at its real
    // border, its name would still be up when Düsseldorf arrives.
    const sign =
      ride === rides[0] && name === "Zuhause" && p.z > 13 ? "Gartenweg" : name;
    if (place.textContent !== sign) place.textContent = sign;
    ambient.diffuse.set(
      0.94 - 0.4 * t + 0.45 * dawn - 0.28 * night,
      0.99 - 0.4 * t - 0.03 * dawn - 0.26 * night,
      1 - 0.42 * dawn - 0.34 * night,
    );
    sun.diffuse.set(
      1 - 0.8 * night,
      0.9 - 0.34 * t - 0.28 * dawn - 0.4 * night,
      0.72 - 0.22 * t - 0.27 * dawn - 0.16 * night,
    );
    scene.fogColor.set(
      1 - 0.17 * t + 0.17 * dawn - 0.76 * night,
      0.91 - 0.35 * t - 0.38 * dawn - 0.48 * night,
      0.74 - 0.08 * t - 0.4 * dawn - 0.48 * night,
    );
    ambient.groundColor.set(
      0.64 - 0.46 * night,
      0.5 - 0.34 * night,
      0.46 - 0.18 * night,
    );
    const inside = homeBlend(p);
    const indoorPitch = pitch + (0.405 - 0.43 * pitch) * inside;
    const tilt = climb
      ? pitch + (0.08 - pitch) * climb.camera
      : boating || riding
        ? boatPitch
        : ride
          ? 0.19
          : indoorPitch;
    const attending = trick && !inside ? 1 : 0;
    attention += (attending - attention) * (1 - Math.exp(-2.8 * dt));
    if (!attending && attention < 0.004) attention = 0;
    const focus =
      seated ??
      (resting
        ? { x: resting.x, z: (resting.z + resting.otherZ) / 2 }
        : closeUp > 0
          ? {
              x: p.x + (pondCenter.x - p.x) * 0.22 * closeUp,
              z: p.z + (pondCenter.z - p.z) * 0.22 * closeUp,
            }
          : attention > 0
            ? {
                x: p.x + (george.position.x - p.x) * 0.5 * attention,
                z: p.z + (george.position.z - p.z) * 0.5 * attention,
              }
            : p);
    camera.fov = driving
      ? 1.115
      : moods.hidden
        ? wideFov + (0.7 - wideFov) * inside - 0.3 * closeUp - 0.6 * attention
        : normalFov;
    // Free boom outdoors and on the back of boat and bike, fixed frames elsewhere.
    const boomed = boating || riding ? (boating ? 3.8 : 3.5) : undefined;
    if (ride ? !boomed : inside === 1)
      distance = Math.min(
        ride
          ? climb
            ? followDistance + 0.45 * climb.camera
            : jeepDistance
          : followDistance + 3.6,
        distance + dt * 6,
      );
    else
      distance = glide(
        distance,
        clear(
          boomed ? p : focus,
          yaw,
          tilt,
          level.cameraBlocks,
          level.cover(boomed ? p : focus),
          boomed ?? followDistance + inside * 3.6,
          boomed ? floor + seat : floor + (seated?.raise ?? 0),
        ),
        dt,
      );
    let arm = Math.max(0.06, distance);
    const eye =
      floor +
      (driving
        ? 0.92
        : seated
          ? 0.91 + (seated.raise ?? 0)
          : 1.24 - 0.32 * inside - 0.3 * closeUp - 0.42 * attention) +
      seat;
    if (!ride || boating || riding)
      for (let d = 0.2; d < arm; d += 0.15) {
        const cx = focus.x - Math.sin(yaw) * Math.cos(tilt) * d,
          cz = focus.z - Math.cos(yaw) * Math.cos(tilt) * d;
        const cy = eye + Math.sin(tilt) * d;
        const underDeck =
          boating && cx >= 89.8 && cx <= 94.2 && Math.abs(cz - 150) < 6.2;
        if (
          (boating ? surface : ground)(cx, cz) > cy - 0.15 ||
          (underDeck && cy > ground(92, cz) - 0.55)
        ) {
          arm = d - 0.1;
          break;
        }
      }
    distance = arm;
    // The indoor boom can reach past the facade. Clear foreground scenery
    // while leaving the player and the nearest furniture in view.
    // Keep the near plane out of the hanging branches on the straight through the orchard.
    const orchard =
      driving && name === "Zuhause"
        ? clamp((p.z - 12) / 8, 0, 1) * clamp((32 - p.z) / 3, 0, 1)
        : 0;
    camera.minZ = driving
      ? // Never further out than the ground at the lower edge of the picture.
        Math.max(0.035, Math.min(3.45, arm - 3.18) - orchard * 2.45)
      : 0.035 + inside * Math.max(0, arm - roomDepth(p.x, yaw));
    camera.position.set(
      focus.x - Math.sin(yaw) * Math.cos(tilt) * arm,
      eye + Math.sin(tilt) * arm,
      focus.z - Math.cos(yaw) * Math.cos(tilt) * arm,
    );
    camera.setTarget(new Vector3(focus.x, eye, focus.z));
    if (!moods.hidden) {
      // Move to the open edge of the pavilion while previewing the sky.
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      camera.position.set(
        lookout.x + 5 * dx,
        ground(lookout.x, lookout.z) + 2.4,
        lookout.z + 5 * dz,
      );
      camera.setTarget(
        camera.position.add(new Vector3(dx, -Math.tan(pitch), dz)),
      );
    }
    level.showHome(p, camera.position, inside, dt);
    document.body.classList.toggle("interior", inside > 0.5);
    camera.rotation.x -= driving ? 0.022 : 0.1 - 0.05 * inside;
    if (visit) level.goods?.look(camera, visit, dt);
    if (meal) level.cook?.look(camera, meal, dt);
    if (noodles) level.cook?.lookAtTable(camera, noodles, dt);
    level.cinema?.look(camera, film, dt);
    modelScale.scaleToRef(driving ? 0.755 : 1 - 0.18 * inside, hero.scaling);
    hero
      .getChildMeshes()
      .forEach((m) => (m.isVisible = distance > 0.9 || !!noodles || !!film));
    georgeRoot.setEnabled(!waiting);
    commands.hidden =
      !draft ||
      !!ride ||
      !!resting ||
      !!seated ||
      !!visit ||
      !!meal ||
      !!ashore ||
      waiting ||
      greetingTime > 0 ||
      george.state === "Begrüßung" ||
      !moods.hidden;
    if (commands.hidden && !commandList.hidden) toggleCommands(false);
    if (drafts?.active()) {
      const above = (at: Point, height: number) => ({
        x: at.x,
        y: ground(at.x, at.z) + height,
        z: at.z,
      });
      const chair = loungerAhead(p, yaw);
      const dogSpot = george.position;
      drafts.update(
        {
          text: hint.hidden ? undefined : hint.textContent!,
          target:
            hint.hidden ||
            dining() ||
            ride ||
            seated ||
            resting ||
            greetingTime > 0 ||
            !moods.hidden
              ? undefined
              : waiting
                ? above(p, 2.15)
                : seatOffer
                  ? above(seatOffer, 1.75)
                  : atCloset() || pier()
                    ? drafts.free && atCloset()
                      ? above(closetPlace, 1.85)
                      : above(p, 2.15)
                    : chair
                      ? above(chair, 1.3)
                      : nearGlobe(p)
                        ? above(lookout, 2)
                        : station
                          ? above(
                              {
                                x: station.points[0][0],
                                z: station.points[0][1],
                              },
                              2.3,
                            )
                          : above(stall, 1.9),
          george: commands.hidden ? undefined : above(dogSpot, 1.06),
          near: Math.hypot(dogSpot.x - p.x, dogSpot.z - p.z) < 5,
          walking: changed,
          place: sign,
          busy: document.body.classList.contains("editing"),
          goods:
            visit && browsing()
              ? visit.label()
              : dining() && meal!.view().choosing
                ? meal!.label()
                : noodles?.label(),
        },
        dt,
      );
    }
    around?.update(p, camera.position, dt, {
      region: name,
      night: Math.max(night, 0.7 * t),
      inside,
      walking: clip === moving,
      phase: stepPhase,
      bark: happy.bark,
      sneeze: george.sneeze,
      paws: "phase" in george ? george.phase : 0,
      petting: trick?.kind === "pet" && trick.t > 0.6 && trick.t < 5.2,
      feeding: !!level.pond?.active(),
      driving,
      scooter: riding,
      film: !!film && film.view().time > 3,
    });
    scene.render();
    spokenTime = Math.max(0, spokenTime - dt);
    const size = 1 - 0.18 * inside;
    speak(
      said,
      spokenTime > 0 ? spoken : "",
      p.x,
      floor + (1.98 - 0.25 * squat) * size,
      p.z,
    );
    speak(
      heard,
      trick?.kind !== "out"
        ? ""
        : happy.sneeze
          ? "Hatschi!"
          : happy.bark
            ? "Wuff!"
            : "",
      george.position.x,
      ground(george.position.x, george.position.z) + 1.16,
      george.position.z,
    );
    meter(p, changed, distance, t, george);
    frame++;
  });
}
run().catch((e) => {
  console.error(e);
  message.textContent =
    e.message || "Die Testwelt konnte nicht geladen werden.";
});
