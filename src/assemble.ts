import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { build } from "./mesh";
import { clay, lanternColors, type Clay } from "./clay";

// Parts drawn around the origin that move together.
export function assemble(
  scene: Scene,
  name: string,
  draw: (c: Clay) => void,
  parent?: TransformNode,
) {
  const c = clay(true),
    root = new TransformNode(name, scene);
  if (parent) root.parent = parent;
  draw(c);
  const parts = build(c, scene);
  for (const { mesh } of parts) {
    mesh.unfreezeWorldMatrix();
    mesh.parent = root;
    mesh.addLODLevel(95, null);
  }
  return {
    root,
    lanterns: parts
      .filter((p) => lanternColors.includes(p.kind))
      .map((p) => p.mesh) as Mesh[],
  };
}
