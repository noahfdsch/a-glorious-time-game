import type { Scene } from "@babylonjs/core/scene";
import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { assemble } from "./assemble";
import { signPainter, words } from "./cafe";
import type { Clay, P3 } from "./clay";
import {
  along,
  belly,
  bowl,
  broth,
  chilli,
  crepe,
  crockery,
  herbs,
  leaf,
  nest,
  panini,
  patty,
  pickle,
  rolls,
  shawarma,
} from "./food";
import {
  counter,
  drink,
  glasses,
  lips,
  recipes,
  shelf,
  signs,
} from "./mooncove";
import { bank } from "./land";
import { reachTo } from "./market";
import {
  chew,
  dishes,
  isDrink,
  kitchens,
  swallow,
  type Drink,
  type Lunch,
  type Meal,
  type Portion,
  type Snack,
} from "./meal";
import { card, ramenPlace } from "./ramen";
import { shawarmaPlace } from "./shawarma";
import { stalls } from "./sites";
import type { Smear } from "./traveler";

// The food stands in Hội An and Paris, everything edible on them, and how it
// gets from the table to the mouth. Seen from the guest: x to the right, y up
// from the ground, z away from her.
const table = 0.84,
  ledge = 0.72,
  // Where the bowl stands, and where she sits in front of it.
  dish: P3 = [0, ledge, -0.49],
  stool = -0.9;
// lying: slope of the lounger she enjoys the rest of her drink on.
type Who = {
  x: number;
  z: number;
  floor: number;
  heading: number;
  lying?: number;
};
type Hands = {
  hand: TransformNode;
  left: TransformNode;
  head: TransformNode;
  mouth: (open: number, grind?: number, cheek?: number) => void;
  sauce: (bites: number, kind?: Smear) => void;
};

