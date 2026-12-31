import type { Point } from "./motion.ts";

export type Pair = [number, number];
export const lookout = { x: 87, z: 74 };
export const tower = { x: 12, z: 150 };
export const skyGlobe = { x: lookout.x - 0.3, z: lookout.z + 1.75 };
export const nearGlobe = (p: Point) =>
  Math.hypot(p.x - skyGlobe.x, p.z - skyGlobe.z) < 2.7;
export const mooncove = { x: 100, z: 20 };
export const umbrellas = [
  { x: 114, z: 15.5 },
  { x: 114, z: 24.5 },
  { x: 130, z: 39.5 },
];
export const loungers = umbrellas.flatMap(({ x, z }) =>
  [-1.5, 1.5].map((offset) => ({
    x,
    z: z + offset,
    otherZ: z - offset,
    angle: offset > 0 ? 0.68 : 0,
  })),
);
export const loungerGap = (chair: Point, p: Point) =>
  Math.hypot((chair.x - p.x) * 0.8, chair.z - p.z);
export function nearLounger(p: Point) {
  const nearest = loungers.reduce((a, b) =>
    loungerGap(a, p) < loungerGap(b, p) ? a : b,
  );
  return loungerGap(nearest, p) <= 2.15 ? nearest : undefined;
}
// The offer already shows from some steps away, for the chairs in view.
export function loungerAhead(p: Point, yaw: number) {
  const near = nearLounger(p);
  if (near) return near;
  const seen = loungers.filter((chair) => {
    const dx = chair.x - p.x,
      dz = chair.z - p.z;
    return (
      loungerGap(chair, p) <= 8 &&
      dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.35 * Math.hypot(dx, dz)
    );
  });
  return seen.sort((a, b) => loungerGap(a, p) - loungerGap(b, p))[0];
}
export const riverRock = { x: 74, z: 152.9 };
export const cave = { entry: 108, exit: 140 };
export const sunrise = 0.84;
export const sunHeading = 2.19;
export const bounds = { west: -40, east: 210, south: -14, north: 201 };
export const beachRadius = 22;
export const diagonal = { offset: 108, slope: 1.15 };
export function shoreDistance(x: number, z: number) {
  const dx = x - bounds.east + beachRadius,
    dz = bounds.south - z + beachRadius;
  const corner =
    (x - diagonal.offset - diagonal.slope * z) / Math.hypot(1, diagonal.slope);
  return Math.max(
    corner,
    (dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)) - beachRadius,
  );
}
export const within = (p: Point) =>
  p.x >= bounds.west && shoreDistance(p.x, p.z) <= 0 && p.z <= bounds.north;
const fraction = (n: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (n - a) / (b - a)));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
function smooth(n: number, a: number, b: number) {
  const t = fraction(n, a, b);
  return t * t * (3 - 2 * t);
}

// A curved contour alternates raised rice beds and narrow earthen strips.
export function paddy(x: number, z: number) {
  if (x < 94 || x > 144 || z < 106 || z > 139) return undefined;
  const edge = Math.hypot((x - 119) / 25, (z - 123) / 16);
  if (edge >= 1) return undefined;
  const row = (x - 0.64 * (z - 123) + 2.6 * Math.sin(0.21 * z)) / 5.8;
  const u = row - Math.floor(row);
  return { row: Math.floor(row), u, weight: 1 - smooth(edge, 0.8, 1) };
}

