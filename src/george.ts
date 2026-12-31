import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { companion } from "./companion";

type Pose = ReturnType<ReturnType<typeof companion>["update"]>;

export function georgeView(scene: Scene) {
  const root = new TransformNode("George", scene);
  const body = new TransformNode("body", scene);
  body.parent = root;
  const head = new TransformNode("head", scene);
  head.parent = body;
  head.position.set(0, 0.52, 0.24);
  const materials = new Map<string, StandardMaterial>();
  function part(
    parent: TransformNode,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    let material = materials.get(color);
    if (!material) {
      material = new StandardMaterial(color, scene);
      material.diffuseColor = Color3.FromHexString("#" + color);
      material.specularColor = Color3.Black();
      if (color === "291e16") material.alpha = 0.24;
      materials.set(color, material);
    }
    const mesh = CreateIcoSphere("george-part", { subdivisions: 2 }, scene);
    mesh.parent = parent;
    mesh.material = material;
    mesh.position.set(x, y, z);
    mesh.scaling.set(w / 2, h / 2, d / 2);
    mesh.isPickable = false;
    return mesh;
  }
  const tan = "dda968",
    dark = "422e2a";
  part(root, "291e16", 0, 0.018, 0, 0.7, 0.018, 1.08);
  part(body, tan, 0, 0.42, 0, 0.52, 0.51, 0.84);
  part(body, "c83932", 0, 0.52, 0.26, 0.54, 0.16, 0.51);
  part(body, "ffbc41", 0, 0.424, 0.51, 0.1, 0.11, 0.05);
  part(head, tan, 0, 0.17, 0.1, 0.63, 0.57, 0.54);
  part(head, dark, 0, 0.09, 0.335, 0.37, 0.24, 0.21);
  part(head, "221d21", 0, 0.15, 0.43, 0.15, 0.1, 0.08);
  const legs: { leg: TransformNode; sign: number; end: number }[] = [];
  for (const side of [-1, 1]) {
    part(head, dark, 0.255 * side, 0.31, 0.06, 0.2, 0.29, 0.24).rotation.z =
      side * 0.51;
    part(head, "21191b", 0.14 * side, 0.217, 0.32, 0.107, 0.116, 0.085);
    part(head, "fffbea", 0.14 * side - 0.013, 0.24, 0.36, 0.032, 0.032, 0.02);
    for (const end of [-1, 1]) {
      const leg = part(
        body,
        tan,
        0.15 * side,
        0.19,
        end * 0.24,
        0.18,
        0.38,
        0.2,
      );
      legs.push({ leg, sign: side * end, end });
    }
  }
  const tail = part(body, "efc18b", 0, 0.61, -0.374, 0.15, 0.34, 0.15);
  tail.rotation.x = 0.45;
  const draw = (pose: Pose, floor = 0, sitting = false, lying = false) => {
    root.scaling.y = lying ? 0.49 : 1;
    const { position, yaw, speed, phase, state, sneeze } = pose;
    root.position.set(position.x, floor, position.z);
    root.rotation.y = yaw;
    const stride = Math.min(1, speed / 2);
    const dip = state === "Schnüffeln";
    const achoo = sneeze > 0 ? Math.sin((sneeze / 0.66) * Math.PI) ** 6 : 0;
    const t = performance.now() / 1000;
    body.position.y =
      stride * 0.046 * Math.abs(Math.sin(phase)) + 0.055 * achoo;
    body.rotation.x = sitting ? -0.62 : dip ? 0.32 : 0;
    body.position.z = sitting ? 0.21 : 0;
    if (sitting) body.position.y = 0.095;
    head.rotation.x =
      (sitting ? 0.55 : dip ? 0.91 + 0.105 * Math.sin(t * 12) : -0.14) +
      achoo * 0.71 +
      0.04 * Math.sin(t * 4);
    head.rotation.z = state === "Warten" ? 0.13 : 0;
    tail.rotation.z = 0.65 * Math.sin(t * (sneeze > 0 ? 28 : 12));
    for (const { leg, sign, end } of legs) {
      leg.rotation.x = sitting ? (end === 1 ? 0.62 : -0.88) : 0;
      if (sitting) {
        // Keep the paws on the cushion as the chest tilts backwards.
        leg.position.z = end === 1 ? -0.046 : -0.235;
        leg.position.y = end === 1 ? 0.091 : 0.205;
        continue;
      }
      leg.position.z = end * 0.24 + sign * stride * 0.12 * Math.sin(phase);
      leg.position.y =
        0.19 +
        stride * 0.07 * Math.max(0, sign * Math.cos(phase)) +
        (dip ? end * 0.08 : 0);
    }
  };
  return { draw, root };
}