export function kitchen(scene: Scene) {
  const lanterns: Mesh[] = [];
  function stand(title: string, draw: (c: Clay) => void) {
    const { x, z, side } = stalls.find((s) => s.title === title)!;
    const made = assemble(scene, "Stand " + title, draw);
    made.root.position.set(x, bank(x, z), z);
    made.root.rotation.y = -side * (Math.PI / 2);
    lanterns.push(...made.lanterns);
    brighten(made.root, 0.16);
    return made.root;
  }
  // Food keeps its colours in the red light of the lanterns.
  function brighten(root: TransformNode, k: number) {
    for (const mesh of root.getChildMeshes(true)) {
      const mat = mesh.material as StandardMaterial;
      if (mat.name === "clay matt")
        mat.emissiveColor.set(k * 1.04, k, k * 0.94);
    }
  }
  function food(
    name: string,
    parent: TransformNode,
    draw: (c: Clay) => void,
    shine = 0.34,
  ) {
    const { root } = assemble(scene, name, draw, parent);
    brighten(root, shine);
    for (const mesh of root.getChildMeshes(true))
      (mesh as Mesh).addLODLevel(30, null);
    return root;
  }

  // ------------------------------------------------------------ Hội An
  const hoian = stand("Bún chả", bunChaStand);
  // The bulbs under the canopy light up her face and the table.
  const glow = new PointLight("Garküche", new Vector3(-0.5, 1.95, 0.1), scene);
  glow.parent = hoian;
  glow.diffuse = new Color3(1, 0.86, 0.66);
  glow.specular = Color3.Black();
  glow.range = 4.2;
  glow.intensity = 0.75;
  food("Beilagen", hoian, sideDishes, 0.12);
  food("Grillgut", hoian, grill);
  const served = food("Schüssel Bún chả", hoian, (c) => crockery(c, 0, 0, 0));
  served.position.set(...dish);
  const soup = food("Brühe", served, broth);
  soup.position.y = bowl.broth;
  const noodles = food("Reisnudeln", served, (c) => nest(c, 0.088, 0.062));
  noodles.position.set(-0.052, 0.082, 0.02);
  const greens = food("Kräuter", served, (c) => {
    herbs(c, 0.045, 9, 1);
    for (let i = 0; i < 3; i++)
      chilli(c, 0.02 * Math.cos(i * 2), 0.045, 0.02 * Math.sin(i * 2), i);
  });
  greens.position.set(0.03, 0.108, 0.092);
  const pickles = food("Eingelegtes", served, (c) => {
    for (let i = 0; i < 9; i++) {
      const a = 3.2 + i * 0.24,
        r = 0.1 + 0.024 * (i % 2);
      pickle(c, Math.cos(a) * r, 0.1 + 0.006 * (i % 3), Math.sin(a) * r, i);
    }
  });
  // Each bite takes one of these, the last ones stay longest.
  const meat = (
    [
      [0.052, 0.128, -0.012, patty],
      [0.02, 0.134, 0.045, belly],
      [0.1, 0.112, 0.03, patty],
      [0.085, 0.13, 0.062, belly],
      [0.015, 0.112, -0.065, patty],
      [0.062, 0.122, -0.072, belly],
      [0.095, 0.108, -0.045, patty],
    ] as const
  ).map(([x, y, z, draw], i) => {
    const node = food("Fleisch " + i, served, (c) => draw(c));
    node.position.set(x, y, z);
    node.rotation.set(
      0.3 * Math.sin(i * 2.1),
      i * 1.3,
      0.3 * Math.cos(i * 1.9),
    );
    return node;
  });
  const pair = (root: TransformNode) => {
    const sticks = food("Stäbchen", root, (c) => {
      for (const s of [-1, 1]) {
        c.beam("4a2a1c", [s * 0.004, 0, 0], [s * 0.013, 0.3, 0], 0.0095);
        c.beam("c23a2c", [s * 0.0106, 0.22, 0], [s * 0.0133, 0.306, 0], 0.0112);
      }
    });
    const morsel = food("Bissen", sticks, (c) => {
      for (let i = 0; i < 7; i++)
        c.sweep(
          (t) => [
            0.012 * Math.cos(i * 2.4) * (1 + t),
            0.008 - t * (0.05 + 0.008 * (i % 3)),
            0.012 * Math.sin(i * 2.4) * (1 + t) + 0.005 * Math.sin(t * 6 + i),
          ],
          () => [0.0048, 0.0048],
          () => ["fbf6ea", 1.05],
          { rings: 8, sides: 5 },
        );
      c.ball("9a5429", 0, 0.012, 0, 0.044, 0.026, 0.036, { lump: 0.15 });
      leaf(c, [0, 0.018, 0], 0.7, 0.04, 1, 0.2);
    });
    return { root, sticks, morsel };
  };
  const atHoian = pair(hoian);
  // The table at the window of Nokomi has the same layout.
  const inn = ramenPlace(scene, food);
  const atNokomi = pair(inn.root);
  const puffs = Array.from({ length: 6 }, (_, i) => {
    const m = CreateIcoSphere(
      "Rauch",
      { radius: 0.09, subdivisions: 2 },
      scene,
    );
    const mat = new StandardMaterial("Rauch", scene);
    mat.emissiveColor = new Color3(0.72, 0.68, 0.7);
    mat.specularColor = Color3.Black();
    m.material = mat;
    m.parent = hoian;
    m.isPickable = false;
    return { m, mat, phase: i / 6 };
  });

  // ------------------------------------------------------------- Paris
  const paris = stand("Crêpes & Panini", parisStand);
  food("Auslage", paris, parisGoods);
  parisSigns(scene, paris);
  milkTins(scene, paris);

  // -------------------------------------------------------- Düsseldorf
  const spot = stand("Shawarma", () => {});
  const sha = shawarmaPlace(scene, spot, brighten);
  lanterns.push(...sha.lanterns);

  // ------------------------------------------------------------ Đà Nẵng
  const beach = stand("Mooncove Coffee", counter);
  brighten(beach, 0.3);
  const poured = glasses(scene),
    drinks = Object.keys(recipes) as Drink[],
    mark = signs(scene, beach, drinks);
  const places: Record<string, TransformNode> = {
    "Mooncove Coffee": beach,
    "Bún chả": hoian,
    "Crêpes & Panini": paris,
    Shawarma: spot,
  };

  const draws: Record<Snack, (c: Clay, left: number) => void> = {
    crepe,
    panini,
    chicken: (c, left) => shawarma(c, left),
    chickenXxl: (c, left) => shawarma(c, left, false, true),
    steak: (c, left) => shawarma(c, left, true),
    steakXxl: (c, left) => shawarma(c, left, true, true),
    ...(Object.fromEntries(drinks.map((k) => [k, drink(k)])) as Record<
      Drink,
      (c: Clay, left: number) => void
    >),
  };
  const snacks = Object.keys(draws) as Snack[];
  const isWrap = (kind: Snack) => /^(chicken|steak)/.test(kind),
    isXxl = (kind: Snack) => kind.endsWith("Xxl");
  const labelled = (kind: Snack, node: TransformNode) => {
    if (isWrap(kind)) sha.label(node, isXxl(kind));
    if (isDrink(kind)) poured(kind, node);
  };
  const shown = kitchens
    .filter((k) => !k.seat)
    .flatMap(({ title, offers }) =>
      offers.map(({ dish, x }) => {
        const kind = dish as Snack;
        const node = food(
          "Auslage " + kind,
          places[title],
          (c) => draws[kind](c, dishes[kind].bites),
          isDrink(kind) ? 0.5 : undefined,
        );
        labelled(kind, node);
        node.position.set(x, table + 0.05, isDrink(kind) ? shelf : -0.46);
        return { kind, node, x, up: 0 };
      }),
    );
  // One shape for each remaining number of bites.
  const inHand = Object.fromEntries(
    snacks.map((kind) => [
      kind,
      Array.from({ length: dishes[kind].bites }, (_, i) => {
        const { root } = assemble(scene, "Snack " + kind, (c) =>
          draws[kind](c, i + 1),
        );
        brighten(root, isDrink(kind) ? 0.5 : 0.44);
        labelled(kind, root);
        root.rotationQuaternion = new Quaternion();
        root.setEnabled(false);
        return root;
      }),
    ]),
  ) as Record<Snack, TransformNode[]>;

  let time = 0,
    // Seconds she looks down at the full bowl before the camera turns.
    admired = 0,
    // Way of a snack from the counter into her hands.
    fetched = 0,
    turned = 0;
  const smooth = (t: number) => {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  };
  const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

  function update(
    dt: number,
    meal: Meal | undefined,
    near: boolean,
    market = false,
  ) {
    time += dt;
    sha.update(dt, market);
    // Every light costs time in the whole world, so both stands share one.
    const lit = near ? hoian : beach;
    if (glow.parent !== lit) {
      glow.parent = lit;
      glow.position.set(
        ...((near ? [-0.5, 1.95, 0.1] : [0, 1.9, -0.75]) as P3),
      );
    }
    const seen = meal?.view();
    for (const { m, mat, phase } of puffs) {
      m.setEnabled(near);
      if (!near) continue;
      const t = (time * 0.28 + phase) % 1;
      m.position.set(
        0.78 + 0.1 * Math.sin(phase * 40 + t * 3) - 0.1 * t,
        1.02 + t * 1.05,
        0.24 + 0.1 * Math.cos(phase * 30) + 0.25 * t,
      );
      m.scaling.setAll(0.35 + t * 1.2);
      mat.alpha = 0.15 * Math.sin(Math.PI * t);
    }
    const food = meal?.portion();
    // Half-eaten bowls are replaced as soon as she has left.
    const { left, bite } =
      food?.dish === "buncha"
        ? food.view()
        : { left: dishes.buncha.bites, bite: 0 };
    const grabbed = bite > 0.17 && bite < swallow && left > 0,
      rest = left - (grabbed ? 1 : 0),
      share = rest / dishes.buncha.bites;
    meat.forEach((node, i) => node.setEnabled(share * meat.length > i));
    greens.setEnabled(share > 0.4);
    pickles.setEnabled(share > 0.2);
    noodles.setEnabled(rest > 0);
    const k = 0.62 + 0.38 * share;
    noodles.scaling.set(k, 0.45 + 0.55 * share, k);
    soup.position.y = bowl.broth - 0.034 * (1 - share);
    const full = 1 - 0.13 * (1 - share);
    soup.scaling.set(full, 1, full);
    atHoian.morsel.setEnabled(grabbed);
    for (const piece of shown) {
      const chosen =
        meal?.kitchen.offers[seen!.index].dish === piece.kind &&
        seen!.here &&
        !seen!.leaving;
      piece.up +=
        ((chosen && !seen!.eating ? 1 : 0) - piece.up) *
        (1 - Math.exp(-9 * dt));
      const float = piece.up * (0.06 + 0.006 * Math.sin(time * 2.4));
      piece.node.setEnabled(!(chosen && seen!.eating));
      if (isDrink(piece.kind)) {
        // Upright on its coaster, it turns a little when chosen.
        piece.node.position.y = table + 0.009 + float * 0.7;
        piece.node.rotation.y = 0.3 * piece.up * Math.sin(time * 1.3);
        continue;
      }
      piece.node.position.y = table + 0.055 + float;
      // Leaning back on the holder, so that the filling faces the guest.
      piece.node.rotation.set(
        1.12 - 0.3 * piece.up,
        0.12 * piece.up * Math.sin(time * 1.3),
        0,
      );
    }
    if (seen && meal!.stand.title === "Mooncove Coffee")
      mark(seen.choosing ? seen.index : undefined);
    else mark(undefined);
  }

  const tip = new Vector3(),
    at = new Vector3(),
    dir = new Vector3(),
    up = Vector3.Up();
  const local = (p: Vector3 | P3, root: TransformNode) =>
    Vector3.TransformCoordinates(
      p instanceof Vector3 ? p : new Vector3(...p),
      root.computeWorldMatrix(true),
    );
  const lerp = (a: Vector3, b: Vector3, t: number) => Vector3.Lerp(a, b, t);
  const mouthOf = (head: TransformNode, out = 0.3) => {
    head.computeWorldMatrix(true);
    return Vector3.TransformCoordinates(
      new Vector3(0, 0.084, out),
      head.getWorldMatrix(),
    );
  };

  // Runs after the figure has taken its usual pose.
  function eatWithSticks(
    body: Hands,
    { root, sticks, morsel }: ReturnType<typeof pair>,
    near: number,
    food: Portion | undefined,
  ) {
    const { bite } = food?.view() ?? { bite: 0 };
    // Down into the bowl, a short stir, up to the mouth and back.
    const dip = span(bite, 0, 0.14) * (1 - span(bite, 0.2, 0.32)),
      lift = span(bite, 0.2, 0.37) * (1 - span(bite, 0.45, 0.68));
    // She looks up from the bowl while she chews.
    const chewing = span(bite, 0.36, 0.6) * (1 - span(bite, 0.88, 1));
    body.head.rotation.x += near * (0.16 - 0.14 * lift - 0.36 * chewing);
    const { open, grind, cheek } = chew(bite, 0.37);
    body.mouth(open, grind, cheek);
    if (bite > swallow)
      body.head.rotation.x += 0.035 * Math.sin((bite - swallow) * 60);
    const back = root.computeWorldMatrix(true).clone().invert();
    const mouth = Vector3.TransformCoordinates(mouthOf(body.head), back);
    const ready = new Vector3(0.09, ledge + 0.23, -0.5),
      inside = new Vector3(
        0.03 + 0.02 * Math.sin(bite * 50),
        ledge + 0.115,
        -0.49 + 0.02 * Math.cos(bite * 50),
      );
    tip.copyFrom(lerp(lerp(ready, inside, dip), mouth, lift));
    dir
      .copyFrom(
        lerp(new Vector3(0.5, 0.66, -0.5), new Vector3(0.8, -0.42, 0.22), lift),
      )
      .normalize();
    // Before and after the meal they lie next to the bowl.
    const lying = new Vector3(0.27, ledge + 0.012, -0.6),
      flat = new Vector3(0.05, 0.02, 1).normalize();
    sticks.position.copyFrom(lerp(lying, tip, near));
    const along = lerp(flat, dir, near).normalize();
    sticks.rotationQuaternion = Quaternion.FromUnitVectorsToRef(
      up,
      along,
      sticks.rotationQuaternion ?? new Quaternion(),
    );
    // Noodles hang down, whatever the angle of the sticks.
    morsel.rotationQuaternion = Quaternion.Inverse(sticks.rotationQuaternion);
    const right = tip.add(dir.scale(0.2)),
      left = new Vector3(-bowl.r - 0.015, ledge + 0.08, -0.56);
    reachTo(
      { right: body.hand, left: body.left },
      { right: local(right, root), left: local(left, root) },
      near,
      0.14,
    );
  }

  function eatFromHand(
    body: Hands,
    food: Portion,
    who: Who,
    dt: number,
    meal: Meal | undefined,
  ) {
    const { left, bite, bites } = food.view();
    const near = meal?.view().near ?? 0;
    // Only at the stand it comes from the counter.
    fetched = meal ? Math.min(1, fetched + dt / 0.7) : 1;
    const kind = food.dish as Snack,
      big = isXxl(kind);
    const node = inHand[kind][Math.max(1, left) - 1];
    for (const list of Object.values(inHand))
      for (const other of list) other.setEnabled(other === node && left > 0);
    // Up to the mouth, then out of the way while she chews.
    const up = span(bite, 0, 0.3) * (1 - span(bite, 0.45, 0.68));
    const { open, grind, cheek } = chew(bite, 0.3);
    const cup = isDrink(kind) ? recipes[kind] : undefined;
    // Drinking needs no chewing, but the cream stays on her upper lip.
    if (cup)
      body.mouth(
        (cup.straw ? 0.16 : 0.3) *
          span(bite, 0.12, 0.28) *
          (1 - span(bite, 0.44, 0.56)),
        0,
        0.35 * up,
      );
    else body.mouth((big ? 1.2 : 1) * open, grind, cheek);
    // Mr. Zwirbel is generous with the garlic sauce.
    if (cup)
      body.sauce(
        cup.cream ? bites - left : 0,
        kind === "eggCoffee" ? "egg" : "cream",
      );
    else body.sauce(isWrap(kind) ? bites - left : 0);
    if (bite > swallow && !cup)
      body.head.rotation.x += 0.045 * Math.sin((bite - swallow) * 50);
    body.head.rotation.x += (cup && !cup.straw ? -0.1 : 0.05) * up;
    // Lying flat she lifts her head to drink.
    if (who.lying !== undefined)
      body.head.rotation.x += (0.85 - 0.8 * who.lying) * up;
    const sin = Math.sin(who.heading),
      cos = Math.cos(who.heading);
    const spot = (side: number, y: number, ahead: number) =>
      new Vector3(
        who.x + side * cos + ahead * sin,
        who.floor + y,
        who.z - side * sin + ahead * cos,
      );
    // In front of her at the stand, at her side on the walk.
    const rest = lerp(spot(0.2, 0.76, 0.26), spot(0.02, 0.8, 0.34), near);
    // The emptier the glass, the further it has to tip.
    const tilt = cup
      ? -0.04 - (cup.straw ? 0.12 : 0.42 + 0.4 * (1 - left / bites)) * up
      : -0.18 - 0.42 * up;
    const turn = Quaternion.RotationYawPitchRoll(who.heading, tilt, 0);
    const axis = new Vector3(0, 1, 0).applyRotationQuaternion(turn);
    const mouth = mouthOf(body.head, 0.31);
    if (who.lying !== undefined) {
      // The glass stands on her belly.
      const along = 0.4 * Math.cos(who.lying),
        down = 0.4 * Math.sin(who.lying) + 0.05;
      rest
        .copyFrom(mouth)
        .addInPlaceFromFloats(along * sin, -down, along * cos);
    }
    if (cup) {
      const { y, near: r } = lips(kind as Drink);
      mouth.subtractInPlace(
        new Vector3(0, y, -r).applyRotationQuaternionInPlace(turn),
      );
    } else
      mouth.subtractInPlace(
        axis.scale((big ? rolls.xxl : rolls.normal)[Math.max(1, left)] - 0.006),
      );
    at.copyFrom(lerp(rest, mouth, up));
    if (fetched < 1) {
      const from = shown.find((s) => s.kind === kind)!.node;
      from.computeWorldMatrix(true);
      Vector3.LerpToRef(from.getAbsolutePosition(), at, smooth(fetched), at);
    }
    node.position.copyFrom(at);
    node.rotationQuaternion!.copyFrom(turn);
    if (!left) return;
    const wide = big ? 0.092 : cup ? 0.082 : 0.075;
    const grip = (s: number) =>
      at
        .add(axis.scale(big ? 0.066 : cup ? cup.h * 0.4 : 0.05))
        .addInPlaceFromFloats(
          s * wide * cos - 0.035 * sin,
          0,
          -s * wide * sin - 0.035 * cos,
        );
    const hands = { right: body.hand, left: body.left };
    reachTo(hands, { right: grip(1) }, 1, 0.04 * near);
    reachTo(hands, { left: grip(-1) }, near * smooth(fetched), 0);
  }

  // Ready for the next guest.
  function lay({ sticks }: ReturnType<typeof pair>) {
    if (sticks.position.y === ledge + 0.012) return;
    sticks.position.set(0.27, ledge + 0.012, -0.6);
    sticks.rotationQuaternion = null;
    sticks.rotation.set(Math.PI / 2, 0.05, 0);
  }
  // The menu stands on the table until she takes it into her hands.
  const cardEye = new Vector3(-0.8, 1.4, -0.86),
    cardUp = new Vector3(-0.33, 1.07, -0.3);
  function restCard(up: number, aside = 0) {
    // It stands on the table, and lies flat once the bowl arrives.
    const place = lerp(
      new Vector3(-0.2, ledge + 0.2, -0.12),
      new Vector3(-0.17, ledge + 0.012, -0.03),
      aside,
    );
    inn.paper.position.copyFrom(lerp(place, cardUp, up));
    const d = cardUp.subtract(cardEye),
      yaw = Math.atan2(d.x, d.z),
      pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)),
      tilt = 0.24 + (Math.PI / 2 - 0.24) * aside,
      turn = -0.35 + 0.2 * aside;
    inn.paper.rotation.set(
      tilt + (pitch - tilt) * up,
      turn + (yaw - turn) * up,
      0,
    );
    inn.paper.scaling.setAll(0.8 + 0.2 * up);
  }
  // Menu, bowl and sticks at the window in Nokomi.
  function serve(body: Hands, table: Lunch) {
    const { index, card: up, near } = table.view(),
      food = table.portion();
    inn.select(index);
    restCard(up, near);
    if (up > 0) {
      body.head.rotation.x += 0.12 * up;
      // One hand at the lower edge, clear of the writing.
      const hold = Vector3.TransformCoordinates(
        new Vector3(0.1, -card.h / 2 - 0.035, 0.02),
        inn.paper.computeWorldMatrix(true),
      );
      reachTo({ right: body.hand, left: body.left }, { left: hold }, up, 0.05);
    }
    inn.served.setEnabled(!!food);
    atNokomi.sticks.setEnabled(!!food);
    if (!food) return;
    const { left, bite, bites } = food.view(),
      grabbed = bite > 0.17 && bite < swallow && left > 0,
      rest = left - (grabbed ? 1 : 0);
    inn.fill(index, rest / bites, grabbed);
    // The bowl is set down from the side.
    inn.served.position.set(...dish);
    inn.served.position.x -= 0.5 * (1 - Math.min(1, near * 1.6));
    inn.served.position.y += 0.16 * (1 - Math.min(1, near * 1.6));
    atNokomi.morsel.setEnabled(grabbed);
    eatWithSticks(body, atNokomi, near, food);
  }
  let faced = 0;
  // The menu from close by, then her face over the steaming bowl.
  function lookAtTable(camera: FreeCamera, table: Lunch, dt: number) {
    const { card: up, near, leaving } = table.view();
    faced +=
      ((near > 0.3 && !leaving ? 1 : 0) - faced) * (1 - Math.exp(-2.4 * dt));
    const go = (eye: Vector3, aim: Vector3, t: number, fov: number) => {
      if (t < 0.002) return;
      const from = camera.position.clone(),
        ahead = camera.getDirection(Vector3.Forward());
      const place = local(eye, inn.root),
        goal = local(aim, inn.root);
      const seen = from.add(ahead.scale(Vector3.Distance(from, goal)));
      camera.position.copyFrom(lerp(from, place, t));
      camera.setTarget(lerp(seen, goal, t));
      camera.fov += (fov - camera.fov) * t;
    };
    go(
      new Vector3(-0.4, 1.42, 0.42),
      new Vector3(0.03, 0.98, -0.66),
      faced,
      0.86,
    );
    go(cardEye, cardUp.add(new Vector3(0, -0.06, 0)), up, 0.78);
  }
  function pose(
    body: Hands,
    meal: Meal | undefined,
    food: Portion | undefined,
    who: Who,
    dt: number,
    table?: Lunch,
  ) {
    if (meal?.kitchen.seat)
      eatWithSticks(body, atHoian, meal.view().near, meal.portion());
    else lay(atHoian);
    if (table) serve(body, table);
    else {
      lay(atNokomi);
      inn.served.setEnabled(false);
      atNokomi.sticks.setEnabled(false);
      restCard(0);
    }
    if (food) eatFromHand(body, food, who, dt, meal);
    else {
      body.sauce(0);
      stow();
    }
  }
  // Out of sight on rides and in front of the wardrobe.
  function stow() {
    fetched = 0;
    for (const list of Object.values(inHand))
      for (const node of list) node.setEnabled(false);
  }

  // From behind to the food, then to her face.
  function look(camera: FreeCamera, meal: Meal, dt: number) {
    const { near, eating, leaving, index } = meal.view();
    if (!near) {
      turned = admired = 0;
      return;
    }
    const { seat } = meal.kitchen;
    if (near > 0.9) admired += dt;
    if (meal.portion()?.view().bite) admired = 9;
    const goal = eating && near > 0.55 && (!seat || admired > 1.5) ? 1 : 0;
    if (!leaving) turned += (goal - turned) * (1 - Math.exp(-2.6 * dt));
    const root = places[meal.stand.title],
      { offers } = meal.kitchen,
      { x } = offers[index],
      bar = isDrink(offers[index].dish),
      // A longer row stays in view as a whole.
      aside = offers.length > 2 ? 0.25 : 0.7;
    const eye = lerp(
        seat
          ? new Vector3(-0.3, 1.33, 0)
          : bar
            ? // Drinks from the front, with the card behind them.
              new Vector3(x * 0.1, 1.86, -0.86)
            : new Vector3(x * aside, 1.9 + 0.3 * (0.7 - aside), -0.64),
        seat ? new Vector3(-0.74, 1.62, 0.36) : new Vector3(-0.82, 1.56, 0.42),
        turned,
      ),
      aim = lerp(
        seat
          ? new Vector3(0.01, 0.83, -0.47)
          : bar
            ? new Vector3(x * 0.1, 1.09, 0.4)
            : new Vector3(x * aside, 0.9, -0.32),
        seat ? new Vector3(0.02, 1.0, -0.66) : new Vector3(0, 1.12, -0.86),
        turned,
      );
    const place = local(eye, root),
      goalAt = local(aim, root);
    if (seat || (leaving && eating)) {
      // Around her side, always at a distance from her head.
      const { x: mx, z: mz } = local([0, 0, seat ? stool : -1.015], root);
      const here = Math.atan2(camera.position.x - mx, camera.position.z - mz),
        there = Math.atan2(place.x - mx, place.z - mz),
        far = Math.hypot(camera.position.x - mx, camera.position.z - mz),
        close = Math.hypot(place.x - mx, place.z - mz);
      const turn = Math.atan2(Math.sin(there - here), Math.cos(there - here));
      const angle = here + turn * near,
        r = far + (close - far) * near;
      const ahead = camera.getDirection(Vector3.Forward());
      const seen = camera.position.add(
        ahead.scale(far / Math.max(0.2, Math.hypot(ahead.x, ahead.z))),
      );
      camera.position.set(
        mx + Math.sin(angle) * r,
        camera.position.y + (place.y - camera.position.y) * near,
        mz + Math.cos(angle) * r,
      );
      camera.setTarget(lerp(seen, goalAt, near));
    } else {
      // Over her head, like at the comic stand.
      const d = goalAt.subtract(place),
        yaw = Math.atan2(d.x, d.z),
        pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      const arc = Math.sin(Math.PI * near),
        fall = 1 - (1 - near) ** 2;
      camera.position.set(
        camera.position.x + (place.x - camera.position.x) * near,
        camera.position.y + (place.y - camera.position.y) * fall + 0.62 * arc,
        camera.position.z + (place.z - camera.position.z) * near,
      );
      const turn = yaw - camera.rotation.y;
      camera.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * near;
      camera.rotation.x += (pitch - camera.rotation.x) * near;
    }
    camera.fov += (0.82 - camera.fov) * near;
  }

  return {
    lanterns,
    // The shawarma comes from a stand or from a van.
    shawarma: sha,
    update,
    pose,
    stow,
    look,
    lookAtTable,
    // Place on the stool, relative to the ground.
    seat(meal: Meal) {
      const { x, z, side } = meal.stand;
      return { x: x - side * stool, z, raise: -0.02 };
    },
  };
}
export type Kitchen = ReturnType<typeof kitchen>;