// Same surface for the visible mesh, walking and the camera. The footbridge
// has a separate deck above the channel occupied by the boat.
export function bank(x: number, z: number) {
  const rise = mix(
    fraction(z, 110, 114),
    fraction(z, 100, 150),
    smooth(x, 12, 42),
  );
  const terrace = 1.8 * fraction(z, 116, 122) * (1 - smooth(x, 20, 33));
  const west = 3 + 2 * smooth(z, 40, 78) + 12 * rise + terrace;
  const east =
    2 * smooth(z, 24, 64) -
    3.55 * smooth(z, 82, 110) * smooth(x, 132, 160) * (1 - smooth(x, 198, 208));
  const pond =
    smooth(z, 150, 155) * (1 - smooth(z, 166, 171)) * (1 - smooth(x, 45, 50));
  // Rounded knolls frame the middle path without obscuring the Paris skyline.
  const hill = (cx: number, cz: number, r: number, h: number) =>
    h * (1 - smooth(Math.hypot(x - cx, z - cz), r * 0.18, r));
  let height =
    mix(west, east, smooth(x, 34, 168) * (1 - pond)) +
    hill(lookout.x, lookout.z, 36, 12) +
    hill(104, 45, 24, 6) +
    hill(53, 34, 19, 4) +
    hill(66, 104, 20, 5) +
    hill(122, 76, 23, 5) +
    hill(-27, 105, 17, 15) +
    hill(-34, 128, 24, 18) +
    hill(61, 188, 31, 14) +
    hill(126, 192, 31, 17) +
    hill(80, 23, 16, 3);
  const bed = paddy(x, z);
  if (bed) height += bed.weight * 0.39 * (bed.u - smooth(bed.u, 0.76, 1));
  // Bring the sand down to the sea, with a continuous slope into the interior.
  return (
    height *
    (1 -
      smooth(x, 70, 95) *
        (1 - smooth(z, 72, 93)) *
        smooth(shoreDistance(x, z), -37, -16))
  );
}
export function channel(x: number, z: number) {
  return Math.max(
    0,
    Math.min(1, (x - 50) / 2, (198 - x) / 2, (6 - Math.abs(z - 150)) / 2),
  );
}
export function surface(x: number, z: number) {
  // The river bed opens onto low banks as the valley descends into town.
  const depth = 4 * smooth(x, 50, 64) - 3.55 * smooth(x, 132, 160);
  const level = bank(x, z);
  if (x >= 183 && x <= 191 && z >= 110 && z <= 139)
    return level - 2 * Math.min(1, x - 183, 191 - x, z - 110, 139 - z);
  if (x >= 31 && x <= 47 && z >= 153 && z <= 169)
    return (
      level -
      1.45 *
        (1 - smooth(Math.hypot((x - 39) / 6.6, (z - 161) / 6.1), 0.76, 1.1))
    );
  return level - depth * channel(x, z);
}

// Draft look: the water lies a hand's breadth above the bed that carries the boat.
export const riverLevel = (x: number) => {
  const c = Math.min(195, Math.max(51, x));
  return (
    surface(c, 150) + Math.min(0.2, 0.45 * (bank(c, 150) - surface(c, 150)))
  );
};
export const pondLevel = bank(39, 161) - 0.66;

// Sample the same metre grid as the rendered terrain under the tilted deck.
export function raftFloor(p: Point, yaw: number, roll: number, bob: number) {
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  let y = surface(p.x, p.z) + bob;
  for (const side of [-1.2, 0, 1.2])
    for (const along of [-2, -1, 0, 1, 2]) {
      const dx = side * Math.cos(roll) - 0.52 * Math.sin(roll);
      const x = p.x + dx * cos + along * sin,
        z = p.z - dx * sin + along * cos;
      const i = Math.floor(x),
        j = Math.floor(z);
      const u = x - i,
        v = z - j;
      const bed =
        u + v <= 1
          ? (1 - u - v) * surface(i, j) +
            u * surface(i + 1, j) +
            v * surface(i, j + 1)
          : (u + v - 1) * surface(i + 1, j + 1) +
            (1 - u) * surface(i, j + 1) +
            (1 - v) * surface(i + 1, j);
      y = Math.max(y, bed - side * Math.sin(roll) - 0.39);
    }
  return y;
}
export const bridgeRise = (x: number) =>
  0.48 * Math.max(0, 1 - ((x - 187) / 4) ** 2);
export function ground(x: number, z: number) {
  if (
    x >= 183 &&
    x <= 191 &&
    (Math.abs(z - 120) <= 2 || Math.abs(z - 130) <= 2)
  )
    return bank(x, z) + bridgeRise(x);
  if (Math.abs(x - 39) <= 1.2 && z >= 153 && z <= 156.4) return bank(x, z);
  return x >= 90 && x <= 94 && Math.abs(z - 150) <= 6
    ? bank(x, z)
    : surface(x, z);
}
// A crossing triggers a timed wipe. Standing still anywhere finishes it.
export function lightAt(x: number, z: number) {
  // Wait for the stern and the trailing camera to clear the last rock.
  if (x >= 48 && Math.abs(z - 150) <= 6) return x < cave.exit + 4 ? 0.64 : 1;
  if (x >= 88 && z < 78 && shoreDistance(x, z) > -36) return sunrise;
  if (x > 150 || (x >= cave.exit + 4 && z > 134)) return 1;
  if (paddy(x, z)) return 0.64;
  if ((z >= 114 && x < 53) || z > 134) return 0.64;
  if (z >= 65 && x < 40) return 0.27;
  return 0;
}
export function skyChange() {
  let from = 0,
    to = 0,
    progress = 1;
  return (target: number, dt: number) => {
    if (target !== to) {
      if (target === from) {
        [from, to] = [to, from];
        progress = 1 - progress;
      } else {
        from = to;
        to = target;
        progress = 0;
      }
    }
    progress = Math.min(1, progress + dt / 0.78);
    if (progress === 1) from = to;
    return { from, to, progress, t: mix(from, to, progress) };
  };
}
export const home = {
  west: 1,
  east: 13,
  south: 10,
  north: 18,
  divider: 8.45,
  door: 4,
};
export type HomeLayer =
  "roof" | "south" | "north" | "west" | "east" | "divider";

