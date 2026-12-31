import type { Brush } from "./cafe";
import { shelf } from "./shelf";

// Two comic series of our own at the flea market, both starring George:
// western albums and thick little paperbacks. Pictures from eigene-comics
// take the place of these drawings.
export const sheet = { columns: 5, rows: 2, width: 640, height: 850 };
export const backs = { album: 8, pocket: 9 };

const ink = "#17141a",
  cream = "#f7e6c9",
  shadow = "#dcc096",
  mask = "#3d302f",
  ear = "#8d6a4c",
  leather = "#8a4b26",
  white = "#fffdf6",
  gold = "#ffcb3d",
  sand = "#eab566";

// Shapes are written as SVG paths with (0, 0) at the chin of a figure.
function pen(g: Brush, shade = "") {
  g.lineJoin = g.lineCap = "round";
  const pick = (color: string) => shade || color;
  return {
    draw(color: string, d: string, line = 6) {
      const path = new Path2D(d);
      g.fillStyle = pick(color);
      g.fill(path);
      if (!line) return;
      g.strokeStyle = pick(ink);
      g.lineWidth = line;
      g.stroke(path);
    },
    // Shadow or pattern that stays within a shape.
    inside(d: string, paint: () => void) {
      if (shade) return;
      g.save();
      g.clip(new Path2D(d));
      paint();
      g.restore();
    },
    line(d: string, width = 4, color = ink) {
      g.strokeStyle = pick(color);
      g.lineWidth = width;
      g.stroke(new Path2D(d));
    },
    oval(
      color: string,
      x: number,
      y: number,
      a: number,
      b: number,
      line = 6,
      turn = 0,
    ) {
      g.beginPath();
      g.ellipse(x, y, a, b, turn, 0, Math.PI * 2);
      g.fillStyle = pick(color);
      g.fill();
      if (!line) return;
      g.strokeStyle = pick(ink);
      g.lineWidth = line;
      g.stroke();
    },
    // Limb that gets thinner from joint to joint.
    limb(color: string, joints: [number, number, number][], line = 6) {
      for (const [extra, tone] of [
        [line, ink],
        [0, color],
      ] as const) {
        g.fillStyle = pick(tone);
        joints.forEach(([x, y, r], i) => {
          g.beginPath();
          g.arc(x, y, r + extra, 0, Math.PI * 2);
          g.fill();
          if (!i) return;
          const [px, py, pr] = joints[i - 1],
            l = Math.hypot(x - px, y - py) || 1,
            nx = -(y - py) / l,
            ny = (x - px) / l,
            a = pr + extra,
            b = r + extra;
          g.beginPath();
          g.moveTo(px + nx * a, py + ny * a);
          g.lineTo(x + nx * b, y + ny * b);
          g.lineTo(x - nx * b, y - ny * b);
          g.lineTo(px - nx * a, py - ny * a);
          g.fill();
        });
      }
    },
  };
}

function at(
  g: Brush,
  x: number,
  y: number,
  scale: number,
  draw: () => void,
  flip = false,
  turn = 0,
) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(flip ? -scale : scale, scale);
  draw();
  g.restore();
}