// ------------------------------------------------------------- Furniture
// Striped canopy with a scalloped edge towards the guest.
export function canopy(
  c: Clay,
  colors: [string, string],
  low: number,
  high: number,
) {
  const stripes = 11,
    wide = 2.95 / stripes,
    front = -0.92,
    back = 0.72;
  const slope = Math.atan2(high - low, back - front),
    long = Math.hypot(high - low, back - front);
  for (let i = 0; i < stripes; i++) {
    const x = (i - (stripes - 1) / 2) * wide,
      color = colors[i % 2];
    c.box(color, x, (low + high) / 2, (front + back) / 2, wide, 0.045, long, {
      pitch: -slope,
      soft: 0,
    });
    c.lathe(
      color,
      x,
      low - 0.075,
      front,
      wide,
      0.17,
      0.03,
      along([
        [0, -1],
        [0.6, -0.86],
        [0.92, -0.4],
        [1, 0.1],
        [1, 1],
      ]),
      { sides: 12, rings: 8 },
    );
  }
  for (const x of [-1.27, 1.27]) {
    c.beam("6b4330", [x, 0, 0.5], [x, high - 0.08, 0.5], 0.08);
    c.beam("6b4330", [x, 1.72, 0.5], [x, low + 0.03, -0.62], 0.05);
  }
}
export const disc: [number, number][] = [
  [0, -1],
  [1, -1],
  [1, 1],
  [0, 1],
];
function plate(
  c: Clay,
  x: number,
  y: number,
  z: number,
  r: number,
  color = "fbf7ee",
) {
  c.lathe(
    color,
    x,
    y + 0.012,
    z,
    r * 2,
    0.024,
    r * 2,
    along([
      [0.5, -1],
      [0.62, -0.9],
      [1, 0.9],
      [0.96, 1],
      [0.62, -0.3],
      [0, -0.4],
    ]),
    { sides: 28, rings: 15, shade: 0.04 },
  );
}
function basket(
  c: Clay,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) {
  c.lathe(
    "c99a58",
    x,
    y + h / 2,
    z,
    r * 2,
    h,
    r * 2,
    along([
      [0, -1],
      [0.78, -1],
      [0.92, -0.2],
      [1, 1],
      [0.93, 1],
      [0.84, -0.1],
      [0.7, -0.8],
      [0, -0.8],
    ]),
    {
      sides: 28,
      rings: 21,
      paint: (v, a) => [
        Math.sin(a * 14) * Math.sin(v * 9) > 0 ? "d8ac68" : "b07f42",
        1,
      ],
    },
  );
}