// Ease into the overview in the doorway, keeping the player's viewing direction.
export function homeBlend(p: Point) {
  const inset = Math.min(
    p.x - home.west,
    home.east - p.x,
    p.z - home.south,
    home.north - p.z,
  );
  const doorway =
    (1 - smooth(Math.abs(p.x - home.door), 0.75, 1.8)) *
    (p.z < 14 ? smooth(p.z - home.south, -1.6, 0.6) : 0);
  return Math.max(doorway, smooth(inset, -0.35, 0.4));
}
export function homeLayers(p: Point, camera: Point) {
  const hidden = new Set<HomeLayer>();
  // Pad both sides of the sight line for the avatar, trim and near plane.
  function crosses(
    a: number,
    b: number,
    line: number,
    lateralA: number,
    lateralB: number,
    low: number,
    high: number,
  ) {
    // A wall ahead of the player stays visible, even at arm's length.
    if ((a > line && b > line + 0.52) || (a < line && b < line - 0.52))
      return false;
    const t = a === b ? 0 : fraction(line, a, b);
    const along = mix(lateralA, lateralB, t);
    return along >= low - 0.5 && along <= high + 0.5;
  }
  for (const side of ["west", "east", "divider"] as const) {
    if (
      crosses(p.x, camera.x, home[side], p.z, camera.z, home.south, home.north)
    )
      hidden.add(side);
  }
  for (const side of ["north", "south"] as const) {
    const outward = side === "south" ? -1 : 1;
    const distance = (camera.z - home[side]) * outward;
    // The portico projects beyond the facade when looking away from the door.
    const underPorch =
      side === "south" &&
      distance >= 0 &&
      distance < 1.66 &&
      Math.abs(camera.x - home.door) < 1.55 &&
      (p.z - camera.z) * outward > 0;
    if (
      underPorch ||
      crosses(p.z, camera.z, home[side], p.x, camera.x, home.west, home.east)
    )
      hidden.add(side);
  }
  // Keep the gable visible as the camera starts easing in from the path.
  if (
    (p.x >= home.west &&
      p.x <= home.east &&
      p.z >= home.south &&
      p.z <= home.north) ||
    hidden.size
  )
    hidden.add("roof");
  return hidden;
}
export function region(x: number, z: number) {
  if (x > home.west && x < home.east && z >= home.south && z <= home.north)
    return "Wiesenhaus";
  if (x > 2 && x < 10 && z >= 83 && z <= 91) return "Nokomi";
  if (x > -8 && x < 5 && z >= 92 && z <= 105) return "Flohmarkt";
  if (Math.hypot(x - lookout.x, z - lookout.z) < 6) return "Aussichtshügel";
  if (x >= cave.entry && x <= cave.exit && Math.abs(z - 150) < 8)
    return "Phong Nha";
  if ((x > 34 && z > 147 && x < 47) || (x > 65 && z > 156)) return "Ninh Bình";
  if (x >= 88 && z < 58 && shoreDistance(x, z) > -36) return "Đà Nẵng";
  if (paddy(x, z)) return "Reisfelder";
  if (x > 145 && z < 78 && shoreDistance(x, z) > -36) return "Küstenstraße";
  if (x > 150) return z < 104 ? "Küstenstraße" : "Hội An";
  if (z >= 114 && x < 53) return "Paris";
  if (z > 134) return "Wildwasser";
  if (x < 40 && z >= 65) return "Düsseldorf";
  if (z < 16 && x > 30) return "Küstenweg";
  if (x > 28) return "Grüne Mitte";
  return z > 32 ? "Gartenweg" : "Zuhause";
}

