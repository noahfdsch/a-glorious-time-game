import type { Brush } from "./cafe";

// Your own photos for the evening at home, straight from the folder eigene-fotos
// in the order of their file names. How to add some is explained there.
const files = Object.entries(
  import.meta.glob<string>(
    "../eigene-fotos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}",
    { eager: true, query: "?url", import: "default" },
  ),
).sort(([a], [b]) => a.localeCompare(b, "de", { numeric: true }));
const texts = Object.values(
  import.meta.glob<string>("../eigene-fotos/nachricht.txt", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);
const message = texts[0]?.trim() || "Your message here";

type Slide = { photo?: string; draw?: (g: Brush) => void };
export const frame = { w: 1920, h: 1080 };
const { w, h } = frame;
const hand = '"Patrick Hand","Comic Sans MS",sans-serif';

function backdrop(g: Brush, inner: string, outer: string) {
  const light = g.createRadialGradient(
    w / 2,
    h * 0.45,
    0,
    w / 2,
    h / 2,
    w * 0.62,
  );
  light.addColorStop(0, inner);
  light.addColorStop(1, outer);
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
}
function lines(g: Brush, text: string, size: number, y: number, wide = 1360) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  let list: string[] = [];
  // Long messages get smaller until they fit.
  for (; ; size *= 0.92) {
    g.font = `400 ${size}px ${hand}`;
    list = text.split(/\r?\n/).flatMap((part) => {
      const rows = [""];
      for (const word of part.split(" ")) {
        const longer = (rows[rows.length - 1] + " " + word).trim();
        if (g.measureText(longer).width > wide && rows[rows.length - 1])
          rows.push(word);
        else rows[rows.length - 1] = longer;
      }
      return rows;
    });
    if (list.length * size * 1.3 < h * 0.8 || size < 24) break;
  }
  list.forEach((row, i) =>
    g.fillText(row, w / 2, y + (i - (list.length - 1) / 2) * size * 1.3),
  );
}
function title(g: Brush) {
  backdrop(g, "#3d2b3f", "#130d1c");
  g.fillStyle = "#ffe9c4";
  lines(g, "A Glorious Time", 190, h / 2);
}
function closing(g: Brush) {
  backdrop(g, "#4a2d38", "#160e1b");
  g.fillStyle = "#fff1d8";
  // A few words may fill the screen, a long text starts smaller.
  const longest = Math.max(...message.split("\n").map((l) => l.length));
  lines(g, message, Math.min(270, Math.max(104, 2600 / longest)), h / 2);
}
// Stands in for a photo that is still to come.
const blank = (i: number) => (g: Brush) => {
  backdrop(g, "#8f8b86", "#4d4a49");
  const [x, y, a, b] = [w * 0.2, h * 0.14, w * 0.6, h * 0.72];
  g.strokeStyle = "#ffffffb0";
  g.lineWidth = 5;
  g.setLineDash([26, 20]);
  g.strokeRect(x, y, a, b);
  g.setLineDash([]);
  g.fillStyle = "#ffffff";
  lines(g, "Pictures here", 150, h * 0.46);
  g.fillStyle = "#ffffffc8";
  lines(g, `Platz für ein eigenes Bild · ${i + 1}`, 62, h * 0.6);
};
export const slides: Slide[] = [
  { draw: title },
  ...(files.length
    ? files.map(([, photo]) => ({ photo }))
    : [0, 1, 2, 3, 4].map((i) => ({ draw: blank(i) }))),
  { draw: closing },
];

// The whole photo stays visible. Portraits and squares stand on a soft, dark
// copy of themselves.
function mount(g: Brush, img: HTMLImageElement) {
  const { naturalWidth: a, naturalHeight: b } = img;
  const tiny = document.createElement("canvas");
  tiny.width = 32;
  tiny.height = 18;
  const small = tiny.getContext("2d")!;
  const cover = Math.max(32 / a, 18 / b);
  small.drawImage(
    img,
    16 - (a * cover) / 2,
    9 - (b * cover) / 2,
    a * cover,
    b * cover,
  );
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(tiny, 0, 0, w, h);
  g.fillStyle = "#0a080c99";
  g.fillRect(0, 0, w, h);
  const fit = Math.min(w / a, h / b);
  g.drawImage(img, (w - a * fit) / 2, (h - b * fit) / 2, a * fit, b * fit);
}
export async function paintSlide(g: Brush, index: number) {
  const { photo, draw } = slides[index];
  g.fillStyle = "#0c0a0e";
  g.fillRect(0, 0, w, h);
  if (photo) {
    const img = new Image();
    img.src = photo;
    try {
      await img.decode();
      return mount(g, img);
    } catch {
      console.warn("Foto lässt sich nicht öffnen: " + files[index - 1][0]);
      return blank(index - 1)(g);
    }
  }
  await document.fonts?.load(`400 100px "Patrick Hand"`).catch(() => {});
  draw!(g);
}