type Costume = "sheriff" | "space" | "pirate" | "detective" | "diver" | "plain";
const clothes: Record<Costume, [string, string]> = {
  sheriff: ["#2f8f83", "#1f6a62"],
  space: ["#f1f4f8", "#c3cedb"],
  pirate: ["#b23a5a", "#852643"],
  detective: ["#b98a55", "#8f6538"],
  diver: ["#ef7d32", "#c25a1c"],
  plain: [cream, shadow],
};
// George on two legs, 560 units tall with his paws at 320.
function george(
  g: Brush,
  x: number,
  y: number,
  scale: number,
  costume: Costume,
  {
    arms = "hips" as "hips" | "wave" | "point" | "hold",
    flip = false,
    turn = 0,
    legs = true,
  } = {},
) {
  at(
    g,
    x,
    y,
    scale,
    () => {
      const p = pen(g),
        [cloth, dark] = clothes[costume];
      const paw = (px: number, py: number) => {
        p.oval(cream, px, py, 27, 24);
        p.line(
          `M${px - 7} ${py + 6}L${px - 7} ${py + 20}M${px + 8} ${py + 6}L${px + 8} ${py + 20}`,
          4,
        );
      };
      if (legs) {
        // Curly tail behind him.
        p.limb(cream, [
          [-88, 190, 17],
          [-128, 170, 16],
          [-134, 134, 14],
          [-106, 124, 11],
        ]);
        for (const s of [-1, 1]) {
          p.limb(costume === "plain" ? cream : cloth, [
            [s * 44, 210, 40],
            [s * 50, 282, 32],
          ]);
          p.draw(
            costume === "sheriff" || costume === "pirate"
              ? leather
              : costume === "space"
                ? "#8794a5"
                : cream,
            `M${s * 50 - 38} 320C${s * 50 - 40} 282 ${s * 50 + 40} 282 ${s * 50 + 44} 320Z`,
          );
        }
      }
      const far =
        arms === "hips"
          ? [
              [-78, 40, 32],
              [-138, 104, 28],
              [-92, 160, 24],
            ]
          : [
              [-78, 40, 32],
              [-128, 112, 28],
              [-112, 184, 24],
            ];
      p.limb(cloth, far as [number, number, number][]);
      paw(far[2][0] + 4, far[2][1] + 14);
      const body =
        "M-66-16C-110 40-116 160-88 244C-50 268 50 268 88 244C116 160 110 40 66-16Z";
      p.draw(cloth, body);
      p.inside(body, () => {
        p.draw(dark, "M52-30C76 60 70 190 30 280L140 280L140-30Z", 0);
        if (costume === "plain")
          p.draw(white, "M-40 0C-60 90-50 200 0 250C50 200 60 90 40 0Z", 0);
        if (costume === "sheriff") {
          // Brown waistcoat with a star, checked shirt below.
          for (let i = -5; i < 6; i++)
            p.line(
              `M${i * 24}-20L${i * 24} 260M-130 ${i * 24 + 120}L130 ${i * 24 + 120}`,
              4,
              "#ffffff55",
            );
          p.draw(
            "#7a4a2c",
            "M-130-30L-30-30C-20 70-34 180-56 280L-130 280Z",
            6,
          );
          p.draw("#7a4a2c", "M130-30L30-30C20 70 34 180 56 280L130 280Z", 6);
        }
        if (costume === "space") {
          p.draw("#3a4a63", "M-46 60L46 60L46 140L-46 140Z", 6);
          p.oval("#ff5b4a", -20, 86, 10, 10, 4);
          p.oval("#54d07c", 10, 86, 10, 10, 4);
          p.line("M-28 118L28 118", 8, "#ffd34d");
        }
        if (costume === "pirate") {
          p.draw(white, "M-34-30L34-30L20 130L-20 130Z", 6);
          p.draw("#2b2430", "M-130 150L130 150L130 186L-130 186Z", 6);
          p.draw(gold, "M-24 144L24 144L24 192L-24 192Z", 6);
        }
        if (costume === "detective") {
          p.line("M0-20L0 270", 6);
          for (const v of [50, 110, 170]) p.oval("#5b3a20", 18, v, 8, 8, 4);
          p.draw("#8f6538", "M-60-30L0 30L60-30Z", 6);
        }
        if (costume === "diver") {
          p.draw("#2c3a52", "M-130 176L130 176L130 206L-130 206Z", 6);
          p.oval(white, 0, 80, 34, 34, 6);
          p.oval("#2f7fb5", 0, 80, 14, 14, 5);
        }
      });
      p.line(body, 6);
      if (costume === "sheriff") {
        star(g, -58, 78, 24, gold);
        p.draw(
          "#d9553f",
          "M-70-24C-30 20 30 20 70-24L58 14C30 46 10 60 0 84C-10 60-30 46-58 14Z",
        );
        for (const [a, b] of [
          [-26, 14],
          [0, 26],
          [26, 14],
        ])
          p.oval(white, a, b, 5, 5, 0);
      }
      if (costume === "plain") {
        // The brown harness he wears in the game.
        p.line("M-84 60C-40 100 40 100 84 60", 32);
        p.line("M-84 60C-40 100 40 100 84 60", 20, "#a8662f");
        p.oval(gold, 0, 104, 16, 16);
      }
      if (arms === "wave") {
        p.limb(cloth, [
          [78, 40, 32],
          [146, 20, 28],
          [172, -58, 24],
        ]);
        paw(178, -84);
      } else if (arms === "point" || arms === "hold") {
        p.limb(cloth, [
          [78, 44, 32],
          [146, 72, 28],
          [206, 30, 24],
        ]);
        paw(226, 18);
      } else {
        p.limb(cloth, [
          [78, 40, 32],
          [138, 104, 28],
          [92, 160, 24],
        ]);
        paw(88, 174);
      }
      // Head: folded ears, wrinkles, dark muzzle and very big eyes.
      const skull =
        "M-126-146C-142-60-108 14 0 16C108 14 142-60 126-146C112-212 50-232 0-232C-50-232-112-212-126-146Z";
      p.draw(cream, skull);
      p.inside(skull, () =>
        p.draw(shadow, "M60-240C120-160 116-40 20 20L160 40L160-240Z", 0),
      );
      p.line(skull, 6);
      for (const s of [-1, 1])
        p.draw(
          ear,
          `M${s * 74}-222C${s * 128}-240 ${s * 172}-190 ${s * 160}-112C${s * 138}-110 ${s * 98}-150 ${s * 74}-222Z`,
        );
      p.line(
        "M-34-186C-14-172 14-172 34-186M-26-166C-10-156 10-156 26-166",
        6,
        "#b8945f",
      );
      p.draw(
        mask,
        "M-80-66C-84-112-44-134 0-122C44-134 84-112 80-66C80-20 44 10 0 10C-44 10-80-20-80-66Z",
        0,
      );
      p.draw(
        "#574644",
        "M-60-52C-58-84-24-86 0-70C24-86 58-84 60-52C58-26 24-26 0-42C-24-26-58-26-60-52Z",
        0,
      );
      for (const s of [-1, 1]) {
        p.oval(white, s * 66, -128, 38, 40);
        p.oval("#5d3a22", s * 60, -124, 27, 29, 0);
        p.oval(ink, s * 58, -122, 17, 19, 0);
        p.oval(white, s * 58 + 9, -134, 8, 9, 0);
      }
      p.line("M-104-176C-90-190-60-190-44-178M44-178C60-190 90-190 104-176", 9);
      p.oval(ink, 0, -88, 25, 17, 0);
      p.oval("#8b8387", -7, -94, 8, 4, 0);
      p.draw(
        "#f2788a",
        "M-20-24C-10-18 10-18 20-24C26 16 16 32 0 32C-16 32-26 16-20-24Z",
        5,
      );
      p.line("M0-70L0-46C-10-28-36-26-46-40M0-46C10-28 36-26 46-40", 6);
      hat(g, costume);
    },
    flip,
    turn,
  );
}
function hat(g: Brush, costume: Costume) {
  const p = pen(g);
  if (costume === "sheriff") {
    p.draw(
      "#a5653a",
      "M-92-206C-96-290-62-318-28-300C-10-288 10-288 28-300C62-318 96-290 92-206Z",
    );
    p.draw("#5a321d", "M-93-238C-40-222 40-222 93-238L93-206L-93-206Z", 5);
    star(g, 0, -224, 22, gold);
    p.draw(
      "#a5653a",
      "M-196-226C-160-196-90-206 0-206C90-206 160-196 196-226C190-168 100-172 0-174C-100-172-190-168-196-226Z",
    );
  }
  if (costume === "space") {
    g.fillStyle = "#bfe6ff40";
    g.beginPath();
    g.ellipse(0, -112, 196, 176, 0, 0, Math.PI * 2);
    g.fill();
    p.line("M-196-112A196 176 0 1 1 196-112A196 176 0 1 1-196-112", 22);
    p.line(
      "M-196-112A196 176 0 1 1 196-112A196 176 0 1 1-196-112",
      11,
      "#dfe7f0",
    );
    p.line("M-150-190C-130-226-100-250-66-262", 14, "#ffffffd0");
    p.draw("#c3cedb", "M-96 34L96 34L104 62L-104 62Z");
  }
  if (costume === "pirate") {
    p.draw(
      "#2b2430",
      "M-170-196C-140-300-60-330 0-330C60-330 140-300 170-196C110-226 60-232 0-232C-60-232-110-226-170-196Z",
    );
    p.line("M-160-206C-104-232-60-242 0-242C60-242 104-232 160-206", 8, gold);
    // A bone instead of a skull.
    p.limb(
      white,
      [
        [-34, -278, 9],
        [34, -278, 9],
      ],
      5,
    );
    for (const s of [-1, 1])
      for (const v of [-290, -266]) p.oval(white, s * 40, v, 13, 13, 5);
    p.limb(
      white,
      [
        [-34, -278, 8],
        [34, -278, 8],
      ],
      0,
    );
    p.draw(ink, "M30-164L106-160C112-110 90-84 66-86C40-88 26-120 30-164Z", 4);
    p.line("M34-160L-118-206M102-156L128-172", 8);
  }
  if (costume === "detective") {
    p.draw(
      "#b98a55",
      "M-114-190C-110-280-50-300 0-300C50-300 110-280 114-190C60-210-60-210-114-190Z",
    );
    p.line(
      "M-60-288C-50-250-50-220-56-204M60-288C50-250 50-220 56-204M-108-236C-40-260 40-260 108-236",
      5,
      "#8a3d2c",
    );
    p.draw(
      "#9c7040",
      "M-112-192C-60-222 60-222 112-192C150-170 130-156 96-168C40-186-40-186-96-168C-130-156-150-170-112-192Z",
    );
    p.oval("#9c7040", 0, -302, 16, 11);
  }
  if (costume === "diver") {
    p.line("M-126-130L-160-140M126-130L160-140", 20);
    p.line(
      "M-116-134C-116-190-60-190 0-184C60-190 116-190 116-134C116-84 70-76 34-88C16-98-16-98-34-88C-70-76-116-84-116-134Z",
      26,
    );
    p.line(
      "M-116-134C-116-190-60-190 0-184C60-190 116-190 116-134C116-84 70-76 34-88C16-98-16-98-34-88C-70-76-116-84-116-134Z",
      13,
      "#ffd34d",
    );
    p.line("M150-60C190-110 180-200 176-290", 28);
    p.line("M150-60C190-110 180-200 176-290", 16, "#ef4f7a");
  }
}
function star(g: Brush, x: number, y: number, r: number, color: string) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      k = i % 2 ? 0.48 * r : r;
    d += (i ? "L" : "M") + (x + Math.cos(a) * k) + " " + (y + Math.sin(a) * k);
  }
  pen(g).draw(color, d + "Z", Math.max(3, r * 0.16));
}
// Two coyotes who are always after the biscuits.
function coyote(
  g: Brush,
  x: number,
  y: number,
  s: number,
  scarf: string,
  flip = false,
) {
  at(
    g,
    x,
    y,
    s,
    () => {
      const p = pen(g),
        fur = "#a8755a";
      p.draw(
        "#54506b",
        "M-70 10C-120 70-130 200-120 420L120 420C130 200 120 70 70 10Z",
      );
      for (const k of [-1, 1])
        p.draw(
          fur,
          `M${k * 40}-190C${k * 60}-270 ${k * 100}-310 ${k * 128}-320C${k * 140}-250 ${k * 128}-190 ${k * 100}-140Z`,
        );
      p.draw(
        fur,
        "M-106-170C-60-220 60-220 106-170C112-110 70-60 40-10C24 14-24 14-40-10C-70-60-112-110-106-170Z",
      );
      p.draw(
        "#e9c9a4",
        "M-34-90C-20-110 20-110 34-90C40-50 30-8 0 4C-30-8-40-50-34-90Z",
        0,
      );
      p.draw(
        ink,
        "M-108-160C-60-184 60-184 108-160C100-112 50-106 0-122C-50-106-100-112-108-160Z",
        0,
      );
      for (const k of [-1, 1]) {
        p.oval("#fff3a8", k * 46, -142, 22, 15, 0);
        p.oval(ink, k * 42, -140, 7, 11, 0);
      }
      p.oval(ink, 0, -34, 20, 14, 0);
      p.draw(white, "M-22-8L-14 14L-6-4L6-4L14 14L22-8Z", 4);
      p.draw(
        scarf,
        "M-84 6C-30 44 30 44 84 6L70 50C40 80 10 90 0 120C-10 90-40 80-70 50Z",
      );
    },
    flip,
  );
}
function biscuit(g: Brush, x: number, y: number, s: number, turn = 0) {
  at(
    g,
    x,
    y,
    s,
    () => {
      const p = pen(g);
      for (const [r, tone] of [
        [6, ink],
        [0, "#d9974e"],
      ] as const) {
        p.line("M-40 0L40 0", 30 + r * 2, tone);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            p.oval(tone, a * 46, b * 14, 18 + r, 18 + r, 0);
      }
      for (const a of [-20, 4, 26]) p.oval("#8c5426", a, 0, 4, 4, 0);
    },
    false,
    turn,
  );
}
function wagon(g: Brush, x: number, y: number, s: number) {
  at(g, x, y, s, () => {
    const p = pen(g);
    p.draw("#3f7d6b", "M-170-250L150-250L130-110L-150-110Z");
    p.line("M-154-138L136-138", 8, gold);
    p.draw("#3f7d6b", "M130-190L214-180L214-110L130-110Z");
    letters(g, "KEKSE", -8, -206, 210, 56, white, 10);
    for (const [cx, r] of [
      [-96, 84],
      [110, 70],
    ]) {
      const rim = `M${cx - r} ${-r}A${r} ${r} 0 1 0 ${cx + r} ${-r}A${r} ${r} 0 1 0 ${cx - r} ${-r}`;
      p.line(rim, 26);
      p.line(rim, 14, "#d97b34");
      for (let i = 0; i < 5; i++) {
        const t = (i * Math.PI) / 5 + 0.2,
          a = Math.cos(t) * r,
          b = Math.sin(t) * r;
        p.line(`M${cx - a} ${-r - b}L${cx + a} ${-r + b}`, 11);
        p.line(`M${cx - a} ${-r - b}L${cx + a} ${-r + b}`, 5, "#d97b34");
      }
      p.oval(gold, cx, -r, 15, 15);
    }
  });
}