// Blue plastic stool of the street kitchens: no back, a square seat with a hole
// to carry it, splayed corner legs and a rail around them.
function plasticStool(c: Clay, x: number, z: number) {
  const blue = "2479cf",
    light = "3f93e6",
    dark = "1a5fa8";
  c.box(blue, x, 0.455, z, 0.37, 0.05, 0.37, { soft: 0.022 });
  c.box(light, x, 0.481, z, 0.3, 0.01, 0.3, { soft: 0 });
  c.ball("123f73", x, 0.486, z, 0.085, 0.006, 0.03, { sides: 16, rings: 6 });
  // Distance of a leg from the middle at a given height.
  const out = (y: number) => 0.205 - 0.05 * (y / 0.44);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const foot = out(0),
        top = out(0.44);
      c.beam(
        blue,
        [x + s * foot, 0, z + t * foot],
        [x + s * top, 0.44, z + t * top],
        0.055,
      );
    }
    for (const [y, h, tone] of [
      [0.405, 0.06, blue],
      [0.17, 0.035, dark],
    ] as const) {
      const r = out(y);
      c.box(tone, x + s * r, y, z, 0.022, h, r * 2, { soft: 0 });
      c.box(tone, x, y, z + s * r, r * 2, h, 0.022, { soft: 0 });
    }
  }
}
function bunChaStand(c: Clay) {
  const wood = "8b5434",
    pale = "b9814f",
    teal = "2b7f83";
  canopy(c, ["b93a2c", "f6e6c4"], 2.24, 2.52);
  // Cooking counter behind, a lower board to eat at in front of it.
  c.box(teal, 0, 0.42, 0.26, 2.66, 0.76, 0.8);
  c.box("5a3324", 0, 0.03, 0.26, 2.68, 0.1, 0.82, { soft: 0.02 });
  c.box(wood, 0, 0.81, 0.26, 2.72, 0.06, 0.86, { soft: 0.02 });
  for (let i = 0; i < 5; i++)
    c.box(
      i % 2 ? "349297" : "24696d",
      (i - 2) * 0.52,
      0.4,
      -0.15,
      0.44,
      0.52,
      0.03,
    );
  c.box(pale, 0, ledge - 0.025, -0.42, 2.7, 0.05, 0.52, { soft: 0.02 });
  for (let i = 0; i < 3; i++)
    c.box("a06c3f", 0, ledge + 0.001, -0.6 + i * 0.17, 2.68, 0.003, 0.008, {
      soft: 0,
    });
  for (const x of [-1.27, 1.27])
    c.beam(wood, [x, 0, -0.62], [x, ledge - 0.05, -0.62], 0.07);
  for (const x of [-0.88, 0, 0.88]) plasticStool(c, x, stool);
  // Warm bulbs under the canopy.
  c.beam("3b2b25", [-1.25, 2.12, -0.3], [1.25, 2.12, -0.3], 0.012);
  for (const x of [-0.95, -0.32, 0.32, 0.95]) {
    c.box("3b2b25", x, 2.1, -0.3, 0.05, 0.06, 0.05, { soft: 0 });
    c.ball("ffb448", x, 2.03, -0.3, 0.095, 0.11, 0.095, {
      sides: 10,
      rings: 7,
    });
  }
  // Charcoal grill.
  const gx = 0.78,
    gz = 0.26;
  c.box("3a3330", gx, 0.91, gz, 0.74, 0.13, 0.42, { soft: 0.02 });
  c.box("57504c", gx, 0.982, gz, 0.78, 0.018, 0.46, { soft: 0 });
  c.box("2a1a16", gx, 0.988, gz, 0.68, 0.014, 0.36, { soft: 0 });
  for (let i = 0; i < 26; i++) {
    const x = gx - 0.31 + ((i * 0.618) % 1) * 0.62,
      z = gz - 0.15 + ((i * 0.377) % 1) * 0.3;
    c.ball(
      ["bf6231", "ffb448", "4a3530", "bf6231", "a03e2a"][i % 5],
      x,
      0.996,
      z,
      0.055,
      0.02,
      0.05,
    );
  }
  for (let i = 0; i < 15; i++)
    c.beam(
      "a9a39c",
      [gx - 0.34 + i * 0.0486, 1.016, gz - 0.2],
      [gx - 0.34 + i * 0.0486, 1.016, gz + 0.2],
      0.007,
    );
  // Pot of broth with a ladle.
  c.lathe(
    "b9bec2",
    -0.28,
    0.98,
    0.43,
    0.4,
    0.28,
    0.4,
    along([
      [0.96, -1],
      [1, -0.9],
      [1, 1],
      [0.95, 1],
      [0.93, 0.6],
      [0, 0.6],
    ]),
    {
      sides: 28,
      rings: 15,
      paint: (v) => [v > 0.93 ? "e4e8ea" : "aeb4b9", 1],
    },
  );
  c.lathe("d08a35", -0.28, 1.075, 0.43, 0.37, 0.01, 0.37, along(disc), {
    sides: 28,
    rings: 6,
  });
  c.beam("e4e8ea", [-0.3, 1.05, 0.4], [-0.12, 1.34, 0.5], 0.016);
  // Stacked bowls, ready for the next guests.
  for (let i = 0; i < 4; i++) crockery(c, -1.08, table + i * 0.05, 0.5, 0.82);
  // Fish sauce and chilli.
  for (const [x, color, cap] of [
    [0.2, "8a3f16", "d9402f"],
    [0.3, "c9771f", "f2c230"],
  ] as const) {
    c.lathe(
      color,
      x,
      table + 0.13,
      0.52,
      0.085,
      0.26,
      0.085,
      along([
        [0, -1],
        [1, -1],
        [1, 0.2],
        [0.42, 0.6],
        [0.4, 1],
        [0, 1],
      ]),
      { sides: 14, rings: 15 },
    );
    c.box("fff3d6", x, table + 0.1, 0.477, 0.05, 0.07, 0.006, { soft: 0 });
    c.ball(cap, x, table + 0.27, 0.52, 0.045, 0.04, 0.045);
  }
}
function grill(c: Clay) {
  // Patties and pork belly over the glow.
  for (let i = 0; i < 12; i++) {
    const x = 0.52 + (i % 6) * 0.105,
      z = i < 6 ? 0.17 : 0.34;
    c.lathe(
      i % 3 === 2 ? "b5673a" : "8d4822",
      x,
      1.032,
      z,
      0.086,
      0.026,
      i % 3 === 2 ? 0.13 : 0.086,
      along([
        [0, -1],
        [1, -0.6],
        [1, 0.5],
        [0.7, 1],
        [0, 1],
      ]),
      {
        sides: 14,
        rings: 8,
        yaw: i,
        lump: 0.08,
        paint: (v, a) => [
          Math.sin(a * 3 + i * 2 + v * 4) > 0.55
            ? "4f2613"
            : i % 3 === 2 && Math.sin(a * 2 + i) > 0.3
              ? "eccb9a"
              : i % 3 === 2
                ? "b5673a"
                : "9a5429",
          1.05,
        ],
      },
    );
  }
}
function sideDishes(c: Clay) {
  // Rice noodles, herbs and lime are shared at the table.
  const at = (x: number, y: number, z: number, draw: (c: Clay) => void) => {
    const before = new Map([...c.batches].map(([k, b]) => [k, b.pos.length]));
    draw(c);
    for (const [k, b] of c.batches)
      for (let i = before.get(k) ?? 0; i < b.pos.length; i += 3) {
        b.pos[i] += x;
        b.pos[i + 1] += y;
        b.pos[i + 2] += z;
      }
  };
  plate(c, -0.46, ledge, -0.44, 0.165);
  at(-0.46, ledge + 0.012, -0.44, (c) => nest(c, 0.12, 0.075, 30));
  basket(c, 0.5, ledge, -0.4, 0.15, 0.07);
  at(0.5, ledge + 0.045, -0.4, (c) => herbs(c, 0.12, 22));
  plate(c, 0.25, ledge, -0.33, 0.062, "2f62ad");
  for (let i = 0; i < 3; i++)
    c.ball(
      "8cc63f",
      0.23 + i * 0.022,
      ledge + 0.028,
      -0.33 + 0.016 * (i % 2),
      0.045,
      0.034,
      0.028,
      { yaw: i },
    );
  for (let i = 0; i < 4; i++)
    chilli(c, 0.27 - 0.012 * i, ledge + 0.03, -0.36, i);
  basket(c, 0.12, table, 0.2, 0.17, 0.09);
  at(0.12, table + 0.05, 0.2, (c) => nest(c, 0.13, 0.1, 24));
}

