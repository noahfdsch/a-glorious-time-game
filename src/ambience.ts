import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { airOf } from "./air";
import { breeze } from "./breeze";
import { channel, ground, shoreDistance } from "./land";
import type { Point } from "./motion";
import { sound } from "./sound";

const paved = /Düsseldorf|Flohmarkt|Paris|Wiesenhaus|Hội An|Nokomi/;
// Off until the sounds are reworked. The choice is kept only in this browser.
const key = "a-glorious-time/ton";
function wanted() {
  try {
    return localStorage.getItem(key) === "an";
  } catch {
    return false;
  }
}

// What floats through the air and what can be heard around the player.
export function ambience(scene: Scene) {
  const audio = sound(),
    air = breeze(scene, ground);
  const button = document.querySelector<HTMLButtonElement>("#sound")!;
  let on = wanted();
  function label() {
    button.setAttribute("aria-pressed", String(on));
    button.title = (on ? "Ton ausschalten" : "Ton einschalten") + " (L)";
  }
  function toggle() {
    on = !on;
    audio.toggle(on);
    label();
    try {
      localStorage.setItem(key, on ? "an" : "aus");
    } catch {
      // Without storage the choice lasts for this visit.
    }
  }
  button.hidden = false;
  button.onclick = toggle;
  label();
  // Browsers allow sound only after the first key or click.
  const wake = () => {
    if (on && !audio.running()) audio.toggle(true);
  };
  window.addEventListener("pointerdown", wake, true);
  window.addEventListener("keydown", wake, true);
  document.addEventListener("visibilitychange", () =>
    audio.pause(document.hidden),
  );

  let barked = false,
    sneezed = false,
    stepped = 0,
    pawed = 0,
    nextLook = 0,
    water = 99,
    sea = false;
  // Distance to open water, sampled in rings around the player.
  function listen(p: Point) {
    water = Math.max(0, -shoreDistance(p.x, p.z));
    sea = water < 16;
    for (let r = 0; r <= 16; r += 2)
      for (let a = 0; a < 6.2; a += 0.52)
        if (
          r < water &&
          channel(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r) > 0
        ) {
          water = r;
          sea = false;
          return;
        }
  }
  return {
    toggle,
    update(
      p: Point,
      eye: Vector3,
      dt: number,
      s: {
        region: string;
        night: number;
        inside: number;
        walking: boolean;
        phase: number;
        bark: number;
        sneeze: number;
        // Steps of George and whether he enjoys being petted.
        paws: number;
        petting: boolean;
        feeding: boolean;
        driving: boolean;
        scooter: boolean;
        // Nothing flies in front of the photos.
        film: boolean;
      },
    ) {
      air.update(
        p,
        eye,
        performance.now() / 1000,
        dt,
        s.film ? undefined : airOf(s.region, s.night),
      );
      if (s.bark > 0 && !barked) audio.bark();
      if (s.sneeze > 0 && !sneezed) audio.sneeze();
      barked = s.bark > 0;
      sneezed = s.sneeze > 0;
      const step = Math.floor(s.phase / Math.PI);
      if (s.walking && step !== stepped) audio.step(!paved.test(s.region));
      stepped = step;
      // The tag on his harness jingles with every other step.
      const paw = Math.floor(s.paws / (Math.PI * 2));
      if (paw !== pawed) audio.jingle();
      pawed = paw;
      if ((nextLook -= dt) <= 0) {
        listen(p);
        nextLook = 0.5;
      }
      audio.update({
        region: s.region,
        night: s.night,
        water,
        sea,
        inside: s.inside > 0.5,
        petting: s.petting,
        feeding: s.feeding,
        driving: s.driving,
        scooter: s.scooter,
      });
    },
  };
}