// Scenery.
function sky(g: Brush, w: number, h: number, top: string, low: string) {
  const air = g.createLinearGradient(0, 0, 0, h);
  air.addColorStop(0, top);
  air.addColorStop(1, low);
  g.fillStyle = air;
  g.fillRect(0, 0, w, h);
}

function floor(
  g: Brush,
  w: number,
  h: number,
  y: number,
  color: string,
  dark: string,
) {
  const p = pen(g);
  p.draw(
    color,
    `M-20 ${y}C${w * 0.3} ${y - 14} ${w * 0.7} ${y + 12} ${w + 20} ${y - 4}L${w + 20} ${h + 20}L-20 ${h + 20}Z`,
  );
  for (let i = 0; i < 16; i++) {
    const x = (i * 173) % w,
      v = y + 24 + ((i * 97) % Math.max(20, h - y - 30));
    p.line(
      `M${x} ${v}C${x + 14} ${v - 7} ${x + 30} ${v - 7} ${x + 44} ${v}`,
      4,
      dark,
    );
  }
}

function rays(g: Brush, x: number, y: number, color: string) {
  g.fillStyle = color;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 1200, y + Math.sin(a) * 1200);
    g.lineTo(x + Math.cos(a + 0.2) * 1200, y + Math.sin(a + 0.2) * 1200);
    g.fill();
  }
}

