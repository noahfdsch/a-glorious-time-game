import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Skeleton } from "@babylonjs/core/Bones/skeleton";
import { Bone } from "@babylonjs/core/Bones/bone";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { glowing, hex, type Clay } from "./clay";
import { minus, type Baked } from "./flesh";

// Turns finished geometry into meshes. Kept apart from the shapes, so that
// they can be made in a second thread without the engine.
export function build({ batches }: Clay, scene: Scene) {
  const materials = new Map<string, StandardMaterial>();
  return [...batches].map(([key, b]) => {
    const [name, kind, , , detail] = key.split("/");
    let mat = materials.get(kind);
    if (!mat) {
      mat = new StandardMaterial("clay " + kind, scene);
      mat.specularColor = Color3.Black();
      mat.backFaceCulling = false;
      if (kind in glowing) {
        mat.diffuseColor = hex(kind).clone();
        mat.emissiveColor = hex(kind).scale(glowing[kind]);
      }
      materials.set(kind, mat);
    }
    const mesh = new Mesh("clay " + key, scene),
      data = new VertexData();
    data.positions = b.pos;
    data.normals = b.normals;
    data.colors = b.colors;
    data.indices = b.indices;
    data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    // Petals, plinths and grass disappear in the haze before they are dropped.
    if (detail) mesh.addLODLevel(95, null);
    return { mesh, group: name, kind };
  });
}

export function spawner(baked: Baked) {
  const { joints } = baked;
  const data = new VertexData();
  data.positions = baked.positions;
  data.normals = baked.normals;
  data.colors = baked.colors;
  data.indices = baked.indices;
  data.matricesIndices = baked.boneIndices;
  data.matricesWeights = baked.boneWeights;
  return function spawn(
    scene: Scene,
    name: string,
    body?: { root: TransformNode; joints: Record<string, TransformNode> },
  ) {
    const root = body?.root ?? new TransformNode(name, scene);
    const skeleton = new Skeleton(name, name, scene);
    const nodes: Record<string, TransformNode> = {};
    const list: TransformNode[] = [],
      bones: Bone[] = [];
    for (const { name: id, parent, at } of joints) {
      const offset = parent < 0 ? at : minus(at, joints[parent].at);
      let node = body?.joints[id];
      if (!node) {
        node = new TransformNode(id, scene);
        node.parent = parent < 0 ? root : list[parent];
        node.position.set(...offset);
      }
      const bone = new Bone(
        id,
        skeleton,
        parent < 0 ? null : bones[parent],
        Matrix.Translation(...offset),
      );
      bone.linkTransformNode(node);
      nodes[id] = node;
      list.push(node);
      bones.push(bone);
    }
    const mesh = new Mesh(name, scene);
    // Nothing is worn here, for example no scarf.
    const empty = !baked.indices.length;
    if (!empty) data.applyToMesh(mesh);
    let mat = scene.getMaterialByName("flesh") as StandardMaterial | null;
    if (!mat) {
      mat = new StandardMaterial("flesh", scene);
      mat.specularColor = Color3.Black();
      mat.backFaceCulling = false;
    }
    mesh.material = mat;
    mesh.parent = root;
    mesh.skeleton = skeleton;
    mesh.numBoneInfluencers = 4;
    mesh.isPickable = false;
    if (empty) {
      mesh.setEnabled(false);
      return { root, mesh, joints: nodes };
    }
    // Poses reach a little further than the figure at rest.
    const { minimum, maximum } = mesh.getBoundingInfo();
    const room = maximum.subtract(minimum).scale(0.3);
    mesh.buildBoundingInfo(minimum.subtract(room), maximum.add(room));
    mesh.addLODLevel(95, null);
    return { root, mesh, joints: nodes };
  };
}
export type Spawn = ReturnType<typeof spawner>;