function parisStand(c: Clay) {
  const blue = "3f6296",
    deep = "2e4a75",
    cream = "f8ecd2",
    brass = "d9a441";
  canopy(c, ["3f6296", "fbf1dc"], 2.24, 2.58);
  c.box(blue, 0, 0.46, 0, 2.62, 0.68, 1.24);
  c.box(deep, 0, 0.16, 0, 2.5, 0.14, 1.14);
  c.box("b98a5a", 0, 0.81, 0, 2.74, 0.06, 1.38, { soft: 0.02 });
  // Panels with a brass line, like on an old delivery cart.
  for (const x of [-0.86, 0.86]) {
    c.box(cream, x, 0.5, -0.625, 0.72, 0.46, 0.02, { soft: 0 });
    c.box(blue, x, 0.5, -0.632, 0.66, 0.4, 0.02, { soft: 0 });
  }
  c.box(brass, 0, 0.765, -0.63, 2.62, 0.022, 0.02, { soft: 0 });
  for (const x of [-0.86, 0.86]) {
    const y = 0.3,
      z = -0.7,
      r = 0.28;
    c.sweep(
      (t) => [x + Math.cos(t * 6.2832) * r, y + Math.sin(t * 6.2832) * r, z],
      () => [0.03, 0.026],
      () => ["6b4330", 1],
      { ref: [0, 0, 1], rings: 36, sides: 8 },
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 5;
      c.beam(
        "8a5a3c",
        [x - Math.cos(a) * r, y - Math.sin(a) * r, z],
        [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
        0.026,
      );
    }
    c.ball(brass, x, y, z - 0.01, 0.1, 0.1, 0.07);
  }
  // Two round griddles, the second one with a crêpe in the making.
  for (const [i, x] of [-1.02, -0.52].entries()) {
    const z = 0.2;
    c.lathe("8d9296", x, table + 0.045, z, 0.46, 0.09, 0.46, along(disc), {
      sides: 30,
      rings: 9,
    });
    c.lathe("2d2b2c", x, table + 0.1, z, 0.44, 0.022, 0.44, along(disc), {
      sides: 30,
      rings: 9,
    });
    c.lathe(
      "f2cb82",
      x,
      table + 0.114,
      z,
      0.38 - i * 0.04,
      0.008,
      0.38 - i * 0.04,
      along(disc),
      {
        sides: 30,
        rings: 12,
      },
    );
    // The finished one has brown spots and a crisp edge.
    if (!i)
      for (let k = 0; k < 22; k++) {
        const a = k * 2.4,
          r = 0.17 * Math.sqrt(k / 22);
        c.ball(
          "d29a4c",
          x + Math.cos(a) * r,
          table + 0.117,
          z + Math.sin(a) * r,
          0.03 + 0.012 * (k % 3),
          0.004,
          0.026,
        );
      }
  }
  // Wooden spreader on the fresh batter.
  c.beam(
    "c89a63",
    [-0.6, table + 0.13, 0.12],
    [-0.44, table + 0.13, 0.12],
    0.018,
  );
  c.beam(
    "c89a63",
    [-0.52, table + 0.13, 0.12],
    [-0.4, table + 0.27, 0.34],
    0.014,
  );
  // Open contact grill with a panini on it.
  const gx = 0.52,
    gz = 0.3;
  c.box("8d9296", gx, table + 0.06, gz, 0.5, 0.12, 0.38, { soft: 0.02 });
  c.box("2d2b2c", gx, table + 0.126, gz, 0.46, 0.014, 0.34, { soft: 0 });
  c.box("8d9296", gx, table + 0.29, gz + 0.2, 0.5, 0.32, 0.07, {
    pitch: 0.28,
    soft: 0.02,
  });
  for (let i = 0; i < 9; i++) {
    c.box("4a4747", gx - 0.2 + i * 0.05, table + 0.136, gz, 0.012, 0.01, 0.34, {
      soft: 0,
    });
    c.box(
      "2d2b2c",
      gx - 0.2 + i * 0.05,
      table + 0.285,
      gz + 0.158,
      0.02,
      0.28,
      0.012,
      { pitch: 0.28, soft: 0 },
    );
  }
  c.beam(
    "2d2b2c",
    [gx - 0.16, table + 0.45, gz + 0.13],
    [gx + 0.16, table + 0.45, gz + 0.13],
    0.03,
  );
  // Jars, batter and warm bulbs.
  for (const [x, color, lid] of [
    [-0.16, "4a2413", "f8ecd2"],
    [0.12, "eda53a", "f8ecd2"],
  ] as const) {
    c.lathe(
      color,
      x,
      table + 0.075,
      0.48,
      0.115,
      0.15,
      0.115,
      along([
        [0, -1],
        [0.95, -1],
        [1, 0.6],
        [0.8, 1],
        [0, 1],
      ]),
      { sides: 16, rings: 12 },
    );
    c.lathe(lid, x, table + 0.165, 0.48, 0.1, 0.03, 0.1, along(disc), {
      sides: 16,
      rings: 6,
    });
    c.box("fff8e6", x, table + 0.08, 0.421, 0.07, 0.06, 0.006, { soft: 0 });
  }
  c.beam("6b4330", [-1.25, 2.1, -0.4], [1.25, 2.1, -0.4], 0.012);
  for (const x of [-0.95, -0.32, 0.32, 0.95])
    c.ball("ffb448", x, 2.04, -0.4, 0.09, 0.1, 0.09, { sides: 10, rings: 7 });
}
function parisGoods(c: Clay) {
  // A little jug of condensed milk with a spoon, the tins stand next to it.
  c.lathe(
    "fbf7ee",
    -0.83,
    table + 0.05,
    -0.42,
    0.17,
    0.1,
    0.17,
    along([
      [0.6, -1],
      [0.92, -0.5],
      [1, 0.2],
      [0.94, 1],
      [0.86, 1],
      [0.88, 0.55],
      [0, 0.55],
    ]),
    { sides: 24, rings: 24, shade: 0.04 },
  );
  c.lathe(
    "fff6dc",
    -0.83,
    table + 0.081,
    -0.42,
    0.146,
    0.006,
    0.146,
    along(disc),
    {
      sides: 24,
      rings: 6,
    },
  );
  c.beam(
    "d9dde0",
    [-0.83, table + 0.08, -0.42],
    [-0.74, table + 0.2, -0.35],
    0.014,
  );
  // Baguettes in a tall basket, tomatoes, mozzarella and basil.
  basket(c, 1.08, table, 0.34, 0.17, 0.26);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      x = 1.08 + Math.cos(a) * 0.075,
      z = 0.34 + Math.sin(a) * 0.075;
    const dx = Math.cos(a) * 0.08,
      dz = Math.sin(a) * 0.08;
    c.sweep(
      (t) => [x + dx * t, table + 0.06 + t * 0.56, z + dz * t],
      (t) => {
        const k = 0.042 * Math.sqrt(Math.max(0.01, 1 - (2 * t - 1) ** 8));
        return [k, k];
      },
      (t, b) => [Math.sin(t * 38 + b) > 0.72 ? "f6dca6" : "cf8a3e", 1.04],
      { rings: 26, sides: 10 },
    );
  }
  plate(c, 0.8, table, -0.36, 0.17);
  for (let i = 0; i < 7; i++) {
    const x = 0.69 + i * 0.036;
    c.lathe(
      i % 2 ? "fffbef" : "de3b28",
      x,
      table + 0.055,
      -0.36,
      0.085,
      0.017,
      0.085,
      along(disc),
      {
        sides: 18,
        rings: 6,
        roll: 1.1,
        paint:
          i % 2
            ? undefined
            : (v, a) => [Math.sin(a * 5) > 0.3 ? "f0705a" : "de3b28", 1.05],
      },
    );
    if (i % 2) leaf(c, [x, table + 0.09, -0.38], i, 0.05, 0, 0.3);
  }
  // Sloping holders for the crêpe and the panini that are offered.
  for (const x of [-0.24, 0.24]) {
    c.box("e2bd86", x, table + 0.055, -0.34, 0.25, 0.016, 0.31, {
      pitch: -0.42,
      soft: 0,
    });
    c.box("a9743f", x, table + 0.02, -0.485, 0.25, 0.04, 0.02, { soft: 0 });
    for (const s of [-1, 1])
      c.box("a9743f", x + s * 0.11, table + 0.05, -0.22, 0.02, 0.1, 0.02, {
        soft: 0,
      });
  }
}
function parisSigns(scene: Scene, root: TransformNode) {
  const { panel } = signPainter(scene);
  const board = assemble(
    scene,
    "Schild Paris",
    (c) => {
      c.box("2e4a75", 0, 2.76, -0.64, 2.16, 0.5, 0.06, { soft: 0.02 });
      for (const x of [-0.8, 0.8])
        c.beam("6b4330", [x, 2.3, -0.6], [x, 2.6, -0.62], 0.05);
      // Prices on a slate that hangs from the canopy.
      c.box("6b4330", 0, 0.5, -0.632, 0.72, 0.5, 0.03, { soft: 0 });
    },
    root,
  );
  void board;
  const signs = [
    panel("Crêpes & Panini", [0, 2.76, -0.675], 2.08, 0.42, (g, w, h) => {
      g.fillStyle = "#2e4a75";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#e8bd62";
      g.lineWidth = h * 0.035;
      g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
      g.fillStyle = "#fbeecb";
      words(
        g,
        "Crêpes & Panini",
        w / 2,
        h * 0.53,
        w * 0.86,
        h * 0.58,
        "italic 700 * Georgia,serif",
      );
    }),
    panel("Preise Paris", [0, 0.5, -0.65], 0.66, 0.44, (g, w, h) => {
      g.fillStyle = "#2c3433";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#fbeecb";
      words(
        g,
        "Crêpe Condensed Milk · 4 €",
        w / 2,
        h * 0.34,
        w * 0.86,
        h * 0.2,
        "italic 700 * Georgia,serif",
      );
      words(
        g,
        "Panini Caprese · 6 €",
        w / 2,
        h * 0.66,
        w * 0.86,
        h * 0.2,
        "italic 700 * Georgia,serif",
      );
    }),
  ];
  for (const sign of signs) {
    sign.unfreezeWorldMatrix();
    sign.parent = root;
  }
}
// Tins with a printed label all around, the front one is open.
function milkTins(scene: Scene, root: TransformNode) {
  const { paint, panel } = signPainter(scene);
  const label = paint(
    "Condensed Milk",
    1.6,
    0.6,
    (g, w, h) => {
      // Cylinders show their picture mirrored from the outside.
      g.translate(w, 0);
      g.scale(-1, 1);
      g.fillStyle = "#fff8e6";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#2f6db5";
      g.fillRect(0, 0, w, h * 0.17);
      g.fillRect(0, h * 0.83, w, h * 0.17);
      for (const x of [0.25, 0.75]) {
        g.fillStyle = "#d8372c";
        words(
          g,
          "CONDENSED",
          w * x,
          h * 0.36,
          w * 0.4,
          h * 0.24,
          "900 * Georgia,serif",
        );
        words(
          g,
          "MILK",
          w * x,
          h * 0.62,
          w * 0.4,
          h * 0.3,
          "900 * Georgia,serif",
        );
      }
    },
    0.5,
  );
  const tins: [number, number, number][] = [
    [-0.57, table, -0.42],
    [-0.02, table, 0.48],
    [1.2, table, -0.42],
  ];
  assemble(
    scene,
    "Milchdosen",
    (c) => {
      tins.forEach(([x, y, z], i) => {
        for (const e of [0.008, 0.192])
          c.lathe("c9ced2", x, y + e, z, 0.166, 0.016, 0.166, along(disc), {
            sides: 32,
            rings: 6,
          });
        if (i) return;
        // Open lid, milk up to the rim and a drop that runs down.
        c.lathe("fff9e8", x, y + 0.202, z, 0.146, 0.006, 0.146, along(disc), {
          sides: 28,
          rings: 6,
        });
        c.box("d9dde0", x, y + 0.262, z + 0.088, 0.13, 0.12, 0.008, {
          pitch: 0.25,
          soft: 0,
        });
        c.ball("fff9e8", x + 0.05, y + 0.18, z - 0.07, 0.03, 0.075, 0.022);
        c.ball("fff9e8", x + 0.05, y + 0.145, z - 0.079, 0.026, 0.032, 0.02);
      });
    },
    root,
  );
  for (const [x, y, z] of tins) {
    const wrap = CreateCylinder(
      "Dose",
      { height: 0.17, diameter: 0.158, tessellation: 32, cap: Mesh.NO_CAP },
      scene,
    );
    wrap.material = label;
    wrap.position.set(x, y + 0.1, z);
    // The words face the guest and the vendor.
    wrap.rotation.y = -Math.PI / 2;
    wrap.isPickable = false;
    wrap.parent = root;
    wrap.addLODLevel(45, null);
  }
  // Card on the counter, readable from above while choosing.
  const card = panel(
    "Karte Condensed Milk",
    [-0.57, table + 0.045, -0.585],
    0.25,
    0.1,
    (g, w, h) => {
      g.fillStyle = "#fff8e6";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#2f6db5";
      g.lineWidth = h * 0.07;
      g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      g.fillStyle = "#d8372c";
      words(
        g,
        "Condensed Milk",
        w / 2,
        h * 0.53,
        w * 0.84,
        h * 0.46,
        "italic 900 * Georgia,serif",
      );
    },
    [0.75, 0, 0],
    0.5,
  );
  card.unfreezeWorldMatrix();
  card.parent = root;
}