function cloud(g: Brush, x: number, y: number, s: number, color = "#ffffff") {
  const p = pen(g);
  for (const [dx, dy, r] of [
    [-62, 6, 28],
    [-24, -12, 40],
    [26, -6, 36],
    [64, 8, 24],
  ])
    p.oval(color, x + dx * s, y + dy * s, r * s, r * s * 0.8, 0);
}

function mesa(
  g: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  dark: string,
) {
  const p = pen(g),
    d = `M${x - w * 0.58} ${y}L${x - w * 0.4} ${y - h * 0.52}L${x - w * 0.36} ${y - h}L${x - w * 0.1} ${y - h * 1.04}L${x + w * 0.34} ${y - h * 0.97}L${x + w * 0.4} ${y - h * 0.48}L${x + w * 0.6} ${y}Z`;
  p.draw(color, d);
  p.inside(d, () => {
    p.draw(
      dark,
      `M${x + w * 0.08} ${y - h * 1.1}L${x + w * 0.7} ${y - h * 1.1}L${x + w * 0.7} ${y}L${x + w * 0.2} ${y}Z`,
      0,
    );
    for (const k of [0.32, 0.5, 0.78])
      p.line(
        `M${x - w * 0.6} ${y - h * k}C${x - w * 0.2} ${y - h * k - 8} ${x + w * 0.2} ${y - h * k + 8} ${x + w * 0.6} ${y - h * k}`,
        5,
        "#7a2f2280",
      );
  });
  p.line(d, 6);
}