export const roads: { width: number; points: Pair[] }[] = [
  {
    width: 3,
    points: [
      [0, -5],
      [0, 69],
      [5, 70.5],
      [4.35, 81],
      [0, 81],
      [0, 108],
    ],
  },
  {
    width: 5,
    points: [
      [-7, 0],
      [-7, 28],
      [-12, 43],
      [-11, 55],
      [-7, 59],
      [-3, 62],
      [-3, 68],
      [0, 69],
    ],
  },
  {
    width: 3,
    points: [
      [4, 0],
      [4, 10],
    ],
  },
  {
    width: 3,
    points: [
      [0, 106],
      [42, 106],
      [42, 116],
      [31, 128],
      [42, 140],
      [42, 150],
      [0, 150],
      [0, 116],
    ],
  },
  {
    width: 3,
    points: [
      [0, 81],
      [34, 81],
      [34, 106],
    ],
  },
  {
    width: 3,
    points: [
      [0, 136],
      [25, 136],
      [25, 162],
      [0, 162],
      [0, 150],
    ],
  },
  {
    width: 3,
    points: [
      [42, 150],
      [48, 150],
      [48, 140],
      [180, 140],
      [199, 140],
    ],
  },
  {
    width: 3,
    points: [
      [92, 140],
      [92, 168],
      [133, 168],
    ],
  },
  {
    width: 3,
    points: [
      [34, 81],
      [58, 80],
      [84, 92],
      [110, 92],
      [140, 120],
      [180, 120],
      [180, 140],
    ],
  },
  {
    width: 3,
    points: [
      [16, 0],
      [32, 22],
      [58, 80],
    ],
  },
  {
    width: 3,
    points: [
      [180, 140],
      [180, 116],
      [179, 100],
      [173, 82],
      [157, 65],
      [139, 54],
      [120, 35],
      [105, 20],
      [97, 9],
      [75, 0],
      [47, 4],
      [16, 0],
      [0, 0],
      [-7, 0],
    ],
  },
  {
    width: 3,
    points: [
      [166, 120],
      [166, 130],
      [204, 130],
      [204, 120],
      [180, 120],
    ],
  },
  {
    width: 3,
    points: [
      [105, 20],
      [122, 20],
    ],
  },
  {
    width: 3,
    points: [
      [5, 81],
      [5, 87],
    ],
  },
  {
    width: 2.5,
    points: [
      [58, 80],
      [63, 73],
      [71, 70],
      [80, 74],
      [lookout.x, lookout.z],
      [97, 74],
      [110, 92],
    ],
  },
  {
    width: 2.5,
    points: [
      [lookout.x, lookout.z],
      [82, 51],
      [76, 37],
      [59, 29],
      [32, 22],
    ],
  },
  {
    width: 2,
    points: [
      [39, 150],
      [39, 155],
    ],
  },
];
roads.push({
  width: 2.5,
  points: [
    [112, 140],
    [122, 128],
    [126, 106],
  ],
});
// Numbered along the journey. Every area starts with its main place.
export const stops = [
  { area: "Zuhause", name: "Zuhause", x: 0, z: 0 },
  { area: "Zuhause", name: "Garten", x: 14, z: 9 },
  { area: "Zuhause", name: "Jeepney", x: -7, z: 4 },
  { area: "Düsseldorf", name: "Düsseldorf", x: -3, z: 67 },
  { area: "Düsseldorf", name: "Nokomi", x: 3.65, z: 84.9 },
  { area: "Düsseldorf", name: "Boulderwand", x: 0, z: 108 },
  { area: "Paris", name: "Paris", x: 0, z: 134 },
  { area: "Paris", name: "Parkblick", x: -17, z: 151 },
  { area: "Vietnam", name: "Ninh Bình", x: 39, z: 152 },
  { area: "Vietnam", name: "Boot", x: 48, z: 150 },
  { area: "Vietnam", name: "Phong Nha", x: 120, z: 140 },
  { area: "Vietnam", name: "Reisfelder", x: 122, z: 128 },
  { area: "Vietnam", name: "Hội An", x: 180, z: 120 },
  { area: "Vietnam", name: "Đà Nẵng", x: 114, z: 19 },
  {
    area: "Vietnam",
    name: "Mooncove Coffee",
    x: mooncove.x + 3,
    z: mooncove.z,
  },
  { area: "Grüne Mitte", name: "Grüne Mitte", x: 58, z: 80 },
  {
    area: "Grüne Mitte",
    name: "Aussichtspunkt",
    x: lookout.x - 2,
    z: lookout.z,
  },
];
export const rides = [
  {
    name: "Jeepney",
    label: "Nach Düsseldorf fahren",
    duration: 10,
    points: [
      [-7, 4],
      [-7, 28],
      [-12, 43],
      [-11, 55],
      [-7, 59],
      [-3, 62],
      [-3, 68],
    ],
  },
  {
    name: "Wand",
    label: "Nach Paris klettern",
    duration: 8,
    points: [
      [0, 108],
      [0, 110],
      [0, 114],
      [0, 116],
    ],
  },
  {
    name: "Boot",
    label: "Durch die Höhle fahren",
    duration: 23,
    points: [
      [48, 150],
      [54, 150],
      [101, 150],
      [132, 150],
      [162, 150],
      [187, 147],
    ],
  },
  {
    // On the back of a motorbike along the coast, only in the draft.
    name: "Flitzo",
    label: "Mit dem Flitzo zum Strand",
    duration: 19,
    points: [
      [177.4, 115],
      [177.4, 112],
      [179.2, 106],
      [178.4, 100.2],
      [172.4, 82.3],
      [156.7, 65.5],
      [138.6, 54.5],
      [123.6, 38.6],
      [123.9, 20.4],
      [114, 20],
    ],
  },
] satisfies { name: string; label: string; duration: number; points: Pair[] }[];
export type Ride = (typeof rides)[number];
// The boat stays in the water next to a small jetty. From there the canal
// with its bridges and lantern boats lies straight ahead.
export const jetty = { x: 187, z: 143.3, yaw: Math.PI };
// Where she gets off, between the first two pairs of sun loungers, and the way
// the driver leaves again.
export const beachStop = { x: 114.3, z: 18.5, dog: { x: 115.5, z: 18.7 } };
const farewell: Pair[] = [
  [114, 20],
  [106.6, 19.65],
  [96.4, 9.6],
  [74.8, 0.6],
  [47, 4.6],
];
// A point on a course of straight pieces, s metres after its start.
function along(points: Pair[], s: number) {
  let i = 1,
    left = Math.max(0, s);
  for (; ; i++) {
    const [x, z] = points[i - 1],
      [a, b] = points[i],
      length = Math.hypot(a - x, b - z);
    if (left <= length || i === points.length - 1) {
      const f = Math.min(1, left / length);
      return { x: mix(x, a, f), z: mix(z, b, f) };
    }
    left -= length;
  }
}
const lengthOf = (points: Pair[]) =>
  points
    .slice(1)
    .reduce(
      (sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]),
      0,
    );
