import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import Tailor from "./tailor?worker&inline";
import type { Order } from "./tailor";
import type { Baked } from "./flesh";
import { missing, store, traveler } from "./figure";
import { sew } from "./traveler";
import { standard, type Category, type Look } from "./wardrobe";

// Small pictures of the own figure with one thing changed. They are taken with
// a second, small camera scene, one picture per frame.
type Shot = {
  // Middle and height of the picture on the figure, view from the side.
  y: number;
  height: number;
  turn: number;
  above?: number;
  // Dark cloth needs more light at this size.
  light?: number;
  // Things that would hide what the picture is about.
  clear?: (look: Look) => Partial<Look>;
};
const longHair = /^(wellen|locken|wellenpony|lockenpony)$/;
const freeNeck = ({ hair }: Look) =>
  longHair.test(hair) ? { hair: "bob" } : {};
const shots: Partial<Record<Category["id"], Shot>> = {
  hair: { y: 1.33, height: 1.15, turn: 0.42, light: 1.15 },
  sight: { y: 1.3, height: 0.62, turn: 0.22 },
  makeup: {
    y: 1.29,
    height: 0.33,
    turn: 0.16,
    clear: () => ({ sight: "ohne", lipColor: standard.lipColor }),
  },
  jewelry: {
    y: 1.09,
    height: 0.72,
    turn: 0.5,
    clear: (look) => ({ ...freeNeck(look), sight: "ohne" }),
  },
  outfit: { y: 0.83, height: 1.86, turn: 0.35, light: 1.35 },
  top: {
    y: 0.74,
    height: 0.92,
    turn: 0.35,
    light: 1.45,
    clear: (look) => ({ ...freeNeck(look), over: "ohne", extra: "" }),
  },
  over: {
    y: 0.62,
    height: 1.16,
    turn: 0.35,
    light: 1.4,
    clear: (look) => ({ ...freeNeck(look), extra: "" }),
  },
  trousers: {
    y: 0.36,
    height: 0.84,
    turn: 0.35,
    light: 1.45,
    clear: ({ top, trousers }) => ({
      over: "ohne",
      extra: "",
      ...(trousers !== "ohne" && (top === "kleid" || top === "longtop")
        ? { top: "tanktop" }
        : {}),
    }),
  },
  shoes: {
    y: 0.17,
    height: 0.5,
    turn: 0.62,
    light: 1.35,
    above: 0.4,
    clear: () => ({ trousers: "ohne", top: "kleid", over: "ohne", extra: "" }),
  },
  // From the side, the bag hangs behind the hip.
  extra: { y: 0.78, height: 1, turn: 0.85, light: 1.45, clear: freeNeck },
};
type Job = { shot: Shot; look: Look; canvas: HTMLCanvasElement };
type Figure = ReturnType<typeof traveler>;