function house(
  g: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  text: string,
) {
  const p = pen(g);
  // False front with a stepped top.
  p.draw(
    color,
    `M${x} ${y}L${x} ${y - h}L${x + w * 0.2} ${y - h}L${x + w * 0.2} ${y - h * 1.12}L${x + w * 0.8} ${y - h * 1.12}L${x + w * 0.8} ${y - h}L${x + w} ${y - h}L${x + w} ${y}Z`,
  );
  for (let v = y - h * 1.06; v < y; v += 22)
    p.line(`M${x + 4} ${v}L${x + w - 4} ${v}`, 2, "#00000038");
  p.draw(
    "#fff0c4",
    `M${x + w * 0.08} ${y - h * 0.97}L${x + w * 0.92} ${y - h * 0.97}L${x + w * 0.92} ${y - h * 0.78}L${x + w * 0.08} ${y - h * 0.78}Z`,
    5,
  );
  letters(g, text, x + w / 2, y - h * 0.872, w * 0.74, h * 0.13, "#7a2415");
  for (const k of [0.16, 0.62]) {
    p.draw(
      "#fbe39a",
      `M${x + w * k} ${y - h * 0.72}L${x + w * (k + 0.22)} ${y - h * 0.72}L${x + w * (k + 0.22)} ${y - h * 0.53}L${x + w * k} ${y - h * 0.53}Z`,
      5,
    );
    p.line(
      `M${x + w * (k + 0.11)} ${y - h * 0.72}L${x + w * (k + 0.11)} ${y - h * 0.53}`,
      4,
    );
  }
  p.draw(
    "#3d2219",
    `M${x + w * 0.32} ${y}L${x + w * 0.32} ${y - h * 0.34}L${x + w * 0.68} ${y - h * 0.34}L${x + w * 0.68} ${y}Z`,
    5,
  );
  p.draw(
    "#8a5a38",
    `M${x - 14} ${y - h * 0.44}L${x + w + 14} ${y - h * 0.44}L${x + w + 26} ${y - h * 0.36}L${x - 26} ${y - h * 0.36}Z`,
    5,
  );
  for (const k of [0.04, 0.96])
    p.line(`M${x + w * k} ${y - h * 0.36}L${x + w * k} ${y}`, 9, "#5b3322");
}