// Two wheels take the corners in a wide arc and lean into them.
function steer(points: Pair[], s: number, speed: number) {
  const total = lengthOf(points);
  const round = (at: number) => {
    const reach = Math.min(5, Math.max(0, at), Math.max(0, total - at));
    let x = 0,
      z = 0;
    for (let i = -32; i <= 32; i++) {
      const p = along(points, at + (reach * i) / 32);
      x += p.x / 65;
      z += p.z / 65;
    }
    return { x, z };
  };
  const heading = (at: number) => {
    const middle = Math.min(total - 0.4, Math.max(0.4, at)),
      a = round(middle - 0.4),
      b = round(middle + 0.4);
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  const bend = heading(s + 0.8) - heading(s - 0.8);
  const curve = Math.atan2(Math.sin(bend), Math.cos(bend)) / 1.6;
  const lean = Math.max(-0.3, Math.min(0.3, (curve * speed * speed) / 9.8));
  return { ...round(s), yaw: heading(s), bob: 0, roll: -lean };
}
// The driver waves goodbye, rides on along the coast and is gone.
export const farewellTime = 13;
export function farewellPose(seconds: number) {
  const t = Math.max(0, seconds - 1.6);
  return steer(
    farewell,
    t < 3 ? 1.35 * t * t : 12.15 + 8.1 * (t - 3),
    Math.min(8.1, 2.7 * t),
  );
}
// Choreograph the rapids in metres along the original course. Losing speed
// at the boulder and catching the current again cancel out before the bridge.
function rapids(s: number) {
  const hit = riverRock.x - 2;
  const caught = smooth(s, hit - 1, hit + 5);
  const swing = smooth(s, hit, hit + 5) - smooth(s, hit + 5, hit + 12);
  const x = s - 5.3 * (caught - smooth(s, hit + 5, hit + 17));
  const wave = (u: number, a: number, b: number) =>
    u > a && u < b ? Math.sin((Math.PI * (u - a)) / (b - a)) ** 2 : 0;
  const lateral = (u: number) =>
    -1.6 * wave(u, 54, 64) +
    1.15 * wave(u, 64, 80) -
    1.65 * wave(u, 77, 90) +
    1.4 * wave(u, 92, 106) -
    0.85 * wave(u, 110, 134);
  const z = 150 + lateral(s) - 0.72 * swing;
  const yaw =
    Math.atan2(0.2, lateral(s + 0.1) - lateral(s - 0.1)) + 0.83 * swing;
  const strength = smooth(s, 53, 60) * (1 - smooth(s, 98, 108));
  const bob = strength * (0.1 * Math.sin(s * 1.3) + 0.055 * Math.sin(s * 2.7));
  const roll = strength * (0.08 * Math.sin(s * 0.87) - 0.15 * swing);
  return { x, z, yaw, bob, roll };
}
// Three phases adapted from world-v2. Move on the front face, then across
// the solid cap instead of interpolating through the cliff's terrain ramp.
export function climbPose(seconds: number, duration: number) {
  const t = fraction(seconds, 0, duration);
  const reach = fraction(t, 0.11, 0.8),
    over = smooth(t, 0.8, 1);
  const cycle = 11 * Math.PI * reach;
  const blend = smooth(t, 0.035, 0.14) * (1 - smooth(t, 0.8, 0.89));
  const camera = smooth(t, 0, 0.14) * (1 - smooth(t, 0.8, 1));
  const stride = reach - (Math.sin(2 * cycle) / (22 * Math.PI)) * 0.74;
  const base = ground(0, 108),
    high = ground(0, 116);
  const x = 0.29 * Math.sin(cycle) * blend;
  const z = 108 + 1.23 * smooth(t, 0, 0.11) + 6.77 * over;
  const y = mix(base, high, stride) + 0.23 * Math.sin(Math.PI * over);
  return {
    x,
    z,
    y,
    yaw: 0,
    bob: 0,
    roll: 0.08 * Math.sin(cycle) * blend,
    blend,
    camera,
    cycle,
    over,
  };
}
export function ridePose(
  ride: Ride,
  seconds: number,
): ReturnType<typeof rapids> | ReturnType<typeof climbPose> {
  if (ride.name === "Wand") return climbPose(seconds, ride.duration);
  const points = ride.points;
  const lengths = points
    .slice(1)
    .map(([x, z], i) => Math.hypot(x - points[i][0], z - points[i][1]));
  const t = fraction(seconds, 0, ride.duration);
  // Linear cruise with short acceleration and braking ramps.
  const u =
    (t < 0.1 ? 5 * t * t : t > 0.9 ? 0.9 - 5 * (1 - t) ** 2 : t - 0.05) / 0.9;
  if (ride.name === "Flitzo") {
    const total = lengthOf(points),
      pace = Math.min(1, t * 10, (1 - t) * 10);
    return steer(points, u * total, (pace * total) / 0.9 / ride.duration);
  }
  let remaining = u * lengths.reduce((a, b) => a + b, 0),
    i = 0;
  while (i < lengths.length - 1 && remaining > lengths[i])
    remaining -= lengths[i++];
  const [x, z] = points[i],
    [a, b] = points[i + 1];
  const f = remaining / lengths[i];
  const pos = mix(x, a, f);
  if (ride.name === "Boot" && pos < 140) return rapids(pos);
  if (ride.name === "Boot") {
    // Drift towards the bank and come to rest alongside the jetty.
    const course = (x: number) => 150 - 3 * smooth(x, 164, 187);
    return {
      x: pos,
      z: course(pos),
      yaw: Math.atan2(0.2, course(pos + 0.1) - course(pos - 0.1)),
      bob: 0,
      roll: 0,
    };
  }
  return {
    x: pos,
    z: mix(z, b, f),
    yaw: Math.atan2(a - x, b - z),
    bob: 0,
    roll: 0,
  };
}
