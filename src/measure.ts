import type { Engine } from "@babylonjs/core/Engines/engine";
import type { Point } from "./motion";

export function measure(
  engine: Engine,
  sky: HTMLInputElement,
  reset: () => void,
  probe: boolean,
) {
  const output = document.querySelector("output")!;
  const record = document.querySelector<HTMLButtonElement>("#record")!;
  const save = document.querySelector<HTMLButtonElement>("#save")!;
  const startSky = sky.checked;
  let ready = 0,
    motion = 0,
    last = 0,
    update = 0,
    since = 0;
  let samples: number[][] = [];
  const runs: unknown[] = [];
  function finish(reason: string) {
    if (!since) return;
    runs.push({
      sky: sky.checked,
      reason,
      samples,
      sections: samples.map((section) => {
        const sorted = section.slice().sort((a, b) => a - b);
        const total = sorted.reduce((a, b) => a + b, 0);
        return {
          frames: sorted.length,
          fps: (1000 * sorted.length) / total,
          p95: sorted[Math.ceil(0.95 * sorted.length) - 1],
          max: sorted.at(-1),
          over50: sorted.filter((ms) => ms > 50).length,
        };
      }),
    });
    since = 0;
    sky.disabled = false;
    record.textContent =
      reason === "ok" ? "Erneut messen" : "Abgebrochen · neu starten";
  }
  record.onclick = () => {
    if (since) {
      finish("cancelled");
      return;
    }
    reset();
    sky.disabled = true;
    samples = [[], [], [], []];
    since = performance.now();
    last = since;
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finish("hidden");
  });
  window.addEventListener("resize", () => finish("resize"));
  save.onclick = () => {
    const resources = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    const data = {
      browser: navigator.userAgent,
      probe,
      startSky,
      ready,
      motion,
      dpr: devicePixelRatio,
      size: [engine.getRenderWidth(), engine.getRenderHeight()],
      webgl: engine.webGLVersion,
      files: resources.map((r) => ({
        name: new URL(r.name).pathname,
        bytes: r.transferSize,
      })),
      runs,
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    link.download = "tech-01.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return (
    p: Point,
    changed: boolean,
    arm: number,
    t: number,
    dog: { state: string; position: Point },
  ) => {
    const now = performance.now();
    if (!ready) ready = now;
    if (!motion && changed) motion = now;
    if (since) {
      const seconds = (now - since) / 1000;
      const section = Math.min(3, Math.floor(seconds / 15));
      samples[section].push(now - last);
      record.textContent =
        ["Felsen", "Tür", "Lichtwechsel", "Rückkehr"][section] +
        " · " +
        Math.ceil(60 - seconds) +
        " s · Stopp";
      if (seconds >= 60) finish("ok");
    }
    last = now;
    if (now - update > 150) {
      output.textContent = [
        "WebGL " +
          engine.webGLVersion +
          " · " +
          Math.round(engine.getFps()) +
          " FPS",
        engine.getRenderWidth() + " × " + engine.getRenderHeight(),
        "Bereit " + Math.round(ready) + " ms",
        "Bewegung " + (motion ? Math.round(motion) + " ms" : "–"),
        "Position " + p.x.toFixed(2) + " / " + p.z.toFixed(2),
        "Kamera " + arm.toFixed(2) + " m",
        "Licht " + Math.round(t * 100) + " %",
        `George ${dog.state} · ${dog.position.x.toFixed(2)} / ${dog.position.z.toFixed(2)}`,
      ].join("\n");
      update = now;
    }
  };
}