const slab = '"Rockwell","Rockwell Extra Bold","Roboto Slab",Georgia,serif';
function letters(
  g: Brush,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  edge = 0,
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  const font = (size: number) => `900 ${size}px ${slab}`;
  g.font = font(height);
  g.font = font(height * Math.min(1, width / g.measureText(text).width));
  if (edge) {
    g.strokeStyle = ink;
    g.lineWidth = edge;
    g.lineJoin = "round";
    g.strokeText(text, x, y);
  }
  g.fillStyle = color;
  g.fillText(text, x, y);
}

// Western albums: a wooden board with the name of the series, like the sign
// above a ranch gate.
function plank(g: Brush, w: number, title: string) {
  const p = pen(g);
  for (const x of [120, 520]) p.line(`M${x}-10L${x} 60`, 12, "#6b7078");
  const board = "M34 44L604 32L612 98L596 150L40 160L26 104Z";
  p.draw("#8f5730", board, 8);
  p.inside(board, () => {
    for (const v of [62, 84, 112, 138])
      p.line(`M0 ${v}C200 ${v - 8} 420 ${v + 9} 640 ${v - 4}`, 3, "#5f361b90");
  });
  letters(g, "SHERIFF GEORGE", w / 2, 98, 510, 78, "#ffe7b0", 14);
  letters(g, title, w / 2, 196, 580, 46, white, 12);
}
// Paperbacks: a coloured frame, a round badge and the number of the volume.
function frame(
  g: Brush,
  w: number,
  h: number,
  title: string,
  color: string,
  number: number,
) {
  const p = pen(g);
  g.strokeStyle = color;
  g.lineJoin = "miter";
  g.lineWidth = 88;
  g.strokeRect(0, 0, w, h);
  g.lineJoin = "round";
  p.line(`M44 44L${w - 44} 44L${w - 44} ${h - 44}L44 ${h - 44}Z`, 7);
  p.draw(color, `M0 0L${w} 0L${w} 128C${w * 0.7} 168 ${w * 0.3} 168 0 128Z`, 7);
  letters(g, "MOPSGESCHICHTEN", w / 2, 78, 530, 84, white, 14);
  p.oval(gold, 566, 744, 62, 62, 8);
  letters(g, String(number), 566, 748, 80, 70, ink);
  p.draw(white, `M0 ${h - 92}L470 ${h - 104}L486 ${h - 26}L0 ${h - 18}Z`, 7);
  letters(g, title, 240, h - 59, 400, 52, ink);
}