export function previews() {
  const screen = document.createElement("canvas");
  let studio: ReturnType<typeof build> | undefined;
  let jobs: Job[] = [],
    visible: HTMLCanvasElement[] = [],
    frame = 0;
  // Several parts are sewn at once. Some embedded pages allow no second
  // thread, then the visible pictures are prepared here one after another.
  const team: { worker: Worker; busy: string }[] = [];
  let alone = false,
    sewing = false;

  function build() {
    const engine = new Engine(screen, true);
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);
    // The same light as outside.
    const ambient = new HemisphericLight("ambient", Vector3.Up(), scene);
    ambient.groundColor = new Color3(0.64, 0.5, 0.46);
    const sun = new DirectionalLight("sun", new Vector3(0.5, -1, 0.7), scene);
    const camera = new FreeCamera("preview", Vector3.Zero(), scene);
    camera.fov = 0.3;
    camera.minZ = 0.05;
    const figure: Figure | undefined = undefined;
    return { engine, scene, camera, ambient, sun, figure } as {
      engine: Engine;
      scene: Scene;
      camera: FreeCamera;
      ambient: HemisphericLight;
      sun: DirectionalLight;
      figure?: Figure;
    };
  }
  const dismiss = () => {
    for (const { worker } of team) worker.terminate();
    team.length = 0;
  };
  // Returns false if everybody is busy.
  function order(o: Order) {
    if (team.some((t) => t.busy === o.key)) return true;
    let free = team.find((t) => !t.busy);
    if (!free) {
      if (team.length >= Math.min(3, (navigator.hardwareConcurrency || 2) - 1))
        return false;
      try {
        const worker = new Tailor(),
          tailor = { worker, busy: "" };
        worker.onmessage = ({
          data,
        }: MessageEvent<{ key: string; baked: Baked }>) => {
          store(data.key, data.baked);
          tailor.busy = "";
        };
        worker.onerror = () => {
          alone = true;
          dismiss();
        };
        team.push((free = tailor));
      } catch {
        alone = true;
        return false;
      }
    }
    free.busy = o.key;
    free.worker.postMessage(o);
    return true;
  }
  function sewHere({ key, part, look }: Order) {
    sewing = true;
    // A short break keeps the room moving between two parts.
    setTimeout(() => {
      store(key, sew(part, look));
      sewing = false;
    }, 40);
  }
  function photograph({ shot, look, canvas }: Job) {
    studio ??= build();
    const { engine, scene, camera, ambient, sun } = studio;
    const figure = (studio.figure ??= traveler(scene, look));
    figure.wear(look);
    figure.draw({}, 1, 1);
    if (screen.width !== canvas.width || screen.height !== canvas.height)
      engine.setSize(canvas.width, canvas.height);
    const { y, height, turn, above = 0.06, light = 1 } = shot,
      far = height / 2 / Math.tan(camera.fov / 2);
    camera.position.set(
      -Math.sin(turn) * far,
      y + above * far,
      -Math.cos(turn) * far,
    );
    camera.setTarget(new Vector3(0, y, 0));
    ambient.intensity = 0.86 * light;
    sun.intensity = 0.5 * light;
    if (!scene.isReady()) return false;
    scene.render();
    const paper = canvas.getContext("2d")!;
    paper.clearRect(0, 0, canvas.width, canvas.height);
    paper.drawImage(screen, 0, 0);
    canvas.dataset.ready = "";
    return true;
  }
  // At most one picture per frame, the visible area comes first.
  function work() {
    frame = 0;
    const now = jobs.filter((j) => visible.includes(j.canvas));
    const queue = alone
      ? now
      : [...now, ...jobs.filter((j) => !visible.includes(j.canvas))];
    const ready = queue.find((j) => !missing(j.look).length);
    if (ready && photograph(ready)) jobs = jobs.filter((j) => j !== ready);
    ordering: for (const { look } of queue)
      for (const part of missing(look)) {
        if (alone) {
          if (!sewing) sewHere({ ...part, look });
          break ordering;
        }
        if (!order({ ...part, look })) break ordering;
      }
    if (queue.length) frame = requestAnimationFrame(work);
  }
  return {
    // Takes the picture unless the canvas already shows it.
    show(canvas: HTMLCanvasElement, id: Category["id"], given: Look) {
      const shot = shots[id]!;
      const look = { ...given, ...shot.clear?.(given) };
      const key = id + JSON.stringify(look);
      if (canvas.dataset.key === key) return;
      canvas.dataset.key = key;
      jobs = jobs.filter((j) => j.canvas !== canvas);
      jobs.push({ shot, look, canvas });
      frame ||= requestAnimationFrame(work);
    },
    focus(canvases: HTMLCanvasElement[]) {
      visible = canvases;
      frame ||= requestAnimationFrame(work);
    },
    close() {
      for (const { canvas } of jobs) delete canvas.dataset.key;
      jobs = [];
      cancelAnimationFrame(frame);
      frame = 0;
      dismiss();
      studio?.engine.dispose();
      studio = undefined;
    },
  };
}