type Scenery = (g: Brush, w: number, h: number) => void;
const west: Scenery[] = [
  (g, w, h) => {
    sky(g, w, h, "#2f9fda", "#fff0c4");
    rays(g, 320, 560, "#ffffff2e");
    house(g, -50, 690, 230, 330, "#e58a58", "BANK");
    house(g, 470, 690, 230, 340, "#8f6fa8", "SALOON");
    floor(g, w, h, 680, sand, "#c98a45");
    george(g, 320, 526, 0.95, "sheriff");
  },
  (g, w, h) => {
    sky(g, w, h, "#e8622c", "#ffd98a");
    pen(g).oval("#fff1b0", 150, 380, 84, 84, 0);
    mesa(g, 560, 600, 260, 210, "#cf5f3a", "#a8432a");
    floor(g, w, h, 610, "#e8a75c", "#c07a38");
    george(g, 330, 470, 0.6, "sheriff", { arms: "point", legs: false });
    wagon(g, 330, 780, 1.15);
    coyote(g, 92, 700, 0.6, "#3f7d6b");
    for (const [x, y, a] of [
      [210, 806, 0.4],
      [560, 822, -0.5],
      [420, 816, 1],
    ])
      biscuit(g, x, y, 0.5, a);
  },
  (g, w, h) => {
    sky(g, w, h, "#2a2c66", "#a8619a");
    const p = pen(g);
    p.oval("#fff3c8", 330, 400, 120, 120, 0);
    mesa(g, 90, 640, 260, 160, "#5a3a72", "#432a58");
    floor(g, w, h, 630, "#7a4f7c", "#5a3760");
    coyote(g, 150, 540, 0.86, "#e0a12c");
    coyote(g, 498, 540, 0.86, "#2f8f83", true);
    george(g, 322, 640, 0.72, "sheriff");
  },
  (g, w, h) => {
    sky(g, w, h, "#3a2a2e", "#6d4a38");
    const p = pen(g);
    rays(g, 330, 520, "#ffcf5a26");
    p.draw("#7a4a2c", "M20 250L90 250L90 860L20 860Z");
    p.draw("#7a4a2c", "M550 250L620 250L620 860L550 860Z");
    p.draw("#8f5a36", "M-10 232L650 232L650 292L-10 292Z");
    floor(g, w, h, 700, "#8a6242", "#5e3f29");
    george(g, 300, 540, 0.9, "sheriff", { arms: "wave" });
    for (let i = 0; i < 16; i++) {
      const x = 40 + ((i * 137) % 570),
        y = 770 + ((i * 53) % 66);
      p.oval(gold, x, y, 27, 20, 5);
      p.oval(white, x - 8, y - 7, 6, 4, 0);
    }
    biscuit(g, 480, 760, 1, -0.4);
    biscuit(g, 130, 800, 0.8, 0.3);
  },
];
const tales: [string, number, Scenery][] = [
  [
    "#5b3fa8",
    7,
    (g, w, h) => {
      sky(g, w, h, "#0f1440", "#46307e");
      const p = pen(g);
      for (let i = 0; i < 44; i++)
        p.oval(
          white,
          (i * 97) % w,
          150 + ((i * 61) % 560),
          2 + (i % 3),
          2 + (i % 3),
          0,
        );
      p.oval("#ff9a4a", 510, 280, 74, 74, 6);
      p.line("M400 316C450 330 580 280 622 236", 16);
      p.line("M400 316C450 330 580 280 622 236", 8, "#ffe08a");
      p.oval("#b9c3d6", 320, 1000, 430, 270, 8);
      for (const [x, y, r] of [
        [120, 800, 34],
        [500, 790, 26],
        [390, 830, 20],
      ])
        p.oval("#94a0b8", x, y, r * 1.6, r * 0.7, 5);
      george(g, 292, 500, 0.8, "space", { arms: "wave", turn: -0.08 });
    },
  ],
  [
    "#c8372f",
    12,
    (g, w, h) => {
      sky(g, w, h, "#38b3d8", "#e6f8ea");
      cloud(g, 130, 260, 1);
      cloud(g, 520, 330, 0.8);
      const p = pen(g);
      p.draw(
        "#2f7fb5",
        "M-10 640C60 610 120 670 200 640C280 610 340 670 420 640C500 610 560 670 660 640L660 860L-10 860Z",
      );
      p.draw(
        "#8f5a36",
        "M60 640L600 610C590 740 520 800 420 810L200 810C120 790 80 720 60 640Z",
      );
      p.line("M84 700C260 720 440 700 584 668", 6, "#5f361b");
      george(g, 300, 462, 0.84, "pirate", { arms: "point", legs: false });
      p.draw("#9c6238", "M50 636L606 602L608 640L56 674Z");
    },
  ],
  [
    "#2d7d55",
    21,
    (g, w, h) => {
      sky(g, w, h, "#24405e", "#e8b75a");
      const p = pen(g);
      for (const [x, y, a] of [
        [60, 700, 110],
        [170, 700, 170],
        [470, 700, 190],
        [590, 700, 120],
      ]) {
        p.draw(
          "#1b2c44",
          `M${x - 60} ${y}L${x - 60} ${y - a * 1.7}L${x} ${y - a * 2.1}L${x + 60} ${y - a * 1.7}L${x + 60} ${y}Z`,
          5,
        );
        p.draw(
          "#ffe08a",
          `M${x - 18} ${y - a * 1.3}L${x + 18} ${y - a * 1.3}L${x + 18} ${y - a * 1.3 + 40}L${x - 18} ${y - a * 1.3 + 40}Z`,
          5,
        );
      }
      floor(g, w, h, 690, "#55606e", "#39424e");
      george(g, 256, 486, 0.86, "detective", { arms: "hold" });
      // Magnifying glass over a suspicious paw print.
      p.line("M462 500L500 432", 26);
      p.line("M462 500L500 432", 14, leather);
      p.oval("#d8f2ff", 530, 366, 78, 78, 14);
      p.oval(ink, 530, 384, 25, 20, 0);
      for (const [a, b] of [
        [-36, 360],
        [-13, 338],
        [13, 338],
        [36, 360],
      ])
        p.oval(ink, 530 + a, b, 10, 13, 0);
    },
  ],
  [
    "#e08a1f",
    34,
    (g, w, h) => {
      sky(g, w, h, "#1ba7c4", "#0f4f86");
      const p = pen(g);
      for (let i = 0; i < 5; i++)
        p.draw(
          "#ffffff1c",
          `M${i * 150} 100L${i * 150 + 50} 100L${i * 150 - 60} 860L${i * 150 - 190} 860Z`,
          0,
        );
      for (const [x, y, s, color] of [
        [520, 290, 1, "#ffcb3d"],
        [96, 410, 0.8, "#ff6f61"],
        [540, 590, 0.9, "#c98ae0"],
      ] as const)
        at(g, x, y, s, () => {
          p.draw(color, "M40 0L84-36L84 36Z");
          p.oval(color, 0, 0, 56, 36);
          p.oval(white, -28, -8, 11, 12, 4);
          p.oval(ink, -30, -7, 5, 6, 0);
        });
      for (let i = 0; i < 12; i++)
        p.oval(
          "#dff6ff70",
          420 + 40 * Math.sin(i * 2),
          640 - i * 42,
          7 + (i % 4) * 3,
          7 + (i % 4) * 3,
          3,
        );
      floor(g, w, h, 740, "#e9c98a", "#c29c57");
      for (const x of [50, 330, 590])
        p.line(`M${x} 800C${x - 34} 740 ${x + 34} 690 ${x} 620`, 20, "#2f9d6a");
      george(g, 286, 480, 0.82, "diver", { arms: "wave", turn: 0.1 });
    },
  ],
];

export function printComics(g: Brush) {
  const { columns, width: w, height: h } = sheet;
  const cell = (i: number, draw: () => void) => {
    g.save();
    g.translate((i % columns) * w, Math.floor(i / columns) * h);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw();
    // A crease next to the spine.
    g.fillStyle = "#00000026";
    g.fillRect(20, 0, 5, h);
    g.restore();
  };
  shelf.forEach(({ title, pocket }, i) =>
    cell(i, () => {
      if (pocket) {
        const [color, number, scenery] = tales[(i >> 1) % tales.length];
        scenery(g, w, h);
        frame(g, w, h, title, color, number);
      } else {
        west[(i >> 1) % west.length](g, w, h);
        plank(g, w, title);
      }
    }),
  );
  cell(backs.album, () => {
    g.fillStyle = "#2f8f83";
    g.fillRect(0, 0, w, h);
    rays(g, 320, 470, "#ffffff22");
    george(g, 320, 470, 0.8, "plain");
    letters(g, "Ende gut, Keks gut!", w / 2, 160, 540, 60, white, 12);
  });
  cell(backs.pocket, () => {
    g.fillStyle = "#f2b632";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++)
      biscuit(
        g,
        70 + (i % 4) * 168,
        70 + Math.floor(i / 4) * 142,
        0.8,
        i * 1.3,
      );
  });
}

// Own pictures are cropped around their middle.
export function pasteCover(
  g: Brush,
  i: number,
  image: CanvasImageSource & { width: number; height: number },
) {
  const { columns, width: w, height: h } = sheet;
  const x = (i % columns) * w,
    y = Math.floor(i / columns) * h;
  const k = Math.min(image.width / w, image.height / h);
  g.drawImage(
    image,
    (image.width - w * k) / 2,
    (image.height - h * k) / 2,
    w * k,
    h * k,
    x,
    y,
    w,
    h,
  );
}
